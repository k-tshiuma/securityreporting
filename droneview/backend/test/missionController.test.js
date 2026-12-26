// Runs the flight simulation against an in-memory stand-in for the database.
import { test, mock } from 'node:test';
import assert from 'node:assert/strict';

const db = { missions: [], drones: [], incidents: [] };
const active = m => !['DOCKED', 'CANCELLED'].includes(m.status);
const find = (table, id) => db[table].find(row => row.id === id);

// Answers exactly the queries tickSimulation makes; anything else fails the test
async function query(sql, params = []) {
  const q = sql.replace(/\s+/g, ' ').trim();
  if (q.startsWith('SELECT * FROM missions WHERE status NOT IN')) return [db.missions.filter(active).map(m => ({ ...m }))];
  if (q.startsWith('SELECT * FROM drones WHERE id')) return [[{ ...find('drones', params[0]) }]];
  if (q.startsWith('UPDATE drones SET status = ?, battery')) {
    const [status, battery, latitude, longitude, altitude, speed, id] = params;
    Object.assign(find('drones', id), { status, battery, latitude, longitude, altitude, speed });
    return [{}];
  }
  if (q.startsWith('UPDATE missions SET status = ?')) {
    const [status, current_waypoint_index, is_returning, id] = params;
    Object.assign(find('missions', id), { status, current_waypoint_index, is_returning });
    return [{}];
  }
  if (q.startsWith('UPDATE missions SET end_time')) return [{}];
  if (q.startsWith('UPDATE incidents SET status = ')) {
    const [, next, current] = q.match(/SET status = '([^']+)' WHERE id = \? AND status = '([^']+)'/);
    const incident = find('incidents', params[0]);
    const otherActive = db.missions.some(m => m.incident_id === params[1] && m.id !== params[2] && active(m));
    if (incident.status === current && !(q.includes('NOT EXISTS') && otherActive)) incident.status = next;
    return [{}];
  }
  throw new Error(`Unexpected query: ${q}`);
}

mock.timers.enable({ apis: ['setInterval'] }); // the module starts its own loop on import
mock.module('../src/config/db.js', { defaultExport: { query } });
const { tickSimulation } = await import('../src/controllers/missionController.js');

const START = { lat: -4.326, lon: 15.299 };
const north = metres => ({ lat: START.lat + metres / 111000, lon: START.lon });

function launch(metres, { battery = 100 } = {}) {
  db.incidents = [{ id: 'INC', status: 'Units Responding' }];
  db.drones = [];
  db.missions = [];
  addMission('1', metres, battery);
}

function addMission(n, metres, battery = 100) {
  db.drones.push({ id: `D${n}`, status: 'LAUNCHING', battery, latitude: START.lat, longitude: START.lon, altitude: 0, speed: 0 });
  db.missions.push({
    id: `M${n}`, incident_id: 'INC', drone_id: `D${n}`, status: 'QUEUED', is_returning: 0, current_waypoint_index: 0,
    route_waypoints: JSON.stringify([START, north(metres)])
  });
}

async function fly(until, maxTicks = 5000) {
  const visited = new Set();
  let minBattery = 100;
  for (let i = 0; i < maxTicks && !until(); i++) {
    await tickSimulation();
    visited.add(db.missions[0].status);
    if (db.missions[0].status !== 'DOCKED') minBattery = Math.min(minBattery, db.drones[0].battery);
  }
  assert.ok(until(), 'simulation did not reach the expected state');
  return { visited, minBattery };
}
const docked = () => db.missions.every(m => m.status === 'DOCKED');

test('a drone reaches the farthest commune point and returns with battery left', async () => {
  launch(15700);
  const { visited, minBattery } = await fly(docked);
  assert.ok(visited.has('ON_SCENE'));
  assert.ok(minBattery > 0, `battery fell to ${minBattery}%`);
  assert.equal(db.incidents[0].status, 'Resolved');
});

test('the incident is on-site while the drone is there, then resolved on docking', async () => {
  launch(500);
  await fly(() => db.missions[0].status === 'ON_SCENE');
  assert.equal(db.incidents[0].status, 'On-Site Assistance');
  await fly(docked);
  assert.equal(db.incidents[0].status, 'Resolved');
});

test('an incident the drone never reached goes back to Awaiting Dispatch', async () => {
  launch(5000, { battery: 32 }); // low-battery failsafe turns it back
  const { visited } = await fly(docked);
  assert.ok(!visited.has('ON_SCENE'));
  assert.equal(db.incidents[0].status, 'Awaiting Dispatch');
});

test('an early return does not reopen an incident another drone is still flying to', async () => {
  launch(5000, { battery: 32 });
  addMission('2', 5000);
  await fly(() => db.missions[0].status === 'DOCKED');
  assert.equal(db.incidents[0].status, 'Units Responding');
  await fly(docked);
  assert.equal(db.incidents[0].status, 'Resolved');
});
