import express from 'express';
import Appointment from '../models/Appointment.js';
import Patient from '../models/Patient.js';
import { authenticate } from '../middleware/auth.js';
import { requirePermission } from '../middleware/rbac.js';
import { validateRequest } from '../middleware/validation.js';
import { createAppointmentSchema, updateAppointmentSchema } from '../utils/validators.js';
import { createAuditLog } from '../middleware/auditLog.js';
import { modificationRateLimit, readRateLimit } from '../middleware/security.js';
import { PERMISSIONS, ROLES } from '../utils/constants.js';
import {
  sendAppointmentConfirmation,
  sendAppointmentCancellationNotification,
} from '../services/inAppNotificationService.js';

const router = express.Router();

// All routes require authentication
router.use(authenticate);

/**
 * @route   GET /api/appointments
 * @desc    Get appointments with filtering and pagination
 *          - Doctors see only their own appointments by default
 *          - Admins and Receptionists see all appointments
 *          - Use ?all=true (admin only) to see all appointments
 * @access  Private (view_patients permission)
 */
router.get(
  '/',
  readRateLimit,
  requirePermission(PERMISSIONS.VIEW_PATIENTS),
  async (req, res) => {
    try {
      const {
        page = 1,
        limit = 20,
        status,
        patientId,
        startDate,
        endDate,
        appointmentType,
        department,
        all, // Admin can use ?all=true to see all appointments
        providerId, // Filter by specific provider
      } = req.query;

      const skip = (parseInt(page) - 1) * parseInt(limit);

      // Build filter
      const filter = {};

      // Role-based filtering
      const userRoles = req.user.roles || [];
      const isAdmin = userRoles.includes(ROLES.ADMIN);
      const isReceptionist = userRoles.includes(ROLES.RECEPTIONIST);
      const isDoctor = userRoles.includes(ROLES.DOCTOR);
      const isNurse = userRoles.includes(ROLES.NURSE);

      // Doctors see only their own appointments by default
      // Admins and Receptionists can see all appointments
      if (isDoctor && !isAdmin && !isReceptionist) {
        // Doctor can only see their own appointments
        // Unless they also have admin/receptionist role
        if (all !== 'true') {
          filter.providerId = req.user.userId;
        }
      } else if (isNurse && !isAdmin && !isReceptionist) {
        // Nurses see appointments in their department (if set)
        // For now, nurses can see all appointments they have permission for
        // Could be filtered by department if needed
      }

      // Allow filtering by specific provider (for admins/receptionists)
      if (providerId && (isAdmin || isReceptionist)) {
        filter.providerId = providerId;
      }

      if (status) {
        filter.status = status;
      }

      if (patientId) {
        filter.patient = patientId;
      }

      if (appointmentType) {
        filter.appointmentType = appointmentType;
      }

      if (department) {
        filter.department = department;
      }

      // Date range filter
      if (startDate || endDate) {
        filter.appointmentDate = {};
        if (startDate) {
          filter.appointmentDate.$gte = new Date(startDate);
        }
        if (endDate) {
          filter.appointmentDate.$lte = new Date(endDate);
        }
      }

      const [appointments, total] = await Promise.all([
        Appointment.find(filter)
          .populate('patient', 'patientId firstName lastName phone email')
          .populate('createdBy', 'fullName username')
          .populate('updatedBy', 'fullName username')
          .populate('cancelledBy', 'fullName username')
          .populate('providerId', 'fullName username department')
          .sort({ appointmentDate: 1, appointmentTime: 1 })
          .skip(skip)
          .limit(parseInt(limit)),
        Appointment.countDocuments(filter),
      ]);

      res.json({
        success: true,
        data: {
          appointments,
          pagination: {
            total,
            page: parseInt(page),
            pages: Math.ceil(total / parseInt(limit)),
            limit: parseInt(limit),
          },
        },
      });
    } catch (error) {
      console.error('Get appointments error:', error);
      res.status(500).json({
        success: false,
        error: {
          code: 'SERVER_ERROR',
          message: 'Failed to fetch appointments',
        },
      });
    }
  }
);

/**
 * @route   GET /api/appointments/my
 * @desc    Get current doctor's own appointments
 * @access  Private (view_patients permission, primarily for doctors)
 */
router.get(
  '/my',
  readRateLimit,
  requirePermission(PERMISSIONS.VIEW_PATIENTS),
  async (req, res) => {
    try {
      const { page = 1, limit = 20, status, startDate, endDate } = req.query;
      const skip = (parseInt(page) - 1) * parseInt(limit);

      const filter = {
        providerId: req.user.userId,
      };

      if (status) {
        filter.status = status;
      }

      if (startDate || endDate) {
        filter.appointmentDate = {};
        if (startDate) {
          filter.appointmentDate.$gte = new Date(startDate);
        }
        if (endDate) {
          filter.appointmentDate.$lte = new Date(endDate);
        }
      }

      const [appointments, total] = await Promise.all([
        Appointment.find(filter)
          .populate('patient', 'patientId firstName lastName phone email')
          .populate('createdBy', 'fullName username')
          .sort({ appointmentDate: 1, appointmentTime: 1 })
          .skip(skip)
          .limit(parseInt(limit)),
        Appointment.countDocuments(filter),
      ]);

      res.json({
        success: true,
        data: {
          appointments,
          pagination: {
            total,
            page: parseInt(page),
            pages: Math.ceil(total / parseInt(limit)),
            limit: parseInt(limit),
          },
        },
      });
    } catch (error) {
      console.error('Get my appointments error:', error);
      res.status(500).json({
        success: false,
        error: {
          code: 'SERVER_ERROR',
          message: 'Failed to fetch appointments',
        },
      });
    }
  }
);

/**
 * @route   GET /api/appointments/:id
 * @desc    Get single appointment by ID
 *          - Doctors can only view their own appointments
 *          - Admins and Receptionists can view any appointment
 * @access  Private (view_patients permission)
 */
router.get(
  '/:id',
  readRateLimit,
  requirePermission(PERMISSIONS.VIEW_PATIENTS),
  async (req, res) => {
    try {
      const appointment = await Appointment.findById(req.params.id)
        .populate('patient', 'patientId firstName lastName dateOfBirth gender phone email address')
        .populate('createdBy', 'fullName username')
        .populate('updatedBy', 'fullName username')
        .populate('cancelledBy', 'fullName username')
        .populate('providerId', 'fullName username department');

      if (!appointment) {
        return res.status(404).json({
          success: false,
          error: {
            code: 'APPOINTMENT_NOT_FOUND',
            message: 'Appointment not found',
          },
        });
      }

      // Role-based access control for viewing single appointment
      const userRoles = req.user.roles || [];
      const isAdmin = userRoles.includes(ROLES.ADMIN);
      const isReceptionist = userRoles.includes(ROLES.RECEPTIONIST);
      const isDoctor = userRoles.includes(ROLES.DOCTOR);

      // Doctors can only view their own appointments (unless they're also admin/receptionist)
      if (isDoctor && !isAdmin && !isReceptionist) {
        const appointmentProviderId = appointment.providerId?._id?.toString() || appointment.providerId?.toString();
        if (appointmentProviderId && appointmentProviderId !== req.user.userId) {
          return res.status(403).json({
            success: false,
            error: {
              code: 'ACCESS_DENIED',
              message: 'You can only view your own appointments',
            },
          });
        }
      }

      // Create audit log
      await createAuditLog(
        req.user,
        'READ',
        'Appointment',
        appointment._id.toString(),
        {},
        req
      );

      res.json({
        success: true,
        data: appointment,
      });
    } catch (error) {
      console.error('Get appointment error:', error);
      res.status(500).json({
        success: false,
        error: {
          code: 'SERVER_ERROR',
          message: 'Failed to fetch appointment',
        },
      });
    }
  }
);

/**
 * @route   POST /api/appointments
 * @desc    Create new appointment
 * @access  Private (create_patients permission)
 */
router.post(
  '/',
  modificationRateLimit,
  requirePermission(PERMISSIONS.CREATE_PATIENTS),
  validateRequest(createAppointmentSchema),
  async (req, res) => {
    try {
      const {
        patientId,
        appointmentDate,
        appointmentTime,
        duration,
        appointmentType,
        department,
        providerName,
        location,
        reasonForVisit,
        staffNotes,
      } = req.body;

      // Verify patient exists
      const patient = await Patient.findById(patientId);
      if (!patient) {
        return res.status(404).json({
          success: false,
          error: {
            code: 'PATIENT_NOT_FOUND',
            message: 'Patient not found',
          },
        });
      }

      // Check for conflicting appointments (same date/time for same patient)
      const conflictingAppointment = await Appointment.findOne({
        patient: patientId,
        appointmentDate: new Date(appointmentDate),
        appointmentTime,
        status: { $in: ['Scheduled', 'Confirmed'] },
      });

      if (conflictingAppointment) {
        return res.status(400).json({
          success: false,
          error: {
            code: 'APPOINTMENT_CONFLICT',
            message: 'Patient already has an appointment at this date and time',
          },
        });
      }

      const appointment = new Appointment({
        patient: patientId,
        appointmentDate: new Date(appointmentDate),
        appointmentTime,
        duration,
        appointmentType,
        department,
        providerName,
        location,
        reasonForVisit,
        staffNotes,
        createdBy: req.user.userId,
      });

      await appointment.save();

      // Populate patient info
      await appointment.populate('patient', 'patientId firstName lastName phone email');
      await appointment.populate('createdBy', 'fullName username');

      // Create audit log
      await createAuditLog(
        req.user,
        'CREATE',
        'Appointment',
        appointment._id.toString(),
        {
          patientId,
          appointmentDate,
          appointmentTime,
          appointmentType,
        },
        req
      );

      // Send appointment confirmation notification (fire-and-forget)
      if (patient.portalEnabled) {
        sendAppointmentConfirmation(appointment, patient).catch(err =>
          console.error('Failed to send appointment confirmation:', err)
        );
      }

      res.status(201).json({
        success: true,
        data: appointment,
      });
    } catch (error) {
      console.error('Create appointment error:', error);
      res.status(500).json({
        success: false,
        error: {
          code: 'SERVER_ERROR',
          message: 'Failed to create appointment',
        },
      });
    }
  }
);

/**
 * @route   PUT /api/appointments/:id
 * @desc    Update appointment
 * @access  Private (edit_patients permission)
 */
router.put(
  '/:id',
  modificationRateLimit,
  requirePermission(PERMISSIONS.EDIT_PATIENTS),
  validateRequest(updateAppointmentSchema),
  async (req, res) => {
    try {
      const appointment = await Appointment.findById(req.params.id);

      if (!appointment) {
        return res.status(404).json({
          success: false,
          error: {
            code: 'APPOINTMENT_NOT_FOUND',
            message: 'Appointment not found',
          },
        });
      }

      const allowedUpdates = [
        'appointmentDate',
        'appointmentTime',
        'duration',
        'appointmentType',
        'department',
        'providerName',
        'location',
        'reasonForVisit',
        'staffNotes',
        'status',
      ];

      const updates = {};
      allowedUpdates.forEach((field) => {
        if (req.body[field] !== undefined) {
          updates[field] = req.body[field];
        }
      });

      // Convert appointmentDate to Date object if provided
      if (updates.appointmentDate) {
        updates.appointmentDate = new Date(updates.appointmentDate);
      }

      // Update the appointment
      Object.assign(appointment, updates);
      appointment.updatedBy = req.user.userId;
      await appointment.save();

      // Populate references
      await appointment.populate('patient', 'patientId firstName lastName phone email');
      await appointment.populate('createdBy', 'fullName username');
      await appointment.populate('updatedBy', 'fullName username');

      // Create audit log
      await createAuditLog(
        req.user,
        'UPDATE',
        'Appointment',
        appointment._id.toString(),
        { updates: Object.keys(updates) },
        req
      );

      res.json({
        success: true,
        data: appointment,
      });
    } catch (error) {
      console.error('Update appointment error:', error);
      res.status(500).json({
        success: false,
        error: {
          code: 'SERVER_ERROR',
          message: 'Failed to update appointment',
        },
      });
    }
  }
);

/**
 * @route   DELETE /api/appointments/:id
 * @desc    Cancel appointment (soft delete)
 * @access  Private (delete_patients permission)
 */
router.delete(
  '/:id',
  modificationRateLimit,
  requirePermission(PERMISSIONS.DELETE_PATIENTS),
  async (req, res) => {
    try {
      const { cancellationReason } = req.body;

      const appointment = await Appointment.findById(req.params.id);

      if (!appointment) {
        return res.status(404).json({
          success: false,
          error: {
            code: 'APPOINTMENT_NOT_FOUND',
            message: 'Appointment not found',
          },
        });
      }

      // Update status to Cancelled
      appointment.status = 'Cancelled';
      appointment.cancelledAt = new Date();
      appointment.cancelledBy = req.user.userId;
      appointment.cancellationReason = cancellationReason || 'No reason provided';
      await appointment.save();

      // Create audit log
      await createAuditLog(
        req.user,
        'DELETE',
        'Appointment',
        appointment._id.toString(),
        { cancellationReason },
        req
      );

      // Send cancellation notification (fire-and-forget)
      const patient = await Patient.findById(appointment.patient);
      if (patient && patient.portalEnabled) {
        sendAppointmentCancellationNotification(
          appointment,
          patient,
          cancellationReason
        ).catch(err =>
          console.error('Failed to send cancellation notification:', err)
        );
      }

      res.json({
        success: true,
        data: {
          message: 'Appointment cancelled successfully',
        },
      });
    } catch (error) {
      console.error('Cancel appointment error:', error);
      res.status(500).json({
        success: false,
        error: {
          code: 'SERVER_ERROR',
          message: 'Failed to cancel appointment',
        },
      });
    }
  }
);

/**
 * @route   GET /api/appointments/patient/:patientId/upcoming
 * @desc    Get upcoming appointments for a patient
 * @access  Private (view_patients permission)
 */
router.get(
  '/patient/:patientId/upcoming',
  readRateLimit,
  requirePermission(PERMISSIONS.VIEW_PATIENTS),
  async (req, res) => {
    try {
      const appointments = await Appointment.find({
        patient: req.params.patientId,
        appointmentDate: { $gte: new Date() },
        status: { $in: ['Scheduled', 'Confirmed'] },
      })
        .populate('createdBy', 'fullName username')
        .sort({ appointmentDate: 1, appointmentTime: 1 })
        .limit(10);

      res.json({
        success: true,
        data: appointments,
      });
    } catch (error) {
      console.error('Get upcoming appointments error:', error);
      res.status(500).json({
        success: false,
        error: {
          code: 'SERVER_ERROR',
          message: 'Failed to fetch upcoming appointments',
        },
      });
    }
  }
);

export default router;
