import express from 'express';
import cors from 'cors';
import dotenv from 'dotenv';
import userRoutes from './routes/userRoutes.js';
import incidentRoutes from './routes/incidentRoutes.js';
import { initDatabase } from './config/initDb.js';

dotenv.config();

const app = express();
const PORT = process.env.PORT || 5000;

// Enable CORS and JSON parsing middlewares
app.use(cors());
app.use(express.json());

// API endpoints
app.use('/api/users', userRoutes);
app.use('/api/incidents', incidentRoutes);

// Health telemetry endpoint
app.get('/health', (req, res) => {
  res.json({ status: 'OK', message: 'SecuriKin Admin Backend is operational.' });
});

// Database reset endpoint
import pool from './config/db.js';
app.post('/api/reset', async (req, res) => {
  try {
    await pool.query('DELETE FROM missions');
    await pool.query('DELETE FROM incidents');
    await pool.query('DELETE FROM users');
    // Reset drones status and battery
    await pool.query('UPDATE drones SET status = "IDLE", battery = 100, altitude = 0.0, speed = 0.0');
    // Reset drone default coordinates back to their respective stations
    await pool.query('UPDATE drones SET latitude = -4.3127, longitude = 15.3150 WHERE id = "DRN-01"');
    await pool.query('UPDATE drones SET latitude = -4.3260, longitude = 15.2990 WHERE id = "DRN-02"');
    await pool.query('UPDATE drones SET latitude = -4.3460, longitude = 15.3180 WHERE id = "DRN-03"');
    
    res.json({ status: 'OK', message: 'Database reset successfully.' });
  } catch (error) {
    console.error('Error resetting database:', error);
    res.status(500).json({ error: error.message });
  }
});

// Initialize database and start listening
await initDatabase();

app.listen(PORT, '0.0.0.0', () => {
  console.log(`SecuriKin Admin Express Server is running on port ${PORT}`);
});


