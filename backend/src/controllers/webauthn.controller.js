import {
  generateRegistrationOptions,
  verifyRegistrationResponse,
  generateAuthenticationOptions,
  verifyAuthenticationResponse,
} from '@simplewebauthn/server';
import jwt from 'jsonwebtoken';
import { readDb, updateAdmin, addLog } from '../utils/localDb.js';

const rpName = 'Admin Dashboard';
const rpID = process.env.RP_ID || 'localhost';
const origin = process.env.ORIGIN || 'http://localhost:5173';

const verifyTempToken = async (req, res) => {
  const authHeader = req.headers.authorization;
  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    res.status(401).json({ success: false, message: 'Missing temp token' });
    return null;
  }
  const tempToken = authHeader.split(' ')[1];
  try {
    const decoded = jwt.verify(tempToken, process.env.TEMP_TOKEN_SECRET);
    if (decoded.step !== 1) return null;
    const db = readDb();
    return db.admin;
  } catch (err) {
    res.status(401).json({ success: false, message: 'Invalid or expired temp token' });
    return null;
  }
};

export const generateRegistration = async (req, res) => {
  const admin = await verifyTempToken(req, res);
  if (!admin || !admin.email) return;

  const userWebAuthnCredentials = admin.webauthnCredentials || [];

  const options = await generateRegistrationOptions({
    rpName,
    rpID,
    userID: 'admin',
    userName: admin.email,
    attestationType: 'none',
    excludeCredentials: userWebAuthnCredentials.map(cred => ({
      id: Buffer.from(cred.credentialID, 'base64'),
      type: 'public-key',
      transports: cred.transports,
    })),
    authenticatorSelection: {
      userVerification: 'required',
      residentKey: 'required'
    }
  });

  updateAdmin({ currentWebAuthnChallenge: options.challenge });

  res.json(options);
};

export const verifyRegistration = async (req, res) => {
  const admin = await verifyTempToken(req, res);
  if (!admin || !admin.email) return;

  const body = req.body;
  const expectedChallenge = admin.currentWebAuthnChallenge;

  try {
    const verification = await verifyRegistrationResponse({
      response: body,
      expectedChallenge,
      expectedOrigin: origin,
      expectedRPID: rpID,
    });

    const { verified, registrationInfo } = verification;

    if (verified && registrationInfo) {
      const { credentialPublicKey, credentialID, counter } = registrationInfo;

      const newCredential = {
        credentialID: Buffer.from(credentialID).toString('base64'),
        credentialPublicKey: Buffer.from(credentialPublicKey).toString('base64'),
        counter,
        transports: body.response.transports || []
      };

      const currentCreds = admin.webauthnCredentials || [];
      currentCreds.push(newCredential);
      
      updateAdmin({ webauthnCredentials: currentCreds, currentWebAuthnChallenge: null });

      return res.json({ success: true, message: 'Device registered successfully' });
    }
    return res.status(400).json({ success: false, message: 'Verification failed' });
  } catch (error) {
    console.error(error);
    return res.status(400).json({ success: false, message: error.message });
  }
};

export const generateAuthentication = async (req, res) => {
  const admin = await verifyTempToken(req, res);
  if (!admin || !admin.email) return;

  const userWebAuthnCredentials = admin.webauthnCredentials || [];

  const options = await generateAuthenticationOptions({
    rpID,
    allowCredentials: userWebAuthnCredentials.map(cred => ({
      id: Buffer.from(cred.credentialID, 'base64'),
      type: 'public-key',
      transports: cred.transports,
    })),
    userVerification: 'required',
  });

  updateAdmin({ currentWebAuthnChallenge: options.challenge });

  res.json(options);
};

export const verifyAuthentication = async (req, res) => {
  const admin = await verifyTempToken(req, res);
  if (!admin || !admin.email) return;

  const body = req.body;
  const expectedChallenge = admin.currentWebAuthnChallenge;
  const userWebAuthnCredentials = admin.webauthnCredentials || [];

  const credential = userWebAuthnCredentials.find(
    cred => cred.credentialID === body.id
  );

  if (!credential) {
    return res.status(400).json({ success: false, message: 'Device not registered' });
  }

  try {
    const verification = await verifyAuthenticationResponse({
      response: body,
      expectedChallenge,
      expectedOrigin: origin,
      expectedRPID: rpID,
      authenticator: {
        credentialPublicKey: Buffer.from(credential.credentialPublicKey, 'base64'),
        credentialID: Buffer.from(credential.credentialID, 'base64'),
        counter: credential.counter,
        transports: credential.transports
      }
    });

    const { verified, authenticationInfo } = verification;

    if (verified) {
      // Update counter
      credential.counter = authenticationInfo.newCounter;
      updateAdmin({ webauthnCredentials: userWebAuthnCredentials, currentWebAuthnChallenge: null });

      // Issue final JWT
      const token = jwt.sign(
        { id: 'admin', role: admin.role }, 
        process.env.JWT_SECRET, 
        { expiresIn: '24h' }
      );

      addLog({
        ip: req.ip,
        methodUsed: 'fingerprint',
        success: true
      });

      return res.json({
        success: true,
        token,
        user: { email: admin.email, role: admin.role }
      });
    }

    addLog({
      ip: req.ip,
      methodUsed: 'fingerprint',
      success: false
    });
    return res.status(400).json({ success: false, message: 'Authentication verification failed' });
  } catch (error) {
    console.error(error);
    addLog({
      ip: req.ip,
      methodUsed: 'fingerprint',
      success: false
    });
    return res.status(400).json({ success: false, message: error.message });
  }
};
