import express from 'express';
import { authenticate } from '../middleware/auth.js';
import { asyncHandler } from '../middleware/errorHandler.js';
import { createAuditLog } from '../middleware/auditLog.js';
import { AUDIT_ACTIONS, RESOURCES } from '../utils/constants.js';
import {
  generateTOTPSecret,
  verifyTOTPCode,
  sendEmailVerificationCode,
  verifyCode,
  generateBackupCodes,
  enable2FA,
  disable2FA,
} from '../services/twoFactorService.js';
import {
  verify2FAAndAuthenticate,
} from '../services/authService.js';
import User from '../models/User.js';

const router = express.Router();

/**
 * POST /api/2fa/verify
 * Verify 2FA code during login
 */
router.post('/verify', asyncHandler(async (req, res) => {
  const { userId, code, method } = req.body;

  if (!userId || !code || !method) {
    return res.status(400).json({
      success: false,
      error: {
        code: 'BAD_REQUEST',
        message: 'userId, code, and method are required',
      },
    });
  }

  const user = await User.findById(userId).select('+totpSecret');

  if (!user) {
    return res.status(404).json({
      success: false,
      error: {
        code: 'NOT_FOUND',
        message: 'User not found',
      },
    });
  }

  // Debug logging
  console.log('2FA Verification Debug:');
  console.log('- User:', user.username);
  console.log('- Method:', method);
  console.log('- TOTP Secret exists:', !!user.totpSecret);
  console.log('- TOTP Secret length:', user.totpSecret?.length);
  console.log('- TOTP Secret (first 10 chars):', user.totpSecret?.substring(0, 10));
  console.log('- Code:', code);

  let isValid = false;

  // Verify based on method
  switch (method) {
    case 'totp':
      isValid = verifyTOTPCode(user.totpSecret, code);
      console.log('- TOTP verification result:', isValid);
      break;

    case 'email':
      const emailResult = await verifyCode(userId, code, 'email');
      isValid = emailResult.valid;
      break;

    case 'backup':
      const backupResult = await verifyBackupCode(user, code);
      isValid = backupResult.valid;
      break;

    default:
      return res.status(400).json({
        success: false,
        error: {
          code: 'INVALID_METHOD',
          message: 'Invalid 2FA method',
        },
      });
  }

  if (!isValid) {
    // Log failed attempt
    await createAuditLog(
      { userId: user._id, username: user.username },
      AUDIT_ACTIONS.TWO_FA_FAILED,
      RESOURCES.USER,
      user._id,
      { method },
      req
    );

    // Increment failed attempts
    await user.incrementFailedLogins();

    return res.status(401).json({
      success: false,
      error: {
        code: 'INVALID_CODE',
        message: 'Invalid verification code',
      },
    });
  }

  // Log successful 2FA
  await createAuditLog(
    { userId: user._id, username: user.username },
    AUDIT_ACTIONS.TWO_FA_VERIFY,
    RESOURCES.USER,
    user._id,
    { method },
    req
  );

  // Complete authentication
  const result = await verify2FAAndAuthenticate(
    userId,
    req.ip,
    req.get('user-agent')
  );

  res.json({
    success: true,
    data: {
      user: result.user,
      accessToken: result.accessToken,
      refreshToken: result.refreshToken,
    },
  });
}));

/**
 * POST /api/2fa/setup/totp
 * Generate TOTP secret and QR code
 */
router.post('/setup/totp', authenticate, asyncHandler(async (req, res) => {
  const user = await User.findById(req.user.userId).populate('roles');

  if (!user) {
    return res.status(404).json({
      success: false,
      error: {
        code: 'NOT_FOUND',
        message: 'User not found',
      },
    });
  }

  const totpData = await generateTOTPSecret(user);

  res.json({
    success: true,
    data: {
      secret: totpData.secret,
      qrCode: totpData.qrCode,
      message: 'Scan the QR code with your authenticator app and verify with a code',
    },
  });
}));

/**
 * POST /api/2fa/verify/totp
 * Verify TOTP code and enable TOTP 2FA
 */
router.post('/verify/totp', authenticate, asyncHandler(async (req, res) => {
  const { secret, code } = req.body;

  if (!secret || !code) {
    return res.status(400).json({
      success: false,
      error: {
        code: 'BAD_REQUEST',
        message: 'Secret and code are required',
      },
    });
  }

  // Verify the code
  const isValid = verifyTOTPCode(secret, code);

  if (!isValid) {
    return res.status(400).json({
      success: false,
      error: {
        code: 'INVALID_CODE',
        message: 'Invalid verification code',
      },
    });
  }

  // Enable 2FA
  const result = await enable2FA(req.user.userId, 'totp', secret);

  // Log 2FA setup
  await createAuditLog(
    req.user,
    AUDIT_ACTIONS.TWO_FA_SETUP,
    RESOURCES.USER,
    req.user.userId,
    { method: 'totp' },
    req
  );

  res.json({
    success: true,
    data: {
      backupCodes: result.backupCodes.map(bc => bc.plain),
      message: 'TOTP 2FA enabled successfully. Save your backup codes in a secure location.',
    },
  });
}));

/**
 * POST /api/2fa/setup/email
 * Enable email 2FA
 */
router.post('/setup/email', authenticate, asyncHandler(async (req, res) => {
  const user = await User.findById(req.user.userId);

  if (!user) {
    return res.status(404).json({
      success: false,
      error: {
        code: 'NOT_FOUND',
        message: 'User not found',
      },
    });
  }

  if (!user.email) {
    return res.status(400).json({
      success: false,
      error: {
        code: 'EMAIL_REQUIRED',
        message: 'Email address is required for email 2FA',
      },
    });
  }

  // Send test code
  const result = await sendEmailVerificationCode(user);

  if (!result.success) {
    return res.status(500).json({
      success: false,
      error: {
        code: 'EMAIL_SEND_FAILED',
        message: result.message,
      },
    });
  }

  res.json({
    success: true,
    data: {
      message: 'Verification code sent to your email. Please verify to enable email 2FA.',
    },
  });
}));

/**
 * POST /api/2fa/verify/email
 * Verify email code and enable email 2FA
 */
router.post('/verify/email', authenticate, asyncHandler(async (req, res) => {
  const { code } = req.body;

  if (!code) {
    return res.status(400).json({
      success: false,
      error: {
        code: 'BAD_REQUEST',
        message: 'Verification code is required',
      },
    });
  }

  // Verify code
  const result = await verifyCode(req.user.userId, code, 'email');

  if (!result.valid) {
    return res.status(400).json({
      success: false,
      error: {
        code: 'INVALID_CODE',
        message: result.error,
      },
    });
  }

  // Enable 2FA
  const enableResult = await enable2FA(req.user.userId, 'email');

  // Log 2FA setup
  await createAuditLog(
    req.user,
    AUDIT_ACTIONS.TWO_FA_SETUP,
    RESOURCES.USER,
    req.user.userId,
    { method: 'email' },
    req
  );

  res.json({
    success: true,
    data: {
      backupCodes: enableResult.backupCodes.map(bc => bc.plain),
      message: 'Email 2FA enabled successfully. Save your backup codes in a secure location.',
    },
  });
}));

/**
 * POST /api/2fa/switch/initiate
 * Start switching 2FA method (requires authentication)
 */
router.post('/switch/initiate', authenticate, asyncHandler(async (req, res) => {
  const { targetMethod } = req.body;

  if (!targetMethod || !['totp', 'email'].includes(targetMethod)) {
    return res.status(400).json({
      success: false,
      error: {
        code: 'BAD_REQUEST',
        message: 'targetMethod must be "totp" or "email"',
      },
    });
  }

  const user = await User.findById(req.user.userId).populate('roles');

  if (!user) {
    return res.status(404).json({
      success: false,
      error: { code: 'NOT_FOUND', message: 'User not found' },
    });
  }

  if (user.twoFactorMethod === targetMethod) {
    return res.status(400).json({
      success: false,
      error: {
        code: 'SAME_METHOD',
        message: `2FA is already set to ${targetMethod}`,
      },
    });
  }

  if (targetMethod === 'totp') {
    const totpData = await generateTOTPSecret(user);
    return res.json({
      success: true,
      data: {
        method: 'totp',
        secret: totpData.secret,
        qrCode: totpData.qrCode,
        message: 'Scan the QR code with your authenticator app and verify with a code',
      },
    });
  }

  // Email method
  if (!user.email) {
    return res.status(400).json({
      success: false,
      error: { code: 'EMAIL_REQUIRED', message: 'Email address is required for email 2FA' },
    });
  }

  const result = await sendEmailVerificationCode(user);

  if (!result.success) {
    return res.status(500).json({
      success: false,
      error: { code: 'EMAIL_SEND_FAILED', message: result.message },
    });
  }

  res.json({
    success: true,
    data: {
      method: 'email',
      email: user.email.replace(/(.{2})(.*)(@.*)/, '$1***$3'),
      message: 'Verification code sent to your email',
    },
  });
}));

/**
 * POST /api/2fa/switch/verify
 * Verify code and complete 2FA method switch
 */
router.post('/switch/verify', authenticate, asyncHandler(async (req, res) => {
  const { targetMethod, code, secret } = req.body;

  if (!targetMethod || !code) {
    return res.status(400).json({
      success: false,
      error: {
        code: 'BAD_REQUEST',
        message: 'targetMethod and code are required',
      },
    });
  }

  const user = await User.findById(req.user.userId).select('+totpSecret');

  if (!user) {
    return res.status(404).json({
      success: false,
      error: { code: 'NOT_FOUND', message: 'User not found' },
    });
  }

  let isValid = false;

  if (targetMethod === 'totp') {
    if (!secret) {
      return res.status(400).json({
        success: false,
        error: { code: 'BAD_REQUEST', message: 'secret is required for TOTP switch' },
      });
    }
    isValid = verifyTOTPCode(secret, code);
  } else if (targetMethod === 'email') {
    const result = await verifyCode(req.user.userId, code, 'email');
    isValid = result.valid;
  }

  if (!isValid) {
    return res.status(400).json({
      success: false,
      error: { code: 'INVALID_CODE', message: 'Invalid verification code' },
    });
  }

  // Switch the method
  const enableResult = await enable2FA(
    req.user.userId,
    targetMethod,
    targetMethod === 'totp' ? secret : null
  );

  // Clear TOTP secret if switching to email
  if (targetMethod === 'email') {
    user.totpSecret = null;
    await user.save();
  }

  await createAuditLog(
    req.user,
    AUDIT_ACTIONS.TWO_FA_SETUP,
    RESOURCES.USER,
    req.user.userId,
    { action: 'switched', newMethod: targetMethod },
    req
  );

  res.json({
    success: true,
    data: {
      method: targetMethod,
      message: `2FA switched to ${targetMethod === 'totp' ? 'Authenticator App' : 'Email'} successfully`,
    },
  });
}));

/**
 * POST /api/2fa/disable
 * Disable 2FA (requires password confirmation)
 */
router.post('/disable', authenticate, asyncHandler(async (req, res) => {
  const { password } = req.body;

  if (!password) {
    return res.status(400).json({
      success: false,
      error: {
        code: 'BAD_REQUEST',
        message: 'Password is required to disable 2FA',
      },
    });
  }

  const user = await User.findById(req.user.userId).select('+password');

  if (!user) {
    return res.status(404).json({
      success: false,
      error: {
        code: 'NOT_FOUND',
        message: 'User not found',
      },
    });
  }

  // Staff members cannot disable 2FA (mandatory policy)
  const isAdmin = req.user.roles && req.user.roles.includes('Admin');
  if (!isAdmin) {
    return res.status(403).json({
      success: false,
      error: {
        code: 'FORBIDDEN',
        message: '2FA is mandatory for all staff members and cannot be disabled',
      },
    });
  }

  // Verify password
  const isPasswordValid = await user.comparePassword(password);

  if (!isPasswordValid) {
    return res.status(401).json({
      success: false,
      error: {
        code: 'INVALID_PASSWORD',
        message: 'Invalid password',
      },
    });
  }

  // Disable 2FA
  await disable2FA(req.user.userId);

  // Log 2FA disable
  await createAuditLog(
    req.user,
    AUDIT_ACTIONS.TWO_FA_SETUP,
    RESOURCES.USER,
    req.user.userId,
    { action: 'disabled' },
    req
  );

  res.json({
    success: true,
    message: '2FA disabled successfully',
  });
}));

/**
 * GET /api/2fa/backup-codes
 * Regenerate backup codes
 */
router.get('/backup-codes', authenticate, asyncHandler(async (req, res) => {
  const user = await User.findById(req.user.userId);

  if (!user) {
    return res.status(404).json({
      success: false,
      error: {
        code: 'NOT_FOUND',
        message: 'User not found',
      },
    });
  }

  if (!user.twoFactorEnabled) {
    return res.status(400).json({
      success: false,
      error: {
        code: 'TWO_FA_NOT_ENABLED',
        message: '2FA must be enabled to generate backup codes',
      },
    });
  }

  // Generate new backup codes
  const backupCodes = await generateBackupCodes();
  user.backupCodes = backupCodes.map(bc => ({ code: bc.hashed, used: false }));
  await user.save();

  res.json({
    success: true,
    data: {
      backupCodes: backupCodes.map(bc => bc.plain),
      message: 'New backup codes generated. Previous codes are now invalid.',
    },
  });
}));

/**
 * POST /api/2fa/setup/mandatory
 * Start mandatory 2FA setup (no authentication required)
 */
router.post('/setup/mandatory', asyncHandler(async (req, res) => {
  const { userId, username } = req.body;

  if (!userId || !username) {
    return res.status(400).json({
      success: false,
      error: {
        code: 'BAD_REQUEST',
        message: 'userId and username are required',
      },
    });
  }

  const user = await User.findById(userId).populate('roles');

  if (!user || user.username !== username) {
    return res.status(404).json({
      success: false,
      error: {
        code: 'NOT_FOUND',
        message: 'User not found',
      },
    });
  }

  // Generate TOTP secret and QR code
  const { secret, qrCode } = await generateTOTPSecret(user);

  res.json({
    success: true,
    data: {
      secret,
      qrCode,
      message: 'Scan the QR code with your authenticator app',
    },
  });
}));

/**
 * POST /api/2fa/verify/mandatory
 * Verify and enable mandatory 2FA setup (no authentication required)
 */
router.post('/verify/mandatory', asyncHandler(async (req, res) => {
  const { userId, secret, code } = req.body;

  if (!userId || !secret || !code) {
    return res.status(400).json({
      success: false,
      error: {
        code: 'BAD_REQUEST',
        message: 'userId, secret, and code are required',
      },
    });
  }

  const user = await User.findById(userId);

  if (!user) {
    return res.status(404).json({
      success: false,
      error: {
        code: 'NOT_FOUND',
        message: 'User not found',
      },
    });
  }

  // Verify the TOTP code
  const isValid = verifyTOTPCode(secret, code);

  if (!isValid) {
    return res.status(400).json({
      success: false,
      error: {
        code: 'INVALID_CODE',
        message: 'Invalid verification code',
      },
    });
  }

  // Enable 2FA and generate backup codes
  const result = await enable2FA(user._id, 'totp', secret);

  // Log the 2FA setup
  await createAuditLog(
    { userId: user._id, username: user.username },
    AUDIT_ACTIONS.TWO_FA_SETUP,
    RESOURCES.USER,
    user._id,
    { method: 'totp', mandatory: true },
    req
  );

  res.json({
    success: true,
    data: {
      backupCodes: result.backupCodes.map(bc => bc.plain),
      message: 'TOTP 2FA enabled successfully',
    },
  });
}));

/**
 * POST /api/2fa/complete-mandatory-setup
 * Complete mandatory 2FA setup and return authentication tokens
 */
router.post('/complete-mandatory-setup', asyncHandler(async (req, res) => {
  const { userId } = req.body;

  if (!userId) {
    return res.status(400).json({
      success: false,
      error: {
        code: 'BAD_REQUEST',
        message: 'userId is required',
      },
    });
  }

  // Authenticate the user now that 2FA is set up
  const result = await verify2FAAndAuthenticate(userId);

  if (!result.success) {
    return res.status(500).json({
      success: false,
      error: {
        code: 'AUTH_FAILED',
        message: 'Failed to complete authentication',
      },
    });
  }

  res.json({
    success: true,
    data: {
      user: result.user,
      accessToken: result.accessToken,
      refreshToken: result.refreshToken,
    },
  });
}));

/**
 * POST /api/2fa/send-email-code
 * Send email verification code (unauthenticated - for login flow)
 */
router.post('/send-email-code', asyncHandler(async (req, res) => {
  const { userId } = req.body;

  if (!userId) {
    return res.status(400).json({
      success: false,
      error: {
        code: 'BAD_REQUEST',
        message: 'userId is required',
      },
    });
  }

  const user = await User.findById(userId);

  if (!user) {
    return res.status(404).json({
      success: false,
      error: {
        code: 'NOT_FOUND',
        message: 'User not found',
      },
    });
  }

  if (!user.email) {
    return res.status(400).json({
      success: false,
      error: {
        code: 'EMAIL_REQUIRED',
        message: 'User does not have an email address configured',
      },
    });
  }

  const result = await sendEmailVerificationCode(user);

  if (!result.success) {
    return res.status(500).json({
      success: false,
      error: {
        code: 'EMAIL_SEND_FAILED',
        message: result.message,
      },
    });
  }

  res.json({
    success: true,
    data: {
      message: 'Verification code sent to your email',
    },
  });
}));

/**
 * POST /api/2fa/setup/mandatory-email
 * Start mandatory email 2FA setup (no authentication required)
 */
router.post('/setup/mandatory-email', asyncHandler(async (req, res) => {
  const { userId, username } = req.body;

  if (!userId || !username) {
    return res.status(400).json({
      success: false,
      error: {
        code: 'BAD_REQUEST',
        message: 'userId and username are required',
      },
    });
  }

  const user = await User.findById(userId);

  if (!user || user.username !== username) {
    return res.status(404).json({
      success: false,
      error: {
        code: 'NOT_FOUND',
        message: 'User not found',
      },
    });
  }

  if (!user.email) {
    return res.status(400).json({
      success: false,
      error: {
        code: 'EMAIL_REQUIRED',
        message: 'Email address is required for email 2FA',
      },
    });
  }

  const result = await sendEmailVerificationCode(user);

  if (!result.success) {
    return res.status(500).json({
      success: false,
      error: {
        code: 'EMAIL_SEND_FAILED',
        message: result.message,
      },
    });
  }

  res.json({
    success: true,
    data: {
      email: user.email.replace(/(.{2})(.*)(@.*)/, '$1***$3'),
      message: 'Verification code sent to your email',
    },
  });
}));

/**
 * POST /api/2fa/verify/mandatory-email
 * Verify email code and enable email 2FA (no authentication required)
 */
router.post('/verify/mandatory-email', asyncHandler(async (req, res) => {
  const { userId, code } = req.body;

  if (!userId || !code) {
    return res.status(400).json({
      success: false,
      error: {
        code: 'BAD_REQUEST',
        message: 'userId and code are required',
      },
    });
  }

  const user = await User.findById(userId);

  if (!user) {
    return res.status(404).json({
      success: false,
      error: {
        code: 'NOT_FOUND',
        message: 'User not found',
      },
    });
  }

  const result = await verifyCode(userId, code, 'email');

  if (!result.valid) {
    return res.status(400).json({
      success: false,
      error: {
        code: 'INVALID_CODE',
        message: result.error,
      },
    });
  }

  const enableResult = await enable2FA(user._id, 'email');

  await createAuditLog(
    { userId: user._id, username: user.username },
    AUDIT_ACTIONS.TWO_FA_SETUP,
    RESOURCES.USER,
    user._id,
    { method: 'email', mandatory: true },
    req
  );

  res.json({
    success: true,
    data: {
      backupCodes: enableResult.backupCodes.map(bc => bc.plain),
      message: 'Email 2FA enabled successfully',
    },
  });
}));

export default router;
