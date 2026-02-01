import rateLimit from 'express-rate-limit';
import helmet from 'helmet';
import { env } from '../config/env.js';
import { createAuditLog } from './auditLog.js';

/**
 * Enhanced Security Headers with Content Security Policy
 */
export function enhancedSecurityHeaders() {
  return helmet({
    contentSecurityPolicy: {
      directives: {
        defaultSrc: ["'self'"],
        scriptSrc: ["'self'", "'unsafe-inline'"], // In production, remove unsafe-inline and use nonces
        styleSrc: ["'self'", "'unsafe-inline'"],
        imgSrc: ["'self'", 'data:', 'https:'],
        connectSrc: ["'self'", env.FRONTEND_URL, env.AI_SERVICE_URL],
        fontSrc: ["'self'", 'data:'],
        objectSrc: ["'none'"],
        mediaSrc: ["'self'"],
        frameSrc: ["'none'"],
        upgradeInsecureRequests: env.NODE_ENV === 'production' ? [] : null,
      },
    },
    hsts: {
      maxAge: 31536000, // 1 year
      includeSubDomains: true,
      preload: true,
    },
    noSniff: true,
    xssFilter: true,
    referrerPolicy: { policy: 'strict-origin-when-cross-origin' },
    frameguard: { action: 'deny' },
    dnsPrefetchControl: { allow: false },
    permittedCrossDomainPolicies: { permittedPolicies: 'none' },
  });
}

/**
 * IP-based request tracking and blocking
 */
class SecurityMonitor {
  constructor() {
    this.suspiciousIPs = new Map(); // IP -> { count, firstSeen, lastSeen, actions }
    this.blockedIPs = new Set();
    this.cleanupInterval = 60 * 60 * 1000; // 1 hour
    this.maxSuspiciousActions = 10;

    // Cleanup old entries periodically
    setInterval(() => this.cleanup(), this.cleanupInterval);
  }

  /**
   * Track suspicious activity from an IP
   */
  trackSuspicious(ip, action, details = {}) {
    if (!this.suspiciousIPs.has(ip)) {
      this.suspiciousIPs.set(ip, {
        count: 0,
        firstSeen: new Date(),
        lastSeen: new Date(),
        actions: [],
      });
    }

    const record = this.suspiciousIPs.get(ip);
    record.count++;
    record.lastSeen = new Date();
    record.actions.push({ action, timestamp: new Date(), details });

    // Keep only last 50 actions
    if (record.actions.length > 50) {
      record.actions = record.actions.slice(-50);
    }

    // Auto-block if too many suspicious actions
    if (record.count >= this.maxSuspiciousActions) {
      this.blockIP(ip, 'Automatic block due to suspicious activity');
    }

    return record;
  }

  /**
   * Block an IP address
   */
  blockIP(ip, reason) {
    this.blockedIPs.add(ip);
    console.warn(`[SECURITY] Blocked IP: ${ip} - Reason: ${reason}`);

    // Log to audit
    createAuditLog(
      { userId: null, username: 'SYSTEM' },
      'IP_BLOCKED',
      'Security',
      null,
      { reason, timestamp: new Date(), blockedIP: ip },
      { ip, get: () => null, connection: { remoteAddress: ip } }
    );
  }

  /**
   * Unblock an IP address
   */
  unblockIP(ip) {
    this.blockedIPs.delete(ip);
    this.suspiciousIPs.delete(ip);
    console.info(`[SECURITY] Unblocked IP: ${ip}`);
  }

  /**
   * Check if IP is blocked
   */
  isBlocked(ip) {
    return this.blockedIPs.has(ip);
  }

  /**
   * Get IP statistics
   */
  getIPStats(ip) {
    return {
      blocked: this.blockedIPs.has(ip),
      suspicious: this.suspiciousIPs.get(ip) || null,
    };
  }

  /**
   * Cleanup old suspicious IP records
   */
  cleanup() {
    const oneDayAgo = new Date(Date.now() - 24 * 60 * 60 * 1000);

    for (const [ip, record] of this.suspiciousIPs.entries()) {
      if (record.lastSeen < oneDayAgo && !this.blockedIPs.has(ip)) {
        this.suspiciousIPs.delete(ip);
      }
    }

    console.info(
      `[SECURITY] Cleanup complete. Tracking ${this.suspiciousIPs.size} IPs, ${this.blockedIPs.size} blocked`
    );
  }

  /**
   * Get all blocked IPs
   */
  getBlockedIPs() {
    return Array.from(this.blockedIPs);
  }

  /**
   * Get all suspicious IPs
   */
  getSuspiciousIPs() {
    return Array.from(this.suspiciousIPs.entries()).map(([ip, data]) => ({
      ip,
      ...data,
    }));
  }
}

export const securityMonitor = new SecurityMonitor();

/**
 * Middleware to block requests from blocked IPs
 */
export function ipBlockingMiddleware(req, res, next) {
  const ip = req.ip || req.connection.remoteAddress;

  if (securityMonitor.isBlocked(ip)) {
    // Log blocked attempt
    createAuditLog(
      { userId: null, username: 'BLOCKED_IP' },
      'BLOCKED_ACCESS_ATTEMPT',
      'Security',
      null,
      { path: req.path },
      req
    );

    return res.status(403).json({
      success: false,
      error: {
        code: 'IP_BLOCKED',
        message: 'Access denied. Your IP address has been blocked due to suspicious activity.',
      },
    });
  }

  next();
}

/**
 * Enhanced rate limiting with different tiers
 */

// Strict rate limit for authentication endpoints
const isLocalhost = (ip) => {
  if (!ip) {
    return false;
  }

  return ip === '::1' || ip === '127.0.0.1' || ip.startsWith('::ffff:127.0.0.1');
};

export const authenticationRateLimit = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 minutes
  max: env.NODE_ENV === 'development' ? 100 : 5,
  skip: (req) => env.NODE_ENV === 'development' && isLocalhost(req.ip),
  skipSuccessfulRequests: false,
  handler: (req, res) => {
    const ip = req.ip || req.connection.remoteAddress;
    securityMonitor.trackSuspicious(ip, 'AUTH_RATE_LIMIT_EXCEEDED', {
      path: req.path,
      method: req.method,
    });

    res.status(429).json({
      success: false,
      error: {
        code: 'RATE_LIMIT_EXCEEDED',
        message: 'Too many authentication attempts. Please try again in 15 minutes.',
      },
    });
  },
  standardHeaders: true,
  legacyHeaders: false,
});

// Moderate rate limit for data modification endpoints
export const modificationRateLimit = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 50,
  skipSuccessfulRequests: true,
  handler: (req, res) => {
    res.status(429).json({
      success: false,
      error: {
        code: 'RATE_LIMIT_EXCEEDED',
        message: 'Too many requests. Please slow down.',
      },
    });
  },
  standardHeaders: true,
  legacyHeaders: false,
});

// Lenient rate limit for read operations
export const readRateLimit = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 200,
  skipSuccessfulRequests: true,
  handler: (req, res) => {
    res.status(429).json({
      success: false,
      error: {
        code: 'RATE_LIMIT_EXCEEDED',
        message: 'Too many requests. Please try again later.',
      },
    });
  },
  standardHeaders: true,
  legacyHeaders: false,
});

/**
 * Request size limiter to prevent DoS
 */
export const REQUEST_SIZE_LIMIT = '10mb';

/**
 * Track failed login attempts and implement progressive delays
 */
class LoginThrottler {
  constructor() {
    this.attempts = new Map(); // username -> { count, lastAttempt, blockUntil }
  }

  /**
   * Record a failed login attempt
   */
  recordFailure(username, ip) {
    if (!this.attempts.has(username)) {
      this.attempts.set(username, {
        count: 0,
        lastAttempt: new Date(),
        blockUntil: null,
      });
    }

    const record = this.attempts.get(username);
    record.count++;
    record.lastAttempt = new Date();

    // Progressive blocking: 1 min, 5 min, 15 min, 30 min, 1 hour
    const delays = [60, 300, 900, 1800, 3600];
    const delayIndex = Math.min(record.count - 3, delays.length - 1);

    if (record.count >= 3) {
      const delay = delays[delayIndex];
      record.blockUntil = new Date(Date.now() + delay * 1000);

      // Track as suspicious
      securityMonitor.trackSuspicious(ip, 'REPEATED_LOGIN_FAILURE', {
        username,
        attempts: record.count,
        blockedUntil: record.blockUntil,
      });
    }

    return record;
  }

  /**
   * Check if login is allowed
   */
  isAllowed(username) {
    const record = this.attempts.get(username);

    if (!record) return true;

    if (record.blockUntil && record.blockUntil > new Date()) {
      return false;
    }

    return true;
  }

  /**
   * Get remaining block time in seconds
   */
  getBlockTime(username) {
    const record = this.attempts.get(username);

    if (!record || !record.blockUntil) return 0;

    const remaining = Math.max(0, record.blockUntil - new Date());
    return Math.ceil(remaining / 1000);
  }

  /**
   * Clear attempts for a username (after successful login)
   */
  clearAttempts(username) {
    this.attempts.delete(username);
  }

  /**
   * Cleanup old entries
   */
  cleanup() {
    const oneHourAgo = new Date(Date.now() - 60 * 60 * 1000);

    for (const [username, record] of this.attempts.entries()) {
      if (record.lastAttempt < oneHourAgo && (!record.blockUntil || record.blockUntil < new Date())) {
        this.attempts.delete(username);
      }
    }
  }
}

export const loginThrottler = new LoginThrottler();

// Cleanup every 15 minutes
setInterval(() => loginThrottler.cleanup(), 15 * 60 * 1000);

/**
 * Detect and prevent common attack patterns
 */
export function attackDetectionMiddleware(req, res, next) {
  const ip = req.ip || req.connection.remoteAddress;
  const userAgent = req.headers['user-agent'] || '';
  const path = req.path;

  // Medical data fields that need special characters (slashes, comparison operators, etc.)
  // These fields commonly contain values like "mg/dL", "165/105", "<5.7", ">90"
  const medicalDataFields = [
    'vitalSigns', 'labResults', 'bloodPressure', 'unit', 'normalRange', 'value',
    'symptoms', 'diagnosis', 'prescriptions', 'treatmentPlan', 'chiefComplaint',
    'notes', 'allergies', 'chronicConditions', 'riskAssessment', 'measurements'
  ];

  // Detect SQL injection patterns
  const sqlInjectionPatterns = [
    /(\bor\b|\band\b).*[=<>]/i,
    /union.*select/i,
    /insert.*into/i,
    /delete.*from/i,
    /drop.*table/i,
    /exec.*\(/i,
    /script.*>/i,
  ];

  // Check query parameters and body for SQL injection, skipping medical data fields
  const checkValue = (value, key = '') => {
    // Skip medical data fields - they need special characters
    if (key && medicalDataFields.some(field => key.toLowerCase().includes(field.toLowerCase()))) {
      return false;
    }

    if (typeof value === 'string') {
      return sqlInjectionPatterns.some((pattern) => pattern.test(value));
    }
    if (typeof value === 'object' && value !== null) {
      return Object.entries(value).some(([k, v]) => checkValue(v, k));
    }
    return false;
  };

  if (checkValue(req.query) || checkValue(req.body)) {
    securityMonitor.trackSuspicious(ip, 'SQL_INJECTION_ATTEMPT', {
      path,
      query: req.query,
    });

    return res.status(400).json({
      success: false,
      error: {
        code: 'INVALID_INPUT',
        message: 'Invalid characters detected in request',
      },
    });
  }

  // Detect XSS patterns
  const xssPatterns = [
    /<script/i,
    /javascript:/i,
    /on\w+\s*=/i, // event handlers
    /<iframe/i,
    /eval\(/i,
  ];

  const bodyStr = req.body ? JSON.stringify(req.body) : '';
  const queryStr = req.query ? JSON.stringify(req.query) : '';

  if (
    xssPatterns.some((pattern) =>
      bodyStr.match(pattern) || queryStr.match(pattern)
    )
  ) {
    securityMonitor.trackSuspicious(ip, 'XSS_ATTEMPT', {
      path,
      body: req.body,
    });

    return res.status(400).json({
      success: false,
      error: {
        code: 'INVALID_INPUT',
        message: 'Potentially malicious content detected',
      },
    });
  }

  // Detect suspicious user agents (bots, scanners)
  const suspiciousAgents = [
    /nikto/i,
    /sqlmap/i,
    /nmap/i,
    /masscan/i,
    /metasploit/i,
    /burp/i,
    /acunetix/i,
    /nessus/i,
  ];

  if (suspiciousAgents.some((pattern) => pattern.test(userAgent))) {
    securityMonitor.trackSuspicious(ip, 'SUSPICIOUS_USER_AGENT', {
      userAgent,
      path,
    });
  }

  // Detect path traversal attempts
  if (path.includes('..') || path.includes('%2e%2e')) {
    securityMonitor.trackSuspicious(ip, 'PATH_TRAVERSAL_ATTEMPT', {
      path,
    });

    return res.status(400).json({
      success: false,
      error: {
        code: 'INVALID_PATH',
        message: 'Invalid request path',
      },
    });
  }

  next();
}

/**
 * HTTPS enforcement in production
 */
export function httpsRedirect(req, res, next) {
  if (env.NODE_ENV === 'production' && !req.secure && req.get('x-forwarded-proto') !== 'https') {
    return res.redirect('https://' + req.get('host') + req.url);
  }
  next();
}

/**
 * Additional security headers
 */
export function additionalSecurityHeaders(req, res, next) {
  // Prevent MIME type sniffing
  res.setHeader('X-Content-Type-Options', 'nosniff');

  // Prevent clickjacking
  res.setHeader('X-Frame-Options', 'DENY');

  // XSS Protection
  res.setHeader('X-XSS-Protection', '1; mode=block');

  // Referrer Policy
  res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');

  // Permissions Policy (formerly Feature Policy)
  res.setHeader(
    'Permissions-Policy',
    'geolocation=(), microphone=(), camera=(), payment=()'
  );

  // Expect-CT (Certificate Transparency)
  if (env.NODE_ENV === 'production') {
    res.setHeader('Expect-CT', 'max-age=86400, enforce');
  }

  next();
}

/**
 * Request logging for security analysis
 */
export function securityRequestLogger(req, res, next) {
  const ip = req.ip || req.connection.remoteAddress;
  const timestamp = new Date().toISOString();
  const method = req.method;
  const path = req.path;
  const userAgent = req.headers['user-agent'];

  // Log high-risk operations
  const highRiskPaths = ['/api/auth/', '/api/admin/', '/api/2fa/'];
  const isHighRisk = highRiskPaths.some((p) => path.startsWith(p));

  if (isHighRisk) {
    console.log(`[SECURITY] ${timestamp} ${ip} ${method} ${path} - ${userAgent}`);
  }

  next();
}

/**
 * Validate request origin
 */
export function validateOrigin(req, res, next) {
  const origin = req.get('origin');
  const referer = req.get('referer');

  // Allow same-origin requests
  if (!origin && !referer) {
    return next();
  }

  const allowedOrigins = [env.FRONTEND_URL, 'http://localhost:5173'];

  if (origin && !allowedOrigins.includes(origin)) {
    securityMonitor.trackSuspicious(req.ip, 'INVALID_ORIGIN', {
      origin,
      path: req.path,
    });

    // In production, block invalid origins
    if (env.NODE_ENV === 'production') {
      return res.status(403).json({
        success: false,
        error: {
          code: 'INVALID_ORIGIN',
          message: 'Request origin not allowed',
        },
      });
    }
  }

  next();
}
