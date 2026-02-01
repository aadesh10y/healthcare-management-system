import User from '../models/User.js';
import Role from '../models/Role.js';
import { generateAccessToken, generateRefreshToken } from '../utils/jwt.js';
import AuditLog from '../models/AuditLog.js';
import { AUDIT_ACTIONS, RESOURCES } from '../utils/constants.js';

/**
 * Get user permissions from roles
 */
async function getUserPermissions(user) {
  await user.populate('roles');
  const permissions = new Set();

  for (const role of user.roles) {
    role.permissions.forEach(perm => permissions.add(perm));
  }

  return Array.from(permissions);
}

/**
 * Authenticate user and generate tokens
 */
export async function authenticateUser(username, password, ipAddress, userAgent) {
  try {
    // Find user with password field
    const user = await User.findOne({ username }).select('+password').populate('roles');

    if (!user) {
      // Log failed login attempt
      await AuditLog.create({
        username,
        action: AUDIT_ACTIONS.FAILED_LOGIN,
        resource: RESOURCES.USER,
        ipAddress,
        userAgent,
        details: { reason: 'User not found' },
      });

      return { success: false, error: 'Invalid username or password' };
    }

    // Check if account is locked
    if (user.isAccountLocked()) {
      await AuditLog.create({
        user: user._id,
        username: user.username,
        action: AUDIT_ACTIONS.FAILED_LOGIN,
        resource: RESOURCES.USER,
        ipAddress,
        userAgent,
        details: { reason: 'Account locked' },
      });

      return {
        success: false,
        error: 'Account is locked due to multiple failed login attempts. Please try again later.',
        accountLocked: true,
        lockUntil: user.accountLockedUntil,
      };
    }

    // Check if account is active
    if (!user.isActive) {
      await AuditLog.create({
        user: user._id,
        username: user.username,
        action: AUDIT_ACTIONS.FAILED_LOGIN,
        resource: RESOURCES.USER,
        ipAddress,
        userAgent,
        details: { reason: 'Account inactive' },
      });

      return { success: false, error: 'Account is inactive' };
    }

    // Verify password
    const isPasswordValid = await user.comparePassword(password);

    if (!isPasswordValid) {
      // Increment failed login attempts
      await user.incrementFailedLogins();

      await AuditLog.create({
        user: user._id,
        username: user.username,
        action: AUDIT_ACTIONS.FAILED_LOGIN,
        resource: RESOURCES.USER,
        ipAddress,
        userAgent,
        details: { reason: 'Invalid password', attempts: user.failedLoginAttempts },
      });

      return { success: false, error: 'Invalid username or password' };
    }

    // Reset failed login attempts on successful password verification
    await user.resetFailedLogins();

    // Check if password is expired
    const passwordExpired = user.isPasswordExpired();

    // Check if 2FA is enabled
    if (user.twoFactorEnabled) {
      return {
        success: true,
        requiresTwoFactor: true,
        twoFactorMethod: user.twoFactorMethod,
        userId: user._id,
        username: user.username,
        passwordExpired,
        mustChangePassword: user.mustChangePassword,
      };
    }

    // MANDATORY 2FA: Require staff to set up 2FA before accessing the system
    if (!user.twoFactorEnabled) {
      return {
        success: true,
        requires2FASetup: true,
        userId: user._id,
        username: user.username,
        email: user.email,
        message: '2FA is required for all staff members. Please set it up to continue.',
      };
    }

    // Generate tokens
    const permissions = await getUserPermissions(user);

    const payload = {
      userId: user._id.toString(),
      username: user.username,
      email: user.email,
      roles: user.roles.map(r => r.name),
      permissions,
    };

    const accessToken = generateAccessToken(payload);
    const refreshToken = generateRefreshToken({ userId: user._id.toString() });

    // Update last login
    await user.updateLastLogin();

    // Log successful login
    await AuditLog.create({
      user: user._id,
      username: user.username,
      action: AUDIT_ACTIONS.LOGIN,
      resource: RESOURCES.USER,
      ipAddress,
      userAgent,
    });

    return {
      success: true,
      user: {
        id: user._id,
        username: user.username,
        email: user.email,
        fullName: user.fullName,
        roles: user.roles.map(r => r.name),
        permissions,
      },
      accessToken,
      refreshToken,
      passwordExpired,
      mustChangePassword: user.mustChangePassword,
    };

  } catch (error) {
    console.error('Authentication error:', error);
    throw error;
  }
}

/**
 * Verify 2FA and complete authentication
 */
export async function verify2FAAndAuthenticate(userId, ipAddress, userAgent) {
  try {
    const user = await User.findById(userId).populate('roles');

    if (!user) {
      throw new Error('User not found');
    }

    // Generate tokens
    const permissions = await getUserPermissions(user);

    const payload = {
      userId: user._id.toString(),
      username: user.username,
      email: user.email,
      roles: user.roles.map(r => r.name),
      permissions,
    };

    const accessToken = generateAccessToken(payload);
    const refreshToken = generateRefreshToken({ userId: user._id.toString() });

    // Update last login
    await user.updateLastLogin();

    // Log successful login
    await AuditLog.create({
      user: user._id,
      username: user.username,
      action: AUDIT_ACTIONS.LOGIN,
      resource: RESOURCES.USER,
      ipAddress,
      userAgent,
      details: { method: '2FA' },
    });

    return {
      success: true,
      user: {
        id: user._id,
        username: user.username,
        email: user.email,
        fullName: user.fullName,
        roles: user.roles.map(r => r.name),
        permissions,
      },
      accessToken,
      refreshToken,
      passwordExpired: user.isPasswordExpired(),
      mustChangePassword: user.mustChangePassword,
    };

  } catch (error) {
    console.error('2FA verification error:', error);
    throw error;
  }
}

/**
 * Get user by ID with roles and permissions
 */
export async function getUserById(userId) {
  const user = await User.findById(userId).populate('roles');

  if (!user) {
    return null;
  }

  const permissions = await getUserPermissions(user);

  return {
    id: user._id,
    username: user.username,
    email: user.email,
    fullName: user.fullName,
    phoneNumber: user.phoneNumber,
    roles: user.roles.map(r => ({ id: r._id, name: r.name })),
    permissions,
    isActive: user.isActive,
    twoFactorEnabled: user.twoFactorEnabled,
    twoFactorMethod: user.twoFactorMethod,
    lastLogin: user.lastLogin,
    passwordExpiresAt: user.passwordExpiresAt,
    mustChangePassword: user.mustChangePassword,
  };
}

/**
 * Refresh access token
 */
export async function refreshAccessToken(userId) {
  const user = await User.findById(userId).populate('roles');

  if (!user || !user.isActive) {
    throw new Error('User not found or inactive');
  }

  const permissions = await getUserPermissions(user);

  const payload = {
    userId: user._id.toString(),
    username: user.username,
    email: user.email,
    roles: user.roles.map(r => r.name),
    permissions,
  };

  return generateAccessToken(payload);
}
