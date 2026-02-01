import mongoose from 'mongoose';
import crypto from 'crypto';
import dotenv from 'dotenv';
import Patient from '../models/Patient.js';
import MedicalRecord from '../models/MedicalRecord.js';
import User from '../models/User.js';

// Load environment variables
dotenv.config();

const MONGODB_URI = process.env.MONGODB_URI || 'mongodb://localhost:27017/healthcare';

/**
 * Generate unique patient ID
 */
function generatePatientId() {
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  let id = 'PAT-';
  const randomBytes = crypto.randomBytes(12);
  for (let i = 0; i < 12; i++) {
    id += chars[randomBytes[i] % chars.length];
  }
  return id;
}

async function createTestPatient() {
  try {
    console.log('🏥 Creating test patient with AI risk assessment...\n');

    // Connect to MongoDB
    await mongoose.connect(MONGODB_URI);
    console.log('✅ MongoDB connected successfully');
    console.log(`📦 Database: ${mongoose.connection.name}\n`);

    // Find a doctor user for createdBy
    const doctor = await User.findOne({ username: 'doctor1' });
    if (!doctor) {
      throw new Error('Doctor user not found. Please run seed script first.');
    }

    // Create patient with high-risk profile
    const patientData = {
      patientId: generatePatientId(),
      firstName: 'Robert',
      lastName: 'Johnson',
      dateOfBirth: new Date('1968-03-20').toISOString(),
      gender: 'Male',
      bloodType: 'O+',
      phone: '+977-9841234567',
      email: 'robert.johnson@example.com',
      address: '123 Test Street, Kathmandu, Bagmati, 44600, Nepal',
      emergencyContactName: 'Mary Johnson',
      emergencyContactPhone: '+977-9847654321',
      emergencyContactRelation: 'Wife',
      allergies: JSON.stringify(['Penicillin']),
      chronicConditions: JSON.stringify(['Type 2 Diabetes', 'Hypertension', 'Family history of heart disease']),
      portalEnabled: false,
      isActive: true
    };

    const patient = new Patient(patientData);
    await patient.save();

    console.log('✅ Patient created successfully!');
    console.log(`   Patient ID: ${patient.patientId}`);
    console.log(`   Name: Robert Johnson (encrypted in database)`);
    console.log(`   Age: 57 years\n`);

    // Prepare AI risk assessment data
    const aiRiskAssessment = {
      diabetes: {
        score: 85,
        category: 'Very High',
        factors: [
          'Age 45-64 years (57 years) - high risk factor',
          'BMI 30-34.9 (Obese: 33.1) - high risk',
          'High blood pressure (155 mmHg) - hypertension',
          'Direct family history of diabetes (parent) - very high risk',
          'History of cardiovascular disease',
          'Male gender over 45 - slightly increased risk'
        ],
        recommendation: 'URGENT: Immediate diabetes screening recommended. Consult endocrinologist.'
      },
      cardiovascular: {
        score: 92,
        category: 'Very High',
        factors: [
          'Age 55-64 years (Male, 57) - high risk',
          'Stage 2 Hypertension (BP: 155/98)',
          'Obese (BMI: 33.1) - high CVD risk',
          'Family history of cardiovascular disease - high risk',
          'Diabetes - major CVD risk factor',
          'Male gender - inherently higher CVD risk'
        ],
        recommendation: 'CRITICAL: Immediate cardiology consultation required. High risk of cardiovascular events.'
      },
      calculatedAt: new Date()
    };

    // Create medical record with AI risk assessment
    const recordData = {
      patient: patient._id,
      recordType: 'Consultation',
      visitDate: new Date(),
      chiefComplaint: 'Routine checkup and blood pressure monitoring',
      symptoms: 'Occasional chest discomfort, fatigue, shortness of breath during physical activity',
      diagnosis: 'Uncontrolled Type 2 Diabetes with hypertension and high cardiovascular risk',
      treatmentPlan: 'Adjust diabetes medication, initiate ACE inhibitor for blood pressure control, lifestyle modifications including diet and exercise',
      prescriptions: 'Metformin 1000mg twice daily, Lisinopril 10mg once daily, Atorvastatin 20mg once daily',
      notes: 'Patient shows signs of poor glycemic control. Blood pressure significantly elevated. Discussed importance of medication adherence and lifestyle changes. Immediate cardiology referral recommended.',
      vitalSigns: JSON.stringify({
        bloodPressureSystolic: 155,
        bloodPressureDiastolic: 98,
        pulse: 88,
        temperature: 98.6,
        weight: 98,
        height: 172,
        bmi: 33.1,
        oxygenSaturation: 96
      }),
      riskAssessment: JSON.stringify(aiRiskAssessment),
      status: 'Completed',
      createdBy: doctor._id
    };

    const record = new MedicalRecord(recordData);
    await record.save();

    console.log('✅ Medical record created successfully!');
    console.log(`   Record ID: ${record._id}`);
    console.log(`   Record Type: ${record.recordType}\n`);

    console.log('═══════════════════════════════════════════');
    console.log('AI RISK ASSESSMENT RESULTS:');
    console.log('═══════════════════════════════════════════');
    console.log(`🔴 Diabetes Risk: ${aiRiskAssessment.diabetes.score}/100 - ${aiRiskAssessment.diabetes.category}`);
    console.log(`   ${aiRiskAssessment.diabetes.recommendation}\n`);
    console.log(`🔴 Cardiovascular Risk: ${aiRiskAssessment.cardiovascular.score}/150 - ${aiRiskAssessment.cardiovascular.category}`);
    console.log(`   ${aiRiskAssessment.cardiovascular.recommendation}`);
    console.log('═══════════════════════════════════════════\n');

    console.log('🎯 Next steps:');
    console.log(`1. Open the frontend at http://localhost:3000`);
    console.log(`2. Search for "Robert Johnson" or Patient ID "${patient.patientId}"`);
    console.log(`3. View the patient to see medical records with AI risk assessment`);
    console.log(`4. Click on the record to see detailed risk scores and recommendations\n`);

    await mongoose.connection.close();
    console.log('✅ Database connection closed');
    process.exit(0);
  } catch (error) {
    console.error('❌ Error:', error);
    await mongoose.connection.close();
    process.exit(1);
  }
}

createTestPatient();
