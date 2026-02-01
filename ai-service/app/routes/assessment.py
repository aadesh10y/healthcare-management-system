"""
AI Healthcare Assessment API Routes
Comprehensive suite of AI-powered health analysis endpoints
"""
from flask import Blueprint, request, jsonify
from app.models.diabetes_model import calculate_diabetes_risk
from app.models.cardiovascular_model import calculate_cardiovascular_risk
from app.models.kidney_model import kidney_model
from app.models.mental_health_model import mental_health_model
from app.models.medication_interaction_model import medication_interaction_checker
from app.models.health_trends_model import health_trend_analyzer
from app.models.readmission_model import readmission_model
from app.models.lifestyle_model import lifestyle_engine
from app.models.lab_interpreter_model import lab_interpreter
from app.models.nutrition_model import nutrition_model

assessment_bp = Blueprint('assessment', __name__)


@assessment_bp.route('/health', methods=['GET'])
def health_check():
    """Health check endpoint"""
    return jsonify({
        "status": "healthy",
        "service": "AI Healthcare Assessment Service",
        "version": "2.0.0",
        "available_endpoints": [
            "/assess-risk",
            "/assess-diabetes",
            "/assess-cardiovascular",
            "/assess-kidney",
            "/screen-mental-health",
            "/check-medications",
            "/analyze-trends",
            "/predict-readmission",
            "/get-lifestyle-recommendations",
            "/interpret-labs",
            "/assess-nutrition",
            "/comprehensive-assessment"
        ]
    }), 200


# ==================== EXISTING ENDPOINTS ====================

@assessment_bp.route('/assess-risk', methods=['POST'])
def assess_risk():
    """
    Main risk assessment endpoint
    Calculates diabetes, cardiovascular, and kidney disease risk

    Request body:
    {
        "patient": {...},
        "vitalSigns": {...},
        "labResults": {...}
    }
    """
    try:
        data = request.get_json()

        if not data:
            return jsonify({
                "success": False,
                "error": "No data provided"
            }), 400

        patient = data.get('patient')
        vital_signs = data.get('vitalSigns')
        lab_results = data.get('labResults')

        if not patient:
            return jsonify({
                "success": False,
                "error": "Patient data is required"
            }), 400

        # Calculate all risk assessments
        diabetes_result = calculate_diabetes_risk(patient, vital_signs)
        cardiovascular_result = calculate_cardiovascular_risk(patient, vital_signs)
        kidney_result = kidney_model.calculate_risk(patient, vital_signs, lab_results)

        return jsonify({
            "success": True,
            "data": {
                "diabetes": diabetes_result,
                "cardiovascular": cardiovascular_result,
                "kidney": kidney_result
            }
        }), 200

    except Exception as e:
        print(f"Error in risk assessment: {str(e)}")
        return jsonify({
            "success": False,
            "error": "Internal server error",
            "message": str(e)
        }), 500


@assessment_bp.route('/assess-diabetes', methods=['POST'])
def assess_diabetes():
    """Diabetes-only risk assessment endpoint"""
    try:
        data = request.get_json()

        if not data:
            return jsonify({"success": False, "error": "No data provided"}), 400

        patient = data.get('patient')
        vital_signs = data.get('vitalSigns')

        if not patient:
            return jsonify({"success": False, "error": "Patient data is required"}), 400

        result = calculate_diabetes_risk(patient, vital_signs)

        return jsonify({"success": True, "data": result}), 200

    except Exception as e:
        print(f"Error in diabetes assessment: {str(e)}")
        return jsonify({"success": False, "error": "Internal server error", "message": str(e)}), 500


@assessment_bp.route('/assess-cardiovascular', methods=['POST'])
def assess_cardiovascular():
    """Cardiovascular-only risk assessment endpoint"""
    try:
        data = request.get_json()

        if not data:
            return jsonify({"success": False, "error": "No data provided"}), 400

        patient = data.get('patient')
        vital_signs = data.get('vitalSigns')

        if not patient:
            return jsonify({"success": False, "error": "Patient data is required"}), 400

        result = calculate_cardiovascular_risk(patient, vital_signs)

        return jsonify({"success": True, "data": result}), 200

    except Exception as e:
        print(f"Error in cardiovascular assessment: {str(e)}")
        return jsonify({"success": False, "error": "Internal server error", "message": str(e)}), 500


# ==================== NEW ENDPOINTS ====================

@assessment_bp.route('/assess-kidney', methods=['POST'])
def assess_kidney():
    """
    Chronic Kidney Disease risk assessment endpoint

    Request body:
    {
        "patient": {...},
        "vitalSigns": {...},
        "labResults": {
            "creatinine": 1.2,
            "bun": 18,
            "acr": 30,
            "potassium": 4.5,
            "hemoglobin": 13.5
        }
    }
    """
    try:
        data = request.get_json()

        if not data:
            return jsonify({"success": False, "error": "No data provided"}), 400

        patient = data.get('patient')
        vital_signs = data.get('vitalSigns')
        lab_results = data.get('labResults')

        if not patient:
            return jsonify({"success": False, "error": "Patient data is required"}), 400

        result = kidney_model.calculate_risk(patient, vital_signs, lab_results)

        return jsonify({"success": True, "data": result}), 200

    except Exception as e:
        print(f"Error in kidney assessment: {str(e)}")
        return jsonify({"success": False, "error": "Internal server error", "message": str(e)}), 500


@assessment_bp.route('/screen-mental-health', methods=['POST'])
def screen_mental_health():
    """
    Mental health screening endpoint (depression and anxiety)

    Request body:
    {
        "patient": {...},
        "visitData": {
            "chiefComplaint": "feeling down",
            "symptoms": ["fatigue", "insomnia"]
        },
        "responses": {
            "phq": {...},  # Optional PHQ-9 responses
            "gad": {...}   # Optional GAD-7 responses
        }
    }
    """
    try:
        data = request.get_json()

        if not data:
            return jsonify({"success": False, "error": "No data provided"}), 400

        patient = data.get('patient')
        visit_data = data.get('visitData')
        responses = data.get('responses')

        if not patient:
            return jsonify({"success": False, "error": "Patient data is required"}), 400

        result = mental_health_model.screen(patient, visit_data, responses)

        return jsonify({"success": True, "data": result}), 200

    except Exception as e:
        print(f"Error in mental health screening: {str(e)}")
        return jsonify({"success": False, "error": "Internal server error", "message": str(e)}), 500


@assessment_bp.route('/check-medications', methods=['POST'])
def check_medications():
    """
    Medication interaction checker endpoint

    Request body:
    {
        "medications": ["warfarin", "aspirin", "lisinopril"],
        "patient": {...}  # Optional - for contraindication checking
    }
    """
    try:
        data = request.get_json()

        if not data:
            return jsonify({"success": False, "error": "No data provided"}), 400

        medications = data.get('medications', [])
        patient = data.get('patient')

        if not medications:
            return jsonify({"success": False, "error": "Medications list is required"}), 400

        result = medication_interaction_checker.check_interactions(medications, patient)

        return jsonify({"success": True, "data": result}), 200

    except Exception as e:
        print(f"Error in medication check: {str(e)}")
        return jsonify({"success": False, "error": "Internal server error", "message": str(e)}), 500


@assessment_bp.route('/analyze-trends', methods=['POST'])
def analyze_trends():
    """
    Health trend analysis endpoint

    Request body:
    {
        "vitalSignsHistory": [
            {"date": "2024-01-01", "bloodPressureSystolic": 120, "pulse": 72, ...},
            {"date": "2024-02-01", "bloodPressureSystolic": 125, "pulse": 75, ...}
        ],
        "patient": {...}  # Optional
    }
    """
    try:
        data = request.get_json()

        if not data:
            return jsonify({"success": False, "error": "No data provided"}), 400

        vital_signs_history = data.get('vitalSignsHistory', [])
        patient = data.get('patient')

        if not vital_signs_history:
            return jsonify({"success": False, "error": "Vital signs history is required"}), 400

        result = health_trend_analyzer.analyze_trends(vital_signs_history, patient)

        return jsonify({"success": True, "data": result}), 200

    except Exception as e:
        print(f"Error in trend analysis: {str(e)}")
        return jsonify({"success": False, "error": "Internal server error", "message": str(e)}), 500


@assessment_bp.route('/predict-readmission', methods=['POST'])
def predict_readmission():
    """
    30-day hospital readmission risk prediction

    Request body:
    {
        "patient": {...},
        "visitHistory": [...],  # Previous visits/admissions
        "currentAdmission": {
            "lengthOfStay": 5,
            "admissionType": "emergency",
            "diagnosis": "heart failure",
            "procedures": [...],
            "labResults": {...},
            "medications": [...]
        }
    }
    """
    try:
        data = request.get_json()

        if not data:
            return jsonify({"success": False, "error": "No data provided"}), 400

        patient = data.get('patient')
        visit_history = data.get('visitHistory', [])
        current_admission = data.get('currentAdmission')

        if not patient:
            return jsonify({"success": False, "error": "Patient data is required"}), 400

        result = readmission_model.predict_risk(patient, visit_history, current_admission)

        return jsonify({"success": True, "data": result}), 200

    except Exception as e:
        print(f"Error in readmission prediction: {str(e)}")
        return jsonify({"success": False, "error": "Internal server error", "message": str(e)}), 500


@assessment_bp.route('/get-lifestyle-recommendations', methods=['POST'])
def get_lifestyle_recommendations():
    """
    Personalized lifestyle recommendations endpoint

    Request body:
    {
        "patient": {...},
        "vitalSigns": {...},
        "riskAssessments": {...},  # Results from risk assessments
        "labResults": {...}
    }
    """
    try:
        data = request.get_json()

        if not data:
            return jsonify({"success": False, "error": "No data provided"}), 400

        patient = data.get('patient')
        vital_signs = data.get('vitalSigns')
        risk_assessments = data.get('riskAssessments')
        lab_results = data.get('labResults')

        if not patient:
            return jsonify({"success": False, "error": "Patient data is required"}), 400

        result = lifestyle_engine.generate_recommendations(
            patient, vital_signs, risk_assessments, lab_results
        )

        return jsonify({"success": True, "data": result}), 200

    except Exception as e:
        print(f"Error in lifestyle recommendations: {str(e)}")
        return jsonify({"success": False, "error": "Internal server error", "message": str(e)}), 500


@assessment_bp.route('/interpret-labs', methods=['POST'])
def interpret_labs():
    """
    Laboratory result interpretation endpoint

    Request body:
    {
        "labResults": {
            "glucose": 110,
            "hemoglobin": 12.5,
            "creatinine": 1.1,
            "cholesterol": 220,
            ...
        },
        "patient": {...}  # Optional - for gender-specific ranges
    }
    """
    try:
        data = request.get_json()

        if not data:
            return jsonify({"success": False, "error": "No data provided"}), 400

        lab_results = data.get('labResults', {})
        patient = data.get('patient')

        if not lab_results:
            return jsonify({"success": False, "error": "Lab results are required"}), 400

        result = lab_interpreter.interpret(lab_results, patient)

        return jsonify({"success": True, "data": result}), 200

    except Exception as e:
        print(f"Error in lab interpretation: {str(e)}")
        return jsonify({"success": False, "error": "Internal server error", "message": str(e)}), 500


@assessment_bp.route('/assess-nutrition', methods=['POST'])
def assess_nutrition():
    """
    BMI and nutrition assessment endpoint

    Request body:
    {
        "patient": {...},
        "measurements": {
            "weight": 75,          # kg
            "height": 175,         # cm
            "waistCircumference": 90,  # cm (optional)
            "hipCircumference": 100,   # cm (optional)
            "activityLevel": "moderate"  # sedentary/light/moderate/active/very_active
        }
    }
    """
    try:
        data = request.get_json()

        if not data:
            return jsonify({"success": False, "error": "No data provided"}), 400

        patient = data.get('patient', {})
        measurements = data.get('measurements', {})

        if not measurements.get('weight') or not measurements.get('height'):
            return jsonify({"success": False, "error": "Weight and height are required"}), 400

        result = nutrition_model.assess(patient, measurements)

        return jsonify({"success": True, "data": result}), 200

    except Exception as e:
        print(f"Error in nutrition assessment: {str(e)}")
        return jsonify({"success": False, "error": "Internal server error", "message": str(e)}), 500


@assessment_bp.route('/comprehensive-assessment', methods=['POST'])
def comprehensive_assessment():
    """
    Comprehensive health assessment combining all AI models

    Request body:
    {
        "patient": {...},
        "vitalSigns": {...},
        "labResults": {...},
        "medications": [...],
        "visitData": {...},
        "measurements": {...}
    }
    """
    try:
        data = request.get_json()

        if not data:
            return jsonify({"success": False, "error": "No data provided"}), 400

        patient = data.get('patient')
        vital_signs = data.get('vitalSigns')
        lab_results = data.get('labResults')
        medications = data.get('medications', [])
        visit_data = data.get('visitData')
        measurements = data.get('measurements')

        if not patient:
            return jsonify({"success": False, "error": "Patient data is required"}), 400

        result = {
            "riskAssessments": {},
            "screenings": {},
            "analyses": {},
            "recommendations": {}
        }

        # Risk Assessments
        try:
            result["riskAssessments"]["diabetes"] = calculate_diabetes_risk(patient, vital_signs)
        except Exception as e:
            result["riskAssessments"]["diabetes"] = {"error": str(e)}

        try:
            result["riskAssessments"]["cardiovascular"] = calculate_cardiovascular_risk(patient, vital_signs)
        except Exception as e:
            result["riskAssessments"]["cardiovascular"] = {"error": str(e)}

        try:
            result["riskAssessments"]["kidney"] = kidney_model.calculate_risk(patient, vital_signs, lab_results)
        except Exception as e:
            result["riskAssessments"]["kidney"] = {"error": str(e)}

        # Mental Health Screening
        if visit_data:
            try:
                result["screenings"]["mentalHealth"] = mental_health_model.screen(patient, visit_data)
            except Exception as e:
                result["screenings"]["mentalHealth"] = {"error": str(e)}

        # Medication Check
        if medications:
            try:
                result["analyses"]["medications"] = medication_interaction_checker.check_interactions(medications, patient)
            except Exception as e:
                result["analyses"]["medications"] = {"error": str(e)}

        # Lab Interpretation
        if lab_results:
            try:
                result["analyses"]["labResults"] = lab_interpreter.interpret(lab_results, patient)
            except Exception as e:
                result["analyses"]["labResults"] = {"error": str(e)}

        # Nutrition Assessment
        if measurements and measurements.get('weight') and measurements.get('height'):
            try:
                result["analyses"]["nutrition"] = nutrition_model.assess(patient, measurements)
            except Exception as e:
                result["analyses"]["nutrition"] = {"error": str(e)}

        # Lifestyle Recommendations
        try:
            result["recommendations"]["lifestyle"] = lifestyle_engine.generate_recommendations(
                patient, vital_signs, result.get("riskAssessments"), lab_results
            )
        except Exception as e:
            result["recommendations"]["lifestyle"] = {"error": str(e)}

        return jsonify({
            "success": True,
            "data": result,
            "summary": {
                "assessments_completed": sum(1 for k, v in result["riskAssessments"].items() if "error" not in v),
                "screenings_completed": sum(1 for k, v in result["screenings"].items() if "error" not in v),
                "analyses_completed": sum(1 for k, v in result["analyses"].items() if "error" not in v)
            }
        }), 200

    except Exception as e:
        print(f"Error in comprehensive assessment: {str(e)}")
        return jsonify({"success": False, "error": "Internal server error", "message": str(e)}), 500
