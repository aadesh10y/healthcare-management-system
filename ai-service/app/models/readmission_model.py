"""
Readmission Risk Prediction Model
Predicts risk of hospital readmission within 30 days
Based on HOSPITAL score and LACE index principles
"""

from datetime import datetime, date
from typing import List, Dict, Optional


class ReadmissionRiskModel:
    """
    Predicts 30-day readmission risk using validated clinical scoring systems.
    Combines LACE index, HOSPITAL score, and additional risk factors.
    """

    # Risk thresholds
    RISK_THRESHOLDS = {
        'very_high': 70,
        'high': 50,
        'moderate': 30,
        'low': 15
    }

    def predict_risk(self, patient_data: dict, visit_history: List[dict] = None,
                     current_admission: dict = None) -> dict:
        """
        Predict readmission risk.

        Args:
            patient_data: Patient demographics and medical history
            visit_history: List of previous visits/admissions
            current_admission: Current admission details

        Returns:
            Risk prediction with score, category, and recommendations
        """
        score = 0
        factors = []
        details = {}

        # Extract patient info
        age = self._calculate_age(patient_data.get('dateOfBirth')) or patient_data.get('age', 0)
        gender = patient_data.get('gender', '').lower()
        medical_history = patient_data.get('medicalHistory', '')
        if isinstance(medical_history, list):
            medical_history = ' '.join(medical_history)
        medical_history = medical_history.lower()

        chronic_conditions = patient_data.get('chronicConditions', [])
        if isinstance(chronic_conditions, str):
            chronic_conditions = [chronic_conditions]

        # LACE Index Components
        # L - Length of stay
        los_score, los_factor = self._calculate_length_of_stay_score(current_admission)
        score += los_score
        if los_factor:
            factors.append(los_factor)
        details['length_of_stay'] = current_admission.get('lengthOfStay', 0) if current_admission else 0

        # A - Acuity of admission
        acuity_score, acuity_factor = self._calculate_acuity_score(current_admission)
        score += acuity_score
        if acuity_factor:
            factors.append(acuity_factor)

        # C - Comorbidities (Charlson Comorbidity Index)
        cci_score, cci_factors = self._calculate_comorbidity_score(medical_history, chronic_conditions)
        score += cci_score
        factors.extend(cci_factors)
        details['comorbidity_score'] = cci_score

        # E - Emergency department visits
        ed_score, ed_factor = self._calculate_ed_visits_score(visit_history)
        score += ed_score
        if ed_factor:
            factors.append(ed_factor)

        # Additional HOSPITAL Score Components
        # Hemoglobin level
        if current_admission:
            hgb_score, hgb_factor = self._check_hemoglobin(current_admission.get('labResults', {}))
            score += hgb_score
            if hgb_factor:
                factors.append(hgb_factor)

            # Sodium level
            na_score, na_factor = self._check_sodium(current_admission.get('labResults', {}))
            score += na_score
            if na_factor:
                factors.append(na_factor)

        # Procedure/Surgery during admission
        proc_score, proc_factor = self._check_procedure(current_admission)
        score += proc_score
        if proc_factor:
            factors.append(proc_factor)

        # Index admission type
        admission_type_score, admission_factor = self._check_admission_type(current_admission)
        score += admission_type_score
        if admission_factor:
            factors.append(admission_factor)

        # Previous admissions in past 12 months
        prev_admission_score, prev_factor = self._calculate_previous_admissions(visit_history)
        score += prev_admission_score
        if prev_factor:
            factors.append(prev_factor)
        details['previous_admissions_12mo'] = self._count_recent_admissions(visit_history)

        # Age factor
        age_score, age_factor = self._calculate_age_factor(age)
        score += age_score
        if age_factor:
            factors.append(age_factor)

        # Social determinants
        social_score, social_factors = self._assess_social_factors(patient_data)
        score += social_score
        factors.extend(social_factors)

        # Medication complexity
        med_score, med_factor = self._assess_medication_complexity(patient_data, current_admission)
        score += med_score
        if med_factor:
            factors.append(med_factor)

        # Cap score at 100
        score = min(score, 100)

        # Determine risk category
        category = self._get_risk_category(score)

        # Calculate probability estimate
        probability = self._score_to_probability(score)

        # Generate recommendations
        recommendations = self._generate_recommendations(category, factors)

        return {
            'score': score,
            'category': category,
            'probability_30_day': f"{probability:.1f}%",
            'factors': factors,
            'recommendations': recommendations,
            'details': {
                'algorithm': 'Combined LACE Index and HOSPITAL Score',
                'max_score': 100,
                'assessment_date': datetime.now().isoformat(),
                **details
            }
        }

    def _calculate_age(self, date_of_birth) -> int:
        """Calculate age from date of birth."""
        if not date_of_birth:
            return None
        try:
            if isinstance(date_of_birth, str):
                date_of_birth = date_of_birth.replace('Z', '+00:00')
                if 'T' in date_of_birth:
                    dob = datetime.fromisoformat(date_of_birth).date()
                else:
                    dob = datetime.strptime(date_of_birth, '%Y-%m-%d').date()
            else:
                dob = date_of_birth

            today = date.today()
            age = today.year - dob.year - ((today.month, today.day) < (dob.month, dob.day))
            return age
        except (ValueError, TypeError):
            return None

    def _calculate_length_of_stay_score(self, admission: dict) -> tuple:
        """Score based on length of stay (LACE: L component)."""
        if not admission:
            return 0, None

        los = admission.get('lengthOfStay', 0)
        if los >= 14:
            return 15, f"Extended length of stay ({los} days)"
        elif los >= 7:
            return 10, f"Prolonged length of stay ({los} days)"
        elif los >= 4:
            return 7, f"Moderate length of stay ({los} days)"
        elif los >= 2:
            return 4, f"Length of stay: {los} days"
        elif los == 1:
            return 2, "Short admission (1 day)"
        return 0, None

    def _calculate_acuity_score(self, admission: dict) -> tuple:
        """Score based on admission acuity (LACE: A component)."""
        if not admission:
            return 0, None

        admission_type = admission.get('admissionType', '').lower()
        if 'emergency' in admission_type or 'urgent' in admission_type:
            return 10, "Emergent/Urgent admission"
        elif 'icu' in admission_type or 'intensive' in admission_type:
            return 15, "ICU admission"
        return 0, None

    def _calculate_comorbidity_score(self, medical_history: str, chronic_conditions: list) -> tuple:
        """Calculate Charlson Comorbidity Index score (LACE: C component)."""
        score = 0
        factors = []

        conditions_str = f"{medical_history} {' '.join(chronic_conditions)}".lower()

        # Weight 1 conditions
        weight1 = {
            'myocardial infarction': 'History of heart attack',
            'heart attack': 'History of heart attack',
            'congestive heart failure': 'Congestive heart failure',
            'heart failure': 'Heart failure',
            'peripheral vascular': 'Peripheral vascular disease',
            'cerebrovascular': 'Cerebrovascular disease',
            'stroke': 'History of stroke',
            'dementia': 'Dementia',
            'copd': 'COPD',
            'chronic pulmonary': 'Chronic pulmonary disease',
            'connective tissue': 'Connective tissue disease',
            'rheumatoid': 'Rheumatoid arthritis',
            'lupus': 'Lupus',
            'peptic ulcer': 'Peptic ulcer disease',
            'mild liver': 'Mild liver disease',
            'diabetes without': 'Diabetes (uncomplicated)',
        }

        for condition, desc in weight1.items():
            if condition in conditions_str:
                score += 3
                factors.append(desc)

        # Weight 2 conditions
        weight2 = {
            'hemiplegia': 'Hemiplegia',
            'paraplegia': 'Paraplegia',
            'moderate renal': 'Moderate kidney disease',
            'kidney disease': 'Kidney disease',
            'diabetes with': 'Diabetes with complications',
            'diabetic complications': 'Diabetic complications',
            'cancer': 'Malignancy',
            'tumor': 'Tumor',
            'leukemia': 'Leukemia',
            'lymphoma': 'Lymphoma',
        }

        for condition, desc in weight2.items():
            if condition in conditions_str:
                score += 5
                factors.append(desc)

        # Weight 3 conditions
        weight3 = {
            'moderate liver': 'Moderate to severe liver disease',
            'severe liver': 'Severe liver disease',
            'cirrhosis': 'Cirrhosis',
        }

        for condition, desc in weight3.items():
            if condition in conditions_str:
                score += 7
                factors.append(desc)

        # Weight 6 conditions
        weight6 = {
            'metastatic': 'Metastatic cancer',
            'aids': 'AIDS',
            'hiv': 'HIV/AIDS',
        }

        for condition, desc in weight6.items():
            if condition in conditions_str:
                score += 10
                factors.append(desc)

        return min(score, 30), factors  # Cap at 30

    def _calculate_ed_visits_score(self, visit_history: list) -> tuple:
        """Score based on ED visits in past 6 months (LACE: E component)."""
        if not visit_history:
            return 0, None

        ed_visits = 0
        six_months_ago = datetime.now() - timedelta(days=180)

        for visit in visit_history:
            visit_type = visit.get('visitType', visit.get('recordType', '')).lower()
            visit_date = visit.get('visitDate', visit.get('date', ''))

            if 'emergency' in visit_type:
                try:
                    if isinstance(visit_date, str):
                        vd = datetime.fromisoformat(visit_date.replace('Z', '+00:00'))
                    else:
                        vd = visit_date
                    if vd >= six_months_ago:
                        ed_visits += 1
                except:
                    ed_visits += 1  # Count if date parsing fails

        if ed_visits >= 4:
            return 12, f"Frequent ED visits ({ed_visits} in past 6 months)"
        elif ed_visits >= 2:
            return 8, f"Multiple ED visits ({ed_visits} in past 6 months)"
        elif ed_visits == 1:
            return 4, "ED visit in past 6 months"
        return 0, None

    def _check_hemoglobin(self, lab_results: dict) -> tuple:
        """Check hemoglobin level (HOSPITAL score component)."""
        hgb = lab_results.get('hemoglobin', 0)
        if hgb > 0 and hgb < 12:
            return 5, f"Low hemoglobin ({hgb} g/dL)"
        return 0, None

    def _check_sodium(self, lab_results: dict) -> tuple:
        """Check sodium level (HOSPITAL score component)."""
        sodium = lab_results.get('sodium', 0)
        if sodium > 0 and sodium < 135:
            return 5, f"Low sodium ({sodium} mEq/L)"
        return 0, None

    def _check_procedure(self, admission: dict) -> tuple:
        """Check if procedure was performed during admission."""
        if not admission:
            return 0, None

        procedures = admission.get('procedures', [])
        if procedures:
            return 5, "Procedure performed during admission"
        return 0, None

    def _check_admission_type(self, admission: dict) -> tuple:
        """Check index admission type (HOSPITAL score)."""
        if not admission:
            return 0, None

        diagnosis = admission.get('diagnosis', admission.get('primaryDiagnosis', '')).lower()

        high_risk_diagnoses = ['heart failure', 'pneumonia', 'copd', 'sepsis',
                               'gi bleed', 'renal failure', 'cardiac']

        for condition in high_risk_diagnoses:
            if condition in diagnosis:
                return 7, f"High-risk admission diagnosis: {condition}"

        return 0, None

    def _calculate_previous_admissions(self, visit_history: list) -> tuple:
        """Score based on previous admissions in past 12 months."""
        count = self._count_recent_admissions(visit_history)

        if count >= 5:
            return 12, f"Frequent hospitalizations ({count} in past 12 months)"
        elif count >= 3:
            return 8, f"Multiple hospitalizations ({count} in past 12 months)"
        elif count >= 1:
            return 4, f"Prior hospitalization in past 12 months"
        return 0, None

    def _count_recent_admissions(self, visit_history: list) -> int:
        """Count admissions in past 12 months."""
        if not visit_history:
            return 0

        count = 0
        one_year_ago = datetime.now() - timedelta(days=365)

        for visit in visit_history:
            visit_type = visit.get('visitType', visit.get('recordType', '')).lower()
            if 'admission' in visit_type or 'inpatient' in visit_type:
                visit_date = visit.get('visitDate', visit.get('date', ''))
                try:
                    if isinstance(visit_date, str):
                        vd = datetime.fromisoformat(visit_date.replace('Z', '+00:00'))
                    else:
                        vd = visit_date
                    if vd >= one_year_ago:
                        count += 1
                except:
                    pass

        return count

    def _calculate_age_factor(self, age: int) -> tuple:
        """Calculate age-related risk."""
        if age >= 85:
            return 10, "Age 85+ years (very high readmission risk)"
        elif age >= 75:
            return 7, "Age 75-84 years (high readmission risk)"
        elif age >= 65:
            return 4, "Age 65-74 years (elevated readmission risk)"
        return 0, None

    def _assess_social_factors(self, patient_data: dict) -> tuple:
        """Assess social determinants of health."""
        score = 0
        factors = []

        # Check for social risk indicators in notes or history
        notes = patient_data.get('notes', '').lower()
        history = patient_data.get('medicalHistory', '')
        if isinstance(history, list):
            history = ' '.join(history)
        history = history.lower()

        combined = f"{notes} {history}"

        social_risks = {
            'homeless': ('Housing instability', 8),
            'lives alone': ('Lives alone', 4),
            'no transportation': ('Transportation barriers', 4),
            'food insecurity': ('Food insecurity', 5),
            'low health literacy': ('Health literacy concerns', 4),
            'non-adherent': ('History of non-adherence', 6),
            'missed appointments': ('History of missed appointments', 4),
        }

        for risk, (desc, points) in social_risks.items():
            if risk in combined:
                score += points
                factors.append(desc)

        return min(score, 15), factors

    def _assess_medication_complexity(self, patient_data: dict, admission: dict) -> tuple:
        """Assess medication-related readmission risk."""
        medications = []

        if admission:
            medications = admission.get('medications', admission.get('prescriptions', []))

        if isinstance(medications, str):
            medications = [medications]

        med_count = len(medications)

        if med_count >= 10:
            return 8, f"Polypharmacy ({med_count} medications)"
        elif med_count >= 5:
            return 4, f"Multiple medications ({med_count})"
        return 0, None

    def _get_risk_category(self, score: int) -> str:
        """Determine risk category from score."""
        if score >= self.RISK_THRESHOLDS['very_high']:
            return 'Very High'
        elif score >= self.RISK_THRESHOLDS['high']:
            return 'High'
        elif score >= self.RISK_THRESHOLDS['moderate']:
            return 'Moderate'
        elif score >= self.RISK_THRESHOLDS['low']:
            return 'Low'
        return 'Very Low'

    def _score_to_probability(self, score: int) -> float:
        """Convert score to approximate 30-day readmission probability."""
        # Approximate mapping based on LACE validation studies
        if score >= 70:
            return 40.0 + (score - 70) * 0.5
        elif score >= 50:
            return 25.0 + (score - 50) * 0.75
        elif score >= 30:
            return 15.0 + (score - 30) * 0.5
        elif score >= 15:
            return 8.0 + (score - 15) * 0.47
        else:
            return score * 0.53

    def _generate_recommendations(self, category: str, factors: list) -> list:
        """Generate intervention recommendations based on risk."""
        recommendations = []

        if category in ['Very High', 'High']:
            recommendations.extend([
                "Schedule follow-up appointment within 7 days of discharge",
                "Arrange transitional care management",
                "Consider home health services",
                "Medication reconciliation required before discharge",
                "Ensure patient/caregiver teach-back completed"
            ])

        if category == 'Very High':
            recommendations.extend([
                "Case management referral recommended",
                "Consider post-discharge phone call within 48 hours",
                "Evaluate for palliative care if appropriate"
            ])

        if category == 'Moderate':
            recommendations.extend([
                "Schedule follow-up within 14 days of discharge",
                "Review medication list with patient",
                "Provide written discharge instructions",
                "Confirm outpatient appointments before discharge"
            ])

        if category in ['Low', 'Very Low']:
            recommendations.extend([
                "Standard discharge planning",
                "Routine follow-up as indicated",
                "Provide discharge instructions"
            ])

        # Add specific recommendations based on factors
        if any('ED visit' in f for f in factors):
            recommendations.append("Address reasons for frequent ED utilization")

        if any('polypharmacy' in f.lower() for f in factors):
            recommendations.append("Pharmacist medication review recommended")

        if any('social' in f.lower() or 'housing' in f.lower() or 'transportation' in f.lower() for f in factors):
            recommendations.append("Social work consultation for discharge planning")

        return recommendations


# Import timedelta for date calculations
from datetime import timedelta

# Singleton instance
readmission_model = ReadmissionRiskModel()
