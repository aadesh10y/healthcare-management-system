import mongoose from 'mongoose';
import bcrypt from 'bcryptjs';
import { connectDatabase } from '../config/database.js';
import Patient from '../models/Patient.js';

async function enablePatientPortal() {
  try {
    console.log('🌱 Enabling patient portal access...\n');

    await connectDatabase();

    // Get first 5 patients
    const patients = await Patient.find({}).limit(5);

    if (patients.length === 0) {
      console.log('❌ No patients found. Please run seed script first.');
      process.exit(1);
    }

    console.log(`Found ${patients.length} patients. Enabling portal access...\n`);

    const updatedPatients = [];

    for (let i = 0; i < patients.length; i++) {
      const patient = patients[i];

      // Create portal username from patient ID
      const portalUsername = `patient${i + 1}`;
      const portalPassword = `Patient@123`;

      // Update patient with portal credentials
      // Note: Do NOT hash the password here - the Patient model's pre-save hook will hash it
      patient.portalEnabled = true;
      patient.portalUsername = portalUsername;
      patient.portalPassword = portalPassword;  // Set plain password - will be hashed by pre-save hook

      await patient.save();

      updatedPatients.push({
        patientId: patient.patientId,
        username: portalUsername,
        password: portalPassword,
      });

      console.log(`✅ Enabled portal for Patient ID: ${patient.patientId}`);
    }

    console.log('\n' + '='.repeat(60));
    console.log('✅ Patient portal access enabled successfully!');
    console.log('='.repeat(60));
    console.log('\n🔐 Patient Portal Credentials:\n');

    updatedPatients.forEach((p, index) => {
      console.log(`Patient ${index + 1}:`);
      console.log(`   Patient ID: ${p.patientId}`);
      console.log(`   Username:   ${p.username}`);
      console.log(`   Password:   ${p.password}`);
      console.log('');
    });

    console.log('📍 Portal URL: http://localhost:3001/patient-portal/login');
    console.log('');

    process.exit(0);

  } catch (error) {
    console.error('❌ Error:', error);
    process.exit(1);
  }
}

enablePatientPortal();
