import mongoose from 'mongoose';
import dotenv from 'dotenv';
import MedicalRecord from '../models/MedicalRecord.js';
import Patient from '../models/Patient.js';
import User from '../models/User.js';

dotenv.config();

const MONGODB_URI = process.env.MONGODB_URI || 'mongodb://localhost:27017/healthcare';

async function testRecordRetrieval() {
  try {
    console.log('Connecting to MongoDB...');
    await mongoose.connect(MONGODB_URI);
    console.log('Connected!\n');

    const recordId = '695e9ffccb2de0eb7adc97b6';
    console.log(`Fetching record: ${recordId}\n`);

    const record = await MedicalRecord.findById(recordId)
      .populate('patient', 'patientId firstName lastName dateOfBirth gender bloodType')
      .populate('createdBy', 'username fullName');

    if (!record) {
      console.log('Record not found!');
      process.exit(1);
    }

    console.log('=== RECORD DATA ===');
    console.log('Record ID:', record._id.toString());
    console.log('Record Type:', record.recordType);
    console.log('Visit Date:', record.visitDate);
    console.log('\n=== RISK ASSESSMENT ===');
    console.log('Has riskAssessment:', !!record.riskAssessment);
    console.log('riskAssessment type:', typeof record.riskAssessment);

    if (record.riskAssessment) {
      console.log('\nRisk Assessment Data:');
      console.log(JSON.stringify(record.riskAssessment, null, 2));

      if (typeof record.riskAssessment === 'object') {
        console.log('\n✓ Risk assessment is properly decrypted as object');
        console.log('Has diabetes property:', !!record.riskAssessment.diabetes);
        console.log('Has cardiovascular property:', !!record.riskAssessment.cardiovascular);

        if (record.riskAssessment.diabetes) {
          console.log('\nDiabetes Risk:');
          console.log('  Score:', record.riskAssessment.diabetes.score);
          console.log('  Category:', record.riskAssessment.diabetes.category);
          console.log('  Factors:', record.riskAssessment.diabetes.factors?.length || 0);
        }

        if (record.riskAssessment.cardiovascular) {
          console.log('\nCardiovascular Risk:');
          console.log('  Score:', record.riskAssessment.cardiovascular.score);
          console.log('  Category:', record.riskAssessment.cardiovascular.category);
          console.log('  Factors:', record.riskAssessment.cardiovascular.factors?.length || 0);
        }
      } else {
        console.log('\n✗ Risk assessment is NOT an object - decryption may have failed');
        console.log('Value:', record.riskAssessment);
      }
    } else {
      console.log('✗ No risk assessment data found');
    }

    console.log('\n=== FULL RECORD (JSON) ===');
    const recordObj = record.toObject();
    console.log(JSON.stringify(recordObj, null, 2));

    await mongoose.connection.close();
    console.log('\n✓ Test complete');
    process.exit(0);
  } catch (error) {
    console.error('Error:', error);
    await mongoose.connection.close();
    process.exit(1);
  }
}

testRecordRetrieval();
