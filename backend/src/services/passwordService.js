import bcrypt from 'bcryptjs';
import PasswordHistory from '../models/PasswordHistory.js';
import { env } from '../config/env.js';

/**
 * Validate password strength
 */
export function validatePasswordStrength(password) {
  const errors = [];

  if (password.length < 8) {
    errors.push('Password must be at least 8 characters long');
  }

  if (!/[a-z]/.test(password)) {
    errors.push('Password must contain at least one lowercase letter');
  }

  if (!/[A-Z]/.test(password)) {
    errors.push('Password must contain at least one uppercase letter');
  }

  if (!/\d/.test(password)) {
    errors.push('Password must contain at least one digit');
  }

  if (!/[@$!%*?&]/.test(password)) {
    errors.push('Password must contain at least one special character (@$!%*?&)');
  }

  return {
    valid: errors.length === 0,
    errors,
  };
}

/**
 * Check if password has been used before
 */
export async function checkPasswordHistory(userId, newPassword) {
  try {
    // Get last N passwords from history
    const history = await PasswordHistory
      .find({ user: userId })
      .sort({ createdAt: -1 })
      .limit(env.PASSWORD_HISTORY_COUNT);

    // Check if new password matches any previous password
    for (const record of history) {
      const isMatch = await bcrypt.compare(newPassword, record.passwordHash);
      if (isMatch) {
        return {
          valid: false,
          error: `Password has been used before. Please choose a different password. Cannot reuse last ${env.PASSWORD_HISTORY_COUNT} passwords.`,
        };
      }
    }

    return { valid: true };

  } catch (error) {
    console.error('Password history check error:', error);
    throw error;
  }
}

/**
 * Add password to history
 */
export async function addToPasswordHistory(userId, passwordHash) {
  try {
    await PasswordHistory.create({
      user: userId,
      passwordHash,
    });

    // Keep only last N passwords in history
    const count = await PasswordHistory.countDocuments({ user: userId });

    if (count > env.PASSWORD_HISTORY_COUNT) {
      const toDelete = count - env.PASSWORD_HISTORY_COUNT;

      const oldestRecords = await PasswordHistory
        .find({ user: userId })
        .sort({ createdAt: 1 })
        .limit(toDelete);

      const idsToDelete = oldestRecords.map(r => r._id);

      await PasswordHistory.deleteMany({ _id: { $in: idsToDelete } });
    }

  } catch (error) {
    console.error('Add to password history error:', error);
    throw error;
  }
}

/**
 * Change user password
 */
export async function changePassword(user, currentPassword, newPassword) {
  try {
    // Verify current password
    const isCurrentPasswordValid = await user.comparePassword(currentPassword);

    if (!isCurrentPasswordValid) {
      return {
        success: false,
        error: 'Current password is incorrect',
      };
    }

    // Validate new password strength
    const strengthValidation = validatePasswordStrength(newPassword);

    if (!strengthValidation.valid) {
      return {
        success: false,
        error: 'Password does not meet strength requirements',
        details: strengthValidation.errors,
      };
    }

    // Check password history
    const historyCheck = await checkPasswordHistory(user._id, newPassword);

    if (!historyCheck.valid) {
      return {
        success: false,
        error: historyCheck.error,
      };
    }

    // Update password
    user.password = newPassword; // Will be hashed by pre-save hook
    user.mustChangePassword = false;

    await user.save();

    return { success: true };

  } catch (error) {
    console.error('Change password error:', error);
    throw error;
  }
}
