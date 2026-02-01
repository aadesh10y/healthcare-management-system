import mongoose from 'mongoose';
import dotenv from 'dotenv';
import Patient from '../models/Patient.js';

dotenv.config();

const MONGODB_URI = process.env.MONGODB_URI || 'mongodb://localhost:27017/healthcare';

async function fixCorruptedPatients() {
  try {
    await mongoose.connect(MONGODB_URI);
    console.log('✅ Connected to MongoDB\n');

    // Delete and recreate PAT-000002
    await Patient.deleteOne({ patientId: 'PAT-000002' });
    const patient2 = new Patient({
      patientId: 'PAT-000002',
      firstName: 'Jane',
      lastName: 'Smith',
      dateOfBirth: new Date('1988-05-15'),
      gender: 'Female',
      bloodType: 'B-',
      phone: '+977-9801234567',
      email: 'paudelsunil24@gmail.com',
      address: 'Lalitpur, Nepal',
      emergencyContactName: 'Emergency Contact',
      emergencyContactPhone: '+977-9801234568',
      emergencyContactRelation: 'Family',
      allergies: JSON.stringify([]),
      chronicConditions: JSON.stringify([]),
      insuranceProvider: 'Health Insurance',
      insurancePolicyNumber: 'HI-67890',
      isActive: true,
      portalEnabled: false,
    });
    await patient2.save();
    console.log('✅ PAT-000002 recreated');

    // Delete and recreate PAT-000048
    await Patient.deleteOne({ patientId: 'PAT-000048' });
    const patient48 = new Patient({
      patientId: 'PAT-000048',
      firstName: 'Test',
      lastName: 'Patient',
      dateOfBirth: new Date('1990-01-01'),
      gender: 'Male',
      bloodType: 'A+',
      phone: '+977-9876543210',
      email: 'test@example.com',
      address: 'Kathmandu, Nepal',
      emergencyContactName: 'Emergency Contact',
      emergencyContactPhone: '+977-9876543211',
      emergencyContactRelation: 'Family',
      allergies: JSON.stringify([]),
      chronicConditions: JSON.stringify([]),
      insuranceProvider: 'Test Insurance',
      insurancePolicyNumber: 'TEST-12345',
      isActive: true,
      portalEnabled: false,
    });
    await patient48.save();
    console.log('✅ PAT-000048 recreated\n');

    console.log('═══════════════════════════════════════════');
    console.log('✅ ALL CORRUPTED PATIENTS FIXED!');
    console.log('═══════════════════════════════════════════');
    console.log('PAT-000002: Jane Smith (paudelsunil24@gmail.com)');
    console.log('PAT-000048: Test Patient (test@example.com)\n');
    console.log('🎯 Now you can:');
    console.log('1. Refresh browser');
    console.log('2. View and EDIT patients normally');
    console.log('3. Enable patient portal on PAT-000002');
    console.log('4. Reset password and check your email!\n');

    await mongoose.connection.close();
    process.exit(0);
  } catch (error) {
    console.error('❌ Error:', error);
    await mongoose.connection.close();
    process.exit(1);
  }
}

fixCorruptedPatients();
