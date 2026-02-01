import express from 'express';
import { authenticate } from '../middleware/auth.js';
import { requirePermission } from '../middleware/rbac.js';
import { securityMonitor, loginThrottler } from '../middleware/security.js';
import { SecurityAudit, PasswordStrength } from '../utils/securityUtils.js';

const router = express.Router();

// All security routes require authentication and admin permissions
router.use(authenticate);
router.use(requirePermission('manage_users'));

/**
 * @route   GET /api/security/status
 * @desc    Get current security status
 * @access  Private (manage_users permission)
 */
router.get('/status', async (req, res) => {
  try {
    const status = await SecurityAudit.getSecurityStatus();

    res.json({
      success: true,
      data: status,
    });
  } catch (error) {
    console.error('Get security status error:', error);
    res.status(500).json({
      success: false,
      error: {
        code: 'SERVER_ERROR',
        message: 'Failed to fetch security status',
      },
    });
  }
});

/**
 * @route   GET /api/security/report
 * @desc    Generate comprehensive security report
 * @access  Private (manage_users permission)
 */
router.get('/report', async (req, res) => {
  try {
    const report = await SecurityAudit.generateReport();

    res.json({
      success: true,
      data: report,
    });
  } catch (error) {
    console.error('Generate security report error:', error);
    res.status(500).json({
      success: false,
      error: {
        code: 'SERVER_ERROR',
        message: 'Failed to generate security report',
      },
    });
  }
});

/**
 * @route   GET /api/security/blocked-ips
 * @desc    Get list of blocked IP addresses
 * @access  Private (manage_users permission)
 */
router.get('/blocked-ips', (req, res) => {
  try {
    const blockedIPs = securityMonitor.getBlockedIPs();

    res.json({
      success: true,
      data: {
        count: blockedIPs.length,
        ips: blockedIPs,
      },
    });
  } catch (error) {
    console.error('Get blocked IPs error:', error);
    res.status(500).json({
      success: false,
      error: {
        code: 'SERVER_ERROR',
        message: 'Failed to fetch blocked IPs',
      },
    });
  }
});

/**
 * @route   GET /api/security/suspicious-ips
 * @desc    Get list of suspicious IP addresses
 * @access  Private (manage_users permission)
 */
router.get('/suspicious-ips', (req, res) => {
  try {
    const suspiciousIPs = securityMonitor.getSuspiciousIPs();

    res.json({
      success: true,
      data: {
        count: suspiciousIPs.length,
        ips: suspiciousIPs,
      },
    });
  } catch (error) {
    console.error('Get suspicious IPs error:', error);
    res.status(500).json({
      success: false,
      error: {
        code: 'SERVER_ERROR',
        message: 'Failed to fetch suspicious IPs',
      },
    });
  }
});

/**
 * @route   POST /api/security/unblock-ip
 * @desc    Unblock an IP address
 * @access  Private (manage_users permission)
 */
router.post('/unblock-ip', (req, res) => {
  try {
    const { ip } = req.body;

    if (!ip) {
      return res.status(400).json({
        success: false,
        error: {
          code: 'MISSING_IP',
          message: 'IP address is required',
        },
      });
    }

    securityMonitor.unblockIP(ip);

    res.json({
      success: true,
      message: `IP address ${ip} has been unblocked`,
    });
  } catch (error) {
    console.error('Unblock IP error:', error);
    res.status(500).json({
      success: false,
      error: {
        code: 'SERVER_ERROR',
        message: 'Failed to unblock IP',
      },
    });
  }
});

/**
 * @route   POST /api/security/block-ip
 * @desc    Manually block an IP address
 * @access  Private (manage_users permission)
 */
router.post('/block-ip', (req, res) => {
  try {
    const { ip, reason } = req.body;

    if (!ip) {
      return res.status(400).json({
        success: false,
        error: {
          code: 'MISSING_IP',
          message: 'IP address is required',
        },
      });
    }

    securityMonitor.blockIP(ip, reason || 'Manually blocked by admin');

    res.json({
      success: true,
      message: `IP address ${ip} has been blocked`,
    });
  } catch (error) {
    console.error('Block IP error:', error);
    res.status(500).json({
      success: false,
      error: {
        code: 'SERVER_ERROR',
        message: 'Failed to block IP',
      },
    });
  }
});

/**
 * @route   GET /api/security/ip-details/:ip
 * @desc    Get detailed information about an IP address
 * @access  Private (manage_users permission)
 */
router.get('/ip-details/:ip', (req, res) => {
  try {
    const { ip } = req.params;
    const stats = securityMonitor.getIPStats(ip);

    res.json({
      success: true,
      data: stats,
    });
  } catch (error) {
    console.error('Get IP details error:', error);
    res.status(500).json({
      success: false,
      error: {
        code: 'SERVER_ERROR',
        message: 'Failed to fetch IP details',
      },
    });
  }
});

/**
 * @route   POST /api/security/check-password-strength
 * @desc    Check password strength
 * @access  Private (manage_users permission)
 */
router.post('/check-password-strength', (req, res) => {
  try {
    const { password } = req.body;

    if (!password) {
      return res.status(400).json({
        success: false,
        error: {
          code: 'MISSING_PASSWORD',
          message: 'Password is required',
        },
      });
    }

    const score = PasswordStrength.calculateScore(password);
    const strength = PasswordStrength.getStrengthLevel(password);
    const isCommon = PasswordStrength.isCommonPassword(password);
    const suggestions = PasswordStrength.getSuggestions(password);

    res.json({
      success: true,
      data: {
        score,
        strength: strength.level,
        color: strength.color,
        isCommon,
        suggestions,
      },
    });
  } catch (error) {
    console.error('Check password strength error:', error);
    res.status(500).json({
      success: false,
      error: {
        code: 'SERVER_ERROR',
        message: 'Failed to check password strength',
      },
    });
  }
});

/**
 * @route   GET /api/security/recommendations
 * @desc    Get security recommendations
 * @access  Private (manage_users permission)
 */
router.get('/recommendations', async (req, res) => {
  try {
    const recommendations = await SecurityAudit.getRecommendations();

    res.json({
      success: true,
      data: recommendations,
    });
  } catch (error) {
    console.error('Get recommendations error:', error);
    res.status(500).json({
      success: false,
      error: {
        code: 'SERVER_ERROR',
        message: 'Failed to fetch recommendations',
      },
    });
  }
});

/**
 * @route   GET /api/security/failed-logins
 * @desc    Get statistics on failed login attempts
 * @access  Private (manage_users permission)
 */
router.get('/failed-logins', (req, res) => {
  try {
    const throttledCount = loginThrottler.attempts.size;

    const throttledUsers = Array.from(loginThrottler.attempts.entries()).map(
      ([username, record]) => ({
        username,
        attempts: record.count,
        lastAttempt: record.lastAttempt,
        blockedUntil: record.blockUntil,
        isCurrentlyBlocked: record.blockUntil && record.blockUntil > new Date(),
      })
    );

    res.json({
      success: true,
      data: {
        totalThrottled: throttledCount,
        users: throttledUsers,
      },
    });
  } catch (error) {
    console.error('Get failed logins error:', error);
    res.status(500).json({
      success: false,
      error: {
        code: 'SERVER_ERROR',
        message: 'Failed to fetch failed login data',
      },
    });
  }
});

/**
 * @route   POST /api/security/clear-login-throttle
 * @desc    Clear login throttle for a username
 * @access  Private (manage_users permission)
 */
router.post('/clear-login-throttle', (req, res) => {
  try {
    const { username } = req.body;

    if (!username) {
      return res.status(400).json({
        success: false,
        error: {
          code: 'MISSING_USERNAME',
          message: 'Username is required',
        },
      });
    }

    loginThrottler.clearAttempts(username);

    res.json({
      success: true,
      message: `Login throttle cleared for ${username}`,
    });
  } catch (error) {
    console.error('Clear login throttle error:', error);
    res.status(500).json({
      success: false,
      error: {
        code: 'SERVER_ERROR',
        message: 'Failed to clear login throttle',
      },
    });
  }
});

export default router;
