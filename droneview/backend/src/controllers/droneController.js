import pool from '../config/db.js';

export const getDrones = async (req, res) => {
  try {
    const [rows] = await pool.query('SELECT * FROM drones');
    res.json(rows.map(row => ({
      id: row.id,
      name: row.name,
      status: row.status,
      battery: parseInt(row.battery),
      latitude: parseFloat(row.latitude),
      longitude: parseFloat(row.longitude),
      altitude: parseFloat(row.altitude),
      speed: parseFloat(row.speed)
    })));
  } catch (error) {
    console.error('Error fetching drones:', error);
    res.status(500).json({ error: error.message });
  }
};

export const getStations = async (req, res) => {
  try {
    const [rows] = await pool.query('SELECT * FROM stations');
    res.json(rows.map(row => ({
      id: row.id,
      name: row.name,
      latitude: parseFloat(row.latitude),
      longitude: parseFloat(row.longitude)
    })));
  } catch (error) {
    console.error('Error fetching stations:', error);
    res.status(500).json({ error: error.message });
  }
};
