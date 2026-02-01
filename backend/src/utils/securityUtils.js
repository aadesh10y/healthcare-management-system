import crypto from 'crypto';
import { securityMonitor, loginThrottler } from '../middleware/security.js';

/**
 * Generate a cryptographically secure random string
 */
export function generateSecureToken(length = 32) {
  return crypto.randomBytes(length).toString('hex');
}

/**
 * Generate a secure random number within a range
 */
export function generateSecureRandom(min, max) {
  const range = max - min;
  const bytesNeeded = Math.ceil(Math.log2(range) / 8);
  const randomBytes = crypto.randomBytes(bytesNeeded);
  const randomValue = randomBytes.readUIntBE(0, bytesNeeded);
  return min + (randomValue % (range + 1));
}

/**
 * Hash sensitive data for comparison (e.g., tokens, codes)
 */
export function hashSensitiveData(data, algorithm = 'sha256') {
  return crypto.createHash(algorithm).update(data).digest('hex');
}

/**
 * Constant-time string comparison to prevent timing attacks
 */
export function constantTimeCompare(a, b) {
  if (typeof a !== 'string' || typeof b !== 'string') {
    return false;
  }

  if (a.length !== b.length) {
    return false;
  }

  return crypto.timingSafeEqual(Buffer.from(a), Buffer.from(b));
}

/**
 * Generate CSRF token
 */
export function generateCSRFToken() {
  return generateSecureToken(32);
}

/**
 * Validate CSRF token
 */
export function validateCSRFToken(token, expectedToken) {
  if (!token || !expectedToken) {
    return false;
  }

  return constantTimeCompare(token, expectedToken);
}

/**
 * Security audit report generator
 */
export class SecurityAudit {
  /**
   * Get comprehensive security status
   */
  static async getSecurityStatus() {
    return {
      timestamp: new Date(),
      blockedIPs: {
        count: securityMonitor.getBlockedIPs().length,
        ips: securityMonitor.getBlockedIPs(),
      },
      suspiciousIPs: {
        count: securityMonitor.getSuspiciousIPs().length,
        ips: securityMonitor.getSuspiciousIPs().map((item) => ({
          ip: item.ip,
          count: item.count,
          firstSeen: item.firstSeen,
          lastSeen: item.lastSeen,
          recentActions: item.actions.slice(-5),
        })),
      },
      throttledLogins: {
        count: loginThrottler.attempts.size,
      },
    };
  }

  /**
   * Get security recommendations
   */
  static async getRecommendations() {
    const recommendations = [];

    // Check for blocked IPs
    const blockedIPs = securityMonitor.getBlockedIPs();
    if (blockedIPs.length > 10) {
      recommendations.push({
        severity: 'HIGH',
        category: 'IP_BLOCKING',
        message: `${blockedIPs.length} IP addresses are currently blocked. Review and consider implementing IP allowlist.`,
      });
    }

    // Check for suspicious activity
    const suspiciousIPs = securityMonitor.getSuspiciousIPs();
    const highRiskIPs = suspiciousIPs.filter((item) => item.count >= 5);

    if (highRiskIPs.length > 0) {
      recommendations.push({
        severity: 'MEDIUM',
        category: 'SUSPICIOUS_ACTIVITY',
        message: `${highRiskIPs.length} IP addresses showing suspicious behavior. Consider manual review.`,
      });
    }

    // Check for repeated failed logins
    if (loginThrottler.attempts.size > 20) {
      recommendations.push({
        severity: 'MEDIUM',
        category: 'FAILED_LOGINS',
        message: 'High number of failed login attempts detected. Review authentication logs.',
      });
    }

    return recommendations;
  }

  /**
   * Generate security report
   */
  static async generateReport() {
    const status = await this.getSecurityStatus();
    const recommendations = await this.getRecommendations();

    return {
      generatedAt: new Date(),
      status,
      recommendations,
      summary: {
        overallRisk: this.calculateRiskLevel(status),
        criticalIssues: recommendations.filter((r) => r.severity === 'HIGH').length,
        warnings: recommendations.filter((r) => r.severity === 'MEDIUM').length,
      },
    };
  }

  /**
   * Calculate overall risk level
   */
  static calculateRiskLevel(status) {
    let risk = 'LOW';

    if (status.blockedIPs.count > 20 || status.suspiciousIPs.count > 50) {
      risk = 'HIGH';
    } else if (status.blockedIPs.count > 10 || status.suspiciousIPs.count > 20) {
      risk = 'MEDIUM';
    }

    return risk;
  }
}

/**
 * Password strength calculator
 */
export class PasswordStrength {
  /**
   * Calculate password strength score (0-100)
   */
  static calculateScore(password) {
    if (!password) return 0;

    let score = 0;

    // Length score (max 30 points)
    score += Math.min(password.length * 2, 30);

    // Character variety
    if (/[a-z]/.test(password)) score += 10; // Lowercase
    if (/[A-Z]/.test(password)) score += 10; // Uppercase
    if (/\d/.test(password)) score += 10; // Numbers
    if (/[^a-zA-Z0-9]/.test(password)) score += 15; // Special chars

    // Complexity bonuses
    if (password.length >= 12) score += 10;
    if (/[a-z].*[A-Z]|[A-Z].*[a-z]/.test(password)) score += 5; // Mixed case
    if (/\d.*[^a-zA-Z0-9]|[^a-zA-Z0-9].*\d/.test(password)) score += 5; // Numbers + special

    // Penalties
    if (/(.)\1{2,}/.test(password)) score -= 10; // Repeated characters
    if (/012|123|234|345|456|567|678|789|890/.test(password)) score -= 5; // Sequential numbers
    if (/abc|bcd|cde|def|efg|fgh|ghi|hij|ijk|jkl|klm|lmn|mno|nop|opq|pqr|qrs|rst|stu|tuv|uvw|vwx|wxy|xyz/i.test(password)) {
      score -= 5; // Sequential letters
    }

    return Math.max(0, Math.min(100, score));
  }

  /**
   * Get password strength level
   */
  static getStrengthLevel(password) {
    const score = this.calculateScore(password);

    if (score >= 80) return { level: 'STRONG', color: 'green' };
    if (score >= 60) return { level: 'MODERATE', color: 'yellow' };
    if (score >= 40) return { level: 'WEAK', color: 'orange' };
    return { level: 'VERY_WEAK', color: 'red' };
  }

  /**
   * Check against common passwords list
   */
  static isCommonPassword(password) {
    const commonPasswords = [
      'password',
      '123456',
      '12345678',
      'qwerty',
      'abc123',
      'monkey',
      '1234567',
      'letmein',
      'trustno1',
      'dragon',
      'baseball',
      'iloveyou',
      'master',
      'sunshine',
      'ashley',
      'bailey',
      'passw0rd',
      'shadow',
      '123123',
      '654321',
      'superman',
      'qazwsx',
      'michael',
      'football',
    ];

    return commonPasswords.includes(password.toLowerCase());
  }

  /**
   * Generate suggestions for improving password
   */
  static getSuggestions(password) {
    const suggestions = [];

    if (password.length < 8) {
      suggestions.push('Use at least 8 characters');
    }

    if (!/[a-z]/.test(password)) {
      suggestions.push('Include lowercase letters');
    }

    if (!/[A-Z]/.test(password)) {
      suggestions.push('Include uppercase letters');
    }

    if (!/\d/.test(password)) {
      suggestions.push('Include numbers');
    }

    if (!/[^a-zA-Z0-9]/.test(password)) {
      suggestions.push('Include special characters');
    }

    if (this.isCommonPassword(password)) {
      suggestions.push('Avoid common passwords');
    }

    if (/(.)\1{2,}/.test(password)) {
      suggestions.push('Avoid repeated characters');
    }

    return suggestions;
  }
}

/**
 * Session security manager
 */
export class SessionSecurity {
  /**
   * Detect session hijacking attempts
   */
  static detectHijacking(session, currentRequest) {
    const warnings = [];

    // IP address change
    if (session.ipAddress && session.ipAddress !== currentRequest.ip) {
      warnings.push({
        type: 'IP_CHANGE',
        severity: 'HIGH',
        details: {
          original: session.ipAddress,
          current: currentRequest.ip,
        },
      });
    }

    // User agent change
    if (session.userAgent && session.userAgent !== currentRequest.userAgent) {
      warnings.push({
        type: 'USER_AGENT_CHANGE',
        severity: 'MEDIUM',
        details: {
          original: session.userAgent,
          current: currentRequest.userAgent,
        },
      });
    }

    // Geolocation change (if available)
    if (session.country && currentRequest.country && session.country !== currentRequest.country) {
      warnings.push({
        type: 'LOCATION_CHANGE',
        severity: 'HIGH',
        details: {
          original: session.country,
          current: currentRequest.country,
        },
      });
    }

    return warnings;
  }

  /**
   * Calculate session risk score
   */
  static calculateSessionRisk(warnings) {
    if (warnings.length === 0) return 'LOW';

    const highSeverity = warnings.filter((w) => w.severity === 'HIGH').length;
    const mediumSeverity = warnings.filter((w) => w.severity === 'MEDIUM').length;

    if (highSeverity >= 2 || (highSeverity >= 1 && mediumSeverity >= 1)) {
      return 'CRITICAL';
    }

    if (highSeverity >= 1 || mediumSeverity >= 2) {
      return 'HIGH';
    }

    if (mediumSeverity >= 1) {
      return 'MEDIUM';
    }

    return 'LOW';
  }
}

/**
 * Data redaction utilities
 */
export class DataRedaction {
  /**
   * Redact sensitive information from logs
   */
  static redactSensitiveData(data) {
    if (typeof data !== 'object' || data === null) {
      return data;
    }

    const sensitiveFields = [
      'password',
      'token',
      'secret',
      'apiKey',
      'privateKey',
      'credential',
      'ssn',
      'creditCard',
      'cvv',
    ];

    const redacted = { ...data };

    for (const field of sensitiveFields) {
      if (field in redacted) {
        redacted[field] = '[REDACTED]';
      }
    }

    // Recursively redact nested objects
    for (const [key, value] of Object.entries(redacted)) {
      if (typeof value === 'object' && value !== null) {
        redacted[key] = this.redactSensitiveData(value);
      }
    }

    return redacted;
  }

  /**
   * Partially mask sensitive strings (e.g., email, phone)
   */
  static maskString(str, visibleChars = 4, maskChar = '*') {
    if (!str || typeof str !== 'string') return str;

    if (str.length <= visibleChars) {
      return maskChar.repeat(str.length);
    }

    const visible = str.slice(-visibleChars);
    const masked = maskChar.repeat(str.length - visibleChars);

    return masked + visible;
  }

  /**
   * Mask email address
   */
  static maskEmail(email) {
    if (!email || typeof email !== 'string' || !email.includes('@')) {
      return email;
    }

    const [username, domain] = email.split('@');
    const maskedUsername = this.maskString(username, 2);

    return `${maskedUsername}@${domain}`;
  }

  /**
   * Mask phone number
   */
  static maskPhone(phone) {
    if (!phone || typeof phone !== 'string') return phone;

    return this.maskString(phone, 4);
  }
}

/**
 * Security headers validator
 */
export class SecurityHeaderValidator {
  /**
   * Validate security headers in response
   */
  static validateHeaders(headers) {
    const required = [
      'X-Content-Type-Options',
      'X-Frame-Options',
      'X-XSS-Protection',
      'Strict-Transport-Security',
      'Content-Security-Policy',
    ];

    const missing = required.filter((header) => !headers[header.toLowerCase()]);

    return {
      valid: missing.length === 0,
      missing,
    };
  }
}

/**
 * Rate limit tracker
 */
export class RateLimitTracker {
  constructor() {
    this.requests = new Map(); // key -> { count, resetAt }
  }

  /**
   * Check if request is allowed
   */
  isAllowed(key, maxRequests, windowMs) {
    const now = Date.now();

    if (!this.requests.has(key)) {
      this.requests.set(key, {
        count: 1,
        resetAt: now + windowMs,
      });
      return true;
    }

    const record = this.requests.get(key);

    if (now >= record.resetAt) {
      // Reset window
      record.count = 1;
      record.resetAt = now + windowMs;
      return true;
    }

    if (record.count >= maxRequests) {
      return false;
    }

    record.count++;
    return true;
  }

  /**
   * Get remaining requests
   */
  getRemaining(key, maxRequests) {
    const record = this.requests.get(key);

    if (!record) return maxRequests;

    if (Date.now() >= record.resetAt) {
      return maxRequests;
    }

    return Math.max(0, maxRequests - record.count);
  }

  /**
   * Cleanup expired entries
   */
  cleanup() {
    const now = Date.now();

    for (const [key, record] of this.requests.entries()) {
      if (now >= record.resetAt) {
        this.requests.delete(key);
      }
    }
  }
}

export default {
  generateSecureToken,
  generateSecureRandom,
  hashSensitiveData,
  constantTimeCompare,
  generateCSRFToken,
  validateCSRFToken,
  SecurityAudit,
  PasswordStrength,
  SessionSecurity,
  DataRedaction,
  SecurityHeaderValidator,
  RateLimitTracker,
};
