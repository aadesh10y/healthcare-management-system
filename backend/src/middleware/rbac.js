import AuditLog from '../models/AuditLog.js';
import { AUDIT_ACTIONS } from '../utils/constants.js';

/**
 * Check if user has required permission
 */
export function requirePermission(permission) {
  return (req, res, next) => {
    if (!req.user) {
      return res.status(401).json({
        success: false,
        error: {
          code: 'UNAUTHORIZED',
          message: 'Authentication required',
        },
      });
    }

    if (!req.user.permissions || !req.user.permissions.includes(permission)) {
      // Log permission denial
      AuditLog.create({
        user: req.user.userId,
        username: req.user.username,
        action: 'PERMISSION_DENIED',
        resource: 'Permission',
        ipAddress: req.ip,
        userAgent: req.get('user-agent'),
        details: {
          requiredPermission: permission,
          userPermissions: req.user.permissions,
          path: req.path,
        },
      }).catch(err => console.error('Audit log error:', err));

      return res.status(403).json({
        success: false,
        error: {
          code: 'FORBIDDEN',
          message: 'You do not have permission to perform this action',
          requiredPermission: permission,
        },
      });
    }

    next();
  };
}

/**
 * Check if user has any of the required permissions
 */
export function requireAnyPermission(permissions) {
  return (req, res, next) => {
    if (!req.user) {
      return res.status(401).json({
        success: false,
        error: {
          code: 'UNAUTHORIZED',
          message: 'Authentication required',
        },
      });
    }

    const hasPermission = permissions.some(perm =>
      req.user.permissions && req.user.permissions.includes(perm)
    );

    if (!hasPermission) {
      // Log permission denial
      AuditLog.create({
        user: req.user.userId,
        username: req.user.username,
        action: 'PERMISSION_DENIED',
        resource: 'Permission',
        ipAddress: req.ip,
        userAgent: req.get('user-agent'),
        details: {
          requiredPermissions: permissions,
          userPermissions: req.user.permissions,
          path: req.path,
        },
      }).catch(err => console.error('Audit log error:', err));

      return res.status(403).json({
        success: false,
        error: {
          code: 'FORBIDDEN',
          message: 'You do not have permission to perform this action',
          requiredPermissions: permissions,
        },
      });
    }

    next();
  };
}

/**
 * Check if user has specific role
 */
export function requireRole(role) {
  return (req, res, next) => {
    if (!req.user) {
      return res.status(401).json({
        success: false,
        error: {
          code: 'UNAUTHORIZED',
          message: 'Authentication required',
        },
      });
    }

    if (!req.user.roles || !req.user.roles.includes(role)) {
      return res.status(403).json({
        success: false,
        error: {
          code: 'FORBIDDEN',
          message: 'You do not have the required role',
          requiredRole: role,
        },
      });
    }

    next();
  };
}

/**
 * Check if user is Admin
 */
export const requireAdmin = requireRole('Admin');
