import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const dbPath = path.join(__dirname, '../../data/db.json');

// Ensure data dir exists
const dataDir = path.join(__dirname, '../../data');
if (!fs.existsSync(dataDir)) {
  fs.mkdirSync(dataDir, { recursive: true });
}

const defaultData = {
  admin: {
    email: null,
    passwordHash: null,
    role: 'admin',
    faceSubjectId: null,
    webauthnCredentials: [],
    currentWebAuthnChallenge: null
  },
  logs: []
};

// Initialize DB if not exists
if (!fs.existsSync(dbPath)) {
  fs.writeFileSync(dbPath, JSON.stringify(defaultData, null, 2));
}

export const readDb = () => {
  try {
    const data = fs.readFileSync(dbPath, 'utf8');
    const parsed = JSON.parse(data);
    // Migration: if old db structure exists
    if (parsed.adminSubjectId !== undefined && !parsed.admin) {
      parsed.admin = { ...defaultData.admin, faceSubjectId: parsed.adminSubjectId };
      delete parsed.adminSubjectId;
    }
    return parsed;
  } catch (error) {
    return defaultData;
  }
};

export const writeDb = (data) => {
  fs.writeFileSync(dbPath, JSON.stringify(data, null, 2));
};

export const updateAdmin = (adminData) => {
  const db = readDb();
  db.admin = { ...db.admin, ...adminData };
  writeDb(db);
};

export const addLog = (logEntry) => {
  const db = readDb();
  db.logs.unshift({ ...logEntry, timestamp: new Date().toISOString() });
  // Keep only last 100 logs
  if (db.logs.length > 100) db.logs.pop();
  writeDb(db);
};
