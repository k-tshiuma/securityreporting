import pool from '../config/db.js';

const RESTRICTED_ZONES = [
  { name: 'Gombe Presidential Palace', lat: -4.3030, lon: 15.2750, radius: 1200 }, // 1.2km radius
  { name: 'Ndjili Airport Airspace', lat: -4.3850, lon: 15.4430, radius: 3500 }   // 3.5km radius
];

// Helper to calculate Euclidean distance in meters
function getDistanceInMeters(lat1, lon1, lat2, lon2) {
  const dx = (lon2 - lon1) * 110700;
  const dy = (lat2 - lat1) * 111000;
  return Math.sqrt(dx * dx + dy * dy);
}

// Route planner that bypasses restricted zones
function calculateRouteWaypoints(startLat, startLon, endLat, endLon) {
  let path = [
    { lat: startLat, lon: startLon },
    { lat: endLat, lon: endLon }
  ];

  for (const zone of RESTRICTED_ZONES) {
    const cx = zone.lon * 110700;
    const cy = zone.lat * 111000;
    const r = zone.radius;

    const ax = path[0].lon * 110700;
    const ay = path[0].lat * 111000;
    const bx = path[1].lon * 110700;
    const by = path[1].lat * 111000;

    const vx = bx - ax;
    const vy = by - ay;
    const lenSq = vx * vx + vy * vy;
    if (lenSq === 0) continue;

    const wx = cx - ax;
    const wy = cy - ay;
    let t = (wx * vx + wy * vy) / lenSq;
    t = Math.max(0, Math.min(1, t));

    const px = ax + t * vx;
    const py = ay + t * vy;

    const dist = Math.sqrt((px - cx) * (px - cx) + (py - cy) * (py - cy));
    if (dist < r) {
      // Intersection detected: Calculate bypass waypoint
      let nx = -vy;
      let ny = vx;
      const nLen = Math.sqrt(nx * nx + ny * ny);
      nx /= nLen;
      ny /= nLen;

      const midx = (ax + bx) / 2;
      const midy = (ay + by) / 2;

      // Project bypass point outwards from the circle boundary (with 300m safety clearance)
      const opt1x = cx + nx * (r + 300);
      const opt1y = cy + ny * (r + 300);
      const opt2x = cx - nx * (r + 300);
      const opt2y = cy - ny * (r + 300);

      const d1 = Math.sqrt((opt1x - midx) * (opt1x - midx) + (opt1y - midy) * (opt1y - midy));
      const d2 = Math.sqrt((opt2x - midx) * (opt2x - midx) + (opt2y - midy) * (opt2y - midy));

      const bypassX = d1 < d2 ? opt1x : opt2x;
      const bypassY = d1 < d2 ? opt1y : opt2y;

      const bypassLat = bypassY / 111000;
      const bypassLon = bypassX / 110700;

      // Insert bypass point between start and end
      path.splice(1, 0, { lat: bypassLat, lon: bypassLon });
    }
  }

  return path;
}

export const getMissions = async (req, res) => {
  try {
    const [rows] = await pool.query('SELECT * FROM missions ORDER BY start_time DESC');
    res.json(rows.map(row => ({
      id: row.id,
      incidentId: row.incident_id,
      droneId: row.drone_id,
      stationId: row.station_id,
      status: row.status,
      startTime: row.start_time,
      endTime: row.end_time,
      routeWaypoints: JSON.parse(row.route_waypoints),
      currentWaypointIndex: row.current_waypoint_index,
      isReturning: !!row.is_returning
    })));
  } catch (error) {
    console.error('Error fetching missions:', error);
    res.status(500).json({ error: error.message });
  }
};

export const createMission = async (req, res) => {
  try {
    const { incidentId, droneId, stationId } = req.body;
    if (!incidentId || !droneId || !stationId) {
      return res.status(400).json({ error: 'IncidentId, DroneId and StationId are required.' });
    }

    // 1. Check if drone is available
    const [drones] = await pool.query('SELECT * FROM drones WHERE id = ?', [droneId]);
    if (drones.length === 0) {
      return res.status(404).json({ error: 'Drone not found.' });
    }
    const drone = drones[0];
    if (drone.status !== 'IDLE') {
      return res.status(400).json({ error: 'Selected drone is currently busy.' });
    }

    // 2. Fetch station & incident coordinates
    const [stations] = await pool.query('SELECT * FROM stations WHERE id = ?', [stationId]);
    if (stations.length === 0) {
      return res.status(404).json({ error: 'Launchpad station not found.' });
    }
    const station = stations[0];

    const [incidents] = await pool.query('SELECT * FROM incidents WHERE id = ?', [incidentId]);
    if (incidents.length === 0) {
      return res.status(404).json({ error: 'Incident not found.' });
    }
    const incident = incidents[0];

    // 3. Plan route waypoints (skirting around restricted zones)
    const waypoints = calculateRouteWaypoints(
      parseFloat(station.latitude),
      parseFloat(station.longitude),
      parseFloat(incident.latitude),
      parseFloat(incident.longitude)
    );

    const missionId = `MSN-${Math.floor(1000 + Math.random() * 9000)}`;

    // 4. Save mission and update drone & incident status
    await pool.query(
      `INSERT INTO missions (id, incident_id, drone_id, station_id, status, route_waypoints, current_waypoint_index, is_returning)
       VALUES (?, ?, ?, ?, 'QUEUED', ?, 0, 0)`,
      [missionId, incidentId, droneId, stationId, JSON.stringify(waypoints)]
    );

    await pool.query('UPDATE drones SET status = "LAUNCHING" WHERE id = ?', [droneId]);
    await pool.query('UPDATE incidents SET status = "Units Responding" WHERE id = ?', [incidentId]);

    res.status(201).json({
      message: 'Mission created and drone dispatched.',
      mission: {
        id: missionId,
        incidentId,
        droneId,
        stationId,
        status: 'QUEUED',
        routeWaypoints: waypoints
      }
    });
  } catch (error) {
    console.error('Error dispatching drone mission:', error);
    res.status(500).json({ error: error.message });
  }
};

export const triggerRTL = async (req, res) => {
  try {
    const { id } = req.params;

    const [missions] = await pool.query('SELECT * FROM missions WHERE id = ?', [id]);
    if (missions.length === 0) {
      return res.status(404).json({ error: 'Mission not found.' });
    }
    const mission = missions[0];
    if (mission.status === 'DOCKED' || mission.status === 'CANCELLED') {
      return res.status(400).json({ error: 'Mission is already completed.' });
    }

    const waypoints = JSON.parse(mission.route_waypoints);
    // Trigger Return to Launch: Set direction flag and status
    await pool.query(
      `UPDATE missions SET status = 'RETURNING', is_returning = 1, current_waypoint_index = ? WHERE id = ?`,
      [waypoints.length - 2 >= 0 ? waypoints.length - 2 : 0, id]
    );

    await pool.query('UPDATE drones SET status = "RETURNING" WHERE id = ?', [mission.drone_id]);

    res.json({ message: 'Emergency Return-To-Launch triggered.' });
  } catch (error) {
    console.error('Error triggering RTL:', error);
    res.status(500).json({ error: error.message });
  }
};

// Battery drops 1% every 30s of flight. At 12 m/s that allows a round trip of about 18 km each way,
// enough to reach every commune from any station.
const TICKS_PER_BATTERY_PERCENT = 30;
let tickCount = 0;

// Real-time Flight Simulation Loop (ticks every 1s)
export async function tickSimulation() {
  tickCount++;
  try {
    const [activeMissions] = await pool.query(
      "SELECT * FROM missions WHERE status NOT IN ('DOCKED', 'CANCELLED')"
    );

    for (const mission of activeMissions) {
      const { id: missionId, drone_id: droneId, status: missionStatus, route_waypoints: waypointsJson, current_waypoint_index: currentWp, is_returning: isRet, incident_id: incidentId } = mission;
      const waypoints = JSON.parse(waypointsJson);

      const [drones] = await pool.query("SELECT * FROM drones WHERE id = ?", [droneId]);
      if (drones.length === 0) continue;
      const drone = drones[0];

      let nextStatus = missionStatus;
      let nextWp = currentWp;
      let nextIsRet = isRet;
      let droneLat = parseFloat(drone.latitude);
      let droneLon = parseFloat(drone.longitude);
      let droneAlt = parseFloat(drone.altitude);
      let droneSpeed = parseFloat(drone.speed);
      let droneBattery = parseInt(drone.battery);
      let droneStatus = drone.status;

      // Drain battery during active flight
      if (missionStatus !== 'QUEUED' && tickCount % TICKS_PER_BATTERY_PERCENT === 0) {
        droneBattery = Math.max(0, droneBattery - 1);
      }

      // Low Battery Safety RTL Failsafe
      if (droneBattery < 30 && !nextIsRet && (missionStatus === 'ENROUTE' || missionStatus === 'ON_SCENE')) {
        console.log(`Low battery failsafe triggered for drone ${droneId} (${droneBattery}%). Returning to launch.`);
        nextIsRet = 1;
        nextStatus = 'RETURNING';
        droneStatus = 'RETURNING';
        droneSpeed = 12.0;
        droneAlt = 70.0;
        nextWp = Math.max(0, waypoints.length - 2);
      }

      if (missionStatus === 'QUEUED') {
        nextStatus = 'LAUNCHING';
        droneStatus = 'LAUNCHING';
        droneSpeed = 0.0;
        droneAlt = 10.0;
      } else if (missionStatus === 'LAUNCHING') {
        nextStatus = 'ENROUTE';
        droneStatus = 'ENROUTE';
        droneSpeed = 12.0;
        droneAlt = 70.0;
        nextWp = 1;
        nextIsRet = 0;
      } else if (missionStatus === 'ENROUTE') {
        const targetWp = waypoints[nextWp];
        if (!targetWp) {
          nextStatus = 'ON_SCENE';
          droneStatus = 'ON_SCENE';
          droneSpeed = 0.0;
          nextWp = 15;
        } else {
          const dist = getDistanceInMeters(droneLat, droneLon, targetWp.lat, targetWp.lon);
          if (dist <= 15.0) {
            if (nextWp === waypoints.length - 1) {
              nextStatus = 'ON_SCENE';
              droneStatus = 'ON_SCENE';
              droneSpeed = 0.0;
              nextWp = 15; // Set 15s loiter countdown
            } else {
              nextWp++;
            }
          } else {
            const ratio = 12.0 / dist; // move 12 meters per tick
            droneLon = droneLon + (targetWp.lon - droneLon) * ratio;
            droneLat = droneLat + (targetWp.lat - droneLat) * ratio;
          }
        }
      } else if (missionStatus === 'ON_SCENE') {
        droneSpeed = 0.0;
        droneAlt = 70.0;
        droneStatus = 'ON_SCENE';

        let loiterRemaining = nextWp;
        loiterRemaining--;
        if (loiterRemaining <= 0) {
          nextStatus = 'RETURNING';
          droneStatus = 'RETURNING';
          droneSpeed = 12.0;
          nextIsRet = 1;
          nextWp = waypoints.length - 2 >= 0 ? waypoints.length - 2 : 0;
        } else {
          nextWp = loiterRemaining;
        }
      } else if (missionStatus === 'RETURNING') {
        const targetWp = waypoints[nextWp];
        if (!targetWp || nextWp < 0) {
          nextStatus = 'LANDING';
          droneStatus = 'LANDING';
          droneSpeed = 2.0;
          droneAlt = 10.0;
        } else {
          const dist = getDistanceInMeters(droneLat, droneLon, targetWp.lat, targetWp.lon);
          if (dist <= 15.0) {
            if (nextWp === 0) {
              nextStatus = 'LANDING';
              droneStatus = 'LANDING';
              droneSpeed = 2.0;
              droneAlt = 10.0;
            } else {
              nextWp--;
            }
          } else {
            const ratio = 12.0 / dist;
            droneLon = droneLon + (targetWp.lon - droneLon) * ratio;
            droneLat = droneLat + (targetWp.lat - droneLat) * ratio;
          }
        }
      } else if (missionStatus === 'LANDING') {
        droneSpeed = 0.0;
        droneAlt = Math.max(0.0, droneAlt - 3.0);
        if (droneAlt <= 0.0) {
          nextStatus = 'DOCKED';
          droneStatus = 'IDLE';
          droneBattery = 100; // recharge when docked
          // Resolve only if a drone reached the incident; otherwise it needs a new dispatch
          await pool.query(
            "UPDATE incidents SET status = 'Resolved' WHERE id = ? AND status = 'On-Site Assistance'",
            [incidentId]
          );
          await pool.query(
            `UPDATE incidents SET status = 'Awaiting Dispatch' WHERE id = ? AND status = 'Units Responding'
             AND NOT EXISTS (SELECT 1 FROM missions
               WHERE incident_id = ? AND id <> ? AND status NOT IN ('DOCKED', 'CANCELLED'))`,
            [incidentId, incidentId, missionId]
          );
          await pool.query("UPDATE missions SET end_time = NOW() WHERE id = ?", [missionId]);
        }
      }

      if (nextStatus === 'ON_SCENE' && missionStatus !== 'ON_SCENE') {
        await pool.query(
          "UPDATE incidents SET status = 'On-Site Assistance' WHERE id = ? AND status = 'Units Responding'",
          [incidentId]
        );
      }

      await pool.query(
        "UPDATE drones SET status = ?, battery = ?, latitude = ?, longitude = ?, altitude = ?, speed = ? WHERE id = ?",
        [droneStatus, droneBattery, droneLat, droneLon, droneAlt, droneSpeed, droneId]
      );

      await pool.query(
        "UPDATE missions SET status = ?, current_waypoint_index = ?, is_returning = ? WHERE id = ?",
        [nextStatus, nextWp, nextIsRet, missionId]
      );
    }
  } catch (error) {
    console.error("Error in flight simulation tick:", error);
  }
}

// Auto-start simulation interval
setInterval(tickSimulation, 1000);
