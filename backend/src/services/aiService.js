import axios from 'axios';
import { env } from '../config/env.js';

/**
 * AI Healthcare Service Client
 * Comprehensive AI-powered health analysis
 */

const aiClient = axios.create({
  baseURL: env.AI_SERVICE_URL,
  timeout: 15000, // 15 second timeout for comprehensive analyses
});

/**
 * Calculate comprehensive risk assessment for a patient
 * Includes diabetes, cardiovascular, and kidney disease risk
 * @param {Object} patient - Patient data
 * @param {Object} vitalSigns - Latest vital signs
 * @param {Object} labResults - Laboratory results
 * @returns {Promise<Object>} Risk assessment results
 */
export async function calculateRiskAssessment(patient, vitalSigns = null, labResults = null) {
  try {
    const response = await aiClient.post('/assess-risk', {
      patient,
      vitalSigns,
      labResults,
    });

    return {
      success: true,
      data: response.data.data,
    };

  } catch (error) {
    console.error('AI Service error:', error.message);

    // Return graceful fallback if AI service is unavailable
    return {
      success: false,
      error: 'AI service unavailable',
      data: {
        diabetes: {
          score: 0,
          category: 'Unknown',
          factors: ['AI service unavailable'],
        },
        cardiovascular: {
          score: 0,
          category: 'Unknown',
          factors: ['AI service unavailable'],
        },
        kidney: {
          score: 0,
          category: 'Unknown',
          factors: ['AI service unavailable'],
        },
      },
    };
  }
}

/**
 * Assess kidney disease risk
 * @param {Object} patient - Patient data
 * @param {Object} vitalSigns - Vital signs
 * @param {Object} labResults - Lab results including creatinine, BUN, etc.
 * @returns {Promise<Object>} Kidney disease risk assessment
 */
export async function assessKidneyRisk(patient, vitalSigns = null, labResults = null) {
  try {
    const response = await aiClient.post('/assess-kidney', {
      patient,
      vitalSigns,
      labResults,
    });

    return {
      success: true,
      data: response.data.data,
    };
  } catch (error) {
    console.error('AI Service error (kidney):', error.message);
    return {
      success: false,
      error: 'AI service unavailable',
      data: { score: 0, category: 'Unknown', factors: ['AI service unavailable'] },
    };
  }
}

/**
 * Screen for mental health concerns (depression and anxiety)
 * @param {Object} patient - Patient data
 * @param {Object} visitData - Visit information with chief complaint and symptoms
 * @param {Object} responses - Optional PHQ-9/GAD-7 responses
 * @returns {Promise<Object>} Mental health screening results
 */
export async function screenMentalHealth(patient, visitData = null, responses = null) {
  try {
    const response = await aiClient.post('/screen-mental-health', {
      patient,
      visitData,
      responses,
    });

    return {
      success: true,
      data: response.data.data,
    };
  } catch (error) {
    console.error('AI Service error (mental health):', error.message);
    return {
      success: false,
      error: 'AI service unavailable',
      data: { overall: { status: 'Unknown' } },
    };
  }
}

/**
 * Check medication interactions
 * @param {Array} medications - List of medication names
 * @param {Object} patient - Optional patient data for contraindication checking
 * @returns {Promise<Object>} Medication interaction analysis
 */
export async function checkMedicationInteractions(medications, patient = null) {
  try {
    const response = await aiClient.post('/check-medications', {
      medications,
      patient,
    });

    return {
      success: true,
      data: response.data.data,
    };
  } catch (error) {
    console.error('AI Service error (medications):', error.message);
    return {
      success: false,
      error: 'AI service unavailable',
      data: { interaction_count: 0, risk_level: 'Unknown' },
    };
  }
}

/**
 * Analyze health trends over time
 * @param {Array} vitalSignsHistory - Array of vital signs records with dates
 * @param {Object} patient - Optional patient data
 * @returns {Promise<Object>} Trend analysis results
 */
export async function analyzeHealthTrends(vitalSignsHistory, patient = null) {
  try {
    const response = await aiClient.post('/analyze-trends', {
      vitalSignsHistory,
      patient,
    });

    return {
      success: true,
      data: response.data.data,
    };
  } catch (error) {
    console.error('AI Service error (trends):', error.message);
    return {
      success: false,
      error: 'AI service unavailable',
      data: { status: 'insufficient_data' },
    };
  }
}

/**
 * Predict hospital readmission risk
 * @param {Object} patient - Patient data
 * @param {Array} visitHistory - Previous visits/admissions
 * @param {Object} currentAdmission - Current admission details
 * @returns {Promise<Object>} Readmission risk prediction
 */
export async function predictReadmissionRisk(patient, visitHistory = [], currentAdmission = null) {
  try {
    const response = await aiClient.post('/predict-readmission', {
      patient,
      visitHistory,
      currentAdmission,
    });

    return {
      success: true,
      data: response.data.data,
    };
  } catch (error) {
    console.error('AI Service error (readmission):', error.message);
    return {
      success: false,
      error: 'AI service unavailable',
      data: { score: 0, category: 'Unknown' },
    };
  }
}

/**
 * Get personalized lifestyle recommendations
 * @param {Object} patient - Patient data
 * @param {Object} vitalSigns - Current vital signs
 * @param {Object} riskAssessments - Results from risk assessments
 * @param {Object} labResults - Laboratory results
 * @returns {Promise<Object>} Lifestyle recommendations
 */
export async function getLifestyleRecommendations(patient, vitalSigns = null, riskAssessments = null, labResults = null) {
  try {
    const response = await aiClient.post('/get-lifestyle-recommendations', {
      patient,
      vitalSigns,
      riskAssessments,
      labResults,
    });

    return {
      success: true,
      data: response.data.data,
    };
  } catch (error) {
    console.error('AI Service error (lifestyle):', error.message);
    return {
      success: false,
      error: 'AI service unavailable',
      data: { recommendations: {} },
    };
  }
}

/**
 * Interpret laboratory results
 * @param {Object} labResults - Laboratory test results
 * @param {Object} patient - Optional patient data for gender-specific ranges
 * @returns {Promise<Object>} Lab interpretation results
 */
export async function interpretLabResults(labResults, patient = null) {
  try {
    const response = await aiClient.post('/interpret-labs', {
      labResults,
      patient,
    });

    return {
      success: true,
      data: response.data.data,
    };
  } catch (error) {
    console.error('AI Service error (labs):', error.message);
    return {
      success: false,
      error: 'AI service unavailable',
      data: { overall_assessment: 'AI service unavailable' },
    };
  }
}

/**
 * Assess nutrition and BMI
 * @param {Object} patient - Patient data
 * @param {Object} measurements - Body measurements (weight, height, waist, etc.)
 * @returns {Promise<Object>} Nutrition assessment results
 */
export async function assessNutrition(patient, measurements) {
  try {
    const response = await aiClient.post('/assess-nutrition', {
      patient,
      measurements,
    });

    return {
      success: true,
      data: response.data.data,
    };
  } catch (error) {
    console.error('AI Service error (nutrition):', error.message);
    return {
      success: false,
      error: 'AI service unavailable',
      data: { bmi: { value: null, category: 'Unknown' } },
    };
  }
}

/**
 * Perform comprehensive health assessment using all AI models
 * @param {Object} patient - Patient data
 * @param {Object} vitalSigns - Vital signs
 * @param {Object} labResults - Laboratory results
 * @param {Array} medications - Medication list
 * @param {Object} visitData - Visit data for mental health screening
 * @param {Object} measurements - Body measurements
 * @returns {Promise<Object>} Comprehensive assessment results
 */
export async function comprehensiveAssessment(patient, vitalSigns = null, labResults = null,
                                               medications = [], visitData = null, measurements = null) {
  try {
    const response = await aiClient.post('/comprehensive-assessment', {
      patient,
      vitalSigns,
      labResults,
      medications,
      visitData,
      measurements,
    });

    return {
      success: true,
      data: response.data.data,
      summary: response.data.summary,
    };
  } catch (error) {
    console.error('AI Service error (comprehensive):', error.message);
    return {
      success: false,
      error: 'AI service unavailable',
      data: {},
    };
  }
}

/**
 * Check AI service health
 * @returns {Promise<Object>} Health status
 */
export async function checkAIServiceHealth() {
  try {
    const response = await aiClient.get('/health');
    return response.data;
  } catch (error) {
    return {
      success: false,
      error: 'AI service unavailable',
    };
  }
}

// Export all functions as default object for convenience
export default {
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
};
