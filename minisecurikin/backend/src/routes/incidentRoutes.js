import express from 'express';
import { createIncident } from '../controllers/incidentController.js';

const router = express.Router();

router.post('/', createIncident);

export default router;

