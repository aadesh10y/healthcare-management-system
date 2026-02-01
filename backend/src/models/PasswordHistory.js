import mongoose from 'mongoose';

const passwordHistorySchema = new mongoose.Schema({
  user: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true,
  },
  passwordHash: {
    type: String,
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
passwordHistorySchema.index({ user: 1, createdAt: -1 });

// TTL index to auto-delete history older than 1 year
passwordHistorySchema.index({ createdAt: 1 }, { expireAfterSeconds: 31536000 });

const PasswordHistory = mongoose.model('PasswordHistory', passwordHistorySchema);

export default PasswordHistory;
