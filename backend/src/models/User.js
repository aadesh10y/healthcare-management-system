import mongoose from 'mongoose';
import bcrypt from 'bcryptjs';
import { env } from '../config/env.js';
import { encrypt, decrypt } from '../config/encryption.js';

const userSchema = new mongoose.Schema({
  username: {
    type: String,
    required: true,
    unique: true,
    trim: true,
    lowercase: true,
  },
  email: {
    type: String,
    required: true,
    unique: true,
    trim: true,
    lowercase: true,
  },
  password: {
    type: String,
    required: true,
    select: false, // Don't include in queries by default
  },
  fullName: {
    type: String,
    required: true,
    trim: true,
  },
  phoneNumber: {
    type: String,
    trim: true,
  },
  roles: [{
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Role',
  }],
  isActive: {
    type: Boolean,
    default: true,
  },

  // Password Security
  passwordExpiresAt: {
    type: Date,
    required: true,
  },
  mustChangePassword: {
    type: Boolean,
    default: false,
  },
  failedLoginAttempts: {
    type: Number,
    default: 0,
  },
  accountLockedUntil: {
    type: Date,
    default: null,
  },
  lastPasswordChange: {
    type: Date,
    default: Date.now,
  },

  // Two-Factor Authentication
  twoFactorEnabled: {
    type: Boolean,
    default: false,
  },
  twoFactorMethod: {
    type: String,
    enum: ['totp', 'email', 'sms', null],
    default: null,
  },
  totpSecret: {
    type: String,
    select: false, // Never send to client
  },
  backupCodes: [{
    code: { type: String },
    used: { type: Boolean, default: false },
  }],

  // Timestamps
  lastLogin: {
    type: Date,
  },
}, {
  timestamps: true,
});

// Indexes
userSchema.index({ username: 1 });
userSchema.index({ email: 1 });

// Fields to encrypt
const ENCRYPTED_FIELDS = [
  'totpSecret',
];

// Pre-save hook: Encrypt sensitive fields
userSchema.pre('save', function(next) {
  try {
    for (const field of ENCRYPTED_FIELDS) {
      if (this.isModified(field) && this[field]) {
        this[field] = encrypt(String(this[field]));
      }
    }
    next();
  } catch (error) {
    console.error('Encryption error:', error);
    next(error);
  }
});

// Hash password before saving
userSchema.pre('save', async function(next) {
  if (!this.isModified('password')) return next();

  try {
    const salt = await bcrypt.genSalt(12);
    this.password = await bcrypt.hash(this.password, salt);

    // Set password expiry (90 days from now)
    this.passwordExpiresAt = new Date(Date.now() + env.PASSWORD_EXPIRY_DAYS * 24 * 60 * 60 * 1000);
    this.lastPasswordChange = new Date();

    next();
  } catch (error) {
    next(error);
  }
});

// Instance Methods

/**
 * Compare password with hashed password
 */
userSchema.methods.comparePassword = async function(candidatePassword) {
  return await bcrypt.compare(candidatePassword, this.password);
};

/**
 * Check if password is expired
 */
userSchema.methods.isPasswordExpired = function() {
  return this.passwordExpiresAt && new Date() > this.passwordExpiresAt;
};

/**
 * Check if account is locked
 */
userSchema.methods.isAccountLocked = function() {
  return this.accountLockedUntil && new Date() < this.accountLockedUntil;
};

/**
 * Increment failed login attempts and lock account if needed
 */
userSchema.methods.incrementFailedLogins = async function() {
  this.failedLoginAttempts += 1;

  if (this.failedLoginAttempts >= env.MAX_LOGIN_ATTEMPTS) {
    this.accountLockedUntil = new Date(Date.now() + env.ACCOUNT_LOCK_DURATION_MINUTES * 60 * 1000);
  }

  await this.save();
};

/**
 * Reset failed login attempts
 */
userSchema.methods.resetFailedLogins = async function() {
  this.failedLoginAttempts = 0;
  this.accountLockedUntil = null;
  await this.save();
};

/**
 * Update last login timestamp
 */
userSchema.methods.updateLastLogin = async function() {
  this.lastLogin = new Date();
  await this.save();
};

// Post-find hooks: Decrypt sensitive fields
userSchema.post('find', function(docs) {
  if (docs && Array.isArray(docs)) {
    docs.forEach(doc => decryptUserFields(doc));
  }
});

userSchema.post('findOne', function(doc) {
  if (doc) {
    decryptUserFields(doc);
  }
});

userSchema.post('findOneAndUpdate', function(doc) {
  if (doc) {
    decryptUserFields(doc);
  }
});

/**
 * Decrypt user fields
 */
function decryptUserFields(doc) {
  if (!doc) return;

  for (const field of ENCRYPTED_FIELDS) {
    if (doc[field]) {
      try {
        // Check if the value looks like encrypted data (format: version:iv:encryptedData)
        // Plain text TOTP secrets won't have this format
        const value = doc[field];
        if (typeof value === 'string' && value.includes(':')) {
          // Attempt to decrypt - it's likely encrypted
          doc[field] = decrypt(value);
        }
        // If it doesn't have colons, it's probably plain text - leave it as-is
        // This handles migration from unencrypted to encrypted storage
      } catch (error) {
        console.error(`Failed to decrypt field '${field}' for user ${doc.username}:`, error.message);
        // On decryption failure, leave the field as-is (it might be plain text)
        // Don't set to null as that would break 2FA for existing users
      }
    }
  }
}

const User = mongoose.model('User', userSchema);

export default User;
