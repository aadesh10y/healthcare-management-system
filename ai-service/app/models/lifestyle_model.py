"""
Lifestyle Recommendations Engine
Generates personalized health and lifestyle recommendations
Based on patient data, risk factors, and clinical guidelines
"""

from datetime import datetime, date
from typing import List, Dict


class LifestyleRecommendationsEngine:
    """
    Generates personalized lifestyle recommendations based on patient profile,
    health conditions, vital signs, and risk assessments.
    """

    def generate_recommendations(self, patient_data: dict, vital_signs: dict = None,
                                  risk_assessments: dict = None, lab_results: dict = None) -> dict:
        """
        Generate comprehensive lifestyle recommendations.

        Args:
            patient_data: Patient demographics and medical history
            vital_signs: Current vital signs
            risk_assessments: Results from risk assessment models
            lab_results: Recent laboratory results

        Returns:
            Personalized recommendations across multiple categories
        """
        recommendations = {
            'nutrition': [],
            'physical_activity': [],
            'sleep': [],
            'stress_management': [],
            'preventive_care': [],
            'habits': [],
            'monitoring': []
        }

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
        conditions_str = ' '.join(chronic_conditions).lower() if chronic_conditions else ''

        # Get vital signs
        bmi = None
        bp_systolic = 0
        bp_diastolic = 0
        if vital_signs:
            bmi = vital_signs.get('bmi')
            bp_systolic = vital_signs.get('bloodPressureSystolic', 0)
            bp_diastolic = vital_signs.get('bloodPressureDiastolic', 0)

        # Generate recommendations by category
        recommendations['nutrition'] = self._nutrition_recommendations(
            age, gender, medical_history, conditions_str, bmi, lab_results
        )

        recommendations['physical_activity'] = self._activity_recommendations(
            age, gender, medical_history, conditions_str, bmi
        )

        recommendations['sleep'] = self._sleep_recommendations(
            age, medical_history, conditions_str
        )

        recommendations['stress_management'] = self._stress_recommendations(
            medical_history, conditions_str, risk_assessments
        )

        recommendations['preventive_care'] = self._preventive_care_recommendations(
            age, gender, medical_history, conditions_str
        )

        recommendations['habits'] = self._habit_recommendations(
            medical_history, conditions_str
        )

        recommendations['monitoring'] = self._monitoring_recommendations(
            medical_history, conditions_str, vital_signs, risk_assessments
        )

        # Prioritize recommendations
        priority_recommendations = self._prioritize_recommendations(
            recommendations, risk_assessments
        )

        return {
            'recommendations': recommendations,
            'priority_actions': priority_recommendations,
            'summary': self._generate_summary(recommendations, patient_data),
            'details': {
                'algorithm': 'Personalized lifestyle recommendation engine',
                'generated_at': datetime.now().isoformat(),
                'based_on': {
                    'age': age,
                    'gender': gender,
                    'bmi': bmi,
                    'conditions_considered': len(chronic_conditions)
                }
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

    def _nutrition_recommendations(self, age: int, gender: str, medical_history: str,
                                    conditions: str, bmi: float, lab_results: dict) -> List[dict]:
        """Generate nutrition recommendations."""
        recommendations = []

        # General healthy eating
        recommendations.append({
            'title': 'Follow a balanced diet',
            'description': 'Emphasize fruits, vegetables, whole grains, lean proteins, and healthy fats.',
            'priority': 'medium',
            'category': 'general'
        })

        # BMI-specific recommendations
        if bmi:
            if bmi >= 30:
                recommendations.append({
                    'title': 'Calorie management for weight loss',
                    'description': 'Create a moderate calorie deficit (500-750 cal/day) for gradual, sustainable weight loss of 1-1.5 lbs per week.',
                    'priority': 'high',
                    'category': 'weight'
                })
                recommendations.append({
                    'title': 'Portion control',
                    'description': 'Use smaller plates, measure portions, and avoid eating directly from packages.',
                    'priority': 'high',
                    'category': 'weight'
                })
            elif bmi >= 25:
                recommendations.append({
                    'title': 'Mindful eating',
                    'description': 'Practice portion awareness and avoid mindless snacking to maintain healthy weight.',
                    'priority': 'medium',
                    'category': 'weight'
                })
            elif bmi < 18.5:
                recommendations.append({
                    'title': 'Increase caloric intake',
                    'description': 'Focus on nutrient-dense foods to achieve healthy weight gain.',
                    'priority': 'high',
                    'category': 'weight'
                })

        # Condition-specific recommendations
        if 'diabetes' in medical_history or 'diabetes' in conditions:
            recommendations.append({
                'title': 'Carbohydrate management',
                'description': 'Monitor carbohydrate intake, choose complex carbs, and space meals evenly throughout the day.',
                'priority': 'high',
                'category': 'diabetes'
            })
            recommendations.append({
                'title': 'Limit added sugars',
                'description': 'Avoid sugary beverages, desserts, and processed foods with added sugars.',
                'priority': 'high',
                'category': 'diabetes'
            })

        if 'hypertension' in medical_history or 'high blood pressure' in conditions:
            recommendations.append({
                'title': 'DASH diet approach',
                'description': 'Follow DASH diet principles: reduce sodium to <2300mg/day, increase potassium-rich foods.',
                'priority': 'high',
                'category': 'cardiovascular'
            })
            recommendations.append({
                'title': 'Limit sodium intake',
                'description': 'Avoid processed foods, read labels, use herbs and spices instead of salt.',
                'priority': 'high',
                'category': 'cardiovascular'
            })

        if 'heart disease' in medical_history or 'cardiovascular' in conditions:
            recommendations.append({
                'title': 'Heart-healthy fats',
                'description': 'Choose olive oil, nuts, avocados. Limit saturated and trans fats.',
                'priority': 'high',
                'category': 'cardiovascular'
            })
            recommendations.append({
                'title': 'Increase fiber intake',
                'description': 'Aim for 25-30g fiber daily from whole grains, vegetables, and legumes.',
                'priority': 'medium',
                'category': 'cardiovascular'
            })

        if 'kidney' in medical_history or 'renal' in conditions:
            recommendations.append({
                'title': 'Kidney-friendly diet',
                'description': 'Monitor protein, potassium, and phosphorus intake. Consult dietitian for personalized plan.',
                'priority': 'high',
                'category': 'renal'
            })

        # Lab-based recommendations
        if lab_results:
            if lab_results.get('cholesterol', 0) > 200:
                recommendations.append({
                    'title': 'Cholesterol-lowering diet',
                    'description': 'Increase soluble fiber, plant sterols, and omega-3 fatty acids.',
                    'priority': 'high',
                    'category': 'cardiovascular'
                })

        # Hydration
        recommendations.append({
            'title': 'Stay well hydrated',
            'description': 'Drink 8-10 glasses of water daily. More if physically active or in hot weather.',
            'priority': 'medium',
            'category': 'general'
        })

        return recommendations

    def _activity_recommendations(self, age: int, gender: str, medical_history: str,
                                   conditions: str, bmi: float) -> List[dict]:
        """Generate physical activity recommendations."""
        recommendations = []

        # Base recommendation based on age
        if age >= 65:
            recommendations.append({
                'title': 'Moderate aerobic activity',
                'description': '150 minutes per week of moderate activity (brisk walking, swimming). Include balance and flexibility exercises.',
                'priority': 'high',
                'category': 'aerobic'
            })
            recommendations.append({
                'title': 'Strength training',
                'description': 'Include muscle-strengthening activities 2 days per week focusing on all major muscle groups.',
                'priority': 'medium',
                'category': 'strength'
            })
            recommendations.append({
                'title': 'Balance exercises',
                'description': 'Practice balance exercises (tai chi, standing on one foot) to prevent falls.',
                'priority': 'high',
                'category': 'balance'
            })
        else:
            recommendations.append({
                'title': 'Regular aerobic exercise',
                'description': '150-300 minutes per week of moderate activity, or 75-150 minutes of vigorous activity.',
                'priority': 'high',
                'category': 'aerobic'
            })
            recommendations.append({
                'title': 'Strength training',
                'description': 'Include resistance training 2-3 days per week for all major muscle groups.',
                'priority': 'medium',
                'category': 'strength'
            })

        # Condition-specific modifications
        if 'arthritis' in medical_history or 'joint pain' in conditions:
            recommendations.append({
                'title': 'Low-impact activities',
                'description': 'Focus on swimming, cycling, or elliptical to protect joints while staying active.',
                'priority': 'high',
                'category': 'modification'
            })

        if 'heart disease' in medical_history or 'cardiac' in conditions:
            recommendations.append({
                'title': 'Cardiac rehabilitation approach',
                'description': 'Start slowly, monitor heart rate, and progress gradually. Consider supervised exercise program.',
                'priority': 'high',
                'category': 'cardiac'
            })

        if bmi and bmi >= 30:
            recommendations.append({
                'title': 'Start with walking',
                'description': 'Begin with 10-minute walks 3 times daily. Gradually increase duration and intensity.',
                'priority': 'high',
                'category': 'weight'
            })

        # General recommendations
        recommendations.append({
            'title': 'Reduce sedentary time',
            'description': 'Break up prolonged sitting. Stand or walk for 2-3 minutes every 30 minutes.',
            'priority': 'medium',
            'category': 'general'
        })

        recommendations.append({
            'title': 'Flexibility training',
            'description': 'Include stretching or yoga 2-3 times per week to maintain flexibility.',
            'priority': 'low',
            'category': 'flexibility'
        })

        return recommendations

    def _sleep_recommendations(self, age: int, medical_history: str, conditions: str) -> List[dict]:
        """Generate sleep recommendations."""
        recommendations = []

        # Age-appropriate sleep duration
        if age >= 65:
            recommended_hours = '7-8 hours'
        elif age >= 18:
            recommended_hours = '7-9 hours'
        else:
            recommended_hours = '8-10 hours'

        recommendations.append({
            'title': 'Adequate sleep duration',
            'description': f'Aim for {recommended_hours} of quality sleep per night.',
            'priority': 'high',
            'category': 'duration'
        })

        recommendations.append({
            'title': 'Consistent sleep schedule',
            'description': 'Go to bed and wake up at the same time every day, including weekends.',
            'priority': 'high',
            'category': 'schedule'
        })

        recommendations.append({
            'title': 'Sleep hygiene',
            'description': 'Keep bedroom cool, dark, and quiet. Reserve bed for sleep and intimacy only.',
            'priority': 'medium',
            'category': 'environment'
        })

        recommendations.append({
            'title': 'Limit screen time',
            'description': 'Avoid screens (phone, TV, computer) for at least 1 hour before bedtime.',
            'priority': 'medium',
            'category': 'habits'
        })

        # Condition-specific
        if 'sleep apnea' in medical_history or 'apnea' in conditions:
            recommendations.append({
                'title': 'Sleep apnea management',
                'description': 'Use CPAP as prescribed. Sleep on your side. Maintain healthy weight.',
                'priority': 'high',
                'category': 'medical'
            })

        if 'insomnia' in medical_history:
            recommendations.append({
                'title': 'Cognitive behavioral therapy for insomnia',
                'description': 'Consider CBT-I, the most effective long-term treatment for chronic insomnia.',
                'priority': 'high',
                'category': 'medical'
            })

        recommendations.append({
            'title': 'Limit caffeine and alcohol',
            'description': 'Avoid caffeine after noon and alcohol close to bedtime.',
            'priority': 'medium',
            'category': 'habits'
        })

        return recommendations

    def _stress_recommendations(self, medical_history: str, conditions: str,
                                risk_assessments: dict) -> List[dict]:
        """Generate stress management recommendations."""
        recommendations = []

        recommendations.append({
            'title': 'Daily relaxation practice',
            'description': 'Practice deep breathing, meditation, or progressive muscle relaxation for 10-15 minutes daily.',
            'priority': 'high',
            'category': 'relaxation'
        })

        recommendations.append({
            'title': 'Mindfulness meditation',
            'description': 'Start with guided meditation apps. Aim for 10 minutes daily, gradually increasing.',
            'priority': 'medium',
            'category': 'mindfulness'
        })

        recommendations.append({
            'title': 'Social connections',
            'description': 'Maintain relationships with friends and family. Social support is crucial for mental health.',
            'priority': 'high',
            'category': 'social'
        })

        if 'anxiety' in medical_history or 'depression' in conditions:
            recommendations.append({
                'title': 'Professional mental health support',
                'description': 'Consider therapy (CBT, counseling) for additional support. Medication may also be helpful.',
                'priority': 'high',
                'category': 'professional'
            })

        recommendations.append({
            'title': 'Time in nature',
            'description': 'Spend time outdoors regularly. Nature exposure reduces stress and improves mood.',
            'priority': 'medium',
            'category': 'lifestyle'
        })

        recommendations.append({
            'title': 'Healthy coping strategies',
            'description': 'Develop healthy outlets: journaling, hobbies, creative activities.',
            'priority': 'medium',
            'category': 'coping'
        })

        return recommendations

    def _preventive_care_recommendations(self, age: int, gender: str,
                                          medical_history: str, conditions: str) -> List[dict]:
        """Generate preventive care recommendations."""
        recommendations = []

        # Age and gender-specific screenings
        if age >= 50:
            recommendations.append({
                'title': 'Colorectal cancer screening',
                'description': 'Get screened for colorectal cancer. Discuss options (colonoscopy, stool tests) with your doctor.',
                'priority': 'high',
                'category': 'screening'
            })

        if gender == 'female':
            if age >= 21:
                recommendations.append({
                    'title': 'Cervical cancer screening',
                    'description': 'Regular Pap smears as recommended by your healthcare provider.',
                    'priority': 'high',
                    'category': 'screening'
                })
            if age >= 40:
                recommendations.append({
                    'title': 'Mammogram',
                    'description': 'Discuss breast cancer screening schedule with your healthcare provider.',
                    'priority': 'high',
                    'category': 'screening'
                })
            if age >= 65:
                recommendations.append({
                    'title': 'Bone density screening',
                    'description': 'Get a bone density scan (DEXA) to screen for osteoporosis.',
                    'priority': 'medium',
                    'category': 'screening'
                })

        if gender == 'male' and age >= 50:
            recommendations.append({
                'title': 'Prostate health discussion',
                'description': 'Discuss prostate cancer screening options with your healthcare provider.',
                'priority': 'medium',
                'category': 'screening'
            })

        # Vaccinations
        if age >= 65:
            recommendations.append({
                'title': 'Vaccination updates',
                'description': 'Stay current on pneumonia vaccine, shingles vaccine, and annual flu shot.',
                'priority': 'high',
                'category': 'vaccination'
            })
        else:
            recommendations.append({
                'title': 'Annual flu shot',
                'description': 'Get your annual influenza vaccination.',
                'priority': 'medium',
                'category': 'vaccination'
            })

        # Regular check-ups
        recommendations.append({
            'title': 'Annual wellness visit',
            'description': 'Schedule an annual comprehensive health examination.',
            'priority': 'high',
            'category': 'checkup'
        })

        recommendations.append({
            'title': 'Dental care',
            'description': 'Visit the dentist for cleaning and checkup every 6 months.',
            'priority': 'medium',
            'category': 'dental'
        })

        recommendations.append({
            'title': 'Eye examination',
            'description': 'Get comprehensive eye exam annually or as recommended, especially if diabetic.',
            'priority': 'medium',
            'category': 'vision'
        })

        return recommendations

    def _habit_recommendations(self, medical_history: str, conditions: str) -> List[dict]:
        """Generate habit-related recommendations."""
        recommendations = []

        if 'smok' in medical_history or 'tobacco' in conditions:
            recommendations.append({
                'title': 'Smoking cessation',
                'description': 'Quitting smoking is the single best thing you can do for your health. Consider nicotine replacement, medication, or counseling.',
                'priority': 'critical',
                'category': 'tobacco'
            })

        if 'alcohol' in medical_history:
            recommendations.append({
                'title': 'Moderate alcohol consumption',
                'description': 'Limit to 1 drink/day for women, 2 for men. Consider reducing further if health conditions warrant.',
                'priority': 'high',
                'category': 'alcohol'
            })

        recommendations.append({
            'title': 'Limit processed foods',
            'description': 'Reduce consumption of processed and ultra-processed foods. Cook more meals at home.',
            'priority': 'medium',
            'category': 'nutrition'
        })

        recommendations.append({
            'title': 'Sunscreen use',
            'description': 'Use SPF 30+ sunscreen daily. Reapply every 2 hours when outdoors.',
            'priority': 'low',
            'category': 'skin'
        })

        recommendations.append({
            'title': 'Hand hygiene',
            'description': 'Wash hands frequently, especially before meals and after public spaces.',
            'priority': 'medium',
            'category': 'hygiene'
        })

        return recommendations

    def _monitoring_recommendations(self, medical_history: str, conditions: str,
                                     vital_signs: dict, risk_assessments: dict) -> List[dict]:
        """Generate self-monitoring recommendations."""
        recommendations = []

        if 'hypertension' in medical_history or 'blood pressure' in conditions:
            recommendations.append({
                'title': 'Home blood pressure monitoring',
                'description': 'Check blood pressure at home regularly. Keep a log to share with your doctor.',
                'priority': 'high',
                'category': 'cardiovascular'
            })

        if 'diabetes' in medical_history or 'diabetes' in conditions:
            recommendations.append({
                'title': 'Blood glucose monitoring',
                'description': 'Monitor blood sugar as directed. Track patterns related to food, activity, and medications.',
                'priority': 'high',
                'category': 'diabetes'
            })

        if vital_signs and vital_signs.get('bmi', 0) >= 25:
            recommendations.append({
                'title': 'Weight monitoring',
                'description': 'Weigh yourself weekly at the same time. Track trends rather than daily fluctuations.',
                'priority': 'medium',
                'category': 'weight'
            })

        recommendations.append({
            'title': 'Know your numbers',
            'description': 'Keep track of key health metrics: blood pressure, cholesterol, blood sugar, weight.',
            'priority': 'medium',
            'category': 'general'
        })

        recommendations.append({
            'title': 'Symptom awareness',
            'description': 'Be aware of new or changing symptoms. Report concerning changes to your healthcare provider.',
            'priority': 'medium',
            'category': 'general'
        })

        return recommendations

    def _prioritize_recommendations(self, recommendations: dict, risk_assessments: dict) -> List[dict]:
        """Identify and prioritize top recommendations."""
        all_recs = []

        for category, recs in recommendations.items():
            for rec in recs:
                rec['source_category'] = category
                all_recs.append(rec)

        # Sort by priority
        priority_order = {'critical': 0, 'high': 1, 'medium': 2, 'low': 3}
        sorted_recs = sorted(all_recs, key=lambda x: priority_order.get(x.get('priority', 'low'), 4))

        # Return top 5 priority actions
        return sorted_recs[:5]

    def _generate_summary(self, recommendations: dict, patient_data: dict) -> str:
        """Generate a summary of recommendations."""
        total_recs = sum(len(recs) for recs in recommendations.values())
        high_priority = sum(
            1 for recs in recommendations.values()
            for rec in recs if rec.get('priority') in ['critical', 'high']
        )

        return (f"Generated {total_recs} personalized recommendations across "
                f"{len(recommendations)} categories. {high_priority} high-priority "
                f"actions identified. Focus on these areas for maximum health impact.")


# Singleton instance
lifestyle_engine = LifestyleRecommendationsEngine()
