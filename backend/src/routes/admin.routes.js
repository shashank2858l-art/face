import express from 'express';
import multer from 'multer';
import { reRegisterFace, getLogs } from '../controllers/admin.controller.js';
import { verifyToken } from '../middleware/auth.middleware.js';

const router = express.Router();
const upload = multer({ storage: multer.memoryStorage() });

router.post('/re-register', verifyToken, upload.single('photo'), reRegisterFace);
router.get('/logs', verifyToken, getLogs);

export default router;
