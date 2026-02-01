"""
Mental Health Screening Model
Based on PHQ-9 (Depression) and GAD-7 (Anxiety) screening principles
Incorporates behavioral and clinical indicators
"""

from datetime import datetime, date


class MentalHealthScreeningModel:
    """
    Screens for depression and anxiety risk indicators.
    Uses validated clinical screening principles adapted for healthcare settings.
    """

    # Risk category thresholds
    DEPRESSION_THRESHOLDS = {
        'severe': 20,
        'moderately_severe': 15,
        'moderate': 10,
        'mild': 5
    }

    ANXIETY_THRESHOLDS = {
        'severe': 15,
        'moderate': 10,
        'mild': 5
    }

    def screen(self, patient_data: dict, visit_data: dict = None, responses: dict = None) -> dict:
        """
        Perform mental health screening.

        Args:
            patient_data: Patient demographics and medical history
            visit_data: Visit information including chief complaint and symptoms
            responses: Optional PHQ/GAD screening responses

        Returns:
            Screening results with depression and anxiety assessments
        """
        depression_result = self._screen_depression(patient_data, visit_data, responses)
        anxiety_result = self._screen_anxiety(patient_data, visit_data, responses)
        overall_result = self._calculate_overall_mental_health(depression_result, anxiety_result)

        return {
            'depression': depression_result,
            'anxiety': anxiety_result,
            'overall': overall_result,
            'details': {
                'algorithm': 'Behavioral screening based on PHQ-9 and GAD-7 principles',
                'screening_date': datetime.now().isoformat(),
                'disclaimer': 'This is a screening tool only. Clinical evaluation required for diagnosis.'
            }
        }

    def _screen_depression(self, patient_data: dict, visit_data: dict = None, responses: dict = None) -> dict:
        """Screen for depression indicators."""
        score = 0
        indicators = []

        # Extract data
        age = self._calculate_age(patient_data.get('dateOfBirth')) or patient_data.get('age', 0)
        gender = patient_data.get('gender', '').lower()
        medical_history = patient_data.get('medicalHistory', '')
        if isinstance(medical_history, list):
            medical_history = ' '.join(medical_history)
        medical_history = medical_history.lower()

        chronic_conditions = patient_data.get('chronicConditions', [])
        if isinstance(chronic_conditions, str):
            chronic_conditions = [chronic_conditions]
        chronic_conditions_str = ' '.join(chronic_conditions).lower() if chronic_conditions else ''

        # Visit data analysis
        chief_complaint = ''
        symptoms = ''
        if visit_data:
            chief_complaint = visit_data.get('chiefComplaint', '').lower()
            symptoms = visit_data.get('symptoms', '')
            if isinstance(symptoms, list):
                symptoms = ' '.join(symptoms)
            symptoms = symptoms.lower()

        # If PHQ responses provided, use them directly
        if responses and 'phq' in responses:
            phq_score = sum(responses['phq'].values()) if isinstance(responses['phq'], dict) else 0
            score = phq_score
            if phq_score > 0:
                indicators.append(f"PHQ screening score: {phq_score}")
        else:
            # Behavioral indicators analysis
            # 1. Mood-related keywords in complaints/symptoms
            mood_keywords = ['sad', 'depressed', 'hopeless', 'worthless', 'empty', 'down', 'blue',
                            'crying', 'tearful', 'no motivation', 'no interest', 'anhedonia']
            mood_matches = [kw for kw in mood_keywords if kw in chief_complaint or kw in symptoms]
            if mood_matches:
                score += len(mood_matches) * 3
                indicators.append(f"Mood concerns reported: {', '.join(mood_matches)}")

            # 2. Sleep disturbances
            sleep_keywords = ['insomnia', 'can\'t sleep', 'sleeping too much', 'hypersomnia',
                            'sleep problems', 'fatigue', 'tired all the time', 'exhausted']
            sleep_matches = [kw for kw in sleep_keywords if kw in chief_complaint or kw in symptoms or kw in medical_history]
            if sleep_matches:
                score += len(sleep_matches) * 2
                indicators.append(f"Sleep/energy issues: {', '.join(sleep_matches)}")

            # 3. Appetite changes
            appetite_keywords = ['appetite loss', 'not eating', 'overeating', 'weight loss', 'weight gain',
                                'no appetite', 'eating too much']
            appetite_matches = [kw for kw in appetite_keywords if kw in chief_complaint or kw in symptoms]
            if appetite_matches:
                score += len(appetite_matches) * 2
                indicators.append(f"Appetite changes: {', '.join(appetite_matches)}")

            # 4. Concentration issues
            concentration_keywords = ['can\'t concentrate', 'poor concentration', 'focus problems',
                                      'memory issues', 'confused', 'brain fog']
            concentration_matches = [kw for kw in concentration_keywords if kw in chief_complaint or kw in symptoms]
            if concentration_matches:
                score += len(concentration_matches) * 2
                indicators.append(f"Concentration difficulties: {', '.join(concentration_matches)}")

            # 5. Self-harm/suicidal ideation (CRITICAL)
            critical_keywords = ['suicidal', 'suicide', 'self-harm', 'self harm', 'want to die',
                                'better off dead', 'end my life', 'hurt myself']
            critical_matches = [kw for kw in critical_keywords if kw in chief_complaint or kw in symptoms]
            if critical_matches:
                score += 15  # Immediate flag
                indicators.append("CRITICAL: Self-harm/suicidal ideation indicated - immediate intervention required")

            # 6. History of depression
            if 'depression' in medical_history or 'major depressive' in medical_history:
                score += 5
                indicators.append("History of depression")

            # 7. Chronic illness burden
            chronic_illness_keywords = ['chronic pain', 'fibromyalgia', 'cancer', 'diabetes',
                                       'heart disease', 'stroke', 'parkinson', 'multiple sclerosis']
            for condition in chronic_illness_keywords:
                if condition in medical_history or condition in chronic_conditions_str:
                    score += 2
                    indicators.append(f"Chronic illness: {condition} (depression risk factor)")
                    break  # Only count once

            # 8. Social isolation indicators
            social_keywords = ['lonely', 'isolated', 'no friends', 'withdrawn', 'alone']
            social_matches = [kw for kw in social_keywords if kw in chief_complaint or kw in symptoms]
            if social_matches:
                score += 3
                indicators.append(f"Social isolation indicators: {', '.join(social_matches)}")

        # Cap score at 27 (PHQ-9 max)
        score = min(score, 27)

        # Determine severity
        severity = self._get_depression_severity(score)

        # Generate recommendation
        recommendation = self._get_depression_recommendation(severity, indicators)

        return {
            'score': score,
            'max_score': 27,
            'severity': severity,
            'indicators': indicators,
            'recommendation': recommendation,
            'requires_immediate_attention': 'CRITICAL' in ' '.join(indicators)
        }

    def _screen_anxiety(self, patient_data: dict, visit_data: dict = None, responses: dict = None) -> dict:
        """Screen for anxiety indicators."""
        score = 0
        indicators = []

        # Extract data
        medical_history = patient_data.get('medicalHistory', '')
        if isinstance(medical_history, list):
            medical_history = ' '.join(medical_history)
        medical_history = medical_history.lower()

        # Visit data analysis
        chief_complaint = ''
        symptoms = ''
        if visit_data:
            chief_complaint = visit_data.get('chiefComplaint', '').lower()
            symptoms = visit_data.get('symptoms', '')
            if isinstance(symptoms, list):
                symptoms = ' '.join(symptoms)
            symptoms = symptoms.lower()

        # If GAD responses provided, use them directly
        if responses and 'gad' in responses:
            gad_score = sum(responses['gad'].values()) if isinstance(responses['gad'], dict) else 0
            score = gad_score
            if gad_score > 0:
                indicators.append(f"GAD screening score: {gad_score}")
        else:
            # Behavioral indicators analysis
            # 1. Anxiety-related keywords
            anxiety_keywords = ['anxious', 'anxiety', 'nervous', 'worried', 'panic', 'fear',
                               'scared', 'apprehensive', 'tense', 'on edge', 'restless']
            anxiety_matches = [kw for kw in anxiety_keywords if kw in chief_complaint or kw in symptoms]
            if anxiety_matches:
                score += len(anxiety_matches) * 2
                indicators.append(f"Anxiety symptoms: {', '.join(anxiety_matches)}")

            # 2. Physical anxiety symptoms
            physical_keywords = ['palpitations', 'racing heart', 'chest tightness', 'shortness of breath',
                                'sweating', 'trembling', 'shaking', 'dizziness', 'nausea', 'numbness']
            physical_matches = [kw for kw in physical_keywords if kw in chief_complaint or kw in symptoms]
            if physical_matches:
                score += len(physical_matches) * 2
                indicators.append(f"Physical anxiety symptoms: {', '.join(physical_matches)}")

            # 3. Sleep issues related to anxiety
            if 'can\'t relax' in chief_complaint or 'can\'t relax' in symptoms or 'racing thoughts' in symptoms:
                score += 3
                indicators.append("Difficulty relaxing/racing thoughts")

            # 4. Avoidance behavior
            avoidance_keywords = ['avoid', 'can\'t go out', 'afraid to leave', 'agoraphobia', 'social anxiety']
            avoidance_matches = [kw for kw in avoidance_keywords if kw in chief_complaint or kw in symptoms]
            if avoidance_matches:
                score += 3
                indicators.append(f"Avoidance behaviors: {', '.join(avoidance_matches)}")

            # 5. Panic attacks
            if 'panic attack' in chief_complaint or 'panic attack' in symptoms or 'panic attack' in medical_history:
                score += 5
                indicators.append("History or current panic attacks")

            # 6. History of anxiety disorder
            if 'anxiety disorder' in medical_history or 'gad' in medical_history or 'generalized anxiety' in medical_history:
                score += 4
                indicators.append("History of anxiety disorder")

            # 7. PTSD/Trauma
            if 'ptsd' in medical_history or 'trauma' in medical_history or 'post-traumatic' in medical_history:
                score += 4
                indicators.append("History of PTSD/trauma")

            # 8. OCD indicators
            if 'ocd' in medical_history or 'obsessive' in medical_history or 'compulsive' in medical_history:
                score += 3
                indicators.append("OCD indicators present")

        # Cap score at 21 (GAD-7 max)
        score = min(score, 21)

        # Determine severity
        severity = self._get_anxiety_severity(score)

        # Generate recommendation
        recommendation = self._get_anxiety_recommendation(severity, indicators)

        return {
            'score': score,
            'max_score': 21,
            'severity': severity,
            'indicators': indicators,
            'recommendation': recommendation
        }

    def _calculate_overall_mental_health(self, depression: dict, anxiety: dict) -> dict:
        """Calculate overall mental health status."""
        # Combine severity levels
        severity_levels = {'None': 0, 'Minimal': 1, 'Mild': 2, 'Moderate': 3, 'Moderately Severe': 4, 'Severe': 5}

        dep_level = severity_levels.get(depression['severity'], 0)
        anx_level = severity_levels.get(anxiety['severity'], 0)

        combined_level = max(dep_level, anx_level)

        # Map back to overall status
        status_map = {0: 'Good', 1: 'Good', 2: 'Mild Concerns', 3: 'Moderate Concerns',
                      4: 'Significant Concerns', 5: 'Urgent Attention Needed'}

        overall_status = status_map.get(combined_level, 'Unknown')

        # Check for immediate attention
        requires_immediate = depression.get('requires_immediate_attention', False)

        recommendation = self._get_overall_recommendation(overall_status, depression, anxiety, requires_immediate)

        return {
            'status': overall_status,
            'requires_immediate_attention': requires_immediate,
            'recommendation': recommendation,
            'follow_up_needed': combined_level >= 2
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

    def _get_depression_severity(self, score: int) -> str:
        """Get depression severity level."""
        if score >= self.DEPRESSION_THRESHOLDS['severe']:
            return 'Severe'
        elif score >= self.DEPRESSION_THRESHOLDS['moderately_severe']:
            return 'Moderately Severe'
        elif score >= self.DEPRESSION_THRESHOLDS['moderate']:
            return 'Moderate'
        elif score >= self.DEPRESSION_THRESHOLDS['mild']:
            return 'Mild'
        return 'Minimal'

    def _get_anxiety_severity(self, score: int) -> str:
        """Get anxiety severity level."""
        if score >= self.ANXIETY_THRESHOLDS['severe']:
            return 'Severe'
        elif score >= self.ANXIETY_THRESHOLDS['moderate']:
            return 'Moderate'
        elif score >= self.ANXIETY_THRESHOLDS['mild']:
            return 'Mild'
        return 'Minimal'

    def _get_depression_recommendation(self, severity: str, indicators: list) -> str:
        """Generate depression-specific recommendation."""
        # Check for critical flags
        if any('CRITICAL' in ind for ind in indicators):
            return ("IMMEDIATE ACTION REQUIRED: Safety assessment needed. Consider crisis intervention, "
                   "psychiatric evaluation, and ensure patient safety. National Suicide Prevention Lifeline: 988")

        recommendations = {
            'Severe': ("Urgent mental health referral recommended. Consider psychiatric evaluation, "
                      "therapy (CBT/IPT), and possible medication. Close follow-up required."),
            'Moderately Severe': ("Mental health consultation recommended. Therapy referral advised. "
                                 "Consider antidepressant medication. Follow-up within 1-2 weeks."),
            'Moderate': ("Consider mental health referral. Counseling or therapy may be beneficial. "
                        "Monitor symptoms and follow up in 2-4 weeks."),
            'Mild': ("Monitor symptoms. Encourage self-care, exercise, social support. "
                    "Provide educational resources. Reassess at next visit."),
            'Minimal': ("No significant depression indicators. Continue preventive mental wellness. "
                       "Encourage healthy lifestyle and social connections.")
        }
        return recommendations.get(severity, recommendations['Minimal'])

    def _get_anxiety_recommendation(self, severity: str, indicators: list) -> str:
        """Generate anxiety-specific recommendation."""
        recommendations = {
            'Severe': ("Urgent mental health referral. Consider psychiatric evaluation. "
                      "CBT highly effective for anxiety. May benefit from medication (SSRIs/SNRIs)."),
            'Moderate': ("Mental health consultation recommended. Therapy referral (CBT, exposure therapy). "
                        "Relaxation techniques and stress management education."),
            'Mild': ("Monitor symptoms. Teach relaxation techniques, breathing exercises. "
                    "Lifestyle modifications: reduce caffeine, regular exercise, adequate sleep."),
            'Minimal': ("No significant anxiety indicators. Encourage stress management practices "
                       "and healthy lifestyle habits.")
        }
        return recommendations.get(severity, recommendations['Minimal'])

    def _get_overall_recommendation(self, status: str, depression: dict, anxiety: dict, requires_immediate: bool) -> str:
        """Generate overall mental health recommendation."""
        if requires_immediate:
            return ("IMMEDIATE INTERVENTION REQUIRED: Patient safety is priority. "
                   "Conduct thorough safety assessment and consider crisis resources.")

        if status == 'Urgent Attention Needed':
            return ("Comprehensive mental health evaluation strongly recommended. "
                   "Consider both depression and anxiety treatment. Psychiatric referral advised.")
        elif status == 'Significant Concerns':
            return ("Mental health support recommended. Schedule follow-up within 1-2 weeks. "
                   "Consider therapy referral and discuss treatment options.")
        elif status == 'Moderate Concerns':
            return ("Monitor mental health status. Consider counseling referral. "
                   "Provide self-help resources and schedule follow-up.")
        elif status == 'Mild Concerns':
            return ("Watchful waiting appropriate. Encourage self-care practices. "
                   "Reassess at next routine visit.")
        else:
            return ("Good mental health status. Continue wellness practices. "
                   "Routine mental health check at annual visits.")


# Singleton instance
mental_health_model = MentalHealthScreeningModel()
