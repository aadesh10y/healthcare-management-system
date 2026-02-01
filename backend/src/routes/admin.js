import express from 'express';
import User from '../models/User.js';
import Role from '../models/Role.js';
import AuditLog from '../models/AuditLog.js';
import Patient from '../models/Patient.js';
import { authenticate } from '../middleware/auth.js';
import { requirePermission } from '../middleware/rbac.js';
import { validateRequest } from '../middleware/validation.js';
import { createUserSchema, updateUserSchema } from '../utils/validators.js';
import bcrypt from 'bcryptjs';
import crypto from 'crypto';
import { z } from 'zod';
import { sendPatientPortalCredentials } from '../services/notificationService.js';
import { env } from '../config/env.js';

const router = express.Router();

// All admin routes require authentication
router.use(authenticate);

/**
 * @route   GET /api/admin/users
 * @desc    Get all users with pagination
 * @access  Private (manage_users permission)
 */
router.get('/users', requirePermission('manage_users'), async (req, res) => {
  try {
    const page = parseInt(req.query.page) || 1;
    const limit = parseInt(req.query.limit) || 10;
    const skip = (page - 1) * limit;
    const search = req.query.search || '';

    // Build search query
    const searchQuery = search
      ? {
          $or: [
            { username: { $regex: search, $options: 'i' } },
            { email: { $regex: search, $options: 'i' } },
            { fullName: { $regex: search, $options: 'i' } },
          ],
        }
      : {};

    const [users, total] = await Promise.all([
      User.find(searchQuery)
        .select('-password -totpSecret -backupCodes')
        .populate('roles', 'name description')
        .sort({ createdAt: -1 })
        .skip(skip)
        .limit(limit),
      User.countDocuments(searchQuery),
    ]);

    res.json({
      success: true,
      data: {
        users,
        pagination: {
          total,
          page,
          pages: Math.ceil(total / limit),
          limit,
        },
      },
    });
  } catch (error) {
    console.error('Get users error:', error);
    res.status(500).json({
      success: false,
      error: {
        code: 'SERVER_ERROR',
        message: 'Failed to fetch users',
      },
    });
  }
});

/**
 * @route   GET /api/admin/users/:id
 * @desc    Get user by ID
 * @access  Private (manage_users permission)
 */
router.get('/users/:id', requirePermission('manage_users'), async (req, res) => {
  try {
    const user = await User.findById(req.params.id)
      .select('-password -totpSecret -backupCodes')
      .populate('roles');

    if (!user) {
      return res.status(404).json({
        success: false,
        error: {
          code: 'USER_NOT_FOUND',
          message: 'User not found',
        },
      });
    }

    res.json({
      success: true,
      data: user,
    });
  } catch (error) {
    console.error('Get user error:', error);
    res.status(500).json({
      success: false,
      error: {
        code: 'SERVER_ERROR',
        message: 'Failed to fetch user',
      },
    });
  }
});

/**
 * @route   POST /api/admin/users
 * @desc    Create new user
 * @access  Private (manage_users permission)
 */
router.post(
  '/users',
  requirePermission('manage_users'),
  validateRequest(createUserSchema),
  async (req, res) => {
    try {
      const { username, email, password, fullName, roles, phoneNumber } = req.body;

      // Check if user already exists
      const existingUser = await User.findOne({
        $or: [{ username }, { email }],
      });

      if (existingUser) {
        return res.status(400).json({
          success: false,
          error: {
            code: 'USER_EXISTS',
            message:
              existingUser.username === username
                ? 'Username already exists'
                : 'Email already exists',
          },
        });
      }

      // Validate roles exist
      if (roles && roles.length > 0) {
        const roleObjects = await Role.find({ _id: { $in: roles } });
        if (roleObjects.length !== roles.length) {
          return res.status(400).json({
            success: false,
            error: {
              code: 'INVALID_ROLES',
              message: 'One or more roles are invalid',
            },
          });
        }
      }

      // Hash password
      const hashedPassword = await bcrypt.hash(password, 12);

      // Create user with password expiry (90 days from now)
      const passwordExpiresAt = new Date();
      passwordExpiresAt.setDate(passwordExpiresAt.getDate() + 90);

      const user = new User({
        username,
        email,
        password: hashedPassword,
        fullName,
        roles: roles || [],
        phoneNumber,
        passwordExpiresAt,
        isActive: true,
        mustChangePassword: true, // Force password change on first login
      });

      await user.save();

      // Add to password history
      const PasswordHistory = (await import('../models/PasswordHistory.js')).default;
      await PasswordHistory.create({
        userId: user._id,
        passwordHash: hashedPassword,
      });

      // Populate roles before sending response
      await user.populate('roles');

      res.status(201).json({
        success: true,
        data: {
          _id: user._id,
          username: user.username,
          email: user.email,
          fullName: user.fullName,
          roles: user.roles,
          isActive: user.isActive,
          createdAt: user.createdAt,
        },
        message: 'User created successfully. User must change password on first login.',
      });
    } catch (error) {
      console.error('Create user error:', error);
      res.status(500).json({
        success: false,
        error: {
          code: 'SERVER_ERROR',
          message: 'Failed to create user',
        },
      });
    }
  }
);

/**
 * @route   PUT /api/admin/users/:id
 * @desc    Update user
 * @access  Private (manage_users permission)
 */
router.put(
  '/users/:id',
  requirePermission('manage_users'),
  validateRequest(updateUserSchema),
  async (req, res) => {
    try {
      const { fullName, email, roles, phoneNumber } = req.body;

      const user = await User.findById(req.params.id);

      if (!user) {
        return res.status(404).json({
          success: false,
          error: {
            code: 'USER_NOT_FOUND',
            message: 'User not found',
          },
        });
      }

      // Check if email is being changed to an existing email
      if (email && email !== user.email) {
        const existingUser = await User.findOne({ email });
        if (existingUser) {
          return res.status(400).json({
            success: false,
            error: {
              code: 'EMAIL_EXISTS',
              message: 'Email already exists',
            },
          });
        }
      }

      // Validate roles if provided
      if (roles && roles.length > 0) {
        const roleObjects = await Role.find({ _id: { $in: roles } });
        if (roleObjects.length !== roles.length) {
          return res.status(400).json({
            success: false,
            error: {
              code: 'INVALID_ROLES',
              message: 'One or more roles are invalid',
            },
          });
        }
        user.roles = roles;
      }

      // Update fields
      if (fullName) user.fullName = fullName;
      if (email) user.email = email;
      if (phoneNumber !== undefined) user.phoneNumber = phoneNumber;

      await user.save();
      await user.populate('roles');

      res.json({
        success: true,
        data: {
          _id: user._id,
          username: user.username,
          email: user.email,
          fullName: user.fullName,
          roles: user.roles,
          isActive: user.isActive,
          phoneNumber: user.phoneNumber,
        },
        message: 'User updated successfully',
      });
    } catch (error) {
      console.error('Update user error:', error);
      res.status(500).json({
        success: false,
        error: {
          code: 'SERVER_ERROR',
          message: 'Failed to update user',
        },
      });
    }
  }
);

/**
 * @route   POST /api/admin/users/:id/unlock
 * @desc    Unlock a locked user account
 * @access  Private (manage_users permission)
 */
router.post('/users/:id/unlock', requirePermission('manage_users'), async (req, res) => {
  try {
    const user = await User.findById(req.params.id);

    if (!user) {
      return res.status(404).json({
        success: false,
        error: {
          code: 'USER_NOT_FOUND',
          message: 'User not found',
        },
      });
    }

    user.failedLoginAttempts = 0;
    user.accountLockedUntil = null;
    await user.save();

    res.json({
      success: true,
      message: 'User account unlocked successfully',
    });
  } catch (error) {
    console.error('Unlock user error:', error);
    res.status(500).json({
      success: false,
      error: {
        code: 'SERVER_ERROR',
        message: 'Failed to unlock user account',
      },
    });
  }
});

/**
 * @route   POST /api/admin/users/:id/toggle-status
 * @desc    Activate or deactivate user account
 * @access  Private (manage_users permission)
 */
router.post('/users/:id/toggle-status', requirePermission('manage_users'), async (req, res) => {
  try {
    const user = await User.findById(req.params.id);

    if (!user) {
      return res.status(404).json({
        success: false,
        error: {
          code: 'USER_NOT_FOUND',
          message: 'User not found',
        },
      });
    }

    // Prevent deactivating yourself
    if (user._id.toString() === req.user._id.toString()) {
      return res.status(400).json({
        success: false,
        error: {
          code: 'CANNOT_DEACTIVATE_SELF',
          message: 'You cannot deactivate your own account',
        },
      });
    }

    user.isActive = !user.isActive;
    await user.save();

    res.json({
      success: true,
      data: {
        isActive: user.isActive,
      },
      message: `User ${user.isActive ? 'activated' : 'deactivated'} successfully`,
    });
  } catch (error) {
    console.error('Toggle user status error:', error);
    res.status(500).json({
      success: false,
      error: {
        code: 'SERVER_ERROR',
        message: 'Failed to toggle user status',
      },
    });
  }
});

/**
 * @route   POST /api/admin/users/:id/reset-password
 * @desc    Reset user password (admin)
 * @access  Private (manage_users permission)
 */
router.post('/users/:id/reset-password', requirePermission('manage_users'), async (req, res) => {
  try {
    const { newPassword } = req.body;

    if (!newPassword || newPassword.length < 8) {
      return res.status(400).json({
        success: false,
        error: {
          code: 'INVALID_PASSWORD',
          message: 'Password must be at least 8 characters',
        },
      });
    }

    const user = await User.findById(req.params.id);

    if (!user) {
      return res.status(404).json({
        success: false,
        error: {
          code: 'USER_NOT_FOUND',
          message: 'User not found',
        },
      });
    }

    // Hash new password
    const hashedPassword = await bcrypt.hash(newPassword, 12);

    // Update password and set expiry
    user.password = hashedPassword;
    user.mustChangePassword = true;
    const passwordExpiresAt = new Date();
    passwordExpiresAt.setDate(passwordExpiresAt.getDate() + 90);
    user.passwordExpiresAt = passwordExpiresAt;

    await user.save();

    // Add to password history
    const PasswordHistory = (await import('../models/PasswordHistory.js')).default;
    await PasswordHistory.create({
      userId: user._id,
      passwordHash: hashedPassword,
    });

    res.json({
      success: true,
      message: 'Password reset successfully. User must change password on next login.',
    });
  } catch (error) {
    console.error('Reset password error:', error);
    res.status(500).json({
      success: false,
      error: {
        code: 'SERVER_ERROR',
        message: 'Failed to reset password',
      },
    });
  }
});

/**
 * @route   GET /api/admin/roles
 * @desc    Get all roles with their permissions
 * @access  Private (manage_roles or manage_users permission)
 */
router.get('/roles', requirePermission('manage_roles'), async (req, res) => {
  try {
    const roles = await Role.find().sort({ name: 1 });

    res.json({
      success: true,
      data: roles,
    });
  } catch (error) {
    console.error('Get roles error:', error);
    res.status(500).json({
      success: false,
      error: {
        code: 'SERVER_ERROR',
        message: 'Failed to fetch roles',
      },
    });
  }
});

/**
 * @route   GET /api/admin/roles/:id
 * @desc    Get role by ID
 * @access  Private (manage_roles permission)
 */
router.get('/roles/:id', requirePermission('manage_roles'), async (req, res) => {
  try {
    const role = await Role.findById(req.params.id);

    if (!role) {
      return res.status(404).json({
        success: false,
        error: {
          code: 'ROLE_NOT_FOUND',
          message: 'Role not found',
        },
      });
    }

    // Get count of users with this role
    const userCount = await User.countDocuments({ roles: role._id });

    res.json({
      success: true,
      data: {
        ...role.toObject(),
        userCount,
      },
    });
  } catch (error) {
    console.error('Get role error:', error);
    res.status(500).json({
      success: false,
      error: {
        code: 'SERVER_ERROR',
        message: 'Failed to fetch role',
      },
    });
  }
});

/**
 * @route   GET /api/admin/audit-logs
 * @desc    Get audit logs with filtering
 * @access  Private (view_audit_logs permission)
 */
router.get('/audit-logs', requirePermission('view_audit_logs'), async (req, res) => {
  try {
    const page = parseInt(req.query.page) || 1;
    const limit = parseInt(req.query.limit) || 20;
    const skip = (page - 1) * limit;

    // Build filter query
    const filter = {};

    if (req.query.userId) {
      filter.userId = req.query.userId;
    }

    if (req.query.action) {
      filter.action = req.query.action;
    }

    if (req.query.resource) {
      filter.resource = req.query.resource;
    }

    if (req.query.username) {
      filter.username = { $regex: req.query.username, $options: 'i' };
    }

    // Date range filter
    if (req.query.startDate || req.query.endDate) {
      filter.timestamp = {};
      if (req.query.startDate) {
        filter.timestamp.$gte = new Date(req.query.startDate);
      }
      if (req.query.endDate) {
        filter.timestamp.$lte = new Date(req.query.endDate);
      }
    }

    const [logs, total] = await Promise.all([
      AuditLog.find(filter)
        .sort({ timestamp: -1 })
        .skip(skip)
        .limit(limit)
        .populate('user', 'username fullName'),
      AuditLog.countDocuments(filter),
    ]);

    res.json({
      success: true,
      data: {
        logs,
        pagination: {
          total,
          page,
          pages: Math.ceil(total / limit),
          limit,
        },
      },
    });
  } catch (error) {
    console.error('Get audit logs error:', error);
    res.status(500).json({
      success: false,
      error: {
        code: 'SERVER_ERROR',
        message: 'Failed to fetch audit logs',
      },
    });
  }
});

/**
 * @route   GET /api/admin/stats
 * @desc    Get system statistics for admin dashboard
 * @access  Private (manage_users permission)
 */
router.get('/stats', requirePermission('manage_users'), async (req, res) => {
  try {
    const [
      totalUsers,
      activeUsers,
      lockedUsers,
      totalPatients,
      totalRecords,
      recentLogins,
      failedLogins,
    ] = await Promise.all([
      User.countDocuments(),
      User.countDocuments({ isActive: true }),
      User.countDocuments({ accountLockedUntil: { $gt: new Date() } }),
      (await import('../models/Patient.js')).default.countDocuments({ isActive: true }),
      (await import('../models/MedicalRecord.js')).default.countDocuments(),
      AuditLog.countDocuments({
        action: 'LOGIN',
        timestamp: { $gte: new Date(Date.now() - 24 * 60 * 60 * 1000) },
      }),
      AuditLog.countDocuments({
        action: 'FAILED_LOGIN',
        timestamp: { $gte: new Date(Date.now() - 24 * 60 * 60 * 1000) },
      }),
    ]);

    // Get users with expiring passwords (within 7 days)
    const sevenDaysFromNow = new Date();
    sevenDaysFromNow.setDate(sevenDaysFromNow.getDate() + 7);
    const usersWithExpiringPasswords = await User.countDocuments({
      passwordExpiresAt: { $lte: sevenDaysFromNow, $gte: new Date() },
    });

    res.json({
      success: true,
      data: {
        users: {
          total: totalUsers,
          active: activeUsers,
          locked: lockedUsers,
          expiringPasswords: usersWithExpiringPasswords,
        },
        patients: {
          total: totalPatients,
        },
        records: {
          total: totalRecords,
        },
        security: {
          recentLogins24h: recentLogins,
          failedLogins24h: failedLogins,
        },
      },
    });
  } catch (error) {
    console.error('Get stats error:', error);
    res.status(500).json({
      success: false,
      error: {
        code: 'SERVER_ERROR',
        message: 'Failed to fetch statistics',
      },
    });
  }
});

/**
 * @route   POST /api/admin/patients/:patientId/disable-portal
 * @desc    Disable patient portal access
 * @access  Private (manage_users permission)
 */
router.post('/patients/:patientId/disable-portal', requirePermission('manage_users'), async (req, res) => {
  try {
    const { patientId } = req.params;

    // Find patient
    const patient = await Patient.findById(patientId);

    if (!patient) {
      return res.status(404).json({
        success: false,
        error: {
          code: 'NOT_FOUND',
          message: 'Patient not found',
        },
      });
    }

    // Check if portal is already disabled
    if (!patient.portalEnabled) {
      return res.status(400).json({
        success: false,
        error: {
          code: 'PORTAL_ALREADY_DISABLED',
          message: 'Patient portal is already disabled for this patient',
        },
      });
    }

    // Disable portal
    patient.portalEnabled = false;
    await patient.save();

    // Create audit log
    await AuditLog.create({
      user: req.user.userId,
      username: req.user.username,
      action: 'DISABLE_PATIENT_PORTAL',
      resource: 'Patient',
      resourceId: patient._id,
      details: {
        patientId: patient.patientId,
        portalEnabled: false,
      },
      ipAddress: req.ip,
      userAgent: req.get('user-agent'),
    });

    res.json({
      success: true,
      message: 'Patient portal disabled successfully',
    });
  } catch (error) {
    console.error('Disable portal error:', error);
    res.status(500).json({
      success: false,
      error: {
        code: 'SERVER_ERROR',
        message: 'Failed to disable patient portal',
      },
    });
  }
});

/**
 * @route   POST /api/admin/patients/:patientId/reset-portal-password
 * @desc    Reset patient portal password and send new credentials via email
 * @access  Private (manage_users permission)
 */
router.post('/patients/:patientId/reset-portal-password', requirePermission('manage_users'), async (req, res) => {
  try {
    const { patientId } = req.params;

    // Find patient
    const patient = await Patient.findById(patientId);

    if (!patient) {
      return res.status(404).json({
        success: false,
        error: {
          code: 'NOT_FOUND',
          message: 'Patient not found',
        },
      });
    }

    // Check if portal is enabled
    if (!patient.portalEnabled) {
      return res.status(400).json({
        success: false,
        error: {
          code: 'PORTAL_NOT_ENABLED',
          message: 'Patient portal must be enabled before resetting password',
        },
      });
    }

    // Check if patient has email
    if (!patient.email) {
      return res.status(400).json({
        success: false,
        error: {
          code: 'NO_EMAIL',
          message: 'Patient must have an email address to reset password',
        },
      });
    }

    // Store decrypted values BEFORE saving (save will encrypt them)
    const patientEmail = patient.email;
    const patientFirstName = patient.firstName;
    const patientLastName = patient.lastName;
    const patientIdValue = patient.patientId;
    const portalUsername = patient.portalUsername;

    // Generate secure temporary password
    const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZabcdefghjkmnpqrstuvwxyz23456789@#$%&';
    let temporaryPassword = '';
    const passwordBytes = crypto.randomBytes(12);
    for (let i = 0; i < 12; i++) {
      temporaryPassword += chars[passwordBytes[i] % chars.length];
    }

    // Update patient password
    patient.portalPassword = temporaryPassword; // Will be hashed by pre-save hook
    patient.mustChangePassword = true;

    await patient.save();

    // Send credentials via email (using decrypted values stored before save)
    const portalUrl = `${env.FRONTEND_URL}/patient/login`;
    const patientName = `${patientFirstName} ${patientLastName}`;

    const emailResult = await sendPatientPortalCredentials(
      patientEmail,
      patientName,
      patientIdValue,
      portalUsername,
      temporaryPassword,
      portalUrl
    );

    if (!emailResult.success) {
      console.error('Failed to send portal credentials email:', emailResult.error);
    }

    // Create audit log
    await AuditLog.create({
      user: req.user.userId,
      username: req.user.username,
      action: 'RESET_PATIENT_PORTAL_PASSWORD',
      resource: 'Patient',
      resourceId: patient._id,
      details: {
        patientId: patient.patientId,
      },
      ipAddress: req.ip,
      userAgent: req.get('user-agent'),
    });

    res.json({
      success: true,
      data: {
        message: 'Portal password reset successfully',
        emailSent: emailResult.success,
        credentials: {
          patientId: patient.patientId,
          username: patient.portalUsername,
          temporaryPassword, // Return once for staff to provide backup if email fails
        },
      },
    });
  } catch (error) {
    console.error('Reset portal password error:', error);
    res.status(500).json({
      success: false,
      error: {
        code: 'SERVER_ERROR',
        message: 'Failed to reset portal password',
      },
    });
  }
});

/**
 * @route   POST /api/admin/patients/:patientId/enable-portal
 * @desc    Enable patient portal access and send credentials via email
 * @access  Private (manage_users permission)
 */
router.post('/patients/:patientId/enable-portal', requirePermission('manage_users'), async (req, res) => {
  try {
    const { patientId } = req.params;

    // Find patient
    const patient = await Patient.findById(patientId);

    if (!patient) {
      return res.status(404).json({
        success: false,
        error: {
          code: 'NOT_FOUND',
          message: 'Patient not found',
        },
      });
    }

    // Check if portal is already enabled
    if (patient.portalEnabled) {
      return res.status(400).json({
        success: false,
        error: {
          code: 'PORTAL_ALREADY_ENABLED',
          message: 'Patient portal is already enabled for this patient',
        },
      });
    }

    // Check if patient has email
    if (!patient.email) {
      return res.status(400).json({
        success: false,
        error: {
          code: 'NO_EMAIL',
          message: 'Patient must have an email address to enable portal access',
        },
      });
    }

    // Store decrypted values BEFORE saving (save will encrypt them)
    const patientEmail = patient.email;
    const patientFirstName = patient.firstName;
    const patientLastName = patient.lastName;
    const patientIdValue = patient.patientId;

    // Generate random username (firstname + random 4 digits)
    const firstName = patientFirstName.toLowerCase().replace(/[^a-z]/g, '');
    const randomDigits = crypto.randomBytes(2).toString('hex');
    const username = `${firstName}${randomDigits}`;

    // Generate secure temporary password
    const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZabcdefghjkmnpqrstuvwxyz23456789@#$%&';
    let temporaryPassword = '';
    const passwordBytes = crypto.randomBytes(12);
    for (let i = 0; i < 12; i++) {
      temporaryPassword += chars[passwordBytes[i] % chars.length];
    }

    // Update patient with portal credentials
    patient.portalUsername = username;
    patient.portalPassword = temporaryPassword; // Will be hashed by pre-save hook
    patient.portalEnabled = true;
    patient.mustChangePassword = true;

    await patient.save();

    // Send credentials via email (using decrypted values stored before save)
    const portalUrl = `${env.FRONTEND_URL}/patient/login`;
    const patientName = `${patientFirstName} ${patientLastName}`;

    const emailResult = await sendPatientPortalCredentials(
      patientEmail,
      patientName,
      patientIdValue,
      username,
      temporaryPassword,
      portalUrl
    );

    if (!emailResult.success) {
      console.error('Failed to send portal credentials email:', emailResult.error);
    }

    // Create audit log
    await AuditLog.create({
      user: req.user.userId,
      username: req.user.username,
      action: 'ENABLE_PATIENT_PORTAL',
      resource: 'Patient',
      resourceId: patient._id,
      details: {
        patientId: patient.patientId,
        portalEnabled: true,
      },
      ipAddress: req.ip,
      userAgent: req.get('user-agent'),
    });

    res.json({
      success: true,
      data: {
        message: 'Patient portal enabled successfully',
        emailSent: emailResult.success,
        credentials: {
          patientId: patient.patientId,
          username,
          temporaryPassword, // Return once for staff to provide backup if email fails
        },
      },
    });
  } catch (error) {
    console.error('Enable portal error:', error);
    res.status(500).json({
      success: false,
      error: {
        code: 'SERVER_ERROR',
        message: 'Failed to enable patient portal',
      },
    });
  }
});

export default router;
