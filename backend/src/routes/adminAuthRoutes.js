import express from 'express';
import multer from 'multer';
import { loginStep1, loginStep2Face } from '../controllers/adminAuth.controller.js';

const router = express.Router();
const upload = multer({ storage: multer.memoryStorage() });

router.post('/login-step1', loginStep1);
router.post('/login-step2-face', upload.single('photo'), loginStep2Face);

export default router;
