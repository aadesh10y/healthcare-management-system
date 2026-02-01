import express from 'express';
import { authenticate } from '../middleware/auth.js';
import { requirePermission } from '../middleware/rbac.js';
import { asyncHandler } from '../middleware/errorHandler.js';
import { createAuditLog } from '../middleware/auditLog.js';
import { AUDIT_ACTIONS, RESOURCES } from '../utils/constants.js';
import User from '../models/User.js';

const router = express.Router();

/**
 * @route   GET /api/settings/security
 * @desc    Get current user's security settings
 * @access  Private
 */
router.get('/security', authenticate, asyncHandler(async (req, res) => {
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

  res.json({
    success: true,
    data: {
      twoFactorEnabled: user.twoFactorEnabled || false,
      twoFactorMethod: user.twoFactorMethod || null,
      passwordExpiresAt: user.passwordExpiresAt,
      passwordExpired: user.isPasswordExpired(),
      lastPasswordChange: user.lastPasswordChange,
      accountLocked: user.isAccountLocked(),
      accountLockedUntil: user.accountLockedUntil,
      failedLoginAttempts: user.failedLoginAttempts,
      lastLogin: user.lastLogin,
    },
  });
}));

/**
 * @route   GET /api/settings/2fa/status
 * @desc    Get 2FA status for current user
 * @access  Private
 */
router.get('/2fa/status', authenticate, asyncHandler(async (req, res) => {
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

  res.json({
    success: true,
    data: {
      enabled: user.twoFactorEnabled || false,
      method: user.twoFactorMethod || null,
      backupCodesCount: user.backupCodes?.filter(bc => !bc.used).length || 0,
      setupDate: user.twoFactorEnabled ? user.lastPasswordChange : null,
    },
  });
}));

/**
 * @route   POST /api/settings/2fa/regenerate-backup-codes
 * @desc    Regenerate backup codes
 * @access  Private
 */
router.post('/2fa/regenerate-backup-codes', authenticate, asyncHandler(async (req, res) => {
  const { password } = req.body;

  if (!password) {
    return res.status(400).json({
      success: false,
      error: {
        code: 'BAD_REQUEST',
        message: 'Password is required',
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

  if (!user.twoFactorEnabled) {
    return res.status(400).json({
      success: false,
      error: {
        code: 'TWO_FA_NOT_ENABLED',
        message: '2FA is not enabled',
      },
    });
  }

  // Generate new backup codes
  const { generateBackupCodes } = await import('../services/twoFactorService.js');
  const backupCodes = await generateBackupCodes();

  // Update user's backup codes
  user.backupCodes = backupCodes;
  await user.save();

  // Log the regeneration
  await createAuditLog(
    req.user,
    AUDIT_ACTIONS.TWO_FA_BACKUP_CODES_REGENERATED,
    RESOURCES.USER,
    req.user.userId,
    {},
    req
  );

  res.json({
    success: true,
    data: {
      backupCodes: backupCodes.map(bc => bc.plain),
      message: 'Backup codes regenerated successfully. Save these in a secure location.',
    },
  });
}));

/**
 * @route   GET /api/settings/system
 * @desc    Get system-wide settings (Admin only)
 * @access  Private (Admin)
 */
router.get(
  '/system',
  authenticate,
  requirePermission('manage_users'),
  asyncHandler(async (req, res) => {
    const { env } = await import('../config/env.js');

    res.json({
      success: true,
      data: {
        passwordPolicy: {
          expiryDays: parseInt(env.PASSWORD_EXPIRY_DAYS),
          historyCount: parseInt(env.PASSWORD_HISTORY_COUNT),
          maxLoginAttempts: parseInt(env.MAX_LOGIN_ATTEMPTS),
          lockDurationMinutes: parseInt(env.ACCOUNT_LOCK_DURATION_MINUTES),
        },
        twoFactor: {
          issuer: env.TOTP_ISSUER,
          codeExpiryMinutes: parseInt(env.VERIFICATION_CODE_EXPIRY_MINUTES),
          backupCodesCount: parseInt(env.BACKUP_CODES_COUNT),
        },
        jwt: {
          accessExpiry: env.JWT_ACCESS_EXPIRY,
          refreshExpiry: env.JWT_REFRESH_EXPIRY,
        },
        environment: env.NODE_ENV,
      },
    });
  })
);

/**
 * @route   GET /api/settings/sessions
 * @desc    Get active sessions for current user
 * @access  Private
 */
router.get('/sessions', authenticate, asyncHandler(async (req, res) => {
  // For now, return current session info
  // In the future, we can implement session tracking in Redis or database
  res.json({
    success: true,
    data: {
      currentSession: {
        userId: req.user.userId,
        username: req.user.username,
        loginTime: new Date(),
        ipAddress: req.ip,
        userAgent: req.get('user-agent'),
      },
      message: 'Session tracking will be implemented in future updates',
    },
  });
}));

export default router;
