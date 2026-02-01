import mongoose from 'mongoose';

const auditLogSchema = new mongoose.Schema({
  // User information
  user: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
  },
  username: {
    type: String, // Store username for historical reference
    required: true,
  },

  // Action details
  action: {
    type: String,
    required: true,
    enum: [
      'CREATE',
      'READ',
      'UPDATE',
      'DELETE',
      'LOGIN',
      'LOGOUT',
      'FAILED_LOGIN',
      '2FA_SETUP',
      '2FA_VERIFY',
      '2FA_FAILED',
      'PASSWORD_CHANGE',
      'ACCOUNT_LOCKED',
      'ACCOUNT_UNLOCKED',
      'PERMISSION_DENIED',
      'BLOCKED_ACCESS_ATTEMPT',
      'IP_BLOCKED',
      'PORTAL_LOGIN',
      'FAILED_PORTAL_LOGIN',
      'PATIENT_PASSWORD_CHANGE',
      'ENABLE_PATIENT_PORTAL',
      'DISABLE_PATIENT_PORTAL',
      'RESET_PATIENT_PORTAL_PASSWORD',
    ],
  },

  // Resource information
  resource: {
    type: String, // e.g., 'Patient', 'MedicalRecord', 'User'
    required: true,
  },
  resourceId: {
    type: mongoose.Schema.Types.ObjectId, // ID of the affected resource
  },

  // Request information
  ipAddress: {
    type: String,
  },
  userAgent: {
    type: String,
  },

  // Additional details (flexible JSON)
  details: {
    type: mongoose.Schema.Types.Mixed,
  },

  // Timestamp
  timestamp: {
    type: Date,
    default: Date.now,
    required: true,
  },
}, {
  timestamps: false, // Using custom timestamp field
});

// Indexes for efficient queries
auditLogSchema.index({ user: 1, timestamp: -1 });
auditLogSchema.index({ action: 1, timestamp: -1 });
auditLogSchema.index({ resource: 1, timestamp: -1 });
auditLogSchema.index({ timestamp: -1 });

// TTL index to auto-delete logs older than 1 year (optional)
auditLogSchema.index({ timestamp: 1 }, { expireAfterSeconds: 31536000 }); // 365 days

const AuditLog = mongoose.model('AuditLog', auditLogSchema);

export default AuditLog;
