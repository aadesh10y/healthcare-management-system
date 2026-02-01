import { z } from 'zod';
import { BLOOD_TYPES, GENDERS, RECORD_TYPES, TWO_FA_METHODS } from './constants.js';

// Password validation regex
const passwordRegex = /^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)(?=.*[@$!%*?&])[A-Za-z\d@$!%*?&]{8,}$/;

// Phone number regex (international format)
const phoneRegex = /^\+?[1-9]\d{1,14}$/;

// ==================== Auth Schemas ====================

export const loginSchema = z.object({
  username: z.string().min(3, 'Username must be at least 3 characters').toLowerCase(),
  password: z.string().min(1, 'Password is required'),
});

export const verify2FASchema = z.object({
  username: z.string(),
  code: z.string().length(6, 'Code must be 6 digits'),
  method: z.enum(['totp', 'email', 'sms', 'backup']),
});

export const changePasswordSchema = z.object({
  currentPassword: z.string().min(1, 'Current password is required'),
  newPassword: z.string()
    .min(8, 'Password must be at least 8 characters')
    .regex(passwordRegex, 'Password must contain uppercase, lowercase, number, and special character'),
  confirmPassword: z.string(),
}).refine(data => data.newPassword === data.confirmPassword, {
  message: "Passwords don't match",
  path: ['confirmPassword'],
});

// ==================== User Schemas ====================

export const createUserSchema = z.object({
  username: z.string().min(3).max(50).toLowerCase(),
  email: z.string().email('Invalid email address'),
  password: z.string()
    .min(8, 'Password must be at least 8 characters')
    .regex(passwordRegex, 'Password must contain uppercase, lowercase, number, and special character'),
  fullName: z.string().min(2).max(100),
  phoneNumber: z.string().regex(phoneRegex, 'Invalid phone number').optional(),
  roles: z.array(z.string()).min(1, 'At least one role is required'),
});

export const updateUserSchema = z.object({
  email: z.string().email().optional(),
  fullName: z.string().min(2).max(100).optional(),
  phoneNumber: z.string().regex(phoneRegex).optional(),
  roles: z.array(z.string()).min(1).optional(),
  isActive: z.boolean().optional(),
});

// ==================== Patient Schemas ====================

export const createPatientSchema = z.object({
  firstName: z.string().min(2).max(50),
  lastName: z.string().min(2).max(50),
  dateOfBirth: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, 'Date must be in YYYY-MM-DD format'),
  gender: z.enum(GENDERS),
  bloodType: z.enum(BLOOD_TYPES).optional(),
  phone: z.string().optional(),
  email: z.string().email().optional(),
  address: z.string().optional(),
  emergencyContactName: z.string().optional(),
  emergencyContactPhone: z.string().optional(),
  emergencyContactRelation: z.string().optional(),
  allergies: z.array(z.string()).optional(),
  chronicConditions: z.array(z.string()).optional(),
  insuranceProvider: z.string().optional(),
  insurancePolicyNumber: z.string().optional(),
});

export const updatePatientSchema = z.object({
  firstName: z.string().min(2).max(50).optional(),
  lastName: z.string().min(2).max(50).optional(),
  dateOfBirth: z.string().regex(/^\d{4}-\d{2}-\d{2}$/).optional(),
  gender: z.enum(GENDERS).optional(),
  bloodType: z.enum(BLOOD_TYPES).optional(),
  phone: z.string().optional(),
  email: z.string().email().optional(),
  address: z.string().optional(),
  emergencyContactName: z.string().optional(),
  emergencyContactPhone: z.string().optional(),
  emergencyContactRelation: z.string().optional(),
  allergies: z.array(z.string()).optional(),
  chronicConditions: z.array(z.string()).optional(),
  insuranceProvider: z.string().optional(),
  insurancePolicyNumber: z.string().optional(),
});

// ==================== Patient Portal Schemas ====================

export const patientPortalRegisterSchema = z.object({
  patientId: z.string().min(1, 'Patient ID is required'),
  dateOfBirth: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, 'Date must be in YYYY-MM-DD format'),
  portalUsername: z.string().min(3).max(50),
  portalPassword: z.string()
    .min(8)
    .regex(passwordRegex, 'Password must contain uppercase, lowercase, number, and special character'),
  confirmPassword: z.string(),
}).refine(data => data.portalPassword === data.confirmPassword, {
  message: "Passwords don't match",
  path: ['confirmPassword'],
});

export const patientPortalLoginSchema = z.object({
  portalUsername: z.string().min(1, 'Username is required'),
  portalPassword: z.string().min(1, 'Password is required'),
});

// ==================== Medical Record Schemas ====================

const vitalSignsSchema = z.object({
  bloodPressureSystolic: z.number().min(50).max(300).optional(),
  bloodPressureDiastolic: z.number().min(30).max(200).optional(),
  temperature: z.number().min(95).max(110).optional(), // Fahrenheit
  pulse: z.number().min(30).max(200).optional(),
  weight: z.number().min(1).max(500).optional(), // kg
  height: z.number().min(50).max(300).optional(), // cm
  bmi: z.number().min(10).max(100).optional(),
  oxygenSaturation: z.number().min(0).max(100).optional(),
}).optional();

const labResultSchema = z.object({
  testName: z.string(),
  value: z.string(),
  unit: z.string().optional(),
  normalRange: z.string().optional(),
  notes: z.string().optional(),
});

export const createMedicalRecordSchema = z.object({
  patientId: z.string().min(1, 'Patient ID is required'),
  visitDate: z.string().datetime().optional(),
  recordType: z.enum(Object.values(RECORD_TYPES)),
  chiefComplaint: z.string().optional(),
  symptoms: z.string().optional(),
  diagnosis: z.string().optional(),
  treatmentPlan: z.string().optional(),
  prescriptions: z.string().optional(),
  notes: z.string().optional(),
  vitalSigns: vitalSignsSchema,
  labResults: z.array(labResultSchema).optional(),
});

export const updateMedicalRecordSchema = z.object({
  visitDate: z.string().datetime().optional(),
  recordType: z.enum(Object.values(RECORD_TYPES)).optional(),
  chiefComplaint: z.string().optional(),
  symptoms: z.string().optional(),
  diagnosis: z.string().optional(),
  treatmentPlan: z.string().optional(),
  prescriptions: z.string().optional(),
  notes: z.string().optional(),
  vitalSigns: vitalSignsSchema,
  labResults: z.array(labResultSchema).optional(),
});

// ==================== 2FA Schemas ====================

export const setup2FASchema = z.object({
  method: z.enum(Object.values(TWO_FA_METHODS)),
  phoneNumber: z.string().regex(phoneRegex).optional(), // Required for SMS
});

export const verify2FASetupSchema = z.object({
  method: z.enum(Object.values(TWO_FA_METHODS)),
  code: z.string().length(6, 'Code must be 6 digits'),
});

export const disable2FASchema = z.object({
  password: z.string().min(1, 'Password is required'),
});

// ==================== Query Schemas ====================

export const paginationSchema = z.object({
  page: z.string().regex(/^\d+$/).transform(Number).optional(),
  limit: z.string().regex(/^\d+$/).transform(Number).optional(),
  search: z.string().optional(),
  sortBy: z.string().optional(),
  sortOrder: z.enum(['asc', 'desc']).optional(),
});

export const dateRangeSchema = z.object({
  startDate: z.string().datetime().optional(),
  endDate: z.string().datetime().optional(),
});

export const auditLogQuerySchema = paginationSchema.extend({
  userId: z.string().optional(),
  action: z.string().optional(),
  resource: z.string().optional(),
  ...dateRangeSchema.shape,
});

// ==================== Appointment Schemas ====================

const APPOINTMENT_TYPES = [
  'Consultation',
  'Follow-up',
  'Lab Test',
  'Imaging',
  'Vaccination',
  'Physical Exam',
  'Dental',
  'Mental Health',
  'Specialist Consultation',
  'Emergency',
  'Other'
];

const APPOINTMENT_STATUS = [
  'Scheduled',
  'Confirmed',
  'Checked In',
  'In Progress',
  'Completed',
  'Cancelled',
  'No Show'
];

const DEPARTMENTS = [
  'General Practice',
  'Cardiology',
  'Neurology',
  'Orthopedics',
  'Pediatrics',
  'Dermatology',
  'Psychiatry',
  'Radiology',
  'Laboratory',
  'Emergency',
  'Other'
];

// Time regex (HH:MM format, 24-hour)
const timeRegex = /^([0-1][0-9]|2[0-3]):[0-5][0-9]$/;

export const createAppointmentSchema = z.object({
  patientId: z.string().min(1, 'Patient ID is required'),
  appointmentDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, 'Date must be in YYYY-MM-DD format'),
  appointmentTime: z.string().regex(timeRegex, 'Time must be in HH:MM format (24-hour)'),
  duration: z.number().min(15).max(480).default(30).optional(), // 15 min to 8 hours
  appointmentType: z.enum(APPOINTMENT_TYPES),
  department: z.enum(DEPARTMENTS).optional(),
  providerName: z.string().min(2).max(100),
  location: z.string().max(200).optional(),
  reasonForVisit: z.string().max(500).optional(),
  staffNotes: z.string().max(1000).optional(),
});

export const updateAppointmentSchema = z.object({
  appointmentDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/).optional(),
  appointmentTime: z.string().regex(timeRegex).optional(),
  duration: z.number().min(15).max(480).optional(),
  appointmentType: z.enum(APPOINTMENT_TYPES).optional(),
  department: z.enum(DEPARTMENTS).optional(),
  providerName: z.string().min(2).max(100).optional(),
  location: z.string().max(200).optional(),
  reasonForVisit: z.string().max(500).optional(),
  staffNotes: z.string().max(1000).optional(),
  status: z.enum(APPOINTMENT_STATUS).optional(),
});

// ==================== Helper Functions ====================

/**
 * Validate request body with Zod schema
 */
export function validateSchema(schema) {
  return (req, res, next) => {
    try {
      const validated = schema.parse(req.body);
      req.validated = validated;
      next();
    } catch (error) {
      return res.status(400).json({
        success: false,
        error: {
          code: 'VALIDATION_ERROR',
          message: 'Validation failed',
          details: error.errors,
        },
      });
    }
  };
}

/**
 * Validate query parameters with Zod schema
 */
export function validateQuery(schema) {
  return (req, res, next) => {
    try {
      const validated = schema.parse(req.query);
      req.validatedQuery = validated;
      next();
    } catch (error) {
      return res.status(400).json({
        success: false,
        error: {
          code: 'VALIDATION_ERROR',
          message: 'Query validation failed',
          details: error.errors,
        },
      });
    }
  };
}
