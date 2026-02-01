import mongoose from 'mongoose';
import dotenv from 'dotenv';
import Patient from '../models/Patient.js';
import MedicalRecord from '../models/MedicalRecord.js';
import {
  calculateRiskAssessment,
  screenMentalHealth,
} from '../services/aiService.js';

dotenv.config();

const MONGODB_URI = process.env.MONGODB_URI || 'mongodb://localhost:27017/healthcare';
const TARGET_PATIENT_ID = process.argv[2] || 'PAT-000050';

const vitalSigns = {
  bloodPressureSystolic: 152,
  bloodPressureDiastolic: 96,
  pulse: 92,
  temperature: 98.4,
  weight: 88,
  height: 168,
  bmi: 31.2,
  oxygenSaturation: 95,
};

const labResults = {
  creatinine: 1.9,
  bun: 28,
  acr: 120,
  potassium: 5.1,
  hemoglobin: 11.3,
  fastingGlucose: 132,
  hba1c: 6.9,
  ldl: 160,
  hdl: 38,
  triglycerides: 210,
};

const visitData = {
  chiefComplaint: 'Persistent low mood, insomnia, and anxiety',
  symptoms: [
    'sad',
    'depressed',
    'anxious',
    'fatigue',
    'insomnia',
    'poor concentration',
    'appetite loss',
  ],
};

const responses = {
  phq: { q1: 2, q2: 3, q3: 2, q4: 2, q5: 1, q6: 2, q7: 1, q8: 2, q9: 1 },
  gad: { q1: 2, q2: 2, q3: 2, q4: 1, q5: 2, q6: 1, q7: 1 },
};

async function updateLatestRecord() {
  try {
    console.log(`🔍 Looking up patient ${TARGET_PATIENT_ID}...`);
    await mongoose.connect(MONGODB_URI, { serverSelectionTimeoutMS: 5000 });
    console.log('✅ MongoDB connected');

    const patient = await Patient.findOne({ patientId: TARGET_PATIENT_ID });
    if (!patient) {
      throw new Error(`Patient not found for patientId ${TARGET_PATIENT_ID}`);
    }

    const record = await MedicalRecord.findOne({ patient: patient._id })
      .sort({ visitDate: -1 });

    if (!record) {
      throw new Error(`No medical records found for patient ${TARGET_PATIENT_ID}`);
    }

    const riskResult = await calculateRiskAssessment(
      patient.toObject(),
      vitalSigns,
      labResults
    );

    const mentalResult = await screenMentalHealth(
      patient.toObject(),
      visitData,
      responses
    );

    const riskAssessment = {
      ...riskResult.data,
      calculatedAt: new Date(),
    };

    const mentalSummary = [
      `Mental health screening: depression ${mentalResult.data?.depression?.severity || 'Unknown'},`,
      `anxiety ${mentalResult.data?.anxiety?.severity || 'Unknown'}.`,
      mentalResult.data?.overall?.status
        ? `Overall status: ${mentalResult.data.overall.status}.`
        : null,
    ].filter(Boolean).join(' ');

    const existingNotes = record.notes ? `${record.notes}\n\n` : '';
    const updatedNotes = `${existingNotes}AI Screening Snapshot (${new Date().toISOString()}):\n` +
      `- Kidney risk: ${riskAssessment.kidney?.category || 'Unknown'} ` +
      `(${riskAssessment.kidney?.score ?? 'n/a'})\n` +
      `- ${mentalSummary}`;

    record.chiefComplaint = visitData.chiefComplaint;
    record.symptoms = visitData.symptoms.join(', ');
    record.diagnosis = 'Risk review for kidney function and mental health screening';
    record.treatmentPlan = 'Follow up on lab findings and consider referral as needed';
    record.vitalSigns = JSON.stringify(vitalSigns);
    record.labResults = JSON.stringify(labResults);
    record.riskAssessment = JSON.stringify(riskAssessment);
    record.notes = updatedNotes;

    await record.save();

    console.log('✅ Latest medical record updated');
    console.log(`   Record ID: ${record._id}`);
    console.log(`   Diabetes: ${riskAssessment.diabetes?.category || 'Unknown'}`);
    console.log(`   Cardiovascular: ${riskAssessment.cardiovascular?.category || 'Unknown'}`);
    console.log(`   Kidney: ${riskAssessment.kidney?.category || 'Unknown'}`);
    console.log(`   Mental health: depression ${mentalResult.data?.depression?.severity || 'Unknown'}, ` +
      `anxiety ${mentalResult.data?.anxiety?.severity || 'Unknown'}`);

    await mongoose.connection.close();
    console.log('✅ Database connection closed');
  } catch (error) {
    console.error('❌ Update failed:', error.message);
    if (mongoose.connection.readyState === 1) {
      await mongoose.connection.close();
    }
    process.exit(1);
  }
}

updateLatestRecord();
