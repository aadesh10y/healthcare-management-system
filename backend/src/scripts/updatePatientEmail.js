import mongoose from 'mongoose';
import dotenv from 'dotenv';
import Patient from '../models/Patient.js';
import { encrypt } from '../config/encryption.js';

dotenv.config();

const MONGODB_URI = process.env.MONGODB_URI || 'mongodb://localhost:27017/healthcare';

async function updatePatientEmail() {
  try {
    await mongoose.connect(MONGODB_URI);
    console.log('✅ Connected to MongoDB\n');

    // Get the patient
    const patient = await Patient.findOne({ patientId: 'PAT-000001' });

    if (!patient) {
      console.log('❌ Patient not found');
      process.exit(1);
    }

    // Update email directly in the database (already encrypted format)
    const newEmail = 'paudelsunil24@gmail.com';
    const encryptedEmail = encrypt(newEmail);

    await mongoose.connection.collection('patients').updateOne(
      { patientId: 'PAT-000001' },
      { $set: { email: encryptedEmail } }
    );

    console.log('✅ Email updated successfully!');
    console.log('Patient: PAT-000001');
    console.log('New Email: paudelsunil24@gmail.com\n');
    console.log('🎯 Now you can:');
    console.log('1. Refresh browser and view PAT-000001');
    console.log('2. Go to patient portal section');
    console.log('3. Click "Reset Password"');
    console.log('4. Check your email for credentials!\n');

    await mongoose.connection.close();
    process.exit(0);
  } catch (error) {
    console.error('❌ Error:', error);
    await mongoose.connection.close();
    process.exit(1);
  }
}

updatePatientEmail();
