import mongoose from 'mongoose';
import { encrypt, decrypt } from '../config/encryption.js';
import bcrypt from 'bcryptjs';

const patientSchema = new mongoose.Schema({
  // Unique Patient ID
  patientId: {
    type: String,
    required: true,
    unique: true,
    trim: true,
  },

  // Encrypted Demographics
  firstName: {
    type: String,
    required: true,
  },
  lastName: {
    type: String,
    required: true,
  },
  dateOfBirth: {
    type: String, // Encrypted, stored as string
    required: true,
  },
  phone: {
    type: String,
  },
  email: {
    type: String,
  },
  address: {
    type: String,
  },

  // Plain Demographics
  gender: {
    type: String,
    enum: ['Male', 'Female', 'Other'],
    required: true,
  },
  bloodType: {
    type: String,
    enum: ['A+', 'A-', 'B+', 'B-', 'AB+', 'AB-', 'O+', 'O-'],
  },

  // Encrypted Emergency Contact
  emergencyContactName: {
    type: String,
  },
  emergencyContactPhone: {
    type: String,
  },
  emergencyContactRelation: {
    type: String,
  },

  // Encrypted Medical Information
  allergies: {
    type: String, // JSON string, encrypted
  },
  chronicConditions: {
    type: String, // JSON string, encrypted
  },

  // Encrypted Insurance Information
  insuranceProvider: {
    type: String,
  },
  insurancePolicyNumber: {
    type: String,
  },

  // Patient Portal Credentials
  portalEnabled: {
    type: Boolean,
    default: false,
  },
  portalUsername: {
    type: String, // Encrypted
    sparse: true,
  },
  portalPassword: {
    type: String, // Hashed with bcrypt
    select: false,
  },
  mustChangePassword: {
    type: Boolean,
    default: false,
  },
  lastPasswordChange: {
    type: Date,
  },

  // Status
  isActive: {
    type: Boolean,
    default: true,
  },
}, {
  timestamps: true,
});

// Indexes
patientSchema.index({ patientId: 1 });

// Fields to encrypt
const ENCRYPTED_FIELDS = [
  'firstName',
  'lastName',
  'dateOfBirth',
  'phone',
  'email',
  'address',
  'emergencyContactName',
  'emergencyContactPhone',
  'emergencyContactRelation',
  'allergies',
  'chronicConditions',
  'insuranceProvider',
  'insurancePolicyNumber',
  'portalUsername',
];

// Pre-save hook: Encrypt sensitive fields
patientSchema.pre('save', function(next) {
  try {
    for (const field of ENCRYPTED_FIELDS) {
      if (this.isModified(field) && this[field]) {
        this[field] = encrypt(String(this[field]));
      }
    }

    // Hash portal password if modified
    if (this.isModified('portalPassword') && this.portalPassword) {
      const salt = bcrypt.genSaltSync(12);
      this.portalPassword = bcrypt.hashSync(this.portalPassword, salt);
      this.lastPasswordChange = new Date();
    }

    next();
  } catch (error) {
    next(error);
  }
});

// Post-find hooks: Decrypt sensitive fields
patientSchema.post('find', function(docs) {
  if (docs && Array.isArray(docs)) {
    docs.forEach(doc => decryptPatientFields(doc));
  }
});

patientSchema.post('findOne', function(doc) {
  if (doc) {
    decryptPatientFields(doc);
  }
});

patientSchema.post('findOneAndUpdate', function(doc) {
  if (doc) {
    decryptPatientFields(doc);
  }
});

/**
 * Decrypt patient fields
 */
function decryptPatientFields(doc) {
  if (!doc) return;

  for (const field of ENCRYPTED_FIELDS) {
    if (doc[field]) {
      try {
        doc[field] = decrypt(doc[field]);
      } catch (error) {
        console.error(`Failed to decrypt field '${field}' for patient ${doc.patientId}:`, error.message);
        doc[field] = '[DECRYPTION ERROR]';
      }
    }
  }
}

// Instance Methods

/**
 * Compare portal password
 */
patientSchema.methods.comparePortalPassword = async function(candidatePassword) {
  return await bcrypt.compare(candidatePassword, this.portalPassword);
};

/**
 * Manual decrypt method (if needed without database query)
 */
patientSchema.methods.decryptFields = function() {
  decryptPatientFields(this);
  return this;
};

const Patient = mongoose.model('Patient', patientSchema);

export default Patient;
