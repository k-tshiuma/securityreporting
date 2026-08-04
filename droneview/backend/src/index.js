import express from 'express';
import cors from 'cors';
import dotenv from 'dotenv';
import incidentRoutes from './routes/incidentRoutes.js';
import droneRoutes from './routes/droneRoutes.js';
import missionRoutes from './routes/missionRoutes.js';
import { initDatabase } from './config/initDb.js';

dotenv.config();

const app = express();
const PORT = process.env.PORT || 5001;

// Enable CORS and JSON parsing middlewares
app.use(cors());
app.use(express.json());

// API endpoints
app.use('/api/incidents', incidentRoutes);
app.use('/api/drones', droneRoutes);
app.use('/api/missions', missionRoutes);

// Health telemetry endpoint
app.get('/health', (req, res) => {
  res.json({ status: 'OK', message: 'SecuriKin DroneView Backend is operational.' });
});

// Initialize database and start listening
await initDatabase();

app.listen(PORT, '0.0.0.0', () => {
  console.log(`SecuriKin DroneView Express Server is running on port ${PORT}`);
});


