import express from 'express';
import {
  authenticateUser,
  getUserById,
  refreshAccessToken
} from '../services/authService.js';
import { changePassword } from '../services/passwordService.js';
import { sendPasswordChangeNotification } from '../services/notificationService.js';
import { sendEmailVerificationCode } from '../services/twoFactorService.js';
import { authenticate } from '../middleware/auth.js';
import { validateSchema } from '../utils/validators.js';
import {
  loginSchema,
  changePasswordSchema
} from '../utils/validators.js';
import { asyncHandler } from '../middleware/errorHandler.js';
import { verifyRefreshToken } from '../utils/jwt.js';
import { createAuditLog } from '../middleware/auditLog.js';
import { AUDIT_ACTIONS, RESOURCES } from '../utils/constants.js';
import User from '../models/User.js';

const router = express.Router();

/**
 * POST /api/auth/login
 * Staff login
 */
router.post('/login', validateSchema(loginSchema), asyncHandler(async (req, res) => {
  const { username, password } = req.validated;
  const ipAddress = req.ip;
  const userAgent = req.get('user-agent');

  const result = await authenticateUser(username, password, ipAddress, userAgent);

  if (!result.success) {
    return res.status(401).json(result);
  }

  // If 2FA is required, return specific response
  if (result.requiresTwoFactor) {
    // Auto-send email code when method is email
    if (result.twoFactorMethod === 'email') {
      const user = await User.findById(result.userId);
      if (user) {
        await sendEmailVerificationCode(user);
      }
    }

    return res.json({
      success: true,
      requiresTwoFactor: true,
      twoFactorMethod: result.twoFactorMethod,
      userId: result.userId,
      username: result.username,
      message: result.twoFactorMethod === 'email'
        ? 'A verification code has been sent to your email'
        : 'Please provide 2FA verification code',
    });
  }

  // If 2FA setup is required (mandatory for staff)
  if (result.requires2FASetup) {
    return res.json({
      success: true,
      requires2FASetup: true,
      userId: result.userId,
      username: result.username,
      email: result.email,
      message: result.message,
    });
  }

  // Successful login without 2FA
  res.json({
    success: true,
    data: {
      user: result.user,
      accessToken: result.accessToken,
      refreshToken: result.refreshToken,
    },
    passwordExpired: result.passwordExpired,
    mustChangePassword: result.mustChangePassword,
  });
}));

/**
 * POST /api/auth/refresh
 * Refresh access token
 */
router.post('/refresh', asyncHandler(async (req, res) => {
  const { refreshToken } = req.body;

  if (!refreshToken) {
    return res.status(400).json({
      success: false,
      error: {
        code: 'BAD_REQUEST',
        message: 'Refresh token is required',
      },
    });
  }

  // Verify refresh token
  const decoded = verifyRefreshToken(refreshToken);

  // Generate new access token
  const newAccessToken = await refreshAccessToken(decoded.userId);

  res.json({
    success: true,
    data: {
      accessToken: newAccessToken,
    },
  });
}));

/**
 * POST /api/auth/logout
 * Logout user
 */
router.post('/logout', authenticate, asyncHandler(async (req, res) => {
  // Log logout action
  await createAuditLog(
    req.user,
    AUDIT_ACTIONS.LOGOUT,
    RESOURCES.USER,
    req.user.userId,
    {},
    req
  );

  res.json({
    success: true,
    message: 'Logged out successfully',
  });
}));

/**
 * GET /api/auth/profile
 * Get current user profile
 */
router.get('/profile', authenticate, asyncHandler(async (req, res) => {
  const user = await getUserById(req.user.userId);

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
    data: user,
  });
}));

/**
 * PUT /api/auth/change-password
 * Change password
 */
router.put('/change-password', authenticate, validateSchema(changePasswordSchema), asyncHandler(async (req, res) => {
  const { currentPassword, newPassword } = req.validated;

  // Get user with password field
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

  // Change password
  const result = await changePassword(user, currentPassword, newPassword);

  if (!result.success) {
    return res.status(400).json({
      success: false,
      error: {
        code: 'PASSWORD_CHANGE_FAILED',
        message: result.error,
        details: result.details,
      },
    });
  }

  // Log password change
  await createAuditLog(
    req.user,
    AUDIT_ACTIONS.PASSWORD_CHANGE,
    RESOURCES.USER,
    req.user.userId,
    {},
    req
  );

  // Send notification email
  sendPasswordChangeNotification(user.email, user.fullName)
    .catch(err => console.error('Failed to send password change notification:', err));

  res.json({
    success: true,
    message: 'Password changed successfully',
  });
}));

/**
 * PUT /api/auth/profile
 * Update profile (email, full name, phone)
 */
router.put('/profile', authenticate, asyncHandler(async (req, res) => {
  const { email, fullName, phoneNumber } = req.body;

  const updateData = {};
  if (email) updateData.email = email;
  if (fullName) updateData.fullName = fullName;
  if (phoneNumber !== undefined) updateData.phoneNumber = phoneNumber;

  const user = await User.findByIdAndUpdate(
    req.user.userId,
    updateData,
    { new: true, runValidators: true }
  );

  if (!user) {
    return res.status(404).json({
      success: false,
      error: {
        code: 'NOT_FOUND',
        message: 'User not found',
      },
    });
  }

  // Log profile update
  await createAuditLog(
    req.user,
    AUDIT_ACTIONS.UPDATE,
    RESOURCES.USER,
    req.user.userId,
    { updated: Object.keys(updateData) },
    req
  );

  const updatedUser = await getUserById(user._id);

  res.json({
    success: true,
    data: updatedUser,
    message: 'Profile updated successfully',
  });
}));

export default router;
