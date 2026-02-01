import bcrypt from 'bcryptjs';
import { connectDatabase } from './src/config/database.js';
import Patient from './src/models/Patient.js';

async function testPassword() {
  await connectDatabase();

  const patient = await Patient.findOne({ patientId: 'PAT-000001' }).select('+portalPassword');

  console.log('Testing password for patient:', patient.patientId);
  console.log('Stored hash:', patient.portalPassword);

  const testPassword = 'Patient@123';

  // Test direct comparison
  const isValid = await bcrypt.compare(testPassword, patient.portalPassword);
  console.log('Direct bcrypt.compare result:', isValid);

  // Test if we can hash and verify a new password
  const newHash = await bcrypt.hash('Patient@123', 12);
  console.log('New hash:', newHash);
  const newTest = await bcrypt.compare('Patient@123', newHash);
  console.log('New hash test:', newTest);

  process.exit(0);
}

testPassword().catch(err => {
  console.error(err);
  process.exit(1);
});
