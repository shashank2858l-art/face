import axios from 'axios';
import FormData from 'form-data';
import { readDb, updateAdmin, addLog } from '../utils/localDb.js';

const LUXAND_API_URL = 'https://api.luxand.cloud';

export const reRegisterFace = async (req, res) => {
  try {
    if (!req.file) {
      return res.status(400).json({ success: false, message: 'No photo provided' });
    }

    const db = readDb();
    const admin = db.admin;
    
    // 1. Delete old subject from Luxand if exists
    if (admin && admin.faceSubjectId) {
      try {
        await axios.delete(`${LUXAND_API_URL}/subject/${admin.faceSubjectId}`, {
          headers: { 'token': process.env.LUXAND_API_KEY }
        });
      } catch (e) {
        console.warn('Could not delete old subject, it may not exist.');
      }
    }

    // 2. Create new person and add face
    const formData = new FormData();
    formData.append('name', admin?.email || 'Admin');
    formData.append('photo', req.file.buffer, {
      filename: 'admin_register.jpg',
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
      addLog({ event: 'Admin Face Re-registered', status: 'Success' });
      return res.json({ success: true, message: 'Face updated successfully', subjectId: data.uuid });
    } else {
      throw new Error(data.message || 'Failed to register face');
    }

  } catch (error) {
    console.error('Re-register Error:', error.response?.data || error.message);
    addLog({ event: 'Admin Face Re-registered', status: 'Failed' });
    const errorMessage = error.response?.data?.message || error.message || 'Failed to update face';
    return res.status(500).json({ success: false, message: errorMessage, details: error.response?.data });
  }
};

export const getLogs = (req, res) => {
  const db = readDb();
  res.json({ success: true, logs: db.logs });
};
