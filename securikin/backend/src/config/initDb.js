import pool from './db.js';

export async function initDatabase() {
  try {
    // 1. Create stations table
    await pool.query(`
      CREATE TABLE IF NOT EXISTS stations (
        id VARCHAR(50) PRIMARY KEY,
        name VARCHAR(100) NOT NULL,
        latitude DECIMAL(10, 8) NOT NULL,
        longitude DECIMAL(11, 8) NOT NULL
      )
    `);
    console.log('Database verification: "stations" table is ready.');

    // 2. Create drones table
    await pool.query(`
      CREATE TABLE IF NOT EXISTS drones (
        id VARCHAR(50) PRIMARY KEY,
        name VARCHAR(100) NOT NULL,
        status VARCHAR(50) NOT NULL DEFAULT 'IDLE',
        battery INT NOT NULL DEFAULT 100,
        latitude DECIMAL(10, 8) NOT NULL,
        longitude DECIMAL(11, 8) NOT NULL,
        altitude DECIMAL(5, 2) NOT NULL DEFAULT 0.0,
        speed DECIMAL(5, 2) NOT NULL DEFAULT 0.0
      )
    `);
    console.log('Database verification: "drones" table is ready.');

    // 3. Create missions table
    await pool.query(`
      CREATE TABLE IF NOT EXISTS missions (
        id VARCHAR(50) PRIMARY KEY,
        incident_id VARCHAR(50) NOT NULL,
        drone_id VARCHAR(50) NOT NULL,
        station_id VARCHAR(50) NOT NULL,
        status VARCHAR(50) NOT NULL DEFAULT 'QUEUED',
        start_time TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
        end_time TIMESTAMP NULL,
        route_waypoints TEXT NOT NULL,
        current_waypoint_index INT NOT NULL DEFAULT 0,
        is_returning TINYINT NOT NULL DEFAULT 0,
        FOREIGN KEY (incident_id) REFERENCES incidents(id) ON DELETE CASCADE,
        FOREIGN KEY (drone_id) REFERENCES drones(id) ON DELETE CASCADE
      )
    `);
    console.log('Database verification: "missions" table is ready.');

    // Seed stations if empty
    const [stationRows] = await pool.query('SELECT COUNT(*) as count FROM stations');
    if (stationRows[0].count === 0) {
      console.log('Seeding initial police station launchpad data...');
      const stations = [
        ['PS-GOMBE-03', 'Gombe Precinct 3 Launchpad', -4.3127, 15.3150],
        ['PS-LINGWALA-01', 'Lingwala Precinct 1 Launchpad', -4.3260, 15.2990],
        ['PS-LIMETE-02', 'Limete Precinct 2 Launchpad', -4.3460, 15.3180]
      ];
      for (const station of stations) {
        await pool.query(
          'INSERT INTO stations (id, name, latitude, longitude) VALUES (?, ?, ?, ?)',
          station
        );
      }
    }

    // Seed drones if empty
    const [droneRows] = await pool.query('SELECT COUNT(*) as count FROM drones');
    if (droneRows[0].count === 0) {
      console.log('Seeding initial drone fleet inventory...');
      const drones = [
        ['DRN-01', 'Kinshasa Alpha (Heavy Quad)', 'IDLE', 100, -4.3127, 15.3150, 0.0, 0.0],
        ['DRN-02', 'Kinshasa Beta (Interceptor)', 'IDLE', 100, -4.3260, 15.2990, 0.0, 0.0],
        ['DRN-03', 'Kinshasa Gamma (Surveillance)', 'IDLE', 100, -4.3460, 15.3180, 0.0, 0.0]
      ];
      for (const drone of drones) {
        await pool.query(
          'INSERT INTO drones (id, name, status, battery, latitude, longitude, altitude, speed) VALUES (?, ?, ?, ?, ?, ?, ?, ?)',
          drone
        );
      }
    }

    console.log('Database bootstrapping for drone module completed successfully.');
  } catch (error) {
    console.error('Error during database initialization for drone module:', error);
  }
}
