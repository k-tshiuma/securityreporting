import express from 'express';
import { getDrones, getStations } from '../controllers/droneController.js';

const router = express.Router();

router.get('/', getDrones);
router.get('/stations', getStations);

export default router;
