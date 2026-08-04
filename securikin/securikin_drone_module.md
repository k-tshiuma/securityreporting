# SECURIKIN Drone Response Module — Technical Design

## 1. Architecture Overview

The system has five layers, each with a clear responsibility boundary:

```
┌─────────────────────────────────────────────────────────────────┐
│  SECURIKIN Web App (React + Node.js)                            │
│  - Incident reported → GPS lat/lon captured                     │
│  - Triggers dispatch event                                      │
└───────────────────────────┬───────────────────────────────────────┘
                            │ REST/WebSocket (HTTPS/WSS)
┌───────────────────────────▼───────────────────────────────────────┐
│  Dispatch Gateway Service (Node.js or Python/FastAPI)            │
│  - Auth, validation, rate limiting                               │
│  - Nearest-police-station selection                              │
│  - Persists "mission" record (DB)                                │
└───────────────────────────┬───────────────────────────────────────┘
                            │ MQTT / REST (internal network or 4G)
┌───────────────────────────▼───────────────────────────────────────┐
│  Ground Control Station (GCS) — Python (MAVSDK / pymavlink)     │
│  - Route planning (geofencing, NFZ, obstacle layers)             │
│  - Generates waypoint mission                                    │
│  - Uploads mission to autopilot, monitors telemetry              │
└───────────────────────────┬───────────────────────────────────────┘
                            │ MAVLink (telemetry radio, 4G/LTE, or LoRa for control plane)
┌───────────────────────────▼───────────────────────────────────────┐
│  Flight Controller (Pixhawk/ArduPilot or PX4)                   │
│  - Executes mission, stabilizes flight, returns telemetry        │
│  - Companion computer (Raspberry Pi/Jetson) handles video + AI   │
└───────────────────────────┬───────────────────────────────────────┘
                            │ Video over RTSP/WebRTC, 4G/5G or analog FPV
┌───────────────────────────▼───────────────────────────────────────┐
│  Video Relay / Storage (cloud or on-prem)                        │
│  - Live stream to dispatch operators                             │
│  - Archived footage linked to incident record                    │
└─────────────────────────────────────────────────────────────────┘
```

**Key architectural decision:** Arduino alone is *not* recommended as the flight controller or mission brain (see Hardware Recommendations §6) — it lacks the compute, sensor fusion, and real-time scheduling needed for stable autonomous flight and live video. Arduino-class MCUs are well suited for auxiliary tasks (a gimbal controller, a sensor node, a ground rover's motor driver), while the actual navigation/autopilot role should go to a dedicated flight controller running ArduPilot or PX4, paired with a companion SBC for route planning, geofencing, and video.

---

## 2. Communication Design

### 2.1 SECURIKIN → Dispatch Gateway
The React/Node.js app already produces an incident record with coordinates. The cleanest integration point is a **server-to-server REST webhook** fired by the Node.js backend whenever an incident is confirmed/triaged for drone dispatch (not on every report — you don't want a drone launching for every submission).

```http
POST /api/v1/missions HTTP/1.1
Host: dispatch.securikin.internal
Content-Type: application/json
Authorization: Bearer <service-token>

{
  "incident_id": "INC-20260625-0091",
  "reported_at": "2026-06-25T10:14:32Z",
  "location": {
    "lat": -4.441931,
    "lon": 15.266293,
    "accuracy_m": 12
  },
  "severity": "high",
  "category": "armed_robbery",
  "preferred_station_id": null
}
```

The Gateway responds with a mission handle:

```json
{
  "mission_id": "MSN-7741",
  "status": "queued",
  "assigned_station_id": "PS-GOMBE-03",
  "eta_seconds": 184
}
```

### 2.2 Gateway → Ground Control Station
Use **MQTT** for this hop — it's lightweight, supports pub/sub for multiple drones/stations, and tolerates intermittent connectivity better than plain REST polling.

- Topic `securikin/missions/new` — Gateway publishes new mission requests.
- Topic `securikin/missions/{mission_id}/status` — GCS publishes mission state (queued → launched → enroute → on_scene → returning → landed).
- Topic `securikin/drones/{drone_id}/telemetry` — GCS republishes live telemetry for the dashboard (battery, position, heading).

```json
// securikin/missions/new
{
  "mission_id": "MSN-7741",
  "origin": { "lat": -4.3217, "lon": 15.3125, "name": "PS-GOMBE-03" },
  "destination": { "lat": -4.441931, "lon": 15.266293 },
  "max_altitude_m": 80,
  "priority": "high"
}
```

### 2.3 GCS → Flight Controller
**MAVLink** is the standard here (used by both ArduPilot and PX4). Transport options depend on range:
- **915/433 MHz telemetry radio (SiK radio)** — typical for sub-10 km line-of-sight control links, low latency, license-light in most regions.
- **4G/LTE (cellular modem on companion computer)** — better for urban Kinshasa where cell coverage is dense; tunnels MAVLink over a VPN/MAVLink-router to the GCS.
- **LoRa** — too low-bandwidth for full MAVLink telemetry streams; only suitable as a *backup* link for critical commands (RTL, kill) or for a ground rover with modest telemetry needs, not as the primary control channel for a drone mission.

Recommendation: 4G as primary command/telemetry link in Kinshasa (good coverage in urban zones), with a SiK radio or LoRa-based "failsafe channel" carrying only emergency commands (Return-to-Launch, Land Now) in case cellular drops.

### 2.4 Comm Stack Summary Table

| Hop | Mechanism | Why |
|---|---|---|
| SECURIKIN → Gateway | REST webhook | Simple, fits existing Node.js app, easy auth |
| Gateway → GCS | MQTT | Pub/sub, multi-drone, resilient to flaky links |
| GCS → Flight Controller | MAVLink over 4G (+ SiK/LoRa failsafe) | Industry standard, dual-link redundancy |
| Companion computer → Video relay | RTSP/WebRTC over 4G/5G | Low-latency live video |

---

## 3. Route Planning Strategy

### 3.1 What "fastest route" means for a drone vs. a car
Unlike Google-Maps-style road routing, a drone mostly flies point-to-point through 3D airspace, so "fastest" is closer to a **great-circle path adjusted for obstacles and restricted zones**, not a road network search. The practical algorithm is:

1. Build a geofence-aware cost grid (or polygon set) over the operational area covering the police station and the incident.
2. Mark no-fly zones (airports, government buildings, restricted airspace) as impassable polygons.
3. Mark known tall obstacles (towers, dense high-rise zones) as additional cost or no-fly polygons, derived from a static obstacle database plus live ADS-B/airspace feeds where available.
4. Run a path planner over this map: for short urban hops, **A\*** or **visibility-graph** planning between polygon vertices is fast and sufficient; for longer or more cluttered areas, **RRT\*** gives better any-time results.
5. Apply a minimum-safe-altitude constraint and a maximum-altitude ceiling (regulatory + airspace based).
6. Output a polyline of waypoints, then post-process to smooth turns within the drone's turn-rate limits.

For a ground autonomous vehicle (UGV) alternative, classic road-network routing (Dijkstra/A* over an OSM-derived graph, e.g. via OSRM or GraphHopper) is more appropriate since it must follow streets.

### 3.2 Obstacle avoidance and geofencing
- **Static geofencing**: pre-loaded no-fly polygons (uploaded to ArduPilot's fence system or PX4's geofence plugin) for airports, government/military sites, and known hazards.
- **Dynamic obstacle avoidance**: companion computer running depth-camera or LiDAR-based avoidance (e.g. ArduPilot's `AVOID_ENABLE` with a rangefinder, or PX4's obstacle avoidance via the `Obstacle Avoidance` flight task) to react to obstacles not in the static map — birds, cranes, unmapped construction.
- **Geofence enforcement**: configure a hard fence radius/altitude in the autopilot itself, so even a GCS bug or compromised link can't send the drone outside the approved operating volume — the autopilot will refuse or auto-RTL.

### 3.3 On "most secure route" — an important limitation
A genuinely **"most secure" route** (i.e., a path that avoids exposure to gunfire, hostile actors, ambush-prone areas, or generally minimizes risk to the airframe and any people on the ground) cannot be derived purely from GPS/geospatial data. Security/threat level isn't a property routing algorithms can compute from a map — it requires real-time situational/security intelligence, line-of-sight risk modeling against specific threats, or sensor data this system doesn't (and shouldn't) try to infer about people on the ground. Treating any algorithm's output as a "safe corridor" through an active threat would be a false sense of security and is unsafe to design around.

**Practical, implementable alternatives** that are appropriate substitutes:
- **No-fly zone avoidance** — keep clear of airports, military installations, government buildings.
- **Restricted airspace avoidance** — respect ANAC/aviation-authority airspace classes, TFRs, and altitude ceilings.
- **Obstacle-aware path planning** — avoid towers, buildings, and known hazards using the static + dynamic methods above.
- **Battery-aware routing** — ensure the planned round trip (station → incident → station, or station → incident → nearest safe landing) stays within a battery margin (e.g. plan to a 30% reserve), and abort/RTL automatically if margin drops below threshold mid-flight.
- **Altitude-based standoff** — flying at a safe altitude (e.g. 60–80 m AGL) for video capture is the practical proxy for "safety" in a populated-area incident response context — it keeps the airframe out of reach of most ground-level interference while still getting useful video, rather than trying to compute a "safe ground path."

### 3.4 Example route-planning pseudocode (Python)

```python
import heapq
from geopy.distance import geodesic

def haversine(a, b):
    return geodesic(a, b).meters

def a_star_route(graph, start, goal):
    """graph: dict[node] -> list[(neighbor, cost)]"""
    open_set = [(0, start, [start])]
    visited = set()
    while open_set:
        cost, node, path = heapq.heappop(open_set)
        if node == goal:
            return path, cost
        if node in visited:
            continue
        visited.add(node)
        for neighbor, edge_cost in graph[node]:
            if neighbor in visited:
                continue
            new_cost = cost + edge_cost
            heuristic = haversine(neighbor, goal)
            heapq.heappush(open_set, (new_cost + heuristic, neighbor, path + [neighbor]))
    return None, float("inf")

def build_visibility_graph(start, goal, no_fly_polygons, obstacle_polygons):
    """
    Build graph nodes from start, goal, and polygon vertices of
    no-fly/obstacle zones; connect nodes with edges that do not
    cross any restricted polygon.
    """
    nodes = [start, goal]
    for poly in no_fly_polygons + obstacle_polygons:
        nodes.extend(poly.vertices)

    graph = {n: [] for n in nodes}
    for i, n1 in enumerate(nodes):
        for n2 in nodes[i + 1:]:
            if not segment_crosses_any_polygon(n1, n2, no_fly_polygons):
                d = haversine(n1, n2)
                graph[n1].append((n2, d))
                graph[n2].append((n1, d))
    return graph
```

---

## 4. Drone Control Approach

### 4.1 Waypoint generation and transmission
Once the A*/visibility-graph route is computed, it's converted into a MAVLink mission (a sequence of `MAV_CMD_NAV_WAYPOINT` items) and uploaded to the autopilot. Altitude, acceptance radius, and a final `MAV_CMD_NAV_LAND` or loiter-and-film command are appended.

### 4.2 Integration with ArduPilot / PX4
Use **MAVSDK-Python** (PX4-first, but works with ArduPilot too) or **pymavlink/DroneKit-style** scripting for ArduPilot. MAVSDK is the more actively maintained, modern option.

```python
import asyncio
from mavsdk import System
from mavsdk.mission import MissionItem, MissionPlan

async def run_mission(route_waypoints, altitude_m=70):
    drone = System()
    await drone.connect(system_address="udp://:14540")

    print("Waiting for drone connection...")
    async for state in drone.core.connection_state():
        if state.is_connected:
            break

    mission_items = []
    for lat, lon in route_waypoints:
        mission_items.append(MissionItem(
            lat, lon, altitude_m,
            speed_m_s=8,
            is_fly_through=True,
            gimbal_pitch_deg=-90,   # camera looking straight down at scene
            gimbal_yaw_deg=float('nan'),
            camera_action=MissionItem.CameraAction.START_VIDEO,
            loiter_time_s=0,
            camera_photo_interval_s=0,
            acceptance_radius_m=5,
            yaw_deg=float('nan'),
            camera_photo_distance_m=0,
        ))

    mission_plan = MissionPlan(mission_items)
    await drone.mission.set_return_to_launch_after_mission(True)
    await drone.mission.upload_mission(mission_plan)

    print("Arming and starting mission...")
    await drone.action.arm()
    await drone.mission.start_mission()

    async for progress in drone.mission.mission_progress():
        print(f"Waypoint {progress.current}/{progress.total}")
        if progress.current == progress.total:
            break

    # Battery-aware safety check during flight
    async for battery in drone.telemetry.battery():
        if battery.remaining_percent < 0.30:
            print("Battery below reserve threshold — returning to launch")
            await drone.action.return_to_launch()
            break

asyncio.run(run_mission([(-4.40, 15.30), (-4.42, 15.28), (-4.4419, 15.2663)]))
```

For **ArduPilot-specific** deployments, the same logic can be written with `pymavlink`, sending `MISSION_ITEM_INT` messages directly, or via DroneKit (now community-maintained) if a higher-level Python API is preferred.

### 4.3 Role of the Arduino (if used at all)
If Arduino hardware is part of the design, scope it to a clearly bounded subsystem, not flight control:
- Gimbal/camera pointing controller
- Status LED / buzzer for ground crew
- A simple rover's motor driver (Arduino + motor shield) if the "drone" is actually a small ground UGV, controlled over serial commands from a companion SBC running the actual route logic

---

## 5. Video Acquisition

### 5.1 On-board capture
A companion computer (Raspberry Pi 4/5 or NVIDIA Jetson Nano/Orin Nano) connected to a gimbal-mounted camera handles encoding and streaming, decoupled from the flight controller so a video pipeline hiccup never affects flight stability.

### 5.2 Streaming approach
- **Live view to dispatch operators**: H.264/H.265 over **RTSP** (simple, well-supported by GStreamer/ffmpeg) or **WebRTC** if you need low-latency playback directly in the SECURIKIN React dashboard (WebRTC integrates far more naturally into a browser than RTSP).
- **Transport**: 4G/5G modem on the companion computer for urban Kinshasa coverage; analog FPV (5.8 GHz) only as a short-range backup for the pilot-in-command, not for the dispatch dashboard.
- **Storage**: simultaneously record to onboard storage (in case of link loss) and upload chunks/clips to cloud storage (S3-compatible) once connectivity allows, tagged with `mission_id`/`incident_id` so footage links back to the SECURIKIN incident record automatically.

```bash
# Example: GStreamer pipeline on companion computer pushing WebRTC-compatible stream
gst-launch-1.0 v4l2src device=/dev/video0 ! \
  video/x-raw,width=1280,height=720,framerate=30/1 ! \
  videoconvert ! x264enc tune=zerolatency bitrate=2000 speed-preset=ultrafast ! \
  rtph264pay config-interval=1 pt=96 ! \
  udpsink host=<relay_server_ip> port=5600
```

The relay server can then transcode/forward to WebRTC for the browser dashboard (e.g. via `mediamtx`/`rtsp-simple-server`, which natively supports RTSP-in, WebRTC-out).

---

## 6. Hardware Recommendations

| Component | Recommendation | Why |
|---|---|---|
| Flight controller | Pixhawk 6C / Cube Orange (ArduPilot or PX4) | Industry-standard, sensor fusion, geofencing, failsafes built in — **not Arduino**, which lacks real-time IMU fusion and certified flight stack |
| Companion computer | Raspberry Pi 4/5 or Jetson Orin Nano | Runs route planning client, video encoding, optional onboard obstacle-avoidance inference |
| Telemetry/control link | 4G/LTE modem (primary) + SiK radio or LoRa (failsafe-only) | Urban coverage + redundancy |
| Camera | Gimbal-stabilized 1080p/4K (e.g. Hawkeye/Siyi gimbal) | Stable footage during flight |
| GPS | RTK-capable GPS module if precision <1m matters for evidentiary footage framing | Improves waypoint accuracy near the incident |
| Optional Arduino role | Arduino Mega/Uno for gimbal control, status indicators, or UGV motor driver only | Keep flight-critical logic off Arduino |
| Frame | Commercial quad (e.g. DJI Matrice-class for payload/range, or custom ArduPilot-compatible frame) | Payload capacity for gimbal + companion computer + 4G modem |

---

## 7. Limitations and Safety Considerations

- **Regulatory compliance**: drone operation over an incident scene in Kinshasa requires authorization from the relevant civil aviation authority (ANAC-RDC) and coordination with police air-operations rules; this is a legal prerequisite, not an engineering detail.
- **No "most secure route" guarantee**: as discussed in §3.3, the system can avoid no-fly zones, obstacles, and low battery, but it cannot assess real-world threat exposure (e.g., armed suspects on the ground). Treat all routing as *airspace-safe*, not *threat-safe*.
- **Privacy**: live video over populated urban areas raises privacy considerations; footage handling, retention, and access should follow a clear policy, and the system should geofence away from clearly non-incident-relevant private property where feasible.
- **Connectivity dependency**: 4G-based control links can degrade in dense urban RF environments; the failsafe radio link and autopilot-level fence/RTL behavior are essential, not optional.
- **Battery/range**: typical small quadcopters have 20–30 minute flight times; round-trip range from the police station must be validated for each station's catchment area, with automatic abort if margins aren't met.
- **Human-in-the-loop**: fully autonomous beyond-visual-line-of-sight (BVLOS) flight over a city typically requires a remote pilot-in-command able to intervene; design the GCS to support manual override at every stage.

---

## 8. Future Improvements

- Multi-drone tasking and dynamic re-routing if a higher-priority incident is reported mid-flight.
- Integration with live airspace data feeds (ADS-B, UTM systems) for genuinely dynamic no-fly-zone updates rather than a static polygon database.
- On-device computer vision (e.g. person/vehicle detection) to auto-highlight relevant frames in footage for faster triage by SECURIKIN operators.
- Pre-positioned drone docking stations near high-incident-density zones to cut response time below what a single-station model can achieve.
- Encrypted, signed MAVLink command channel to harden against link spoofing, given the sensitivity of police-dispatch operations.
