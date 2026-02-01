import validator from 'validator';
import { securityMonitor } from './security.js';

/**
 * Deep sanitization of object values
 */
function sanitizeValue(value) {
  if (typeof value === 'string') {
    // Trim whitespace
    value = value.trim();

    // Remove null bytes
    value = value.replace(/\0/g, '');

    // Escape HTML to prevent XSS
    value = validator.escape(value);

    // Remove any control characters except newlines and tabs
    value = value.replace(/[\x00-\x08\x0B\x0C\x0E-\x1F\x7F]/g, '');

    return value;
  }

  if (Array.isArray(value)) {
    return value.map(sanitizeValue);
  }

  if (typeof value === 'object' && value !== null) {
    return sanitizeObject(value);
  }

  return value;
}

/**
 * Recursively sanitize all string values in an object
 */
function sanitizeObject(obj) {
  if (!obj || typeof obj !== 'object') {
    return obj;
  }

  const sanitized = {};

  for (const [key, value] of Object.entries(obj)) {
    // Skip MongoDB operators and internal fields
    if (key.startsWith('$') || key.startsWith('_')) {
      continue;
    }

    sanitized[key] = sanitizeValue(value);
  }

  return sanitized;
}

/**
 * Middleware to sanitize request body and query parameters
 */
export function sanitizeRequest(req, res, next) {
  if (req.body) {
    req.body = sanitizeObject(req.body);
  }

  if (req.query) {
    req.query = sanitizeObject(req.query);
  }

  if (req.params) {
    req.params = sanitizeObject(req.params);
  }

  next();
}

/**
 * Validate common field types
 */
export const fieldValidators = {
  /**
   * Validate email address
   */
  email: (value) => {
    if (!value) return true; // Allow optional
    if (typeof value !== 'string') return false;

    return validator.isEmail(value) && value.length <= 254; // RFC 5321
  },

  /**
   * Validate phone number (international format)
   */
  phone: (value) => {
    if (!value) return true;
    if (typeof value !== 'string') return false;

    // Remove spaces and dashes for validation
    const cleaned = value.replace(/[\s-]/g, '');

    return /^\+?[1-9]\d{1,14}$/.test(cleaned);
  },

  /**
   * Validate URL
   */
  url: (value) => {
    if (!value) return true;
    if (typeof value !== 'string') return false;

    return validator.isURL(value, {
      protocols: ['http', 'https'],
      require_protocol: true,
    });
  },

  /**
   * Validate date in ISO 8601 format
   */
  isoDate: (value) => {
    if (!value) return true;
    if (typeof value !== 'string') return false;

    return validator.isISO8601(value);
  },

  /**
   * Validate MongoDB ObjectId
   */
  objectId: (value) => {
    if (!value) return true;
    if (typeof value !== 'string') return false;

    return /^[0-9a-fA-F]{24}$/.test(value);
  },

  /**
   * Validate alphanumeric string (username, etc.)
   */
  alphanumeric: (value) => {
    if (!value) return true;
    if (typeof value !== 'string') return false;

    return validator.isAlphanumeric(value, 'en-US');
  },

  /**
   * Validate numeric string
   */
  numeric: (value) => {
    if (!value) return true;
    if (typeof value !== 'string') return false;

    return validator.isNumeric(value);
  },

  /**
   * Validate boolean
   */
  boolean: (value) => {
    return typeof value === 'boolean' || value === 'true' || value === 'false';
  },
};

/**
 * Check for suspicious patterns in input
 */
export function detectSuspiciousInput(value, ip, isPasswordField = false) {
  if (typeof value !== 'string') return false;

  const suspiciousPatterns = [
    // SQL Injection
    { pattern: /(\bunion\b|\bselect\b|\binsert\b|\bupdate\b|\bdelete\b|\bdrop\b|\bexec\b|\bscript\b).*(\bfrom\b|\binto\b|\bwhere\b)/i, type: 'SQL_INJECTION', skipForPassword: false },

    // Command Injection - Skip for password fields (passwords need special chars)
    { pattern: /[;&|`$(){}]/, type: 'COMMAND_INJECTION', skipForPassword: true },

    // Path Traversal
    { pattern: /\.\.[\/\\]/, type: 'PATH_TRAVERSAL', skipForPassword: false },

    // LDAP Injection - Skip for password fields
    { pattern: /[()&|*!]/, type: 'LDAP_INJECTION', skipForPassword: true },

    // XXE (XML External Entity)
    { pattern: /<!ENTITY|<!DOCTYPE.*SYSTEM/i, type: 'XXE_ATTEMPT', skipForPassword: false },

    // Server-Side Template Injection
    { pattern: /\{\{.*\}\}|\{%.*%\}/, type: 'TEMPLATE_INJECTION', skipForPassword: false },

    // NoSQL Injection
    { pattern: /\$where|\$regex|\$ne|\$gt|\$lt/, type: 'NOSQL_INJECTION', skipForPassword: false },
  ];

  for (const { pattern, type, skipForPassword } of suspiciousPatterns) {
    // Skip this check if it's a password field and the pattern should be skipped for passwords
    if (isPasswordField && skipForPassword) {
      continue;
    }

    if (pattern.test(value)) {
      if (ip) {
        securityMonitor.trackSuspicious(ip, type, { value: value.substring(0, 100) });
      }
      return { detected: true, type };
    }
  }

  return { detected: false };
}

/**
 * Middleware to detect and block suspicious input patterns
 */
export function suspiciousInputDetection(req, res, next) {
  const ip = req.ip || req.connection.remoteAddress;

  // Fields that should be excluded from certain security checks
  const passwordFields = ['password', 'newPassword', 'currentPassword', 'confirmPassword', 'oldPassword', 'portalPassword', 'temporaryPassword'];

  // Medical data fields that need special characters (slashes, comparison operators, etc.)
  // These fields commonly contain values like "mg/dL", "165/105", "<5.7", ">90"
  const medicalDataFields = [
    'vitalSigns', 'labResults', 'bloodPressure', 'unit', 'normalRange', 'value',
    'symptoms', 'diagnosis', 'prescriptions', 'treatmentPlan', 'chiefComplaint',
    'notes', 'allergies', 'chronicConditions', 'riskAssessment', 'measurements'
  ];

  // Check all string values in body, query, and params
  const checkObject = (obj, path = '') => {
    if (!obj || typeof obj !== 'object') return null;

    for (const [key, value] of Object.entries(obj)) {
      const currentPath = path ? `${path}.${key}` : key;

      if (typeof value === 'string') {
        // Skip checks for password fields
        const isPasswordField = passwordFields.some(field => currentPath.toLowerCase().includes(field.toLowerCase()));

        // Skip checks for medical data fields (they need special chars like /, <, >)
        const isMedicalField = medicalDataFields.some(field =>
          currentPath.toLowerCase().includes(field.toLowerCase())
        );

        // Skip suspicious input detection for password and medical fields
        if (isPasswordField || isMedicalField) {
          continue;
        }

        const result = detectSuspiciousInput(value, ip, false);
        if (result.detected) {
          return { field: currentPath, type: result.type, value };
        }
      } else if (typeof value === 'object') {
        const result = checkObject(value, currentPath);
        if (result) return result;
      }
    }

    return null;
  };

  const bodyResult = checkObject(req.body);
  const queryResult = checkObject(req.query);

  if (bodyResult || queryResult) {
    const result = bodyResult || queryResult;

    console.warn(
      `[SECURITY] Suspicious input detected: ${result.type} in ${result.field} from ${ip}`
    );

    return res.status(400).json({
      success: false,
      error: {
        code: 'INVALID_INPUT',
        message: 'Potentially malicious input detected',
        field: result.field,
      },
    });
  }

  next();
}

/**
 * Normalize and validate file paths
 */
export function sanitizeFilePath(filePath) {
  if (!filePath || typeof filePath !== 'string') {
    return null;
  }

  // Remove null bytes
  filePath = filePath.replace(/\0/g, '');

  // Normalize path separators
  filePath = filePath.replace(/\\/g, '/');

  // Remove any path traversal attempts
  const parts = filePath.split('/').filter((part) => part !== '.' && part !== '..');

  return parts.join('/');
}

/**
 * Validate and sanitize JSON input
 */
export function sanitizeJSON(value) {
  if (typeof value === 'string') {
    try {
      // Attempt to parse as JSON
      const parsed = JSON.parse(value);

      // Recursively sanitize the parsed object
      return sanitizeObject(parsed);
    } catch (e) {
      return value; // Return as-is if not valid JSON
    }
  }

  if (typeof value === 'object') {
    return sanitizeObject(value);
  }

  return value;
}

/**
 * Limit string length to prevent DoS
 */
export function limitStringLength(value, maxLength = 10000) {
  if (typeof value !== 'string') return value;

  if (value.length > maxLength) {
    return value.substring(0, maxLength);
  }

  return value;
}

/**
 * Validate content type for upload endpoints
 */
export function validateContentType(allowedTypes = ['application/json']) {
  return (req, res, next) => {
    const contentType = req.get('content-type');

    if (!contentType) {
      return next();
    }

    const isAllowed = allowedTypes.some((type) => contentType.includes(type));

    if (!isAllowed) {
      const ip = req.ip || req.connection.remoteAddress;
      securityMonitor.trackSuspicious(ip, 'INVALID_CONTENT_TYPE', {
        contentType,
        path: req.path,
      });

      return res.status(415).json({
        success: false,
        error: {
          code: 'UNSUPPORTED_MEDIA_TYPE',
          message: `Content-Type '${contentType}' is not supported`,
        },
      });
    }

    next();
  };
}

/**
 * Remove sensitive information from error messages
 */
export function sanitizeErrorMessage(error) {
  const message = error.message || 'An error occurred';

  // List of patterns to remove from error messages
  const sensitivePatterns = [
    /password/gi,
    /secret/gi,
    /token/gi,
    /key/gi,
    /credential/gi,
    /mongodb:\/\/.+@/gi, // Database connection strings
    /Bearer\s+[\w-]+\.[\w-]+\.[\w-]+/gi, // JWT tokens
  ];

  let sanitized = message;

  for (const pattern of sensitivePatterns) {
    sanitized = sanitized.replace(pattern, '[REDACTED]');
  }

  return sanitized;
}

/**
 * Middleware to sanitize error responses
 */
export function sanitizeErrors(err, req, res, next) {
  // Don't expose internal error details in production
  if (process.env.NODE_ENV === 'production') {
    err.message = sanitizeErrorMessage(err);

    // Remove stack traces in production
    delete err.stack;
  }

  next(err);
}

/**
 * Deep freeze object to prevent modification
 */
export function deepFreeze(obj) {
  Object.freeze(obj);

  Object.getOwnPropertyNames(obj).forEach((prop) => {
    if (
      obj[prop] !== null &&
      (typeof obj[prop] === 'object' || typeof obj[prop] === 'function') &&
      !Object.isFrozen(obj[prop])
    ) {
      deepFreeze(obj[prop]);
    }
  });

  return obj;
}

/**
 * Validate request size
 */
export function validateRequestSize(maxSize = 10 * 1024 * 1024) {
  // 10MB default
  return (req, res, next) => {
    const contentLength = parseInt(req.get('content-length') || '0');

    if (contentLength > maxSize) {
      const ip = req.ip || req.connection.remoteAddress;
      securityMonitor.trackSuspicious(ip, 'OVERSIZED_REQUEST', {
        size: contentLength,
        maxSize,
        path: req.path,
      });

      return res.status(413).json({
        success: false,
        error: {
          code: 'PAYLOAD_TOO_LARGE',
          message: `Request size exceeds maximum allowed size of ${maxSize} bytes`,
        },
      });
    }

    next();
  };
}
