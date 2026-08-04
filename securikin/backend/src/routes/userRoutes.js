import express from 'express';
import { getUsers, createUser, updateUserStatus, deleteUser } from '../controllers/userController.js';

const router = express.Router();

router.get('/', getUsers);
router.post('/', createUser);
router.put('/:id/status', updateUserStatus);
router.delete('/:id', deleteUser);

export default router;
