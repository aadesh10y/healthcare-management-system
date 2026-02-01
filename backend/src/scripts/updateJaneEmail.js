import mongoose from 'mongoose';
import dotenv from 'dotenv';
import Patient from '../models/Patient.js';

dotenv.config();

const MONGODB_URI = process.env.MONGODB_URI || 'mongodb://localhost:27017/healthcare';

async function updateEmail() {
  try {
    await mongoose.connect(MONGODB_URI);
    console.log('✅ Connected to MongoDB\n');

    const patient = await Patient.findOne({ patientId: 'PAT-000002' });

    if (!patient) {
      console.log('❌ Patient not found');
      process.exit(1);
    }

    // Update email - will be encrypted by pre-save hook
    patient.email = 'aadeshworld4@gmail.com';
    await patient.save();

    console.log('✅ Email updated successfully!');
    console.log('Patient: PAT-000002 (Jane Smith)');
    console.log('New Email: aadeshworld4@gmail.com\n');
    console.log('🎯 Now you can:');
    console.log('1. Refresh the browser');
    console.log('2. Scroll to Patient Portal Access section');
    console.log('3. Click "Enable Portal"');
    console.log('4. Check aadeshworld4@gmail.com for credentials!');

    await mongoose.connection.close();
    process.exit(0);
  } catch (error) {
    console.error('❌ Error:', error);
    await mongoose.connection.close();
    process.exit(1);
  }
}

updateEmail();
