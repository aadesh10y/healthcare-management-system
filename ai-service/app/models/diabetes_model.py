"""
Diabetes Risk Assessment Model
Uses rule-based AI algorithm based on:
- American Diabetes Association (ADA) Guidelines
- BMI, Age, Blood Pressure, Family History
"""

def calculate_diabetes_risk(patient, vital_signs=None):
    """
    Calculate diabetes risk score using weighted point system

    Args:
        patient: Patient data (age, gender, medical history, etc.)
        vital_signs: Latest vital signs (BP, BMI, weight, height, etc.)

    Returns:
        dict: Risk score, category, and contributing factors
    """
    score = 0
    factors = []

    # Extract patient data
    age = patient.get('age') or _calculate_age(patient.get('dateOfBirth'))
    gender = patient.get('gender', '').lower()

    # Handle medical_history as string or list
    medical_history = patient.get('medicalHistory', '')
    if isinstance(medical_history, list):
        medical_history = ' '.join(medical_history)

    # Handle family_history as string or list
    family_history = patient.get('familyHistory', '')
    if isinstance(family_history, list):
        family_history = ' '.join(family_history)

    # Extract vital signs
    bmi = None
    blood_pressure_systolic = None

    if vital_signs:
        bmi = vital_signs.get('bmi')
        blood_pressure_systolic = vital_signs.get('bloodPressureSystolic')

        # Calculate BMI if not provided but weight and height are
        if not bmi:
            weight = vital_signs.get('weight')
            height = vital_signs.get('height')
            if weight and height:
                height_m = height / 100  # Convert cm to meters
                bmi = weight / (height_m ** 2)

    # AGE FACTOR (0-20 points)
    if age:
        if age >= 65:
            score += 20
            factors.append(f"Age ≥65 years ({age} years) - very high risk factor")
        elif age >= 45:
            score += 15
            factors.append(f"Age 45-64 years ({age} years) - high risk factor")
        elif age >= 35:
            score += 10
            factors.append(f"Age 35-44 years ({age} years) - moderate risk factor")
        elif age >= 25:
            score += 5
            factors.append(f"Age 25-34 years ({age} years) - low risk factor")

    # BMI FACTOR (0-25 points)
    if bmi:
        if bmi >= 35:
            score += 25
            factors.append(f"BMI ≥35 (Severely Obese: {bmi:.1f}) - very high risk")
        elif bmi >= 30:
            score += 20
            factors.append(f"BMI 30-34.9 (Obese: {bmi:.1f}) - high risk")
        elif bmi >= 25:
            score += 15
            factors.append(f"BMI 25-29.9 (Overweight: {bmi:.1f}) - moderate risk")
        elif bmi >= 23:  # Lower threshold for Asian populations
            score += 10
            factors.append(f"BMI 23-24.9 ({bmi:.1f}) - increased risk")
        else:
            factors.append(f"BMI in healthy range ({bmi:.1f})")

    # BLOOD PRESSURE FACTOR (0-15 points)
    if blood_pressure_systolic:
        if blood_pressure_systolic >= 140:
            score += 15
            factors.append(f"High blood pressure ({blood_pressure_systolic} mmHg) - hypertension")
        elif blood_pressure_systolic >= 130:
            score += 10
            factors.append(f"Elevated blood pressure ({blood_pressure_systolic} mmHg)")
        elif blood_pressure_systolic >= 120:
            score += 5
            factors.append(f"Borderline blood pressure ({blood_pressure_systolic} mmHg)")

    # FAMILY HISTORY FACTOR (0-20 points)
    if family_history:
        family_history_lower = family_history.lower()
        if 'diabetes' in family_history_lower:
            if 'parent' in family_history_lower or 'mother' in family_history_lower or 'father' in family_history_lower:
                score += 20
                factors.append("Direct family history of diabetes (parent) - very high risk")
            elif 'sibling' in family_history_lower or 'brother' in family_history_lower or 'sister' in family_history_lower:
                score += 15
                factors.append("Family history of diabetes (sibling) - high risk")
            else:
                score += 10
                factors.append("Family history of diabetes - moderate risk")

    # MEDICAL HISTORY FACTOR (0-20 points)
    if medical_history:
        medical_history_lower = medical_history.lower()

        # Check for pre-diabetes indicators
        if 'prediabetes' in medical_history_lower or 'impaired glucose' in medical_history_lower:
            score += 20
            factors.append("History of prediabetes or impaired glucose tolerance")

        # Check for gestational diabetes
        if 'gestational diabetes' in medical_history_lower and gender == 'female':
            score += 15
            factors.append("History of gestational diabetes")

        # Check for PCOS
        if 'pcos' in medical_history_lower or 'polycystic ovary' in medical_history_lower:
            score += 10
            factors.append("Polycystic Ovary Syndrome (PCOS)")

        # Check for cardiovascular disease
        if 'heart disease' in medical_history_lower or 'cardiovascular' in medical_history_lower:
            score += 10
            factors.append("History of cardiovascular disease")

    # GENDER FACTOR (0-5 points)
    # Women with history of gestational diabetes or PCOS already counted above
    # This is just a minor adjustment for general population
    if gender == 'male' and age and age > 45:
        score += 5
        factors.append("Male gender over 45 - slightly increased risk")

    # Determine risk category based on total score
    if score >= 60:
        category = "Very High"
        recommendation = "URGENT: Immediate diabetes screening recommended. Consult endocrinologist."
    elif score >= 40:
        category = "High"
        recommendation = "High risk detected. Schedule diabetes screening (HbA1c, fasting glucose) soon."
    elif score >= 20:
        category = "Moderate"
        recommendation = "Moderate risk. Annual diabetes screening recommended. Consider lifestyle modifications."
    elif score >= 10:
        category = "Low"
        recommendation = "Low risk. Maintain healthy lifestyle. Screen every 2-3 years."
    else:
        category = "Very Low"
        recommendation = "Very low risk. Continue healthy lifestyle habits."

    # Add general recommendations
    if not factors:
        factors.append("Insufficient data for comprehensive assessment")

    return {
        "score": score,
        "category": category,
        "factors": factors,
        "recommendation": recommendation,
        "details": {
            "algorithm": "Rule-based AI using ADA guidelines",
            "max_score": 100,
            "assessment_date": _get_current_timestamp()
        }
    }


def _calculate_age(date_of_birth):
    """Calculate age from date of birth"""
    if not date_of_birth:
        return None

    from datetime import datetime

    try:
        if isinstance(date_of_birth, str):
            dob = datetime.fromisoformat(date_of_birth.replace('Z', '+00:00'))
        else:
            dob = date_of_birth

        today = datetime.now()
        age = today.year - dob.year - ((today.month, today.day) < (dob.month, dob.day))
        return age
    except:
        return None


def _get_current_timestamp():
    """Get current ISO timestamp"""
    from datetime import datetime
    return datetime.now().isoformat()
