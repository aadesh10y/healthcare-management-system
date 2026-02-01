import express from 'express';
import { authenticate } from '../middleware/auth.js';
import { requirePermission } from '../middleware/rbac.js';
import Patient from '../models/Patient.js';
import MedicalRecord from '../models/MedicalRecord.js';
import {
  calculateRiskAssessment,
  assessKidneyRisk,
  screenMentalHealth,
  checkMedicationInteractions,
  analyzeHealthTrends,
  predictReadmissionRisk,
  getLifestyleRecommendations,
  interpretLabResults,
  assessNutrition,
  comprehensiveAssessment,
  checkAIServiceHealth,
} from '../services/aiService.js';

const router = express.Router();

// All routes require authentication
router.use(authenticate);

/**
 * @route   GET /api/ai/health
 * @desc    Check AI service health status
 * @access  Private
 */
router.get('/health', async (req, res) => {
  try {
    const health = await checkAIServiceHealth();
    res.json({
      success: true,
      data: health,
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      error: 'Failed to check AI service health',
    });
  }
});

/**
 * @route   POST /api/ai/assess-risk/:patientId
 * @desc    Calculate comprehensive risk assessment for a patient
 * @access  Private (view_patients permission)
 */
router.post('/assess-risk/:patientId', requirePermission('view_patients'), async (req, res) => {
  try {
    const { patientId } = req.params;
    const { vitalSigns, labResults } = req.body;

    const patient = await Patient.findById(patientId);
    if (!patient) {
      return res.status(404).json({
        success: false,
        error: 'Patient not found',
      });
    }

    const result = await calculateRiskAssessment(patient.toObject(), vitalSigns, labResults);

    res.json({
      success: true,
      data: result.data,
      patientId,
    });
  } catch (error) {
    console.error('Risk assessment error:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to calculate risk assessment',
    });
  }
});

/**
 * @route   POST /api/ai/assess-kidney/:patientId
 * @desc    Assess kidney disease risk for a patient
 * @access  Private (view_patients permission)
 */
router.post('/assess-kidney/:patientId', requirePermission('view_patients'), async (req, res) => {
  try {
    const { patientId } = req.params;
    const { vitalSigns, labResults } = req.body;

    const patient = await Patient.findById(patientId);
    if (!patient) {
      return res.status(404).json({
        success: false,
        error: 'Patient not found',
      });
    }

    const result = await assessKidneyRisk(patient.toObject(), vitalSigns, labResults);

    res.json({
      success: true,
      data: result.data,
      patientId,
    });
  } catch (error) {
    console.error('Kidney assessment error:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to assess kidney risk',
    });
  }
});

/**
 * @route   POST /api/ai/screen-mental-health/:patientId
 * @desc    Screen patient for mental health concerns
 * @access  Private (view_patients permission)
 */
router.post('/screen-mental-health/:patientId', requirePermission('view_patients'), async (req, res) => {
  try {
    const { patientId } = req.params;
    const { visitData, responses } = req.body;

    const patient = await Patient.findById(patientId);
    if (!patient) {
      return res.status(404).json({
        success: false,
        error: 'Patient not found',
      });
    }

    const result = await screenMentalHealth(patient.toObject(), visitData, responses);

    res.json({
      success: true,
      data: result.data,
      patientId,
    });
  } catch (error) {
    console.error('Mental health screening error:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to perform mental health screening',
    });
  }
});

/**
 * @route   POST /api/ai/check-medications
 * @desc    Check for drug interactions
 * @access  Private (view_patients permission)
 */
router.post('/check-medications', requirePermission('view_patients'), async (req, res) => {
  try {
    const { medications, patientId } = req.body;

    if (!medications || !Array.isArray(medications) || medications.length === 0) {
      return res.status(400).json({
        success: false,
        error: 'Medications list is required',
      });
    }

    let patient = null;
    if (patientId) {
      patient = await Patient.findById(patientId);
      if (patient) {
        patient = patient.toObject();
      }
    }

    const result = await checkMedicationInteractions(medications, patient);

    res.json({
      success: true,
      data: result.data,
    });
  } catch (error) {
    console.error('Medication check error:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to check medication interactions',
    });
  }
});

/**
 * @route   POST /api/ai/analyze-trends/:patientId
 * @desc    Analyze health trends for a patient
 * @access  Private (view_records permission)
 */
router.post('/analyze-trends/:patientId', requirePermission('view_records'), async (req, res) => {
  try {
    const { patientId } = req.params;

    const patient = await Patient.findById(patientId);
    if (!patient) {
      return res.status(404).json({
        success: false,
        error: 'Patient not found',
      });
    }

    // Get patient's medical records with vital signs
    const records = await MedicalRecord.find({ patient: patientId })
      .sort({ visitDate: 1 })
      .select('visitDate vitalSigns')
      .lean();

    // Extract vital signs history
    const vitalSignsHistory = records
      .filter(r => r.vitalSigns)
      .map(r => ({
        date: r.visitDate,
        ...r.vitalSigns,
      }));

    if (vitalSignsHistory.length < 2) {
      return res.json({
        success: true,
        data: {
          status: 'insufficient_data',
          message: 'At least 2 records with vital signs are needed for trend analysis',
          data_points: vitalSignsHistory.length,
        },
      });
    }

    const result = await analyzeHealthTrends(vitalSignsHistory, patient.toObject());

    res.json({
      success: true,
      data: result.data,
      patientId,
    });
  } catch (error) {
    console.error('Trend analysis error:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to analyze health trends',
    });
  }
});

/**
 * @route   POST /api/ai/predict-readmission/:patientId
 * @desc    Predict readmission risk for a patient
 * @access  Private (view_records permission)
 */
router.post('/predict-readmission/:patientId', requirePermission('view_records'), async (req, res) => {
  try {
    const { patientId } = req.params;
    const { currentAdmission } = req.body;

    const patient = await Patient.findById(patientId);
    if (!patient) {
      return res.status(404).json({
        success: false,
        error: 'Patient not found',
      });
    }

    // Get patient's visit history
    const visitHistory = await MedicalRecord.find({ patient: patientId })
      .sort({ visitDate: -1 })
      .select('visitDate recordType diagnosis status')
      .lean();

    const result = await predictReadmissionRisk(
      patient.toObject(),
      visitHistory,
      currentAdmission
    );

    res.json({
      success: true,
      data: result.data,
      patientId,
    });
  } catch (error) {
    console.error('Readmission prediction error:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to predict readmission risk',
    });
  }
});

/**
 * @route   POST /api/ai/lifestyle-recommendations/:patientId
 * @desc    Get personalized lifestyle recommendations
 * @access  Private (view_patients permission)
 */
router.post('/lifestyle-recommendations/:patientId', requirePermission('view_patients'), async (req, res) => {
  try {
    const { patientId } = req.params;
    const { vitalSigns, riskAssessments, labResults } = req.body;

    const patient = await Patient.findById(patientId);
    if (!patient) {
      return res.status(404).json({
        success: false,
        error: 'Patient not found',
      });
    }

    const result = await getLifestyleRecommendations(
      patient.toObject(),
      vitalSigns,
      riskAssessments,
      labResults
    );

    res.json({
      success: true,
      data: result.data,
      patientId,
    });
  } catch (error) {
    console.error('Lifestyle recommendations error:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to generate lifestyle recommendations',
    });
  }
});

/**
 * @route   POST /api/ai/interpret-labs
 * @desc    Interpret laboratory results
 * @access  Private (view_records permission)
 */
router.post('/interpret-labs', requirePermission('view_records'), async (req, res) => {
  try {
    const { labResults, patientId } = req.body;

    if (!labResults || Object.keys(labResults).length === 0) {
      return res.status(400).json({
        success: false,
        error: 'Lab results are required',
      });
    }

    let patient = null;
    if (patientId) {
      patient = await Patient.findById(patientId);
      if (patient) {
        patient = patient.toObject();
      }
    }

    const result = await interpretLabResults(labResults, patient);

    res.json({
      success: true,
      data: result.data,
    });
  } catch (error) {
    console.error('Lab interpretation error:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to interpret lab results',
    });
  }
});

/**
 * @route   POST /api/ai/assess-nutrition/:patientId
 * @desc    Assess BMI and nutrition for a patient
 * @access  Private (view_patients permission)
 */
router.post('/assess-nutrition/:patientId', requirePermission('view_patients'), async (req, res) => {
  try {
    const { patientId } = req.params;
    const { measurements } = req.body;

    if (!measurements || !measurements.weight || !measurements.height) {
      return res.status(400).json({
        success: false,
        error: 'Weight and height measurements are required',
      });
    }

    const patient = await Patient.findById(patientId);
    if (!patient) {
      return res.status(404).json({
        success: false,
        error: 'Patient not found',
      });
    }

    const result = await assessNutrition(patient.toObject(), measurements);

    res.json({
      success: true,
      data: result.data,
      patientId,
    });
  } catch (error) {
    console.error('Nutrition assessment error:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to assess nutrition',
    });
  }
});

/**
 * @route   POST /api/ai/comprehensive/:patientId
 * @desc    Perform comprehensive health assessment using all AI models
 * @access  Private (view_patients, view_records permissions)
 */
router.post('/comprehensive/:patientId', requirePermission('view_patients'), async (req, res) => {
  try {
    const { patientId } = req.params;
    const { vitalSigns, labResults, medications, visitData, measurements } = req.body;

    const patient = await Patient.findById(patientId);
    if (!patient) {
      return res.status(404).json({
        success: false,
        error: 'Patient not found',
      });
    }

    const result = await comprehensiveAssessment(
      patient.toObject(),
      vitalSigns,
      labResults,
      medications || [],
      visitData,
      measurements
    );

    res.json({
      success: true,
      data: result.data,
      summary: result.summary,
      patientId,
    });
  } catch (error) {
    console.error('Comprehensive assessment error:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to perform comprehensive assessment',
    });
  }
});

/**
 * @route   GET /api/ai/patient-summary/:patientId
 * @desc    Get AI-powered patient health summary
 * @access  Private (view_patients, view_records permissions)
 */
router.get('/patient-summary/:patientId', requirePermission('view_patients'), async (req, res) => {
  try {
    const { patientId } = req.params;

    const patient = await Patient.findById(patientId);
    if (!patient) {
      return res.status(404).json({
        success: false,
        error: 'Patient not found',
      });
    }

    // Get latest medical record with vital signs
    const latestRecord = await MedicalRecord.findOne({ patient: patientId })
      .sort({ visitDate: -1 })
      .lean();

    // Get all records for trend analysis
    const allRecords = await MedicalRecord.find({ patient: patientId })
      .sort({ visitDate: 1 })
      .select('visitDate vitalSigns labResults prescriptions')
      .lean();

    // Extract data for analysis
    const vitalSigns = latestRecord?.vitalSigns || null;
    const labResults = latestRecord?.labResults || null;

    // Extract medications from prescriptions
    const medications = [];
    if (latestRecord?.prescriptions) {
      latestRecord.prescriptions.forEach(rx => {
        if (rx.medication) medications.push(rx.medication);
      });
    }

    // Prepare measurements from vital signs
    const measurements = vitalSigns ? {
      weight: vitalSigns.weight,
      height: vitalSigns.height,
      waistCircumference: vitalSigns.waistCircumference,
      activityLevel: 'moderate', // Default
    } : null;

    // Run comprehensive assessment
    const assessmentResult = await comprehensiveAssessment(
      patient.toObject(),
      vitalSigns,
      labResults,
      medications,
      null,
      measurements
    );

    // Prepare vital signs history for trend analysis
    const vitalSignsHistory = allRecords
      .filter(r => r.vitalSigns)
      .map(r => ({
        date: r.visitDate,
        ...r.vitalSigns,
      }));

    let trendsResult = { data: { status: 'insufficient_data' } };
    if (vitalSignsHistory.length >= 2) {
      trendsResult = await analyzeHealthTrends(vitalSignsHistory, patient.toObject());
    }

    res.json({
      success: true,
      data: {
        patient: {
          id: patient._id,
          name: `${patient.firstName} ${patient.lastName}`,
          age: patient.dateOfBirth ?
            Math.floor((Date.now() - new Date(patient.dateOfBirth)) / (365.25 * 24 * 60 * 60 * 1000)) : null,
          gender: patient.gender,
        },
        assessment: assessmentResult.data,
        trends: trendsResult.data,
        recordCount: allRecords.length,
        lastVisit: latestRecord?.visitDate || null,
      },
    });
  } catch (error) {
    console.error('Patient summary error:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to generate patient summary',
    });
  }
});

export default router;
