import { decrypt } from './src/config/encryption.js';
import { connectDatabase } from './src/config/database.js';
import Patient from './src/models/Patient.js';

async function checkUsername() {
  await connectDatabase();

  const patient = await Patient.findOne({ patientId: 'PAT-000001' }).select('+portalPassword');

  console.log('Patient ID:', patient.patientId);
  console.log('Portal Enabled:', patient.portalEnabled);
  console.log('Portal Username (decrypted):', patient.portalUsername);
  console.log('Portal Password exists:', !!patient.portalPassword);
  console.log('Portal Password (hashed):', patient.portalPassword ? patient.portalPassword.substring(0, 20) + '...' : 'N/A');

  process.exit(0);
}

checkUsername().catch(err => {
  console.error(err);
  process.exit(1);
});
