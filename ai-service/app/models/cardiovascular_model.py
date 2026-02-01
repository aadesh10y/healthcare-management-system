"""
Cardiovascular Disease Risk Assessment Model
Uses rule-based AI algorithm based on:
- ACC/AHA Cardiovascular Risk Guidelines
- Framingham Risk Score principles
- Blood Pressure, Age, Gender, Cholesterol, Smoking
"""

def calculate_cardiovascular_risk(patient, vital_signs=None):
    """
    Calculate cardiovascular disease risk score using weighted point system

    Args:
        patient: Patient data (age, gender, medical history, etc.)
        vital_signs: Latest vital signs (BP, BMI, pulse, etc.)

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

    allergies = patient.get('allergies', [])

    # Extract vital signs
    bmi = None
    blood_pressure_systolic = None
    blood_pressure_diastolic = None
    pulse = None

    if vital_signs:
        bmi = vital_signs.get('bmi')
        blood_pressure_systolic = vital_signs.get('bloodPressureSystolic')
        blood_pressure_diastolic = vital_signs.get('bloodPressureDiastolic')
        pulse = vital_signs.get('pulse')

        # Calculate BMI if not provided
        if not bmi:
            weight = vital_signs.get('weight')
            height = vital_signs.get('height')
            if weight and height:
                height_m = height / 100
                bmi = weight / (height_m ** 2)

    # AGE FACTOR (0-25 points)
    if age:
        if gender == 'male':
            if age >= 65:
                score += 25
                factors.append(f"Age ≥65 years (Male, {age}) - very high risk")
            elif age >= 55:
                score += 20
                factors.append(f"Age 55-64 years (Male, {age}) - high risk")
            elif age >= 45:
                score += 15
                factors.append(f"Age 45-54 years (Male, {age}) - moderate risk")
            elif age >= 35:
                score += 10
                factors.append(f"Age 35-44 years (Male, {age}) - low-moderate risk")
        else:  # female
            if age >= 75:
                score += 25
                factors.append(f"Age ≥75 years (Female, {age}) - very high risk")
            elif age >= 65:
                score += 20
                factors.append(f"Age 65-74 years (Female, {age}) - high risk")
            elif age >= 55:
                score += 15
                factors.append(f"Age 55-64 years (Female, {age}) - moderate risk")
            elif age >= 45:
                score += 10
                factors.append(f"Age 45-54 years (Female, {age}) - low-moderate risk")

    # BLOOD PRESSURE FACTOR (0-30 points)
    if blood_pressure_systolic and blood_pressure_diastolic:
        # Stage 3 Hypertension or Hypertensive Crisis
        if blood_pressure_systolic >= 180 or blood_pressure_diastolic >= 120:
            score += 30
            factors.append(f"Hypertensive crisis (BP: {blood_pressure_systolic}/{blood_pressure_diastolic}) - URGENT")
        # Stage 2 Hypertension
        elif blood_pressure_systolic >= 140 or blood_pressure_diastolic >= 90:
            score += 25
            factors.append(f"Stage 2 Hypertension (BP: {blood_pressure_systolic}/{blood_pressure_diastolic})")
        # Stage 1 Hypertension
        elif blood_pressure_systolic >= 130 or blood_pressure_diastolic >= 80:
            score += 20
            factors.append(f"Stage 1 Hypertension (BP: {blood_pressure_systolic}/{blood_pressure_diastolic})")
        # Elevated
        elif blood_pressure_systolic >= 120:
            score += 10
            factors.append(f"Elevated blood pressure (BP: {blood_pressure_systolic}/{blood_pressure_diastolic})")
        else:
            factors.append(f"Normal blood pressure (BP: {blood_pressure_systolic}/{blood_pressure_diastolic})")
    elif blood_pressure_systolic:
        # Only systolic available
        if blood_pressure_systolic >= 180:
            score += 30
            factors.append(f"Very high systolic BP ({blood_pressure_systolic} mmHg) - URGENT")
        elif blood_pressure_systolic >= 140:
            score += 25
            factors.append(f"High systolic BP ({blood_pressure_systolic} mmHg)")
        elif blood_pressure_systolic >= 130:
            score += 20
            factors.append(f"Elevated systolic BP ({blood_pressure_systolic} mmHg)")
        elif blood_pressure_systolic >= 120:
            score += 10
            factors.append(f"Borderline systolic BP ({blood_pressure_systolic} mmHg)")

    # BMI FACTOR (0-20 points)
    if bmi:
        if bmi >= 35:
            score += 20
            factors.append(f"Severely obese (BMI: {bmi:.1f}) - very high CVD risk")
        elif bmi >= 30:
            score += 15
            factors.append(f"Obese (BMI: {bmi:.1f}) - high CVD risk")
        elif bmi >= 25:
            score += 10
            factors.append(f"Overweight (BMI: {bmi:.1f}) - moderate CVD risk")
        elif bmi < 18.5:
            score += 5
            factors.append(f"Underweight (BMI: {bmi:.1f}) - may increase risk")

    # PULSE/HEART RATE FACTOR (0-10 points)
    if pulse:
        if pulse > 100:
            score += 10
            factors.append(f"Tachycardia (Pulse: {pulse} bpm) - elevated heart rate")
        elif pulse > 90:
            score += 5
            factors.append(f"Elevated resting heart rate ({pulse} bpm)")
        elif pulse < 50 and pulse > 0:
            # Low pulse could indicate athletic heart or bradycardia
            factors.append(f"Low resting heart rate ({pulse} bpm) - monitor")

    # FAMILY HISTORY FACTOR (0-15 points)
    if family_history:
        family_history_lower = family_history.lower()

        if 'heart attack' in family_history_lower or 'myocardial infarction' in family_history_lower:
            score += 15
            factors.append("Family history of heart attack - very high risk")
        elif 'heart disease' in family_history_lower or 'cardiovascular' in family_history_lower or 'cardiac' in family_history_lower:
            score += 12
            factors.append("Family history of cardiovascular disease - high risk")
        elif 'stroke' in family_history_lower:
            score += 10
            factors.append("Family history of stroke - moderate-high risk")
        elif 'hypertension' in family_history_lower or 'high blood pressure' in family_history_lower:
            score += 8
            factors.append("Family history of hypertension - moderate risk")

    # MEDICAL HISTORY FACTOR (0-25 points)
    if medical_history:
        medical_history_lower = medical_history.lower()

        # Existing cardiovascular conditions
        if 'heart attack' in medical_history_lower or 'myocardial infarction' in medical_history_lower:
            score += 25
            factors.append("Previous heart attack - VERY HIGH RISK")
        elif 'heart failure' in medical_history_lower or 'cardiac failure' in medical_history_lower:
            score += 25
            factors.append("Heart failure - VERY HIGH RISK")
        elif 'angina' in medical_history_lower or 'chest pain' in medical_history_lower:
            score += 20
            factors.append("History of angina/chest pain - high risk")
        elif 'stroke' in medical_history_lower or 'cerebrovascular' in medical_history_lower:
            score += 20
            factors.append("Previous stroke - high risk")
        elif 'atrial fibrillation' in medical_history_lower or 'arrhythmia' in medical_history_lower:
            score += 15
            factors.append("Heart rhythm abnormalities - moderate-high risk")

        # Diabetes significantly increases CVD risk
        if 'diabetes' in medical_history_lower:
            score += 15
            factors.append("Diabetes - major CVD risk factor")

        # Cholesterol
        if 'high cholesterol' in medical_history_lower or 'hyperlipidemia' in medical_history_lower:
            score += 10
            factors.append("High cholesterol - moderate risk")

        # Smoking
        if 'smoker' in medical_history_lower or 'smoking' in medical_history_lower or 'tobacco' in medical_history_lower:
            if 'former' not in medical_history_lower and 'ex-' not in medical_history_lower and 'quit' not in medical_history_lower:
                score += 15
                factors.append("Current smoker - major CVD risk factor")
            else:
                score += 5
                factors.append("Former smoker - residual risk")

        # Kidney disease
        if 'kidney disease' in medical_history_lower or 'renal' in medical_history_lower:
            score += 10
            factors.append("Chronic kidney disease - increased CVD risk")

    # GENDER FACTOR
    if gender == 'male' and age and age >= 45:
        score += 5
        factors.append("Male gender - inherently higher CVD risk")

    # Determine risk category based on total score
    if score >= 70:
        category = "Very High"
        recommendation = "CRITICAL: Immediate cardiology consultation required. High risk of cardiovascular events."
    elif score >= 50:
        category = "High"
        recommendation = "High cardiovascular risk. Schedule cardiology screening. Consider medication and lifestyle changes."
    elif score >= 30:
        category = "Moderate"
        recommendation = "Moderate risk. Regular cardiovascular monitoring recommended. Focus on lifestyle modifications."
    elif score >= 15:
        category = "Low"
        recommendation = "Low risk. Maintain healthy lifestyle. Routine check-ups every 1-2 years."
    else:
        category = "Very Low"
        recommendation = "Very low risk. Continue healthy habits. Annual check-ups sufficient."

    # Add message if no factors found
    if not factors:
        factors.append("Insufficient data for comprehensive assessment")

    return {
        "score": score,
        "category": category,
        "factors": factors,
        "recommendation": recommendation,
        "details": {
            "algorithm": "Rule-based AI using ACC/AHA and Framingham principles",
            "max_score": 150,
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
