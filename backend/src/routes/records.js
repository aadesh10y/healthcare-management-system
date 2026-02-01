import express from 'express';
import MedicalRecord from '../models/MedicalRecord.js';
import Patient from '../models/Patient.js';
import User from '../models/User.js';
import { authenticate } from '../middleware/auth.js';
import { requirePermission } from '../middleware/rbac.js';
import { auditCreate, auditUpdate, auditDelete } from '../middleware/auditLog.js';
import { asyncHandler } from '../middleware/errorHandler.js';
import { validateSchema } from '../utils/validators.js';
import { createMedicalRecordSchema, updateMedicalRecordSchema } from '../utils/validators.js';
import { PERMISSIONS, RESOURCES } from '../utils/constants.js';
import { calculateRiskAssessment } from '../services/aiService.js';
import { sendNewMedicalRecordNotification } from '../services/inAppNotificationService.js';

const router = express.Router();

/**
 * GET /api/records
 * Get all medical records with pagination
 */
router.get(
  '/',
  authenticate,
  requirePermission(PERMISSIONS.VIEW_RECORDS),
  asyncHandler(async (req, res) => {
    const {
      page = 1,
      limit = 10,
      patientId,
      recordType,
      recordId,
      sortBy = 'visitDate',
      sortOrder = 'desc',
    } = req.query;

    const skip = (parseInt(page) - 1) * parseInt(limit);
    const query = {};

    if (patientId) {
      query.patient = patientId;
    }

    if (recordType) {
      query.recordType = recordType;
    }

    if (recordId) {
      // Search by MongoDB _id or the generated recordId field if it exists
      query.$or = [
        { _id: recordId },
        { recordId: { $regex: recordId, $options: 'i' } }
      ];
    }

    const [records, total] = await Promise.all([
      MedicalRecord.find(query)
        .populate('patient', 'patientId firstName lastName')
        .populate('createdBy', 'username fullName')
        .sort({ [sortBy]: sortOrder === 'desc' ? -1 : 1 })
        .skip(skip)
        .limit(parseInt(limit)),
      MedicalRecord.countDocuments(query),
    ]);

    res.json({
      success: true,
      data: {
        records,
        pagination: {
          total,
          page: parseInt(page),
          limit: parseInt(limit),
          pages: Math.ceil(total / parseInt(limit)),
        },
      },
    });
  })
);

/**
 * GET /api/records/:id
 * Get medical record by ID
 */
router.get(
  '/:id',
  authenticate,
  requirePermission(PERMISSIONS.VIEW_RECORDS),
  asyncHandler(async (req, res) => {
    const record = await MedicalRecord.findById(req.params.id)
      .populate('patient', 'patientId firstName lastName dateOfBirth gender bloodType')
      .populate('createdBy', 'username fullName');

    if (!record) {
      return res.status(404).json({
        success: false,
        error: {
          code: 'NOT_FOUND',
          message: 'Medical record not found',
        },
      });
    }

    res.json({
      success: true,
      data: record,
    });
  })
);

/**
 * GET /api/records/patient/:patientId
 * Get all records for a specific patient
 */
router.get(
  '/patient/:patientId',
  authenticate,
  requirePermission(PERMISSIONS.VIEW_RECORDS),
  asyncHandler(async (req, res) => {
    const records = await MedicalRecord.find({ patient: req.params.patientId })
      .populate('createdBy', 'username fullName')
      .sort({ visitDate: -1 });

    res.json({
      success: true,
      data: records,
    });
  })
);

/**
 * POST /api/records
 * Create new medical record with AI risk assessment
 */
router.post(
  '/',
  authenticate,
  requirePermission(PERMISSIONS.CREATE_RECORDS),
  validateSchema(createMedicalRecordSchema),
  auditCreate(RESOURCES.MEDICAL_RECORD),
  asyncHandler(async (req, res) => {
    const recordData = req.validated;

    // Verify patient exists
    const patient = await Patient.findById(recordData.patientId);

    if (!patient) {
      return res.status(404).json({
        success: false,
        error: {
          code: 'NOT_FOUND',
          message: 'Patient not found',
        },
      });
    }

    // Prepare record data
    const newRecord = {
      patient: recordData.patientId,
      createdBy: req.user.userId,
      visitDate: recordData.visitDate || new Date(),
      recordType: recordData.recordType,
      chiefComplaint: recordData.chiefComplaint,
      symptoms: recordData.symptoms,
      diagnosis: recordData.diagnosis,
      treatmentPlan: recordData.treatmentPlan,
      prescriptions: recordData.prescriptions,
      notes: recordData.notes,
    };

    // Convert vital signs and lab results to JSON strings for encryption
    if (recordData.vitalSigns) {
      newRecord.vitalSigns = JSON.stringify(recordData.vitalSigns);
    }

    if (recordData.labResults) {
      newRecord.labResults = JSON.stringify(recordData.labResults);
    }

    // Calculate AI risk assessment if vital signs are provided
    let riskAssessment = null;

    if (recordData.vitalSigns) {
      try {
        // Transform labResults array to flat object for AI service
        let labResultsForAI = null;
        if (recordData.labResults && Array.isArray(recordData.labResults)) {
          labResultsForAI = {};
          const testNameMapping = {
            'creatinine': 'creatinine',
            'serum creatinine': 'creatinine',
            'egfr': 'egfr',
            'bun': 'bun',
            'blood urea nitrogen': 'bun',
            'potassium': 'potassium',
            'hemoglobin': 'hemoglobin',
            'hgb': 'hemoglobin',
            'albumin-creatinine ratio': 'acr',
            'urine albumin-creatinine ratio': 'acr',
            'acr': 'acr',
            'glucose': 'glucose',
            'fasting glucose': 'glucose',
            'hba1c': 'hba1c',
            'cholesterol': 'cholesterol',
            'total cholesterol': 'cholesterol',
            'ldl': 'ldl',
            'ldl cholesterol': 'ldl',
            'hdl': 'hdl',
            'hdl cholesterol': 'hdl',
            'triglycerides': 'triglycerides',
            'sodium': 'sodium',
          };

          for (const lab of recordData.labResults) {
            const testName = lab.testName?.toLowerCase().trim();
            const mappedKey = testNameMapping[testName];
            if (mappedKey && lab.value) {
              labResultsForAI[mappedKey] = parseFloat(lab.value) || 0;
            }
          }
        }

        // Pass both vitalSigns and labResults for comprehensive assessment including kidney
        const aiResult = await calculateRiskAssessment(
          patient.toObject(),
          recordData.vitalSigns,
          labResultsForAI
        );

        if (aiResult.success) {
          riskAssessment = {
            diabetes: aiResult.data.diabetes,
            cardiovascular: aiResult.data.cardiovascular,
            kidney: aiResult.data.kidney,
            calculatedAt: new Date(),
          };
        }
      } catch (error) {
        console.error('AI risk assessment failed:', error);
        // Continue without risk assessment if AI service fails
      }
    }

    if (riskAssessment) {
      newRecord.riskAssessment = JSON.stringify(riskAssessment);
    }

    // Create record (encryption happens in pre-save hook)
    const record = await MedicalRecord.create(newRecord);

    // Populate references
    await record.populate('patient', 'patientId firstName lastName');
    await record.populate('createdBy', 'username fullName');

    // Send new record notification if patient has portal enabled (fire-and-forget)
    const patientForNotification = await Patient.findById(patient._id);
    if (patientForNotification && patientForNotification.portalEnabled) {
      const creator = await User.findById(req.user.userId);
      sendNewMedicalRecordNotification(
        record,
        patientForNotification,
        creator?.fullName || 'Healthcare Provider'
      ).catch(err =>
        console.error('Failed to send new record notification:', err)
      );
    }

    res.status(201).json({
      success: true,
      data: {
        id: record._id,
        record,
        riskAssessment,
        message: 'Medical record created successfully',
      },
    });
  })
);

/**
 * PUT /api/records/:id
 * Update medical record
 */
router.put(
  '/:id',
  authenticate,
  requirePermission(PERMISSIONS.EDIT_RECORDS),
  validateSchema(updateMedicalRecordSchema),
  auditUpdate(RESOURCES.MEDICAL_RECORD),
  asyncHandler(async (req, res) => {
    const updateData = req.validated;

    // Convert vital signs and lab results to JSON strings
    if (updateData.vitalSigns) {
      updateData.vitalSigns = JSON.stringify(updateData.vitalSigns);
    }

    if (updateData.labResults) {
      updateData.labResults = JSON.stringify(updateData.labResults);
    }

    const record = await MedicalRecord.findByIdAndUpdate(
      req.params.id,
      updateData,
      { new: true, runValidators: true }
    )
      .populate('patient', 'patientId firstName lastName')
      .populate('createdBy', 'username fullName');

    if (!record) {
      return res.status(404).json({
        success: false,
        error: {
          code: 'NOT_FOUND',
          message: 'Medical record not found',
        },
      });
    }

    res.json({
      success: true,
      data: record,
      message: 'Medical record updated successfully',
    });
  })
);

/**
 * DELETE /api/records/:id
 * Delete medical record (permanent deletion)
 */
router.delete(
  '/:id',
  authenticate,
  requirePermission(PERMISSIONS.DELETE_RECORDS),
  auditDelete(RESOURCES.MEDICAL_RECORD),
  asyncHandler(async (req, res) => {
    const record = await MedicalRecord.findByIdAndDelete(req.params.id);

    if (!record) {
      return res.status(404).json({
        success: false,
        error: {
          code: 'NOT_FOUND',
          message: 'Medical record not found',
        },
      });
    }

    res.json({
      success: true,
      message: 'Medical record deleted successfully',
    });
  })
);

export default router;
