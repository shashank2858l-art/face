import express from 'express';
import {
  generateRegistration,
  verifyRegistration,
  generateAuthentication,
  verifyAuthentication
} from '../controllers/webauthn.controller.js';

const router = express.Router();

router.post('/register/start', generateRegistration);
router.post('/register/finish', verifyRegistration);
router.post('/login/start', generateAuthentication);
router.post('/login/finish', verifyAuthentication);

export default router;
