import mongoose from 'mongoose';
import { encrypt, decrypt } from '../config/encryption.js';

const medicalRecordSchema = new mongoose.Schema({
  // References
  patient: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Patient',
    required: true,
  },
  createdBy: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true,
  },

  // Visit Information (Plain)
  visitDate: {
    type: Date,
    required: true,
    default: Date.now,
  },
  recordType: {
    type: String,
    enum: ['Consultation', 'Follow-up', 'Emergency', 'Lab Test', 'Procedure'],
    required: true,
  },
  status: {
    type: String,
    enum: ['Active', 'Completed', 'Archived'],
    default: 'Active',
  },

  // Encrypted Medical Data
  chiefComplaint: {
    type: String, // Encrypted
  },
  symptoms: {
    type: String, // Encrypted
  },
  diagnosis: {
    type: String, // Encrypted
  },
  treatmentPlan: {
    type: String, // Encrypted
  },
  prescriptions: {
    type: String, // Encrypted
  },
  notes: {
    type: String, // Encrypted - Doctor's notes
  },

  // Encrypted Vital Signs (stored as encrypted JSON string)
  vitalSigns: {
    type: String, // Encrypted JSON: { bp, temperature, pulse, weight, height, bmi }
  },

  // Encrypted Lab Results (stored as encrypted JSON string)
  labResults: {
    type: String, // Encrypted JSON: { testName, value, unit, normalRange }
  },

  // AI Risk Assessment (Encrypted JSON - calculated by AI service)
  // Format: { diabetes: { score, category, factors }, cardiovascular: { score, category, factors }, calculatedAt }
  riskAssessment: {
    type: String, // Encrypted JSON
  },
}, {
  timestamps: true,
});

// Indexes
medicalRecordSchema.index({ patient: 1, visitDate: -1 });
medicalRecordSchema.index({ createdBy: 1 });
medicalRecordSchema.index({ visitDate: -1 });

// Fields to encrypt
const ENCRYPTED_FIELDS = [
  'chiefComplaint',
  'symptoms',
  'diagnosis',
  'treatmentPlan',
  'prescriptions',
  'notes',
  'vitalSigns',
  'labResults',
  'riskAssessment', // PHI - AI-generated risk scores
];

// Pre-save hook: Encrypt sensitive fields
medicalRecordSchema.pre('save', function(next) {
  try {
    for (const field of ENCRYPTED_FIELDS) {
      if (this.isModified(field) && this[field]) {
        this[field] = encrypt(String(this[field]));
      }
    }
    next();
  } catch (error) {
    next(error);
  }
});

// Post-find hooks: Decrypt sensitive fields
medicalRecordSchema.post('find', function(docs) {
  if (docs && Array.isArray(docs)) {
    docs.forEach(doc => decryptRecordFields(doc));
  }
});

medicalRecordSchema.post('findOne', function(doc) {
  if (doc) {
    decryptRecordFields(doc);
  }
});

medicalRecordSchema.post('findOneAndUpdate', function(doc) {
  if (doc) {
    decryptRecordFields(doc);
  }
});

/**
 * Decrypt medical record fields
 */
function decryptRecordFields(doc) {
  if (!doc) return;

  for (const field of ENCRYPTED_FIELDS) {
    if (doc[field]) {
      try {
        const decrypted = decrypt(doc[field]);

        // Parse JSON fields
        if (field === 'vitalSigns' || field === 'labResults' || field === 'riskAssessment') {
          try {
            const parsed = JSON.parse(decrypted);
            doc[field] = parsed;
            doc._doc[field] = parsed; // Also set on internal _doc object for toObject()
          } catch (e) {
            doc[field] = decrypted; // Keep as string if not valid JSON
            doc._doc[field] = decrypted;
          }
        } else {
          doc[field] = decrypted;
          doc._doc[field] = decrypted; // Also set on internal _doc object for toObject()
        }
      } catch (error) {
        console.error(`Failed to decrypt field '${field}' for record ${doc._id}:`, error.message);
        doc[field] = '[DECRYPTION ERROR]';
        doc._doc[field] = '[DECRYPTION ERROR]';
      }
    }
  }
}

// Instance Methods

/**
 * Manual decrypt method
 */
medicalRecordSchema.methods.decryptFields = function() {
  decryptRecordFields(this);
  return this;
};

const MedicalRecord = mongoose.model('MedicalRecord', medicalRecordSchema);

export default MedicalRecord;
