import AuditLog from '../models/AuditLog.js';
import { AUDIT_ACTIONS } from '../utils/constants.js';

/**
 * Create audit log entry
 */
export async function createAuditLog(user, action, resource, resourceId, details, req) {
  try {
    await AuditLog.create({
      user: user?.userId || null,
      username: user?.username || 'Anonymous',
      action,
      resource,
      resourceId: resourceId || null,
      ipAddress: req?.ip || req?.connection?.remoteAddress,
      userAgent: req?.get('user-agent'),
      details: details || {},
    });
  } catch (error) {
    console.error('Audit log error:', error);
  }
}

/**
 * Middleware to log CREATE operations
 */
export function auditCreate(resource) {
  return async (req, res, next) => {
    // Store original send function
    const originalSend = res.send;

    // Override send function
    res.send = function(data) {
      // Check if response was successful (status 200-299)
      if (res.statusCode >= 200 && res.statusCode < 300) {
        let parsedData;
        try {
          parsedData = typeof data === 'string' ? JSON.parse(data) : data;
        } catch (e) {
          parsedData = data;
        }

        // Create audit log
        createAuditLog(
          req.user,
          AUDIT_ACTIONS.CREATE,
          resource,
          parsedData?.data?.id || parsedData?.data?._id,
          { created: true },
          req
        );
      }

      // Call original send
      originalSend.call(this, data);
    };

    next();
  };
}

/**
 * Middleware to log UPDATE operations
 */
export function auditUpdate(resource) {
  return async (req, res, next) => {
    const originalSend = res.send;

    res.send = function(data) {
      if (res.statusCode >= 200 && res.statusCode < 300) {
        createAuditLog(
          req.user,
          AUDIT_ACTIONS.UPDATE,
          resource,
          req.params.id,
          { updated: true, changes: req.body },
          req
        );
      }

      originalSend.call(this, data);
    };

    next();
  };
}

/**
 * Middleware to log DELETE operations
 */
export function auditDelete(resource) {
  return async (req, res, next) => {
    const originalSend = res.send;

    res.send = function(data) {
      if (res.statusCode >= 200 && res.statusCode < 300) {
        createAuditLog(
          req.user,
          AUDIT_ACTIONS.DELETE,
          resource,
          req.params.id,
          { deleted: true },
          req
        );
      }

      originalSend.call(this, data);
    };

    next();
  };
}

/**
 * Middleware to log READ operations (optional, can be verbose)
 */
export function auditRead(resource) {
  return async (req, res, next) => {
    const originalSend = res.send;

    res.send = function(data) {
      if (res.statusCode >= 200 && res.statusCode < 300) {
        createAuditLog(
          req.user,
          AUDIT_ACTIONS.READ,
          resource,
          req.params.id || null,
          { read: true, path: req.path },
          req
        );
      }

      originalSend.call(this, data);
    };

    next();
  };
}
