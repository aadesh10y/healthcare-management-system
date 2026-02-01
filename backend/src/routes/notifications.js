import express from 'express';
import Patient from '../models/Patient.js';
import {
  getPatientNotifications,
  getUnreadCount,
  markAsRead,
  markAllAsRead,
} from '../services/inAppNotificationService.js';
import { verifyAccessToken } from '../utils/jwt.js';

const router = express.Router();

/**
 * Middleware to verify patient portal JWT
 */
const authenticatePatient = async (req, res, next) => {
  try {
    const token = req.headers.authorization?.replace('Bearer ', '');

    if (!token) {
      return res.status(401).json({
        success: false,
        error: {
          code: 'NO_TOKEN',
          message: 'Authentication required',
        },
      });
    }

    const decoded = verifyAccessToken(token);

    if (!decoded || decoded.type !== 'patient') {
      return res.status(401).json({
        success: false,
        error: {
          code: 'INVALID_TOKEN',
          message: 'Invalid patient token',
        },
      });
    }

    const patient = await Patient.findById(decoded.patientId);

    if (!patient || !patient.portalEnabled || !patient.isActive) {
      return res.status(401).json({
        success: false,
        error: {
          code: 'PORTAL_DISABLED',
          message: 'Patient portal access is disabled',
        },
      });
    }

    req.patient = patient;
    next();
  } catch (error) {
    console.error('Patient auth error:', error);
    return res.status(401).json({
      success: false,
      error: {
        code: 'AUTHENTICATION_FAILED',
        message: 'Authentication failed',
      },
    });
  }
};

/**
 * @route   GET /api/patient-portal/notifications
 * @desc    Get patient notifications with pagination
 * @access  Private (Patient)
 */
router.get('/', authenticatePatient, async (req, res) => {
  try {
    const { page = 1, limit = 20 } = req.query;
    const result = await getPatientNotifications(req.patient._id, {
      page: parseInt(page),
      limit: parseInt(limit),
    });

    res.json({
      success: true,
      data: result,
    });
  } catch (error) {
    console.error('Get notifications error:', error);
    res.status(500).json({
      success: false,
      error: {
        code: 'SERVER_ERROR',
        message: 'Failed to fetch notifications',
      },
    });
  }
});

/**
 * @route   GET /api/patient-portal/notifications/unread-count
 * @desc    Get unread notification count
 * @access  Private (Patient)
 */
router.get('/unread-count', authenticatePatient, async (req, res) => {
  try {
    const count = await getUnreadCount(req.patient._id);
    res.json({
      success: true,
      data: { count },
    });
  } catch (error) {
    console.error('Get unread count error:', error);
    res.status(500).json({
      success: false,
      error: {
        code: 'SERVER_ERROR',
        message: 'Failed to fetch unread count',
      },
    });
  }
});

/**
 * @route   PUT /api/patient-portal/notifications/:id/read
 * @desc    Mark single notification as read
 * @access  Private (Patient)
 */
router.put('/:id/read', authenticatePatient, async (req, res) => {
  try {
    const notification = await markAsRead(req.params.id, req.patient._id);

    if (!notification) {
      return res.status(404).json({
        success: false,
        error: {
          code: 'NOT_FOUND',
          message: 'Notification not found',
        },
      });
    }

    res.json({
      success: true,
      data: notification,
    });
  } catch (error) {
    console.error('Mark as read error:', error);
    res.status(500).json({
      success: false,
      error: {
        code: 'SERVER_ERROR',
        message: 'Failed to mark notification as read',
      },
    });
  }
});

/**
 * @route   PUT /api/patient-portal/notifications/read-all
 * @desc    Mark all notifications as read
 * @access  Private (Patient)
 */
router.put('/read-all', authenticatePatient, async (req, res) => {
  try {
    await markAllAsRead(req.patient._id);
    res.json({
      success: true,
      data: { message: 'All notifications marked as read' },
    });
  } catch (error) {
    console.error('Mark all as read error:', error);
    res.status(500).json({
      success: false,
      error: {
        code: 'SERVER_ERROR',
        message: 'Failed to mark notifications as read',
      },
    });
  }
});

export default router;
