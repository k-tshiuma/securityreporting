import express from 'express';
import { getIncidents } from '../controllers/incidentController.js';

const router = express.Router();

router.get('/', getIncidents);

export default router;

