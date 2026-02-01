import mongoose from 'mongoose';

const notificationSchema = new mongoose.Schema({
  // Recipient - can be Patient or User (staff)
  recipientType: {
    type: String,
    enum: ['patient', 'user'],
    required: true,
  },
  recipientPatient: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Patient',
  },
  recipientUser: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
  },

  // Notification Type
  type: {
    type: String,
    enum: [
      'appointment_reminder_24h',
      'appointment_reminder_1h',
      'appointment_confirmation',
      'appointment_cancellation',
      'new_medical_record',
    ],
    required: true,
  },

  // Content
  title: {
    type: String,
    required: true,
  },
  message: {
    type: String,
    required: true,
  },

  // Related Resource
  resourceType: {
    type: String,
    enum: ['Appointment', 'MedicalRecord'],
  },
  resourceId: {
    type: mongoose.Schema.Types.ObjectId,
  },

  // Read Status
  isRead: {
    type: Boolean,
    default: false,
  },
  readAt: {
    type: Date,
  },

  // Email Status (for tracking)
  emailSent: {
    type: Boolean,
    default: false,
  },
  emailSentAt: {
    type: Date,
  },
  emailError: {
    type: String,
  },
}, {
  timestamps: true,
});

// Indexes for efficient queries
notificationSchema.index({ recipientPatient: 1, createdAt: -1 });
notificationSchema.index({ recipientUser: 1, createdAt: -1 });
notificationSchema.index({ recipientPatient: 1, isRead: 1 });
notificationSchema.index({ type: 1, createdAt: -1 });

// TTL index to auto-delete old notifications after 90 days
notificationSchema.index({ createdAt: 1 }, { expireAfterSeconds: 7776000 });

const Notification = mongoose.model('Notification', notificationSchema);

export default Notification;
