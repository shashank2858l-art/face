import bcrypt from 'bcryptjs';
import dotenv from 'dotenv';
import { fileURLToPath } from 'url';
import path from 'path';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
dotenv.config({ path: path.join(__dirname, '../../.env') });

import { readDb, updateAdmin } from './localDb.js';

const seedAdmin = async () => {
  try {
    const db = readDb();
    
    // Check if admin is already seeded
    if (db.admin && db.admin.email) {
      console.log('Admin already seeded. Email:', db.admin.email);
      process.exit(0);
    }

    const email = 'admin@admin.com';
    const password = 'password123';
    
    const salt = await bcrypt.genSalt(10);
    const passwordHash = await bcrypt.hash(password, salt);

    updateAdmin({
      email,
      passwordHash,
      role: 'admin'
    });

    console.log('Admin created successfully in localDb.json!');
    console.log(`Email: ${email}`);
    console.log(`Password: ${password}`);
    console.log('You can now log in and set up biometrics.');
    process.exit(0);
  } catch (error) {
    console.error('Error seeding admin:', error);
    process.exit(1);
  }
};

seedAdmin();
