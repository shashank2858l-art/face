import express from 'express';
import multer from 'multer';
import axios from 'axios';
import FormData from 'form-data';
import { readDb, updateAdmin, addLog } from '../utils/localDb.js';

const router = express.Router();
const upload = multer({ storage: multer.memoryStorage() });
const LUXAND_API_URL = 'https://api.luxand.cloud';

router.post('/register-first-admin', upload.single('photo'), async (req, res) => {
  try {
    const db = readDb();
    if (db.admin && db.admin.faceSubjectId) {
      return res.status(403).json({ success: false, message: 'Admin face already registered. Use login instead.' });
    }

    if (!req.file) {
      return res.status(400).json({ success: false, message: 'No photo provided' });
    }

    const formData = new FormData();
    formData.append('name', db.admin?.email || 'Admin');
    formData.append('photo', req.file.buffer, {
      filename: 'initial_admin.jpg',
      contentType: req.file.mimetype,
    });

    const response = await axios.post(`${LUXAND_API_URL}/subject/v2`, formData, {
      headers: {
        'token': process.env.LUXAND_API_KEY,
        ...formData.getHeaders()
      }
    });

    const data = response.data;

    if (data.status === 'success') {
      updateAdmin({ faceSubjectId: data.uuid });
      addLog({ event: 'System Setup', status: 'First Admin Face Registered' });
      return res.json({ success: true, message: 'Initial Admin face registered successfully!', subjectId: data.uuid });
    } else {
      throw new Error(data.message || 'Failed to register face with Luxand');
    }

  } catch (error) {
    console.error('Setup Error:', error.response?.data || error.message);
    const errorMessage = error.response?.data?.message || error.message || 'Failed to complete initial setup.';
    return res.status(500).json({ success: false, message: errorMessage, details: error.response?.data });
  }
});

export const setupRoutes = router;
