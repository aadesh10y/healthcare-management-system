"""
Kidney Disease Risk Assessment Model
Based on KDIGO (Kidney Disease: Improving Global Outcomes) Guidelines
Uses eGFR estimation and risk factor analysis
"""

from datetime import datetime, date


class KidneyDiseaseRiskModel:
    """
    Calculates Chronic Kidney Disease (CKD) risk using clinical guidelines.
    Incorporates eGFR calculation, albuminuria, and comorbidity factors.
    """

    # Risk category thresholds
    RISK_THRESHOLDS = {
        'very_high': 70,
        'high': 50,
        'moderate': 30,
        'low': 15
    }

    # CKD Stage definitions based on eGFR
    CKD_STAGES = {
        'G1': {'min': 90, 'max': float('inf'), 'description': 'Normal or high', 'points': 0},
        'G2': {'min': 60, 'max': 89, 'description': 'Mildly decreased', 'points': 10},
        'G3a': {'min': 45, 'max': 59, 'description': 'Mildly to moderately decreased', 'points': 25},
        'G3b': {'min': 30, 'max': 44, 'description': 'Moderately to severely decreased', 'points': 40},
        'G4': {'min': 15, 'max': 29, 'description': 'Severely decreased', 'points': 60},
        'G5': {'min': 0, 'max': 14, 'description': 'Kidney failure', 'points': 80}
    }

    def calculate_risk(self, patient_data: dict, vital_signs: dict = None, lab_results: dict = None) -> dict:
        """
        Calculate kidney disease risk score.

        Args:
            patient_data: Patient demographics and medical history
            vital_signs: Current vital signs including blood pressure
            lab_results: Lab results including creatinine, BUN, etc.

        Returns:
            Risk assessment with score, category, factors, and recommendations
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

        # Extract vital signs
        if vital_signs:
            bp_systolic = vital_signs.get('bloodPressureSystolic', 0)
            bp_diastolic = vital_signs.get('bloodPressureDiastolic', 0)
        else:
            bp_systolic = 0
            bp_diastolic = 0

        # Extract lab results
        if lab_results:
            creatinine = lab_results.get('creatinine', 0)
            bun = lab_results.get('bun', 0)  # Blood Urea Nitrogen
            albumin_creatinine_ratio = lab_results.get('acr', 0)  # Albumin-to-Creatinine Ratio
            potassium = lab_results.get('potassium', 0)
            hemoglobin = lab_results.get('hemoglobin', 0)
        else:
            creatinine = 0
            bun = 0
            albumin_creatinine_ratio = 0
            potassium = 0
            hemoglobin = 0

        # 1. Calculate eGFR if creatinine available
        egfr = None
        ckd_stage = None
        if creatinine > 0 and age > 0:
            egfr = self._calculate_egfr(creatinine, age, gender)
            ckd_stage = self._get_ckd_stage(egfr)
            stage_info = self.CKD_STAGES[ckd_stage]
            score += stage_info['points']
            if stage_info['points'] > 0:
                factors.append(f"eGFR {egfr:.1f} ml/min/1.73m² - CKD Stage {ckd_stage} ({stage_info['description']})")
            details['egfr'] = round(egfr, 1)
            details['ckd_stage'] = ckd_stage

        # 2. Age factor (0-15 points)
        age_score, age_factor = self._calculate_age_factor(age)
        score += age_score
        if age_factor:
            factors.append(age_factor)

        # 3. Blood pressure factor (0-20 points)
        bp_score, bp_factor = self._calculate_bp_factor(bp_systolic, bp_diastolic)
        score += bp_score
        if bp_factor:
            factors.append(bp_factor)

        # 4. Diabetes factor (0-25 points)
        diabetes_score, diabetes_factor = self._check_diabetes(medical_history)
        score += diabetes_score
        if diabetes_factor:
            factors.append(diabetes_factor)

        # 5. Cardiovascular disease factor (0-15 points)
        cvd_score, cvd_factor = self._check_cardiovascular(medical_history)
        score += cvd_score
        if cvd_factor:
            factors.append(cvd_factor)

        # 6. Albuminuria factor (0-20 points)
        if albumin_creatinine_ratio > 0:
            acr_score, acr_factor = self._calculate_acr_factor(albumin_creatinine_ratio)
            score += acr_score
            if acr_factor:
                factors.append(acr_factor)
            details['acr'] = albumin_creatinine_ratio

        # 7. BUN factor (0-10 points)
        if bun > 0:
            bun_score, bun_factor = self._calculate_bun_factor(bun)
            score += bun_score
            if bun_factor:
                factors.append(bun_factor)

        # 8. Anemia check (0-10 points)
        if hemoglobin > 0:
            anemia_score, anemia_factor = self._check_anemia(hemoglobin, gender)
            score += anemia_score
            if anemia_factor:
                factors.append(anemia_factor)

        # 9. Other risk factors from medical history
        other_score, other_factors = self._check_other_risk_factors(medical_history)
        score += other_score
        factors.extend(other_factors)

        # Cap score at 100
        score = min(score, 100)

        # Determine risk category
        category = self._get_risk_category(score)

        # Generate recommendation
        recommendation = self._generate_recommendation(category, ckd_stage, factors)

        return {
            'score': score,
            'category': category,
            'factors': factors,
            'recommendation': recommendation,
            'details': {
                'algorithm': 'Rule-based AI using KDIGO Guidelines',
                'max_score': 100,
                'assessment_date': datetime.now().isoformat(),
                **details
            }
        }

    def _calculate_egfr(self, creatinine: float, age: int, gender: str) -> float:
        """
        Calculate eGFR using CKD-EPI equation (2021 update without race).
        eGFR = 142 × min(Scr/κ, 1)^α × max(Scr/κ, 1)^-1.200 × 0.9938^age × (1.012 if female)
        """
        if gender == 'female':
            kappa = 0.7
            alpha = -0.241
            sex_factor = 1.012
        else:
            kappa = 0.9
            alpha = -0.302
            sex_factor = 1.0

        scr_kappa = creatinine / kappa

        if scr_kappa < 1:
            term1 = scr_kappa ** alpha
            term2 = 1
        else:
            term1 = 1
            term2 = scr_kappa ** -1.200

        egfr = 142 * term1 * term2 * (0.9938 ** age) * sex_factor
        return max(0, egfr)

    def _get_ckd_stage(self, egfr: float) -> str:
        """Determine CKD stage based on eGFR value."""
        for stage, info in self.CKD_STAGES.items():
            if info['min'] <= egfr <= info['max']:
                return stage
        return 'G5'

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

    def _calculate_age_factor(self, age: int) -> tuple:
        """Calculate risk points based on age."""
        if age >= 70:
            return 15, "Age 70+ years (high CKD risk)"
        elif age >= 60:
            return 10, "Age 60-69 years (elevated CKD risk)"
        elif age >= 50:
            return 5, "Age 50-59 years (moderate CKD risk)"
        return 0, None

    def _calculate_bp_factor(self, systolic: int, diastolic: int) -> tuple:
        """Calculate risk based on blood pressure."""
        if systolic >= 180 or diastolic >= 120:
            return 20, "Hypertensive crisis - severe kidney stress"
        elif systolic >= 140 or diastolic >= 90:
            return 15, "Hypertension - damages kidney blood vessels"
        elif systolic >= 130 or diastolic >= 80:
            return 10, "Elevated blood pressure - kidney risk factor"
        return 0, None

    def _check_diabetes(self, medical_history: str) -> tuple:
        """Check for diabetes which is a major CKD risk factor."""
        if any(term in medical_history for term in ['type 1 diabetes', 'type 2 diabetes', 'diabetic', 'diabetes mellitus']):
            return 25, "Diabetes - leading cause of CKD"
        elif 'prediabetes' in medical_history or 'impaired glucose' in medical_history:
            return 10, "Prediabetes - emerging kidney risk"
        return 0, None

    def _check_cardiovascular(self, medical_history: str) -> tuple:
        """Check for cardiovascular disease."""
        cvd_terms = ['heart disease', 'heart failure', 'heart attack', 'myocardial infarction',
                     'coronary artery', 'cardiovascular', 'stroke', 'atherosclerosis']
        if any(term in medical_history for term in cvd_terms):
            return 15, "Cardiovascular disease - associated with CKD"
        return 0, None

    def _calculate_acr_factor(self, acr: float) -> tuple:
        """Calculate risk based on Albumin-to-Creatinine Ratio (mg/g)."""
        if acr >= 300:
            return 20, f"Severely increased albuminuria (ACR {acr} mg/g) - significant kidney damage"
        elif acr >= 30:
            return 12, f"Moderately increased albuminuria (ACR {acr} mg/g) - early kidney damage"
        elif acr >= 10:
            return 5, f"Mildly increased albuminuria (ACR {acr} mg/g) - monitor closely"
        return 0, None

    def _calculate_bun_factor(self, bun: float) -> tuple:
        """Calculate risk based on Blood Urea Nitrogen (mg/dL)."""
        if bun > 40:
            return 10, f"Elevated BUN ({bun} mg/dL) - possible kidney dysfunction"
        elif bun > 20:
            return 5, f"High-normal BUN ({bun} mg/dL) - monitor kidney function"
        return 0, None

    def _check_anemia(self, hemoglobin: float, gender: str) -> tuple:
        """Check for anemia which can indicate CKD."""
        threshold = 12.0 if gender == 'female' else 13.0
        if hemoglobin < threshold - 2:
            return 10, f"Significant anemia (Hgb {hemoglobin} g/dL) - possible CKD complication"
        elif hemoglobin < threshold:
            return 5, f"Mild anemia (Hgb {hemoglobin} g/dL) - monitor for CKD"
        return 0, None

    def _check_other_risk_factors(self, medical_history: str) -> tuple:
        """Check for other CKD risk factors."""
        score = 0
        factors = []

        if 'polycystic kidney' in medical_history or 'pkd' in medical_history:
            score += 20
            factors.append("Polycystic kidney disease - genetic CKD cause")

        if 'lupus' in medical_history or 'sle' in medical_history:
            score += 15
            factors.append("Lupus - autoimmune kidney involvement risk")

        if 'kidney stone' in medical_history or 'nephrolithiasis' in medical_history:
            score += 10
            factors.append("History of kidney stones")

        if 'urinary tract infection' in medical_history or 'uti' in medical_history:
            score += 5
            factors.append("Recurrent UTIs - kidney infection risk")

        if 'nsaid' in medical_history or 'ibuprofen' in medical_history or 'nephrotoxic' in medical_history:
            score += 10
            factors.append("Nephrotoxic medication exposure")

        if 'obesity' in medical_history or 'obese' in medical_history:
            score += 10
            factors.append("Obesity - kidney stress factor")

        return score, factors

    def _get_risk_category(self, score: int) -> str:
        """Determine risk category based on score."""
        if score >= self.RISK_THRESHOLDS['very_high']:
            return 'Very High'
        elif score >= self.RISK_THRESHOLDS['high']:
            return 'High'
        elif score >= self.RISK_THRESHOLDS['moderate']:
            return 'Moderate'
        elif score >= self.RISK_THRESHOLDS['low']:
            return 'Low'
        return 'Very Low'

    def _generate_recommendation(self, category: str, ckd_stage: str, factors: list) -> str:
        """Generate personalized recommendation based on risk assessment."""
        recommendations = {
            'Very High': "URGENT: Nephrology referral recommended. Consider kidney function tests, "
                        "urine albumin screening, and blood pressure optimization. Monitor for CKD progression.",
            'High': "Schedule comprehensive kidney function evaluation. Control blood pressure and blood sugar. "
                   "Avoid nephrotoxic medications. Annual eGFR and urine albumin testing recommended.",
            'Moderate': "Monitor kidney function annually. Maintain healthy blood pressure (<130/80 mmHg). "
                       "Stay hydrated and limit sodium intake. Review medications with healthcare provider.",
            'Low': "Continue healthy lifestyle habits. Stay hydrated, maintain healthy weight. "
                  "Regular check-ups every 1-2 years with basic kidney function tests.",
            'Very Low': "Low kidney disease risk. Maintain healthy lifestyle, adequate hydration, "
                       "and regular physical activity. Annual wellness visits are sufficient."
        }

        base_recommendation = recommendations.get(category, recommendations['Very Low'])

        if ckd_stage and ckd_stage in ['G3a', 'G3b', 'G4', 'G5']:
            base_recommendation = f"CKD Stage {ckd_stage} detected. " + base_recommendation

        return base_recommendation


# Singleton instance
kidney_model = KidneyDiseaseRiskModel()
