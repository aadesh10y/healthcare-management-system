import mongoose from 'mongoose';
import dotenv from 'dotenv';
import Patient from '../models/Patient.js';

// Load environment variables
dotenv.config();

const MONGODB_URI = process.env.MONGODB_URI || 'mongodb://localhost:27017/healthcare';

async function fixCorruptedPatient() {
  try {
    console.log('🔧 Fixing corrupted patient...\n');

    // Connect to MongoDB
    await mongoose.connect(MONGODB_URI);
    console.log('✅ MongoDB connected successfully');
    console.log(`📦 Database: ${mongoose.connection.name}\n`);

    // Find the corrupted patient
    const patient = await Patient.findOne({ patientId: 'PAT-000048' });

    if (!patient) {
      console.log('❌ Patient PAT-000048 not found');
      process.exit(1);
    }

    console.log(`Found patient: ${patient.patientId}`);
    console.log('Resetting encrypted fields with test data...\n');

    // Update with fresh data (will be encrypted by pre-save hook)
    patient.firstName = 'Test';
    patient.lastName = 'Patient';
    patient.dateOfBirth = new Date('1990-01-01');
    patient.gender = 'Male';
    patient.bloodType = 'A+';
    patient.phone = '+977-9876543210';
    patient.email = 'test@example.com'; // You can change this to your real email
    patient.address = 'Test Address, Kathmandu, Nepal';
    patient.emergencyContactName = 'Emergency Contact';
    patient.emergencyContactPhone = '+977-9876543211';
    patient.emergencyContactRelation = 'Family';
    patient.allergies = JSON.stringify(['None']);
    patient.chronicConditions = JSON.stringify([]);
    patient.insuranceProvider = 'Test Insurance';
    patient.insurancePolicyNumber = 'TEST-12345';
    patient.isActive = true;

    // Clear portal credentials if they exist
    patient.portalEnabled = false;
    patient.portalUsername = undefined;
    patient.portalPassword = undefined;
    patient.mustChangePassword = false;

    await patient.save();

    console.log('✅ Patient fixed successfully!\n');
    console.log('═══════════════════════════════════════════');
    console.log('Patient Details:');
    console.log('═══════════════════════════════════════════');
    console.log(`Patient ID:    ${patient.patientId}`);
    console.log(`Name:          ${patient.firstName} ${patient.lastName}`);
    console.log(`Email:         ${patient.email}`);
    console.log(`Phone:         ${patient.phone}`);
    console.log(`Gender:        ${patient.gender}`);
    console.log(`Blood Type:    ${patient.bloodType}`);
    console.log('═══════════════════════════════════════════\n');
    console.log('✅ You can now view and edit this patient normally!');
    console.log('💡 To test the patient portal, update the email to your real email address.\n');

    await mongoose.connection.close();
    process.exit(0);
  } catch (error) {
    console.error('❌ Error:', error);
    await mongoose.connection.close();
    process.exit(1);
  }
}

fixCorruptedPatient();
