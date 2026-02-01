import mongoose from 'mongoose';

const verificationCodeSchema = new mongoose.Schema({
  user: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true,
  },
  code: {
    type: String,
    required: true,
  },
  method: {
    type: String,
    enum: ['email', 'sms'],
    required: true,
  },
  used: {
    type: Boolean,
    default: false,
  },
  expiresAt: {
    type: Date,
    required: true,
  },
  createdAt: {
    type: Date,
    default: Date.now,
    required: true,
  },
}, {
  timestamps: false,
});

// Indexes
verificationCodeSchema.index({ user: 1, createdAt: -1 });
verificationCodeSchema.index({ code: 1 });

// TTL index to auto-delete expired codes
verificationCodeSchema.index({ expiresAt: 1 }, { expireAfterSeconds: 0 });

// Check if code is valid
verificationCodeSchema.methods.isValid = function() {
  return !this.used && new Date() < this.expiresAt;
};

const VerificationCode = mongoose.model('VerificationCode', verificationCodeSchema);

export default VerificationCode;
