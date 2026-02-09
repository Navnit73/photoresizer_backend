import express from 'express';
import { loginAdmin, createAdmin } from '../controllers/authController';

const router = express.Router();

// @route   POST /api/auth/login
router.post('/login', loginAdmin);

// @route   POST /api/auth/setup (for initial admin creation only)
router.post('/setup', createAdmin);

export default router;
