import express from 'express';
import multer from 'multer';
import { faceLogin, logout, getMe } from '../controllers/auth.controller.js';
import { verifyToken } from '../middleware/auth.middleware.js';

const router = express.Router();
const upload = multer({ storage: multer.memoryStorage() });

router.post('/face-login', upload.single('photo'), faceLogin);
router.post('/logout', logout);
router.get('/me', verifyToken, getMe);

export default router;
