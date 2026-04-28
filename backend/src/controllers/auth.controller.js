import axios from 'axios';
import FormData from 'form-data';
import jwt from 'jsonwebtoken';
import { readDb, addLog } from '../utils/localDb.js';

const LUXAND_API_URL = 'https://api.luxand.cloud';

export const faceLogin = async (req, res) => {
  try {
    if (!req.file) {
      return res.status(400).json({ success: false, message: 'No photo provided' });
    }

    const db = readDb();
    if (!db.adminSubjectId) {
      return res.status(400).json({ 
        success: false, 
        message: 'Admin face not registered yet. Please run the setup script.' 
      });
    }

    // Prepare form data for Luxand API
    const formData = new FormData();
    formData.append('photo', req.file.buffer, {
      filename: 'login_attempt.jpg',
      contentType: req.file.mimetype,
    });

    // Verify against registered admin subject
    const luxandUrl = `${LUXAND_API_URL}/photo/verify/${db.adminSubjectId}`;
    
    const response = await axios.post(luxandUrl, formData, {
      headers: {
        'token': process.env.LUXAND_API_KEY,
        ...formData.getHeaders()
      }
    });

    const data = response.data;

    // Luxand returns { status: "success", message: "Faces match", probability: 0.99 }
    // Or { status: "failure", message: "Faces do not match", probability: ... }
    // Sometimes APIs return 'success' for successful processing but indicate non-match in probability/message
    if (data.status === 'success' && data.message !== 'Faces do not match' && (!data.probability || data.probability > 0.8)) {
      // Generate JWT
      const token = jwt.sign(
        { id: db.adminSubjectId, role: 'admin' }, 
        process.env.JWT_SECRET, 
        { expiresIn: '24h' }
      );

      addLog({ event: 'Admin Login', status: 'Success' });

      return res.json({
        success: true,
        token,
        user: { name: 'Admin', id: db.adminSubjectId }
      });
    } else {
      addLog({ event: 'Admin Login', status: 'Failed Verification' });
      return res.status(401).json({ success: false, message: 'Face not recognized as admin' });
    }

  } catch (error) {
    console.error('Face Login Error:', error.response?.data || error.message);
    addLog({ event: 'Admin Login', status: 'Error' });
    const errorMessage = error.response?.data?.message || error.message || 'Authentication failed due to server error';
    return res.status(500).json({ success: false, message: errorMessage, details: error.response?.data });
  }
};

export const logout = (req, res) => {
  // Client side will remove token. We just return success.
  addLog({ event: 'Admin Logout', status: 'Success' });
  res.json({ success: true, message: 'Logged out successfully' });
};

export const getMe = (req, res) => {
  // User is injected by verifyToken middleware
  res.json({ success: true, user: req.user });
};
