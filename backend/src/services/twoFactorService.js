import speakeasy from 'speakeasy';
import QRCode from 'qrcode';
import crypto from 'crypto';
import bcrypt from 'bcryptjs';
import User from '../models/User.js';
import VerificationCode from '../models/VerificationCode.js';
import { send2FAEmailCode } from './notificationService.js';
import { env } from '../config/env.js';

/**
 * Generate TOTP secret and QR code
 */
export async function generateTOTPSecret(user) {
  try {
    // Get user's primary role for display
    const roleLabel = user.roles && user.roles.length > 0
      ? user.roles[0].name || user.username
      : user.username;

    // Generate secret
    const secret = speakeasy.generateSecret({
      name: `${env.TOTP_ISSUER} (${roleLabel})`,
      issuer: env.TOTP_ISSUER,
    });

    // Generate QR code
    const qrCodeUrl = await QRCode.toDataURL(secret.otpauth_url);

    return {
      secret: secret.base32,
      qrCode: qrCodeUrl,
      otpauthUrl: secret.otpauth_url,
    };

  } catch (error) {
    console.error('Generate TOTP secret error:', error);
    throw error;
  }
}

/**
 * Verify TOTP code
 */
export function verifyTOTPCode(secret, code) {
  try {
    return speakeasy.totp.verify({
      secret,
      encoding: 'base32',
      token: code,
      window: 1, // Allow ±1 time step (30 seconds) for clock drift
    });
  } catch (error) {
    console.error('Verify TOTP error:', error);
    return false;
  }
}

/**
 * Generate 6-digit verification code
 */
function generateVerificationCode() {
  return crypto.randomInt(100000, 999999).toString();
}

/**
 * Send email verification code
 */
export async function sendEmailVerificationCode(user) {
  try {
    // Generate code
    const code = generateVerificationCode();

    // Store in database
    const expiresAt = new Date(Date.now() + env.VERIFICATION_CODE_EXPIRY_MINUTES * 60 * 1000);

    await VerificationCode.create({
      user: user._id,
      code,
      method: 'email',
      expiresAt,
    });

    // Send email
    const result = await send2FAEmailCode(user.email, code, user.fullName);

    return {
      success: result.success,
      message: result.success ? 'Verification code sent to your email' : 'Failed to send email',
    };

  } catch (error) {
    console.error('Send email verification code error:', error);
    return {
      success: false,
      message: 'Failed to send verification code',
    };
  }
}

/**
 * Verify email code
 */
export async function verifyCode(userId, code, method) {
  try {
    // Find valid code
    const verificationCode = await VerificationCode.findOne({
      user: userId,
      code,
      method,
      used: false,
    });

    if (!verificationCode) {
      return { valid: false, error: 'Invalid verification code' };
    }

    if (!verificationCode.isValid()) {
      return { valid: false, error: 'Verification code has expired' };
    }

    // Mark as used
    verificationCode.used = true;
    await verificationCode.save();

    return { valid: true };

  } catch (error) {
    console.error('Verify code error:', error);
    return { valid: false, error: 'Verification failed' };
  }
}

/**
 * Generate backup codes
 */
export async function generateBackupCodes() {
  try {
    const codes = [];

    for (let i = 0; i < env.BACKUP_CODES_COUNT; i++) {
      // Generate 8-character alphanumeric code
      const code = crypto.randomBytes(4).toString('hex').toUpperCase();

      // Hash the code before storing
      const hashedCode = await bcrypt.hash(code, 10);

      codes.push({
        plain: code, // Return to user (only shown once)
        hashed: hashedCode, // Store in database
      });
    }

    return codes;

  } catch (error) {
    console.error('Generate backup codes error:', error);
    throw error;
  }
}

/**
 * Verify backup code
 */
export async function verifyBackupCode(user, code) {
  try {
    // Find unused backup code that matches
    for (const backupCode of user.backupCodes) {
      if (!backupCode.used) {
        const isMatch = await bcrypt.compare(code, backupCode.code);

        if (isMatch) {
          // Mark as used
          backupCode.used = true;
          await user.save();

          return { valid: true };
        }
      }
    }

    return { valid: false, error: 'Invalid or already used backup code' };

  } catch (error) {
    console.error('Verify backup code error:', error);
    return { valid: false, error: 'Verification failed' };
  }
}

/**
 * Enable 2FA for user
 */
export async function enable2FA(userId, method, secret = null) {
  try {
    const user = await User.findById(userId).select('+totpSecret');

    if (!user) {
      throw new Error('User not found');
    }

    // Update user
    user.twoFactorEnabled = true;
    user.twoFactorMethod = method;

    if (method === 'totp' && secret) {
      user.totpSecret = secret;
    }

    // Generate backup codes if first time enabling
    let plainBackupCodes = [];
    if (user.backupCodes.length === 0) {
      const backupCodes = await generateBackupCodes();
      user.backupCodes = backupCodes.map(bc => ({ code: bc.hashed, used: false }));
      plainBackupCodes = backupCodes; // Keep plain codes to return to user
    }

    await user.save();

    return {
      success: true,
      message: '2FA enabled successfully',
      backupCodes: plainBackupCodes, // Return the plain backup codes
    };

  } catch (error) {
    console.error('Enable 2FA error:', error);
    throw error;
  }
}

/**
 * Disable 2FA for user
 */
export async function disable2FA(userId) {
  try {
    const user = await User.findById(userId).select('+totpSecret');

    if (!user) {
      throw new Error('User not found');
    }

    user.twoFactorEnabled = false;
    user.twoFactorMethod = null;
    user.totpSecret = null;
    user.backupCodes = [];

    await user.save();

    return {
      success: true,
      message: '2FA disabled successfully',
    };

  } catch (error) {
    console.error('Disable 2FA error:', error);
    throw error;
  }
}
