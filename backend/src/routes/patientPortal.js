import express from 'express';
import bcrypt from 'bcryptjs';
import Patient from '../models/Patient.js';
import MedicalRecord from '../models/MedicalRecord.js';
import User from '../models/User.js';
import Role from '../models/Role.js';
import { validateRequest } from '../middleware/validation.js';
import { patientPortalRegisterSchema, patientPortalLoginSchema } from '../utils/validators.js';
import { generateAccessToken, generateRefreshToken, verifyRefreshToken } from '../utils/jwt.js';
import { encrypt } from '../config/encryption.js';
import { createAuditLog } from '../middleware/auditLog.js';
import { authenticationRateLimit } from '../middleware/security.js';
import { ROLES } from '../utils/constants.js';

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

    const { verifyAccessToken } = await import('../utils/jwt.js');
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
 * @route   POST /api/patient-portal/register
 * @desc    Patient self-registration DISABLED for security
 * @access  Public
 *
 * SECURITY UPDATE: Self-registration has been disabled.
 * Portal access must now be enabled by healthcare staff through the admin panel.
 * Staff will generate secure credentials and send them via email to patients.
 */
router.post('/register', async (req, res) => {
  return res.status(403).json({
    success: false,
    error: {
      code: 'SELF_REGISTRATION_DISABLED',
      message: 'Patient portal self-registration is no longer available for security reasons. Your healthcare provider will send you portal access credentials via email when your account is ready. Please contact your healthcare provider if you have not received your credentials.',
    },
  });
});

/**
 * @route   POST /api/patient-portal/login
 * @desc    Patient portal login
 * @access  Public
 */
router.post(
  '/login',
  authenticationRateLimit,
  validateRequest(patientPortalLoginSchema),
  async (req, res) => {
    try {
      const { portalUsername, portalPassword } = req.body;

      // Find all patients with portal enabled
      // Note: portalUsername is automatically decrypted by the Patient model's post-find hook
      // Need to explicitly select portalPassword since it has select: false in the model
      const patients = await Patient.find({ portalEnabled: true }).select('+portalPassword');

      let matchedPatient = null;
      for (const patient of patients) {
        // portalUsername is already decrypted by the model, no need to decrypt again
        if (patient.portalUsername === portalUsername) {
          matchedPatient = patient;
          break;
        }
      }

      if (!matchedPatient) {
        // Log failed login
        await createAuditLog(
          { userId: null, username: portalUsername },
          'FAILED_PORTAL_LOGIN',
          'Patient',
          null,
          { reason: 'Invalid username' },
          req
        );

        return res.status(401).json({
          success: false,
          error: {
            code: 'INVALID_CREDENTIALS',
            message: 'Invalid username or password',
          },
        });
      }

      // Verify password
      const isPasswordValid = await bcrypt.compare(
        portalPassword,
        matchedPatient.portalPassword
      );

      if (!isPasswordValid) {
        // Log failed login
        await createAuditLog(
          { userId: matchedPatient._id, username: portalUsername },
          'FAILED_PORTAL_LOGIN',
          'Patient',
          matchedPatient._id.toString(),
          { reason: 'Invalid password' },
          req
        );

        return res.status(401).json({
          success: false,
          error: {
            code: 'INVALID_CREDENTIALS',
            message: 'Invalid username or password',
          },
        });
      }

      // Check if patient is active
      if (!matchedPatient.isActive) {
        return res.status(403).json({
          success: false,
          error: {
            code: 'ACCOUNT_DISABLED',
            message: 'Your account has been disabled. Please contact your healthcare provider.',
          },
        });
      }

      // Check if password must be changed
      if (matchedPatient.mustChangePassword) {
        // Generate temporary token for password change only
        const tempToken = generateAccessToken({
          patientId: matchedPatient._id.toString(),
          patientIdNumber: matchedPatient.patientId,
          type: 'patient',
          temp: true, // Mark as temporary
        });

        return res.status(403).json({
          success: false,
          error: {
            code: 'PASSWORD_CHANGE_REQUIRED',
            message: 'You must change your password before accessing your account',
            mustChangePassword: true,
            tempToken, // Token to use for password change endpoint
          },
        });
      }

      // Generate tokens
      const accessToken = generateAccessToken({
        patientId: matchedPatient._id.toString(),
        patientIdNumber: matchedPatient.patientId,
        type: 'patient',
      });

      const refreshToken = generateRefreshToken({
        patientId: matchedPatient._id.toString(),
        type: 'patient',
      });

      // Log successful login
      await createAuditLog(
        { userId: matchedPatient._id, username: portalUsername },
        'PORTAL_LOGIN',
        'Patient',
        matchedPatient._id.toString(),
        {},
        req
      );

      res.json({
        success: true,
        data: {
          accessToken,
          refreshToken,
          patient: {
            id: matchedPatient._id,
            patientId: matchedPatient.patientId,
            // Fields are already decrypted by the Patient model's post-find hook
            firstName: matchedPatient.firstName,
            lastName: matchedPatient.lastName,
            dateOfBirth: matchedPatient.dateOfBirth,
            gender: matchedPatient.gender,
            bloodType: matchedPatient.bloodType,
          },
        },
      });
    } catch (error) {
      console.error('Patient portal login error:', error);
      res.status(500).json({
        success: false,
        error: {
          code: 'SERVER_ERROR',
          message: 'Login failed',
        },
      });
    }
  }
);

/**
 * @route   POST /api/patient-portal/refresh
 * @desc    Refresh patient access token
 * @access  Public
 */
router.post('/refresh', async (req, res) => {
  try {
    const { refreshToken } = req.body;

    if (!refreshToken) {
      return res.status(400).json({
        success: false,
        error: {
          code: 'NO_REFRESH_TOKEN',
          message: 'Refresh token is required',
        },
      });
    }

    const decoded = verifyRefreshToken(refreshToken);

    if (!decoded || decoded.type !== 'patient') {
      return res.status(401).json({
        success: false,
        error: {
          code: 'INVALID_REFRESH_TOKEN',
          message: 'Invalid refresh token',
        },
      });
    }

    const patient = await Patient.findById(decoded.patientId);

    if (!patient || !patient.portalEnabled || !patient.isActive) {
      return res.status(401).json({
        success: false,
        error: {
          code: 'INVALID_PATIENT',
          message: 'Patient not found or portal disabled',
        },
      });
    }

    const newAccessToken = generateAccessToken({
      patientId: patient._id.toString(),
      patientIdNumber: patient.patientId,
      type: 'patient',
    });

    res.json({
      success: true,
      data: {
        accessToken: newAccessToken,
      },
    });
  } catch (error) {
    console.error('Token refresh error:', error);
    res.status(401).json({
      success: false,
      error: {
        code: 'REFRESH_FAILED',
        message: 'Failed to refresh token',
      },
    });
  }
});

/**
 * @route   POST /api/patient-portal/change-password
 * @desc    Change patient portal password (for first-time login or regular change)
 * @access  Private (Patient)
 */
router.post('/change-password', authenticatePatient, async (req, res) => {
  try {
    const { currentPassword, newPassword } = req.body;

    if (!currentPassword || !newPassword) {
      return res.status(400).json({
        success: false,
        error: {
          code: 'BAD_REQUEST',
          message: 'Current password and new password are required',
        },
      });
    }

    // Validate new password strength
    const passwordRegex = /^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)(?=.*[@$!%*?&])[A-Za-z\d@$!%*?&]{8,}$/;
    if (!passwordRegex.test(newPassword)) {
      return res.status(400).json({
        success: false,
        error: {
          code: 'WEAK_PASSWORD',
          message: 'Password must be at least 8 characters with uppercase, lowercase, number, and special character',
        },
      });
    }

    // Get patient with password field
    const patient = await Patient.findById(req.patient._id).select('+portalPassword');

    if (!patient) {
      return res.status(404).json({
        success: false,
        error: {
          code: 'NOT_FOUND',
          message: 'Patient not found',
        },
      });
    }

    // Verify current password
    const isPasswordValid = await bcrypt.compare(currentPassword, patient.portalPassword);

    if (!isPasswordValid) {
      return res.status(401).json({
        success: false,
        error: {
          code: 'INVALID_PASSWORD',
          message: 'Current password is incorrect',
        },
      });
    }

    // Check if new password is same as current
    const isSamePassword = await bcrypt.compare(newPassword, patient.portalPassword);
    if (isSamePassword) {
      return res.status(400).json({
        success: false,
        error: {
          code: 'SAME_PASSWORD',
          message: 'New password must be different from current password',
        },
      });
    }

    // Update password
    patient.portalPassword = newPassword; // Will be hashed by pre-save hook
    patient.mustChangePassword = false;
    await patient.save();

    // Log password change
    await createAuditLog(
      { userId: patient._id, username: patient.portalUsername },
      'PATIENT_PASSWORD_CHANGE',
      'Patient',
      patient._id.toString(),
      {},
      req
    );

    res.json({
      success: true,
      data: {
        message: 'Password changed successfully',
      },
    });
  } catch (error) {
    console.error('Change password error:', error);
    res.status(500).json({
      success: false,
      error: {
        code: 'SERVER_ERROR',
        message: 'Failed to change password',
      },
    });
  }
});

/**
 * @route   GET /api/patient-portal/profile
 * @desc    Get patient's own profile
 * @access  Private (Patient)
 */
router.get('/profile', authenticatePatient, async (req, res) => {
  try {
    const patient = req.patient;

    // Note: Fields are already decrypted by the Patient model's post-find hook
    const profile = {
      id: patient._id,
      patientId: patient.patientId,
      firstName: patient.firstName,
      lastName: patient.lastName,
      dateOfBirth: patient.dateOfBirth,
      gender: patient.gender,
      bloodType: patient.bloodType,
      phone: patient.phone,
      email: patient.email,
      address: patient.address,
      emergencyContact: {
        name: patient.emergencyContactName,
        phone: patient.emergencyContactPhone,
        relation: patient.emergencyContactRelation,
      },
      allergies: patient.allergies ? JSON.parse(patient.allergies) : [],
      chronicConditions: patient.chronicConditions
        ? JSON.parse(patient.chronicConditions)
        : [],
    };

    res.json({
      success: true,
      data: profile,
    });
  } catch (error) {
    console.error('Get patient profile error:', error);
    res.status(500).json({
      success: false,
      error: {
        code: 'SERVER_ERROR',
        message: 'Failed to fetch profile',
      },
    });
  }
});

/**
 * @route   GET /api/patient-portal/records
 * @desc    Get patient's own medical records
 * @access  Private (Patient)
 */
router.get('/records', authenticatePatient, async (req, res) => {
  try {
    const page = parseInt(req.query.page) || 1;
    const limit = parseInt(req.query.limit) || 10;
    const skip = (page - 1) * limit;

    const [records, total] = await Promise.all([
      MedicalRecord.find({ patient: req.patient._id })
        .populate('createdBy', 'fullName username')
        .sort({ visitDate: -1, createdAt: -1 })
        .skip(skip)
        .limit(limit),
      MedicalRecord.countDocuments({ patient: req.patient._id }),
    ]);

    // Decrypt records (automatic via post-find hooks)

    res.json({
      success: true,
      data: {
        records,
        pagination: {
          total,
          page,
          pages: Math.ceil(total / limit),
          limit,
        },
      },
    });
  } catch (error) {
    console.error('Get patient records error:', error);
    res.status(500).json({
      success: false,
      error: {
        code: 'SERVER_ERROR',
        message: 'Failed to fetch medical records',
      },
    });
  }
});

/**
 * @route   GET /api/patient-portal/records/:id
 * @desc    Get specific medical record
 * @access  Private (Patient)
 */
router.get('/records/:id', authenticatePatient, async (req, res) => {
  try {
    const record = await MedicalRecord.findOne({
      _id: req.params.id,
      patient: req.patient._id, // Ensure patient can only access their own records
    }).populate('createdBy', 'fullName username');

    if (!record) {
      return res.status(404).json({
        success: false,
        error: {
          code: 'RECORD_NOT_FOUND',
          message: 'Medical record not found',
        },
      });
    }

    // Log record access
    await createAuditLog(
      { userId: req.patient._id, username: req.patient.portalUsername },
      'READ',
      'MedicalRecord',
      record._id.toString(),
      { portalAccess: true },
      req
    );

    res.json({
      success: true,
      data: record,
    });
  } catch (error) {
    console.error('Get medical record error:', error);
    res.status(500).json({
      success: false,
      error: {
        code: 'SERVER_ERROR',
        message: 'Failed to fetch medical record',
      },
    });
  }
});

/**
 * @route   PUT /api/patient-portal/profile
 * @desc    Update patient's own contact information (limited fields)
 * @access  Private (Patient)
 */
router.put('/profile', authenticatePatient, async (req, res) => {
  try {
    const { phone, email, address } = req.body;

    const patient = req.patient;

    // Only allow updating specific fields
    if (phone !== undefined) patient.phone = encrypt(phone);
    if (email !== undefined) patient.email = encrypt(email);
    if (address !== undefined) patient.address = encrypt(address);

    await patient.save();

    // Log profile update
    await createAuditLog(
      { userId: patient._id, username: patient.portalUsername },
      'UPDATE',
      'Patient',
      patient._id.toString(),
      { portalAccess: true, fieldsUpdated: ['phone', 'email', 'address'].filter(f => req.body[f] !== undefined) },
      req
    );

    res.json({
      success: true,
      message: 'Profile updated successfully',
    });
  } catch (error) {
    console.error('Update patient profile error:', error);
    res.status(500).json({
      success: false,
      error: {
        code: 'SERVER_ERROR',
        message: 'Failed to update profile',
      },
    });
  }
});

/**
 * @route   GET /api/patient-portal/appointments
 * @desc    Get patient's own appointments
 * @access  Private (Patient)
 */
router.get('/appointments', authenticatePatient, async (req, res) => {
  try {
    const { page = 1, limit = 10, status, upcoming } = req.query;
    const skip = (parseInt(page) - 1) * parseInt(limit);

    const filter = { patient: req.patient._id };

    // Filter by status
    if (status) {
      filter.status = status;
    }

    // Filter upcoming appointments
    if (upcoming === 'true') {
      filter.appointmentDate = { $gte: new Date() };
      filter.status = { $in: ['Scheduled', 'Confirmed'] };
    }

    const Appointment = (await import('../models/Appointment.js')).default;

    const [appointments, total] = await Promise.all([
      Appointment.find(filter)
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
    console.error('Get patient appointments error:', error);
    res.status(500).json({
      success: false,
      error: {
        code: 'SERVER_ERROR',
        message: 'Failed to fetch appointments',
      },
    });
  }
});

/**
 * @route   GET /api/patient-portal/appointments/:id
 * @desc    Get specific appointment
 * @access  Private (Patient)
 */
router.get('/appointments/:id', authenticatePatient, async (req, res) => {
  try {
    const Appointment = (await import('../models/Appointment.js')).default;

    const appointment = await Appointment.findOne({
      _id: req.params.id,
      patient: req.patient._id, // Ensure patient can only access their own appointments
    });

    if (!appointment) {
      return res.status(404).json({
        success: false,
        error: {
          code: 'APPOINTMENT_NOT_FOUND',
          message: 'Appointment not found',
        },
      });
    }

    // Log appointment access
    await createAuditLog(
      { userId: req.patient._id, username: req.patient.portalUsername },
      'READ',
      'Appointment',
      appointment._id.toString(),
      { portalAccess: true },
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
});

/**
 * @route   PUT /api/patient-portal/appointments/:id/notes
 * @desc    Update patient notes for appointment
 * @access  Private (Patient)
 */
router.put('/appointments/:id/notes', authenticatePatient, async (req, res) => {
  try {
    const { patientNotes } = req.body;

    if (!patientNotes || typeof patientNotes !== 'string') {
      return res.status(400).json({
        success: false,
        error: {
          code: 'INVALID_INPUT',
          message: 'Patient notes must be a string',
        },
      });
    }

    const Appointment = (await import('../models/Appointment.js')).default;

    const appointment = await Appointment.findOne({
      _id: req.params.id,
      patient: req.patient._id,
    });

    if (!appointment) {
      return res.status(404).json({
        success: false,
        error: {
          code: 'APPOINTMENT_NOT_FOUND',
          message: 'Appointment not found',
        },
      });
    }

    // Only allow updating notes for future or current appointments
    if (appointment.status === 'Completed' || appointment.status === 'Cancelled') {
      return res.status(400).json({
        success: false,
        error: {
          code: 'APPOINTMENT_READONLY',
          message: 'Cannot update notes for completed or cancelled appointments',
        },
      });
    }

    appointment.patientNotes = patientNotes;
    await appointment.save();

    // Log update
    await createAuditLog(
      { userId: req.patient._id, username: req.patient.portalUsername },
      'UPDATE',
      'Appointment',
      appointment._id.toString(),
      { portalAccess: true, updated: 'patientNotes' },
      req
    );

    res.json({
      success: true,
      data: {
        message: 'Notes updated successfully',
        appointment,
      },
    });
  } catch (error) {
    console.error('Update appointment notes error:', error);
    res.status(500).json({
      success: false,
      error: {
        code: 'SERVER_ERROR',
        message: 'Failed to update appointment notes',
      },
    });
  }
});

/**
 * @route   GET /api/patient-portal/appointments/upcoming/next
 * @desc    Get patient's next upcoming appointment
 * @access  Private (Patient)
 */
router.get('/appointments/upcoming/next', authenticatePatient, async (req, res) => {
  try {
    const Appointment = (await import('../models/Appointment.js')).default;

    const nextAppointment = await Appointment.findOne({
      patient: req.patient._id,
      appointmentDate: { $gte: new Date() },
      status: { $in: ['Scheduled', 'Confirmed'] },
    })
      .sort({ appointmentDate: 1, appointmentTime: 1 })
      .limit(1);

    res.json({
      success: true,
      data: nextAppointment,
    });
  } catch (error) {
    console.error('Get next appointment error:', error);
    res.status(500).json({
      success: false,
      error: {
        code: 'SERVER_ERROR',
        message: 'Failed to fetch next appointment',
      },
    });
  }
});

// ==================== ONLINE APPOINTMENT BOOKING ====================

/**
 * Helper function to get doctors from the database
 */
const getDoctorsFromDatabase = async (department = null) => {
  // Find the Doctor role
  const doctorRole = await Role.findOne({ name: ROLES.DOCTOR });
  if (!doctorRole) {
    return [];
  }

  // Build query for active doctors
  const query = {
    roles: doctorRole._id,
    isActive: true,
  };

  // Filter by department if specified
  if (department) {
    query.department = new RegExp(department, 'i');
  }

  const doctors = await User.find(query).select('_id fullName department phoneNumber');

  return doctors.map(doc => ({
    id: doc._id.toString(),
    name: doc.fullName,
    department: doc.department,
    specialization: doc.department,
  }));
};

/**
 * Helper function to get available departments from actual doctors
 */
const getAvailableDepartments = async () => {
  const doctorRole = await Role.findOne({ name: ROLES.DOCTOR });
  if (!doctorRole) {
    return [];
  }

  // Get unique departments from active doctors
  const departments = await User.distinct('department', {
    roles: doctorRole._id,
    isActive: true,
  });

  return departments.filter(Boolean).map(dept => ({
    id: dept.toLowerCase().replace(/\s+/g, '-'),
    name: dept,
    description: `${dept} department`,
  }));
};

/**
 * Appointment types allowed for online booking
 */
const BOOKABLE_APPOINTMENT_TYPES = [
  { id: 'Consultation', name: 'New Patient Consultation', duration: 45, description: 'First-time visit with the doctor' },
  { id: 'Follow-up', name: 'Follow-up Visit', duration: 30, description: 'Follow-up on previous treatment' },
  { id: 'Physical Exam', name: 'Physical Examination', duration: 45, description: 'Routine physical check-up' },
  { id: 'Mental Health', name: 'Mental Health Consultation', duration: 60, description: 'Mental health assessment and counseling' },
  { id: 'Vaccination', name: 'Vaccination', duration: 15, description: 'Immunization services' },
];

/**
 * Generate time slots for a given date
 */
const generateTimeSlots = (date, existingAppointments, duration = 30) => {
  const slots = [];
  const dayOfWeek = new Date(date).getDay();

  // No slots on weekends
  if (dayOfWeek === 0 || dayOfWeek === 6) {
    return slots;
  }

  // Business hours: 8:00 AM to 5:00 PM
  const startHour = 8;
  const endHour = 17;

  // Create existing appointments map for quick lookup
  const bookedTimes = new Set(
    existingAppointments.map(apt => apt.appointmentTime)
  );

  for (let hour = startHour; hour < endHour; hour++) {
    for (let minute = 0; minute < 60; minute += duration) {
      const time = `${hour.toString().padStart(2, '0')}:${minute.toString().padStart(2, '0')}`;

      // Skip if slot is already booked
      if (bookedTimes.has(time)) {
        continue;
      }

      // Skip past times for today
      const now = new Date();
      const slotDate = new Date(date);
      slotDate.setHours(hour, minute, 0, 0);

      if (slotDate <= now) {
        continue;
      }

      slots.push({
        time,
        available: true,
        formattedTime: formatTime12Hour(time),
      });
    }
  }

  return slots;
};

/**
 * Format 24-hour time to 12-hour format
 */
const formatTime12Hour = (time) => {
  const [hours, minutes] = time.split(':');
  const hour = parseInt(hours);
  const ampm = hour >= 12 ? 'PM' : 'AM';
  const hour12 = hour % 12 || 12;
  return `${hour12}:${minutes} ${ampm}`;
};

/**
 * @route   GET /api/patient-portal/booking/departments
 * @desc    Get available departments for online booking (from real doctors)
 * @access  Private (Patient)
 */
router.get('/booking/departments', authenticatePatient, async (req, res) => {
  try {
    const departments = await getAvailableDepartments();

    res.json({
      success: true,
      data: {
        departments,
      },
    });
  } catch (error) {
    console.error('Get departments error:', error);
    res.status(500).json({
      success: false,
      error: {
        code: 'SERVER_ERROR',
        message: 'Failed to fetch departments',
      },
    });
  }
});

/**
 * @route   GET /api/patient-portal/booking/providers
 * @desc    Get providers (doctors) for a specific department from database
 * @access  Private (Patient)
 */
router.get('/booking/providers', authenticatePatient, async (req, res) => {
  try {
    const { departmentId } = req.query;

    if (!departmentId) {
      return res.status(400).json({
        success: false,
        error: {
          code: 'BAD_REQUEST',
          message: 'Department ID is required',
        },
      });
    }

    // Convert department ID back to department name (e.g., "general-medicine" -> "General Medicine")
    const departmentName = departmentId.split('-').map(word =>
      word.charAt(0).toUpperCase() + word.slice(1)
    ).join(' ');

    const providers = await getDoctorsFromDatabase(departmentName);

    res.json({
      success: true,
      data: {
        providers,
      },
    });
  } catch (error) {
    console.error('Get providers error:', error);
    res.status(500).json({
      success: false,
      error: {
        code: 'SERVER_ERROR',
        message: 'Failed to fetch providers',
      },
    });
  }
});

/**
 * @route   GET /api/patient-portal/booking/appointment-types
 * @desc    Get available appointment types for online booking
 * @access  Private (Patient)
 */
router.get('/booking/appointment-types', authenticatePatient, async (req, res) => {
  try {
    res.json({
      success: true,
      data: {
        appointmentTypes: BOOKABLE_APPOINTMENT_TYPES,
      },
    });
  } catch (error) {
    console.error('Get appointment types error:', error);
    res.status(500).json({
      success: false,
      error: {
        code: 'SERVER_ERROR',
        message: 'Failed to fetch appointment types',
      },
    });
  }
});

/**
 * @route   GET /api/patient-portal/booking/available-slots
 * @desc    Get available time slots for a specific date, department, and provider
 * @access  Private (Patient)
 */
router.get('/booking/available-slots', authenticatePatient, async (req, res) => {
  try {
    const { date, departmentId, providerId, appointmentType } = req.query;

    if (!date) {
      return res.status(400).json({
        success: false,
        error: {
          code: 'BAD_REQUEST',
          message: 'Date is required',
        },
      });
    }

    // Validate date is not in the past
    const selectedDate = new Date(date);
    const today = new Date();
    today.setHours(0, 0, 0, 0);

    if (selectedDate < today) {
      return res.status(400).json({
        success: false,
        error: {
          code: 'INVALID_DATE',
          message: 'Cannot book appointments in the past',
        },
      });
    }

    // Limit booking to 90 days in advance
    const maxDate = new Date();
    maxDate.setDate(maxDate.getDate() + 90);

    if (selectedDate > maxDate) {
      return res.status(400).json({
        success: false,
        error: {
          code: 'DATE_TOO_FAR',
          message: 'Cannot book appointments more than 90 days in advance',
        },
      });
    }

    const Appointment = (await import('../models/Appointment.js')).default;

    // Build filter for existing appointments
    const filter = {
      appointmentDate: selectedDate,
      status: { $in: ['Scheduled', 'Confirmed', 'Checked In', 'In Progress'] },
    };

    // If provider specified, filter by provider ID
    if (providerId) {
      filter.providerId = providerId;
    }

    // Get existing appointments for the date
    const existingAppointments = await Appointment.find(filter);

    // Get duration based on appointment type
    const appointmentTypeInfo = BOOKABLE_APPOINTMENT_TYPES.find(t => t.id === appointmentType);
    const duration = appointmentTypeInfo?.duration || 30;

    // Generate available slots
    const slots = generateTimeSlots(date, existingAppointments, duration);

    res.json({
      success: true,
      data: {
        date,
        slots,
        totalSlots: slots.length,
      },
    });
  } catch (error) {
    console.error('Get available slots error:', error);
    res.status(500).json({
      success: false,
      error: {
        code: 'SERVER_ERROR',
        message: 'Failed to fetch available slots',
      },
    });
  }
});

/**
 * @route   POST /api/patient-portal/appointments/book
 * @desc    Book a new appointment (patient self-booking)
 * @access  Private (Patient)
 */
router.post('/appointments/book', authenticatePatient, async (req, res) => {
  try {
    const {
      appointmentDate,
      appointmentTime,
      appointmentType,
      departmentId,
      providerId,
      reasonForVisit,
    } = req.body;

    // Validate required fields
    if (!appointmentDate || !appointmentTime || !appointmentType || !departmentId || !providerId) {
      return res.status(400).json({
        success: false,
        error: {
          code: 'BAD_REQUEST',
          message: 'Missing required fields: appointmentDate, appointmentTime, appointmentType, departmentId, providerId',
        },
      });
    }

    // Validate date
    const selectedDate = new Date(appointmentDate);
    const today = new Date();
    today.setHours(0, 0, 0, 0);

    if (selectedDate < today) {
      return res.status(400).json({
        success: false,
        error: {
          code: 'INVALID_DATE',
          message: 'Cannot book appointments in the past',
        },
      });
    }

    // Validate time format
    const timeRegex = /^([0-1][0-9]|2[0-3]):[0-5][0-9]$/;
    if (!timeRegex.test(appointmentTime)) {
      return res.status(400).json({
        success: false,
        error: {
          code: 'INVALID_TIME',
          message: 'Invalid time format. Use HH:MM (24-hour format)',
        },
      });
    }

    // Get provider details from database
    const doctorRole = await Role.findOne({ name: ROLES.DOCTOR });
    const provider = await User.findOne({
      _id: providerId,
      roles: doctorRole?._id,
      isActive: true,
    });

    if (!provider) {
      return res.status(400).json({
        success: false,
        error: {
          code: 'INVALID_PROVIDER',
          message: 'Invalid provider selected',
        },
      });
    }

    // Get department from the provider
    const departmentName = provider.department || 'General Practice';

    // Get appointment type details
    const appointmentTypeInfo = BOOKABLE_APPOINTMENT_TYPES.find(t => t.id === appointmentType);
    if (!appointmentTypeInfo) {
      return res.status(400).json({
        success: false,
        error: {
          code: 'INVALID_APPOINTMENT_TYPE',
          message: 'Invalid appointment type selected',
        },
      });
    }

    const Appointment = (await import('../models/Appointment.js')).default;

    // Check for conflicting appointments (same patient, same date/time)
    const conflictingPatientAppointment = await Appointment.findOne({
      patient: req.patient._id,
      appointmentDate: selectedDate,
      appointmentTime,
      status: { $in: ['Scheduled', 'Confirmed'] },
    });

    if (conflictingPatientAppointment) {
      return res.status(400).json({
        success: false,
        error: {
          code: 'APPOINTMENT_CONFLICT',
          message: 'You already have an appointment scheduled at this date and time',
        },
      });
    }

    // Check for too many pending appointments (limit to 5 active appointments)
    const activeAppointmentsCount = await Appointment.countDocuments({
      patient: req.patient._id,
      appointmentDate: { $gte: today },
      status: { $in: ['Scheduled', 'Confirmed'] },
    });

    if (activeAppointmentsCount >= 5) {
      return res.status(400).json({
        success: false,
        error: {
          code: 'TOO_MANY_APPOINTMENTS',
          message: 'You have reached the maximum number of pending appointments (5). Please cancel existing appointments before booking new ones.',
        },
      });
    }

    // Create the appointment
    const appointment = new Appointment({
      patient: req.patient._id,
      appointmentDate: selectedDate,
      appointmentTime,
      duration: appointmentTypeInfo.duration,
      appointmentType,
      department: departmentName,
      providerName: provider.fullName,
      providerId: provider._id, // Store the actual doctor's user ID
      reasonForVisit: reasonForVisit || '',
      status: 'Scheduled',
      createdBy: req.patient._id, // Patient created this appointment
    });

    await appointment.save();

    // Log the booking
    await createAuditLog(
      { userId: req.patient._id, username: req.patient.portalUsername },
      'CREATE',
      'Appointment',
      appointment._id.toString(),
      {
        portalAccess: true,
        selfBooked: true,
        appointmentType,
        department: departmentName,
        provider: provider.fullName,
        providerId: provider._id.toString(),
      },
      req
    );

    res.status(201).json({
      success: true,
      data: {
        message: 'Appointment booked successfully',
        appointment: {
          id: appointment._id,
          appointmentDate: appointment.appointmentDate,
          appointmentTime: appointment.appointmentTime,
          formattedTime: formatTime12Hour(appointment.appointmentTime),
          duration: appointment.duration,
          appointmentType: appointment.appointmentType,
          department: appointment.department,
          providerName: provider.fullName,
          providerId: provider._id,
          status: appointment.status,
          reasonForVisit: appointment.reasonForVisit,
        },
      },
    });
  } catch (error) {
    console.error('Book appointment error:', error);
    res.status(500).json({
      success: false,
      error: {
        code: 'SERVER_ERROR',
        message: 'Failed to book appointment',
      },
    });
  }
});

/**
 * @route   PUT /api/patient-portal/appointments/:id/cancel
 * @desc    Cancel an appointment (patient-initiated)
 * @access  Private (Patient)
 */
router.put('/appointments/:id/cancel', authenticatePatient, async (req, res) => {
  try {
    const { cancellationReason } = req.body;
    const Appointment = (await import('../models/Appointment.js')).default;

    const appointment = await Appointment.findOne({
      _id: req.params.id,
      patient: req.patient._id,
    });

    if (!appointment) {
      return res.status(404).json({
        success: false,
        error: {
          code: 'APPOINTMENT_NOT_FOUND',
          message: 'Appointment not found',
        },
      });
    }

    // Check if appointment can be cancelled
    if (!['Scheduled', 'Confirmed'].includes(appointment.status)) {
      return res.status(400).json({
        success: false,
        error: {
          code: 'CANNOT_CANCEL',
          message: `Cannot cancel appointment with status: ${appointment.status}`,
        },
      });
    }

    // Check if appointment is in the past
    const appointmentDateTime = new Date(appointment.appointmentDate);
    const [hours, minutes] = appointment.appointmentTime.split(':');
    appointmentDateTime.setHours(parseInt(hours), parseInt(minutes), 0, 0);

    if (appointmentDateTime < new Date()) {
      return res.status(400).json({
        success: false,
        error: {
          code: 'PAST_APPOINTMENT',
          message: 'Cannot cancel past appointments',
        },
      });
    }

    // Check cancellation policy (e.g., must cancel at least 24 hours in advance)
    const hoursUntilAppointment = (appointmentDateTime - new Date()) / (1000 * 60 * 60);
    if (hoursUntilAppointment < 24) {
      return res.status(400).json({
        success: false,
        error: {
          code: 'CANCELLATION_TOO_LATE',
          message: 'Appointments must be cancelled at least 24 hours in advance. Please call our office for same-day cancellations.',
        },
      });
    }

    // Update appointment status
    appointment.status = 'Cancelled';
    appointment.cancelledAt = new Date();
    appointment.cancellationReason = cancellationReason || 'Cancelled by patient via portal';
    await appointment.save();

    // Log the cancellation
    await createAuditLog(
      { userId: req.patient._id, username: req.patient.portalUsername },
      'UPDATE',
      'Appointment',
      appointment._id.toString(),
      {
        portalAccess: true,
        action: 'cancelled',
        cancellationReason: cancellationReason || 'Cancelled by patient via portal',
      },
      req
    );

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
});

export default router;
