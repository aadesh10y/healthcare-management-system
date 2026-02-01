import mongoose from 'mongoose';
import bcrypt from 'bcryptjs';
import { env } from '../config/env.js';
import { connectDatabase } from '../config/database.js';
import Role from '../models/Role.js';
import User from '../models/User.js';
import Patient from '../models/Patient.js';
import MedicalRecord from '../models/MedicalRecord.js';
import { ROLES, ROLE_PERMISSIONS_MAP } from '../utils/constants.js';

// Configuration
const SEED_MODE = process.env.SEED_MODE || 'development';
const CLEAR_EXISTING = SEED_MODE === 'development';

// Helper data - Nepali names
const maleFirstNames = ['Rajesh', 'Ramesh', 'Suresh', 'Mahesh', 'Dinesh', 'Bikash', 'Prakash', 'Anil', 'Sunil', 'Sanjay', 'Binod', 'Naresh', 'Kamal', 'Krishna', 'Rajan', 'Deepak', 'Ashok', 'Santosh', 'Bishal', 'Roshan', 'Manish', 'Kiran', 'Prem', 'Hari', 'Gopal', 'Suman', 'Dipendra', 'Nirajan', 'Saroj', 'Upendra', 'Bibek', 'Keshav', 'Arjun', 'Pradeep', 'Sandip', 'Shyam', 'Mohan', 'Babu', 'Laxman', 'Ganesh'];

const femaleFirstNames = ['Sita', 'Gita', 'Rita', 'Anita', 'Sunita', 'Sabita', 'Sarita', 'Mamta', 'Shanti', 'Puja', 'Ritu', 'Mina', 'Sushila', 'Urmila', 'Kamala', 'Geeta', 'Laxmi', 'Durga', 'Radha', 'Sangita', 'Saraswoti', 'Janaki', 'Maya', 'Nirmala', 'Pushpa', 'Savitri', 'Rekha', 'Kalpana', 'Manjari', 'Srijana', 'Pratiksha', 'Pooja', 'Priya', 'Shraddha', 'Aarati', 'Bimala', 'Sumitra', 'Indira', 'Radhika', 'Archana'];

const lastNames = ['Sharma', 'Shrestha', 'Tamang', 'Gurung', 'Rai', 'Magar', 'Thapa', 'Adhikari', 'Khadka', 'Karki', 'Poudel', 'Pradhan', 'Chhetri', 'Maharjan', 'Pandey', 'Bajracharya', 'Shakya', 'Tuladhar', 'Lama', 'Sherpa', 'Bhattarai', 'Adhikary', 'Koirala', 'Acharya', 'Regmi', 'Khanal', 'Kafle', 'Bhandari', 'Subedi', 'Gautam', 'Rijal', 'Basnet', 'Ghimire', 'Dahal', 'Thakuri', 'Joshi', 'Pant', 'Neupane', 'Pokharel', 'Devkota', 'Baniya', 'Manandhar', 'Ranjit', 'Limbu', 'Singh', 'Oli', 'Nepal', 'Dhakal', 'Aryal', 'Mainali'];

const bloodTypes = ['A+', 'A-', 'B+', 'B-', 'AB+', 'AB-', 'O+', 'O-'];

const diagnosesPool = [
  'Hypertension',
  'Type 2 Diabetes Mellitus',
  'Upper Respiratory Tract Infection',
  'Acute Gastroenteritis',
  'Typhoid Fever',
  'Dengue Fever',
  'Viral Fever',
  'Acute Bronchitis',
  'Pneumonia',
  'Tuberculosis',
  'Gastritis',
  'Peptic Ulcer Disease',
  'Chronic Obstructive Pulmonary Disease',
  'Asthma',
  'Allergic Rhinitis',
  'Urinary Tract Infection',
  'Acute Kidney Injury',
  'Chronic Kidney Disease',
  'Rheumatoid Arthritis',
  'Osteoarthritis',
  'Low Back Pain',
  'Migraine',
  'Tension Headache',
  'Anemia',
  'Vitamin D Deficiency',
  'Thyroid Disorder',
  'Hepatitis B',
  'Conjunctivitis',
  'Skin Infection',
  'Malaria',
];

const recordTypes = ['Consultation', 'Follow-up', 'Emergency', 'Lab Test', 'Procedure'];

const departments = [
  'General Medicine',
  'Cardiology',
  'Orthopedics',
  'Pediatrics',
  'Emergency',
  'Neurology',
  'Dermatology',
  'Gastroenterology',
  'Nephrology',
  'Pulmonology',
  'ENT'
];

const nepaliLocations = [
  // Kathmandu localities
  { area: 'Thamel', district: 'Kathmandu' },
  { area: 'Baluwatar', district: 'Kathmandu' },
  { area: 'Maharajgunj', district: 'Kathmandu' },
  { area: 'Lazimpat', district: 'Kathmandu' },
  { area: 'Baneshwor', district: 'Kathmandu' },
  { area: 'New Baneshwor', district: 'Kathmandu' },
  { area: 'Koteshwor', district: 'Kathmandu' },
  { area: 'Chabahil', district: 'Kathmandu' },
  { area: 'Bouddha', district: 'Kathmandu' },
  { area: 'Kalimati', district: 'Kathmandu' },
  { area: 'Kalanki', district: 'Kathmandu' },
  { area: 'Balaju', district: 'Kathmandu' },
  { area: 'Gongabu', district: 'Kathmandu' },
  { area: 'Samakhusi', district: 'Kathmandu' },
  { area: 'Naxal', district: 'Kathmandu' },
  { area: 'Dillibazar', district: 'Kathmandu' },
  { area: 'Putalisadak', district: 'Kathmandu' },
  { area: 'Battisputali', district: 'Kathmandu' },
  { area: 'Sinamangal', district: 'Kathmandu' },
  { area: 'Tripureshwor', district: 'Kathmandu' },
  { area: 'Teku', district: 'Kathmandu' },
  { area: 'Kaldhara', district: 'Kathmandu' },
  { area: 'Swayambhu', district: 'Kathmandu' },
  { area: 'Sitapaila', district: 'Kathmandu' },
  { area: 'Thankot', district: 'Kathmandu' },
  // Lalitpur localities
  { area: 'Jawalakhel', district: 'Lalitpur' },
  { area: 'Sanepa', district: 'Lalitpur' },
  { area: 'Kupondole', district: 'Lalitpur' },
  { area: 'Patan Dhoka', district: 'Lalitpur' },
  { area: 'Mangal Bazaar', district: 'Lalitpur' },
  { area: 'Pulchowk', district: 'Lalitpur' },
  { area: 'Lagankhel', district: 'Lalitpur' },
  { area: 'Satdobato', district: 'Lalitpur' },
  { area: 'Ekantakuna', district: 'Lalitpur' },
  { area: 'Gwarko', district: 'Lalitpur' },
  { area: 'Imadol', district: 'Lalitpur' },
  { area: 'Jhamsikhel', district: 'Lalitpur' },
  { area: 'Chakupat', district: 'Lalitpur' },
  // Bhaktapur localities
  { area: 'Suryabinayak', district: 'Bhaktapur' },
  { area: 'Bhaktapur Durbar Square', district: 'Bhaktapur' },
  { area: 'Thimi', district: 'Bhaktapur' },
  { area: 'Madhyapur', district: 'Bhaktapur' },
  { area: 'Sallaghari', district: 'Bhaktapur' },
  { area: 'Kamal Binayak', district: 'Bhaktapur' },
];

function randomDate(start, end) {
  return new Date(start.getTime() + Math.random() * (end.getTime() - start.getTime()));
}

function randomItem(array) {
  return array[Math.floor(Math.random() * array.length)];
}

function generatePatientId(index) {
  const paddedIndex = String(index + 1).padStart(6, '0');
  return `PAT-${paddedIndex}`;
}

function generatePatient(index) {
  const gender = Math.random() > 0.5 ? 'Male' : 'Female';
  const firstName = gender === 'Male' ? randomItem(maleFirstNames) : randomItem(femaleFirstNames);
  const lastName = randomItem(lastNames);
  const age = Math.floor(Math.random() * 70) + 18;
  const birthYear = new Date().getFullYear() - age;

  const allergiesList = Math.random() > 0.7 ? [randomItem(['Penicillin', 'Sulfa drugs', 'Latex', 'Peanuts', 'Shellfish', 'Aspirin'])] : [];
  const conditionsList = Math.random() > 0.6 ? [randomItem(['Hypertension', 'Type 2 Diabetes', 'Asthma', 'Thyroid disorder'])] : [];

  const location = randomItem(nepaliLocations);
  const wardNo = Math.floor(Math.random() * 32) + 1;

  return {
    patientId: generatePatientId(index),
    firstName,
    lastName,
    dateOfBirth: new Date(birthYear, Math.floor(Math.random() * 12), Math.floor(Math.random() * 28)).toISOString(),
    gender,
    phone: `+977-${Math.random() > 0.5 ? '98' : '97'}${Math.floor(Math.random() * 90000000) + 10000000}`,
    email: `${firstName.toLowerCase()}.${lastName.toLowerCase()}${index}@gmail.com`,
    address: `Ward-${wardNo}, ${location.area}, ${location.district}, Nepal`,
    bloodType: randomItem(bloodTypes),
    allergies: JSON.stringify(allergiesList),
    chronicConditions: JSON.stringify(conditionsList),
    emergencyContactName: `${gender === 'Male' ? randomItem(femaleFirstNames) : randomItem(maleFirstNames)} ${lastName}`,
    emergencyContactRelation: randomItem(['Spouse', 'Parent', 'Sibling', 'Child', 'Son', 'Daughter', 'Brother', 'Sister']),
    emergencyContactPhone: `+977-${Math.random() > 0.5 ? '98' : '97'}${Math.floor(Math.random() * 90000000) + 10000000}`,
    isActive: true,
  };
}

function generateMedicalRecord(patientId, createdBy, index) {
  const recordType = randomItem(recordTypes);
  const visitDate = randomDate(new Date(2024, 0, 1), new Date());
  const diagnosis = randomItem(diagnosesPool);

  const hasDiabetesRisk = Math.random() > 0.7;
  const hasCardiovascularRisk = Math.random() > 0.7;

  const symptomsList = [
    randomItem([
      'Fever',
      'Cough',
      'Fatigue',
      'Headache',
      'Chest pain',
      'Nausea',
      'Dizziness',
      'Body ache',
      'Shortness of breath',
      'Abdominal pain',
      'Joint pain',
      'Loss of appetite',
      'Vomiting',
      'Diarrhea',
      'Sore throat',
      'Running nose'
    ])
  ];
  const prescriptionsList = [
    randomItem([
      'Paracetamol 500mg',
      'Amoxicillin 500mg',
      'Azithromycin 500mg',
      'Ibuprofen 400mg',
      'Metformin 500mg',
      'Amlodipine 5mg',
      'Atorvastatin 20mg',
      'Omeprazole 20mg',
      'Ciprofloxacin 500mg',
      'Cetirizine 10mg',
      'Vitamin D3 60000 IU',
      'Folic acid 5mg',
      'Norfloxacin 400mg',
      'Pantoprazole 40mg'
    ])
  ];

  const vitalSignsObj = {
    bloodPressure: `${Math.floor(Math.random() * 40) + 110}/${Math.floor(Math.random() * 30) + 70}`,
    temperature: `${(Math.random() * 2.5 + 36.5).toFixed(1)}°C`,
    pulse: `${Math.floor(Math.random() * 40) + 60} bpm`,
    weight: `${Math.floor(Math.random() * 50) + 45} kg`,
    height: `${Math.floor(Math.random() * 30) + 150} cm`,
    bmi: `${(Math.random() * 15 + 18).toFixed(1)}`,
  };

  const record = {
    patient: patientId,
    createdBy,
    visitDate,
    recordType,
    status: randomItem(['Active', 'Completed', 'Completed', 'Completed']),
    chiefComplaint: diagnosis,
    symptoms: JSON.stringify(symptomsList),
    diagnosis,
    vitalSigns: JSON.stringify(vitalSignsObj),
    treatmentPlan: 'Medication prescribed, follow-up recommended',
    prescriptions: JSON.stringify(prescriptionsList),
    notes: 'Patient responded well to treatment',
  };

  // Add risk assessment if applicable
  if (hasDiabetesRisk || hasCardiovascularRisk) {
    const riskAssessmentObj = {};

    if (hasDiabetesRisk) {
      riskAssessmentObj.diabetes = {
        score: Math.floor(Math.random() * 100),
        category: randomItem(['Low', 'Moderate', 'High', 'Very High']),
        factors: [],
      };
    }

    if (hasCardiovascularRisk) {
      riskAssessmentObj.cardiovascular = {
        score: Math.floor(Math.random() * 100),
        category: randomItem(['Low', 'Moderate', 'High', 'Very High']),
        factors: [],
      };
    }

    riskAssessmentObj.calculatedAt = new Date();
    record.riskAssessment = JSON.stringify(riskAssessmentObj);
  }

  return record;
}

async function seedDatabase() {
  try {
    console.log('🌱 Starting comprehensive database seeding...\n');

    await connectDatabase();

    console.log(`🔧 Seed mode: ${SEED_MODE}`);
    console.log(`🔧 Clear existing data: ${CLEAR_EXISTING ? 'YES' : 'NO'}\n`);

    if (CLEAR_EXISTING) {
      console.log('🗑️  Clearing existing data...');
      await Role.deleteMany({});
      await User.deleteMany({});
      await Patient.deleteMany({});
      await MedicalRecord.deleteMany({});
      console.log('✅ Cleared\n');
    } else {
      const existingAdmin = await User.findOne({ username: 'admin' });
      if (existingAdmin) {
        console.log('⚠️  Admin user already exists. Exiting to prevent duplicates.');
        process.exit(0);
      }
    }

    // Create roles
    console.log('👥 Creating roles...');
    const rolesData = [
      {
        name: ROLES.ADMIN,
        description: 'Full system access and user management',
        permissions: ROLE_PERMISSIONS_MAP[ROLES.ADMIN],
      },
      {
        name: ROLES.DOCTOR,
        description: 'Can view and manage patients and medical records',
        permissions: ROLE_PERMISSIONS_MAP[ROLES.DOCTOR],
      },
      {
        name: ROLES.NURSE,
        description: 'Can view patients and create/edit medical records',
        permissions: ROLE_PERMISSIONS_MAP[ROLES.NURSE],
      },
      {
        name: ROLES.RECEPTIONIST,
        description: 'Can register and manage patient information',
        permissions: ROLE_PERMISSIONS_MAP[ROLES.RECEPTIONIST],
      },
      {
        name: ROLES.LAB_TECHNICIAN,
        description: 'Can view patients and create lab results',
        permissions: ROLE_PERMISSIONS_MAP[ROLES.LAB_TECHNICIAN],
      },
    ];

    const roles = await Role.insertMany(rolesData);
    console.log(`✅ Created ${roles.length} roles\n`);

    // Create users
    console.log('👤 Creating users...');
    const passwordExpiresAt = new Date();
    passwordExpiresAt.setDate(passwordExpiresAt.getDate() + 90);

    const adminRole = roles.find(r => r.name === ROLES.ADMIN);
    const doctorRole = roles.find(r => r.name === ROLES.DOCTOR);
    const nurseRole = roles.find(r => r.name === ROLES.NURSE);
    const receptionistRole = roles.find(r => r.name === ROLES.RECEPTIONIST);
    const labTechRole = roles.find(r => r.name === ROLES.LAB_TECHNICIAN);

    const usersData = [
      {
        username: 'admin',
        email: 'admin@healthcare.local',
        password: 'Admin@123',
        fullName: 'System Administrator',
        roles: [adminRole._id],
        department: 'Administration',
        isActive: true,
        passwordExpiresAt,
      },
      {
        username: 'doctor1',
        email: 'doctor1@healthcare.local',
        password: 'Doctor@123',
        fullName: 'Dr. Rajesh Sharma',
        phoneNumber: '+977-9851234567',
        roles: [doctorRole._id],
        department: 'General Medicine',
        isActive: true,
        passwordExpiresAt,
      },
      {
        username: 'doctor2',
        email: 'doctor2@healthcare.local',
        password: 'Doctor@123',
        fullName: 'Dr. Sunita Shrestha',
        phoneNumber: '+977-9841234568',
        roles: [doctorRole._id],
        department: 'Cardiology',
        isActive: true,
        passwordExpiresAt,
      },
      {
        username: 'nurse1',
        email: 'nurse1@healthcare.local',
        password: 'Nurse@123',
        fullName: 'Sita Pradhan',
        phoneNumber: '+977-9861234569',
        roles: [nurseRole._id],
        department: 'General Medicine',
        isActive: true,
        passwordExpiresAt,
      },
      {
        username: 'nurse2',
        email: 'nurse2@healthcare.local',
        password: 'Nurse@123',
        fullName: 'Gita Tamang',
        phoneNumber: '+977-9801234570',
        roles: [nurseRole._id],
        department: 'Pediatrics',
        isActive: true,
        passwordExpiresAt,
      },
      {
        username: 'receptionist1',
        email: 'receptionist1@healthcare.local',
        password: 'Reception@123',
        fullName: 'Ramesh Khadka',
        phoneNumber: '+977-9851234571',
        roles: [receptionistRole._id],
        department: 'Front Desk',
        isActive: true,
        passwordExpiresAt,
      },
      {
        username: 'labtech1',
        email: 'labtech1@healthcare.local',
        password: 'LabTech@123',
        fullName: 'Anita Gurung',
        phoneNumber: '+977-9841234572',
        roles: [labTechRole._id],
        department: 'Laboratory',
        isActive: true,
        passwordExpiresAt,
      },
    ];

    // Use create() instead of insertMany() to trigger password hashing middleware
    const users = [];
    for (const userData of usersData) {
      const user = await User.create(userData);
      users.push(user);
    }
    console.log(`✅ Created ${users.length} users\n`);

    // Create patients (use create() to trigger encryption middleware)
    console.log('🏥 Creating patients (this may take a moment)...');
    const patients = [];
    for (let i = 0; i < 50; i++) {
      const patientData = generatePatient(i);
      const patient = await Patient.create(patientData);
      patients.push(patient);
      if ((i + 1) % 10 === 0) {
        console.log(`   Created ${i + 1}/50 patients...`);
      }
    }
    console.log(`✅ Created ${patients.length} patients\n`);

    // Create medical records (use create() to trigger encryption middleware)
    console.log('📋 Creating medical records (this may take a moment)...');
    const doctors = users.filter(u => u.roles.some(r => r.toString() === doctorRole._id.toString()));
    const records = [];

    // Create multiple records for each patient
    let recordCount = 0;
    for (let i = 0; i < patients.length; i++) {
      const numRecords = Math.floor(Math.random() * 3) + 1; // 1-3 records per patient
      for (let j = 0; j < numRecords; j++) {
        const recordData = generateMedicalRecord(
          patients[i]._id,
          randomItem(doctors)._id,
          i * numRecords + j
        );
        const record = await MedicalRecord.create(recordData);
        records.push(record);
        recordCount++;
        if (recordCount % 20 === 0) {
          console.log(`   Created ${recordCount} records...`);
        }
      }
    }
    console.log(`✅ Created ${records.length} medical records\n`);

    // Summary
    console.log('='.repeat(60));
    console.log('✅ Database seeding completed successfully!');
    console.log('='.repeat(60));
    console.log('\n📋 Summary:');
    console.log(`   - Roles created: ${roles.length}`);
    console.log(`   - Users created: ${users.length}`);
    console.log(`   - Patients created: ${patients.length}`);
    console.log(`   - Medical records created: ${records.length}`);

    console.log('\n🔐 Default Credentials:');
    console.log('   Admin:       username: admin          password: Admin@123');
    console.log('   Doctor:      username: doctor1        password: Doctor@123');
    console.log('   Doctor:      username: doctor2        password: Doctor@123');
    console.log('   Nurse:       username: nurse1         password: Nurse@123');
    console.log('   Nurse:       username: nurse2         password: Nurse@123');
    console.log('   Reception:   username: receptionist1  password: Reception@123');
    console.log('   Lab Tech:    username: labtech1       password: LabTech@123');

    console.log('\n⚠️  Remember to change default passwords in production!');
    console.log('');

    process.exit(0);

  } catch (error) {
    console.error('❌ Seeding failed:', error);
    process.exit(1);
  }
}

// Run seeding
seedDatabase();
