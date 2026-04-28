import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import FormData from 'form-data';
import axios from 'axios';
import { readDb, addLog, updateAdmin } from '../utils/localDb.js';

const LUXAND_API_URL = 'https://api.luxand.cloud';

export const loginStep1 = async (req, res) => {
  try {
    const { email, password } = req.body;
    const db = readDb();
    const admin = db.admin;

    if (!admin || admin.email !== email) {
      return res.status(401).json({ success: false, message: 'Invalid credentials' });
    }

    const isMatch = await bcrypt.compare(password, admin.passwordHash);
    if (!isMatch) {
      return res.status(401).json({ success: false, message: 'Invalid credentials' });
    }

    // Generate temporary token valid for 5 minutes
    const tempToken = jwt.sign(
      { id: 'admin', step: 1 },
      process.env.TEMP_TOKEN_SECRET,
      { expiresIn: '5m' }
    );

    res.json({
      success: true,
      tempToken,
      message: 'Step 1 complete. Proceed to biometric verification.',
      faceRegistered: !!admin.faceSubjectId,
      hasWebAuthn: admin.webauthnCredentials && admin.webauthnCredentials.length > 0
    });

  } catch (error) {
    console.error('Login Step 1 Error:', error);
    res.status(500).json({ success: false, message: 'Server error' });
  }
};

export const loginStep2Face = async (req, res) => {
  try {
    // 1. Verify temp token
    const authHeader = req.headers.authorization;
    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      return res.status(401).json({ success: false, message: 'Missing temp token' });
    }

    const tempToken = authHeader.split(' ')[1];
    let decoded;
    try {
      decoded = jwt.verify(tempToken, process.env.TEMP_TOKEN_SECRET);
    } catch (err) {
      return res.status(401).json({ success: false, message: 'Invalid or expired temp token' });
    }

    if (decoded.step !== 1) {
      return res.status(401).json({ success: false, message: 'Invalid token step' });
    }

    const db = readDb();
    const admin = db.admin;

    if (!req.file) {
      return res.status(400).json({ success: false, message: 'No photo provided' });
    }

    const formData = new FormData();
    const visitorId = req.body.visitorId || 'unknown';

    // 2. Setup or Verify with Luxand
    if (!admin.faceSubjectId) {
      // First time face registration
      formData.append('name', admin.email);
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

      if (response.data.status === 'success') {
        updateAdmin({ faceSubjectId: response.data.uuid });
        
        // Generate final JWT
        const token = jwt.sign(
          { id: 'admin', role: admin.role }, 
          process.env.JWT_SECRET, 
          { expiresIn: '24h' }
        );

        addLog({
          ip: req.ip,
          methodUsed: 'face',
          success: true
        });

        return res.json({
          success: true,
          token,
          user: { email: admin.email, role: admin.role }
        });
      } else {
        return res.status(400).json({ success: false, message: 'Failed to register face' });
      }
    } else {
      // Normal face verification
      formData.append('photo', req.file.buffer, {
        filename: 'login_attempt.jpg',
        contentType: req.file.mimetype,
      });

      const luxandUrl = `${LUXAND_API_URL}/photo/verify/${admin.faceSubjectId}`;
      
      const response = await axios.post(luxandUrl, formData, {
        headers: {
          'token': process.env.LUXAND_API_KEY,
          ...formData.getHeaders()
        }
      });

      const data = response.data;

      if (data.status === 'success' && data.message !== 'Faces do not match' && (!data.probability || data.probability > 0.8)) {
        const token = jwt.sign(
          { id: 'admin', role: admin.role }, 
          process.env.JWT_SECRET, 
          { expiresIn: '24h' }
        );

        addLog({
          ip: req.ip,
          methodUsed: 'face',
          success: true
        });

        return res.json({
          success: true,
          token,
          user: { email: admin.email, role: admin.role }
        });
      } else {
        addLog({
          ip: req.ip,
          methodUsed: 'face',
          success: false
        });
        return res.status(401).json({ success: false, message: 'Face verification failed' });
      }
    }
  } catch (error) {
    console.error('Face Verification Error:', error.response?.data || error.message);
    return res.status(500).json({ success: false, message: 'Server error during face verification' });
  }
};
