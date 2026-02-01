import { verifyAccessToken } from '../utils/jwt.js';
import User from '../models/User.js';

/**
 * Authentication middleware - verify JWT token
 */
export async function authenticate(req, res, next) {
  try {
    // Get token from header
    const authHeader = req.headers.authorization;

    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      return res.status(401).json({
        success: false,
        error: {
          code: 'UNAUTHORIZED',
          message: 'No token provided',
        },
      });
    }

    const token = authHeader.substring(7); // Remove 'Bearer ' prefix

    // Verify token
    const decoded = verifyAccessToken(token);

    // Attach user info to request
    req.user = {
      userId: decoded.userId,
      username: decoded.username,
      email: decoded.email,
      roles: decoded.roles,
      permissions: decoded.permissions,
    };

    next();

  } catch (error) {
    return res.status(401).json({
      success: false,
      error: {
        code: 'UNAUTHORIZED',
        message: 'Invalid or expired token',
      },
    });
  }
}

/**
 * Optional authentication - attach user if token exists but don't require it
 */
export async function optionalAuthenticate(req, res, next) {
  try {
    const authHeader = req.headers.authorization;

    if (authHeader && authHeader.startsWith('Bearer ')) {
      const token = authHeader.substring(7);
      const decoded = verifyAccessToken(token);

      req.user = {
        userId: decoded.userId,
        username: decoded.username,
        email: decoded.email,
        roles: decoded.roles,
        permissions: decoded.permissions,
      };
    }

    next();

  } catch (error) {
    // Don't fail, just continue without user
    next();
  }
}

/**
 * Check if user's password has expired
 */
export async function checkPasswordExpiry(req, res, next) {
  try {
    const user = await User.findById(req.user.userId);

    if (!user) {
      return res.status(401).json({
        success: false,
        error: {
          code: 'UNAUTHORIZED',
          message: 'User not found',
        },
      });
    }

    if (user.mustChangePassword || user.isPasswordExpired()) {
      return res.status(403).json({
        success: false,
        error: {
          code: 'PASSWORD_EXPIRED',
          message: 'Password has expired. Please change your password.',
        },
        requiresPasswordChange: true,
      });
    }

    next();

  } catch (error) {
    next(error);
  }
}
