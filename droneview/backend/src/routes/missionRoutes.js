import express from 'express';
import { getMissions, createMission, triggerRTL } from '../controllers/missionController.js';

const router = express.Router();

router.get('/', getMissions);
router.post('/', createMission);
router.post('/:id/rtl', triggerRTL);

export default router;
