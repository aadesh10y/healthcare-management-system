import mongoose from 'mongoose';
import { encrypt, decrypt } from '../config/encryption.js';

const appointmentSchema = new mongoose.Schema({
  // Reference to patient
  patient: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Patient',
    required: true,
    index: true,
  },

  // Appointment Details
  appointmentDate: {
    type: Date,
    required: true,
    index: true,
  },
  appointmentTime: {
    type: String, // Format: "HH:MM" (e.g., "14:30")
    required: true,
  },
  duration: {
    type: Number, // Duration in minutes
    default: 30,
  },

  // Appointment Type
  appointmentType: {
    type: String,
    required: true,
    enum: [
      'Consultation',
      'Follow-up',
      'Lab Test',
      'Imaging',
      'Vaccination',
      'Physical Exam',
      'Dental',
      'Mental Health',
      'Specialist Consultation',
      'Emergency',
      'Other'
    ],
    default: 'Consultation',
  },

  // Status
  status: {
    type: String,
    required: true,
    enum: ['Scheduled', 'Confirmed', 'Checked In', 'In Progress', 'Completed', 'Cancelled', 'No Show'],
    default: 'Scheduled',
    index: true,
  },

  // Provider Information
  providerId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User', // Reference to the doctor/staff user
    index: true,
  },
  providerName: {
    type: String, // Encrypted
    required: true,
  },
  department: {
    type: String,
    enum: [
      'General Practice',
      'General Medicine',
      'Cardiology',
      'Neurology',
      'Orthopedics',
      'Pediatrics',
      'Dermatology',
      'Psychiatry',
      'Radiology',
      'Laboratory',
      'Emergency',
      'Front Desk',
      'Administration',
      'Other'
    ],
  },

  // Location (encrypted)
  location: {
    type: String, // Encrypted - Room/Building info
  },

  // Notes (encrypted)
  reasonForVisit: {
    type: String, // Encrypted
  },
  staffNotes: {
    type: String, // Encrypted - Internal notes, not visible to patient
  },
  patientNotes: {
    type: String, // Encrypted - Notes from patient
  },

  // Reminder Settings
  reminderSent: {
    type: Boolean,
    default: false,
  },
  reminderSentAt: {
    type: Date,
  },
  reminder1hSent: {
    type: Boolean,
    default: false,
  },
  reminder1hSentAt: {
    type: Date,
  },

  // Cancellation
  cancelledAt: {
    type: Date,
  },
  cancellationReason: {
    type: String, // Encrypted
  },
  cancelledBy: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User', // Staff who cancelled
  },

  // Created by
  createdBy: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true,
  },

  // Last updated by
  updatedBy: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
  },
}, {
  timestamps: true,
});

// Fields that should be encrypted
const ENCRYPTED_FIELDS = [
  'providerName',
  'location',
  'reasonForVisit',
  'staffNotes',
  'patientNotes',
  'cancellationReason',
];

// Pre-save hook to encrypt sensitive fields
appointmentSchema.pre('save', function(next) {
  try {
    ENCRYPTED_FIELDS.forEach((field) => {
      if (this[field] && this.isModified(field)) {
        this[field] = encrypt(this[field]);
      }
    });
    next();
  } catch (error) {
    next(error);
  }
});

// Post-find hook to decrypt sensitive fields
const decryptDocument = function(doc) {
  if (!doc) return;

  ENCRYPTED_FIELDS.forEach((field) => {
    if (doc[field]) {
      try {
        doc[field] = decrypt(doc[field]);
      } catch (error) {
        console.error(`Decryption failed for ${field}:`, error.message);
        doc[field] = '[DECRYPTION ERROR]';
      }
    }
  });
};

// Apply decryption to various find operations
appointmentSchema.post('find', function(docs) {
  if (Array.isArray(docs)) {
    docs.forEach(decryptDocument);
  }
});

appointmentSchema.post('findOne', function(doc) {
  decryptDocument(doc);
});

appointmentSchema.post('findOneAndUpdate', function(doc) {
  decryptDocument(doc);
});

// Indexes for performance
appointmentSchema.index({ patient: 1, appointmentDate: -1 });
appointmentSchema.index({ status: 1, appointmentDate: 1 });
appointmentSchema.index({ createdBy: 1 });

// Virtual for checking if appointment is upcoming
appointmentSchema.virtual('isUpcoming').get(function() {
  const now = new Date();
  const appointmentDateTime = new Date(this.appointmentDate);
  return appointmentDateTime > now && ['Scheduled', 'Confirmed'].includes(this.status);
});

// Virtual for checking if appointment is past
appointmentSchema.virtual('isPast').get(function() {
  const now = new Date();
  const appointmentDateTime = new Date(this.appointmentDate);
  return appointmentDateTime <= now;
});

// Method to format appointment date and time
appointmentSchema.methods.getFormattedDateTime = function() {
  const date = new Date(this.appointmentDate);
  return {
    date: date.toLocaleDateString(),
    time: this.appointmentTime,
    dateTime: `${date.toLocaleDateString()} at ${this.appointmentTime}`,
  };
};

const Appointment = mongoose.model('Appointment', appointmentSchema);

export default Appointment;
