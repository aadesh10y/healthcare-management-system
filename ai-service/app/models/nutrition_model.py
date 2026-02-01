"""
BMI & Nutrition Assessment Model
Comprehensive body composition and nutritional status analysis
"""

from datetime import datetime, date
from typing import Dict, Optional


class NutritionAssessmentModel:
    """
    Provides comprehensive BMI analysis and nutritional assessment.
    Includes body composition estimates and personalized recommendations.
    """

    # BMI Categories (WHO Classification)
    BMI_CATEGORIES = {
        'severely_underweight': {'min': 0, 'max': 16.0, 'label': 'Severely Underweight', 'risk': 'high'},
        'underweight': {'min': 16.0, 'max': 18.5, 'label': 'Underweight', 'risk': 'moderate'},
        'normal': {'min': 18.5, 'max': 25.0, 'label': 'Normal Weight', 'risk': 'low'},
        'overweight': {'min': 25.0, 'max': 30.0, 'label': 'Overweight', 'risk': 'moderate'},
        'obese_class_1': {'min': 30.0, 'max': 35.0, 'label': 'Obese (Class I)', 'risk': 'high'},
        'obese_class_2': {'min': 35.0, 'max': 40.0, 'label': 'Obese (Class II)', 'risk': 'very_high'},
        'obese_class_3': {'min': 40.0, 'max': 100.0, 'label': 'Obese (Class III)', 'risk': 'extremely_high'}
    }

    # Waist circumference risk thresholds (cm)
    WAIST_THRESHOLDS = {
        'male': {'increased': 94, 'high': 102},
        'female': {'increased': 80, 'high': 88}
    }

    def assess(self, patient_data: dict, measurements: dict) -> dict:
        """
        Perform comprehensive nutrition assessment.

        Args:
            patient_data: Patient demographics
            measurements: Body measurements (weight, height, waist, etc.)

        Returns:
            Comprehensive nutrition assessment
        """
        # Extract data
        age = self._calculate_age(patient_data.get('dateOfBirth')) or patient_data.get('age', 0)
        gender = patient_data.get('gender', '').lower()
        medical_history = patient_data.get('medicalHistory', '')
        if isinstance(medical_history, list):
            medical_history = ' '.join(medical_history)
        medical_history = medical_history.lower()

        weight = measurements.get('weight', 0)  # kg
        height = measurements.get('height', 0)  # cm
        waist = measurements.get('waistCircumference', 0)  # cm
        hip = measurements.get('hipCircumference', 0)  # cm

        # Calculate BMI
        bmi_result = self._calculate_bmi(weight, height)

        # Calculate ideal weight range
        ideal_weight = self._calculate_ideal_weight_range(height, gender)

        # Calculate body composition estimates
        body_composition = self._estimate_body_composition(
            weight, height, age, gender, waist
        )

        # Assess waist circumference risk
        waist_risk = self._assess_waist_circumference(waist, gender)

        # Calculate waist-to-hip ratio if available
        whr_result = self._calculate_waist_hip_ratio(waist, hip, gender)

        # Calculate BMR and caloric needs
        energy_needs = self._calculate_energy_needs(
            weight, height, age, gender, measurements.get('activityLevel', 'sedentary')
        )

        # Calculate macronutrient recommendations
        macros = self._calculate_macronutrient_needs(
            energy_needs['maintenance_calories'],
            bmi_result['category_key'],
            medical_history
        )

        # Generate nutritional recommendations
        recommendations = self._generate_recommendations(
            bmi_result, waist_risk, body_composition, medical_history
        )

        # Calculate health risks
        health_risks = self._assess_health_risks(
            bmi_result, waist_risk, whr_result, medical_history, age
        )

        return {
            'bmi': bmi_result,
            'ideal_weight_range': ideal_weight,
            'body_composition': body_composition,
            'waist_assessment': waist_risk,
            'waist_hip_ratio': whr_result,
            'energy_needs': energy_needs,
            'macronutrient_recommendations': macros,
            'health_risks': health_risks,
            'recommendations': recommendations,
            'details': {
                'algorithm': 'Comprehensive nutrition and body composition analysis',
                'assessment_date': datetime.now().isoformat()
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

    def _calculate_bmi(self, weight: float, height: float) -> dict:
        """Calculate BMI and categorize."""
        if height <= 0 or weight <= 0:
            return {
                'value': None,
                'category': 'Unknown',
                'category_key': 'unknown',
                'health_risk': 'unknown'
            }

        height_m = height / 100
        bmi = weight / (height_m ** 2)
        bmi = round(bmi, 1)

        # Determine category
        category_key = 'unknown'
        category = 'Unknown'
        risk = 'unknown'

        for key, info in self.BMI_CATEGORIES.items():
            if info['min'] <= bmi < info['max']:
                category_key = key
                category = info['label']
                risk = info['risk']
                break

        # Calculate distance from healthy range
        distance_from_normal = 0
        if bmi < 18.5:
            distance_from_normal = 18.5 - bmi
        elif bmi > 25:
            distance_from_normal = bmi - 25

        return {
            'value': bmi,
            'category': category,
            'category_key': category_key,
            'health_risk': risk,
            'distance_from_healthy': round(distance_from_normal, 1),
            'healthy_range': '18.5 - 24.9'
        }

    def _calculate_ideal_weight_range(self, height: float, gender: str) -> dict:
        """Calculate ideal weight range using multiple formulas."""
        if height <= 0:
            return {'min': 0, 'max': 0, 'method': 'unknown'}

        height_m = height / 100
        height_inches = height / 2.54

        # BMI-based ideal weight (BMI 18.5-24.9)
        bmi_min = 18.5 * (height_m ** 2)
        bmi_max = 24.9 * (height_m ** 2)

        # Devine formula (commonly used in medicine)
        if gender == 'male':
            devine = 50 + 2.3 * (height_inches - 60)
        else:
            devine = 45.5 + 2.3 * (height_inches - 60)

        # Average of methods
        ideal_min = round(bmi_min, 1)
        ideal_max = round(bmi_max, 1)
        ideal_mid = round(devine, 1) if devine > 0 else round((bmi_min + bmi_max) / 2, 1)

        return {
            'min': ideal_min,
            'max': ideal_max,
            'target': ideal_mid,
            'unit': 'kg',
            'methods_used': ['BMI-based', 'Devine formula']
        }

    def _estimate_body_composition(self, weight: float, height: float,
                                    age: int, gender: str, waist: float) -> dict:
        """Estimate body fat percentage and lean mass."""
        if height <= 0 or weight <= 0 or age <= 0:
            return {'status': 'insufficient_data'}

        height_m = height / 100
        bmi = weight / (height_m ** 2)

        # Body fat percentage estimation using BMI method (Deurenberg equation)
        # BF% = (1.20 × BMI) + (0.23 × Age) - (10.8 × Sex) - 5.4
        # Sex: Male = 1, Female = 0
        sex_factor = 1 if gender == 'male' else 0
        body_fat_pct = (1.20 * bmi) + (0.23 * age) - (10.8 * sex_factor) - 5.4
        body_fat_pct = max(5, min(60, body_fat_pct))  # Constrain to realistic range

        # If waist circumference available, use Navy method for more accuracy
        if waist > 0 and gender in ['male', 'female']:
            height_cm = height
            if gender == 'male':
                # Navy formula for men (simplified, normally needs neck measurement)
                body_fat_navy = 495 / (1.0324 - 0.19077 * (waist / height_cm) + 0.15456 * (height_cm / 100)) - 450
                body_fat_pct = (body_fat_pct + body_fat_navy) / 2 if body_fat_navy > 5 else body_fat_pct

        body_fat_pct = round(body_fat_pct, 1)

        # Calculate fat mass and lean mass
        fat_mass = round(weight * (body_fat_pct / 100), 1)
        lean_mass = round(weight - fat_mass, 1)

        # Determine body fat category
        bf_category = self._categorize_body_fat(body_fat_pct, gender, age)

        return {
            'body_fat_percentage': body_fat_pct,
            'body_fat_category': bf_category,
            'fat_mass_kg': fat_mass,
            'lean_mass_kg': lean_mass,
            'lean_mass_percentage': round(100 - body_fat_pct, 1),
            'estimation_method': 'BMI-based (Deurenberg equation)',
            'accuracy_note': 'Estimation only. DEXA or BIA provides more accurate measurements.'
        }

    def _categorize_body_fat(self, bf_pct: float, gender: str, age: int) -> str:
        """Categorize body fat percentage."""
        if gender == 'male':
            if bf_pct < 6:
                return 'Essential fat only'
            elif bf_pct < 14:
                return 'Athletic'
            elif bf_pct < 18:
                return 'Fitness'
            elif bf_pct < 25:
                return 'Average'
            else:
                return 'Above average'
        else:  # female
            if bf_pct < 14:
                return 'Essential fat only'
            elif bf_pct < 21:
                return 'Athletic'
            elif bf_pct < 25:
                return 'Fitness'
            elif bf_pct < 32:
                return 'Average'
            else:
                return 'Above average'

    def _assess_waist_circumference(self, waist: float, gender: str) -> dict:
        """Assess waist circumference risk."""
        if waist <= 0:
            return {'status': 'not_measured'}

        thresholds = self.WAIST_THRESHOLDS.get(gender, self.WAIST_THRESHOLDS['male'])

        if waist >= thresholds['high']:
            risk = 'high'
            interpretation = 'Substantially increased risk of metabolic complications'
        elif waist >= thresholds['increased']:
            risk = 'increased'
            interpretation = 'Increased risk of metabolic complications'
        else:
            risk = 'normal'
            interpretation = 'Normal - lower risk of metabolic complications'

        return {
            'value': waist,
            'unit': 'cm',
            'risk_level': risk,
            'interpretation': interpretation,
            'thresholds': thresholds
        }

    def _calculate_waist_hip_ratio(self, waist: float, hip: float, gender: str) -> dict:
        """Calculate waist-to-hip ratio and assess risk."""
        if waist <= 0 or hip <= 0:
            return {'status': 'not_measured'}

        whr = round(waist / hip, 2)

        # Risk thresholds
        if gender == 'male':
            high_risk_threshold = 0.90
        else:
            high_risk_threshold = 0.85

        if whr >= high_risk_threshold:
            risk = 'high'
            body_shape = 'Apple-shaped (android)'
            interpretation = 'Increased cardiovascular and metabolic disease risk'
        else:
            risk = 'normal'
            body_shape = 'Pear-shaped (gynoid)' if gender == 'female' else 'Normal distribution'
            interpretation = 'Lower metabolic disease risk'

        return {
            'value': whr,
            'risk_level': risk,
            'body_shape': body_shape,
            'interpretation': interpretation,
            'high_risk_threshold': high_risk_threshold
        }

    def _calculate_energy_needs(self, weight: float, height: float, age: int,
                                 gender: str, activity_level: str) -> dict:
        """Calculate basal metabolic rate and daily caloric needs."""
        if weight <= 0 or height <= 0 or age <= 0:
            return {'status': 'insufficient_data'}

        # Mifflin-St Jeor Equation (most accurate for general population)
        if gender == 'male':
            bmr = (10 * weight) + (6.25 * height) - (5 * age) + 5
        else:
            bmr = (10 * weight) + (6.25 * height) - (5 * age) - 161

        bmr = round(bmr)

        # Activity multipliers
        activity_multipliers = {
            'sedentary': 1.2,       # Little or no exercise
            'light': 1.375,         # Light exercise 1-3 days/week
            'moderate': 1.55,       # Moderate exercise 3-5 days/week
            'active': 1.725,        # Hard exercise 6-7 days/week
            'very_active': 1.9      # Very hard exercise, physical job
        }

        multiplier = activity_multipliers.get(activity_level, 1.2)
        tdee = round(bmr * multiplier)

        return {
            'bmr': bmr,
            'bmr_description': 'Calories burned at complete rest',
            'activity_level': activity_level,
            'activity_multiplier': multiplier,
            'maintenance_calories': tdee,
            'weight_loss_calories': round(tdee - 500),  # 0.5 kg/week loss
            'weight_gain_calories': round(tdee + 500),   # 0.5 kg/week gain
            'formula_used': 'Mifflin-St Jeor Equation'
        }

    def _calculate_macronutrient_needs(self, calories: int, bmi_category: str,
                                        medical_history: str) -> dict:
        """Calculate recommended macronutrient distribution."""
        if calories <= 0:
            return {'status': 'insufficient_data'}

        # Default balanced distribution
        protein_pct = 20
        carb_pct = 50
        fat_pct = 30

        # Adjust for weight loss goals
        if bmi_category in ['obese_class_1', 'obese_class_2', 'obese_class_3', 'overweight']:
            protein_pct = 25
            carb_pct = 45
            fat_pct = 30

        # Adjust for diabetes
        if 'diabetes' in medical_history:
            carb_pct = 40
            protein_pct = 25
            fat_pct = 35

        # Adjust for kidney disease
        if 'kidney' in medical_history or 'renal' in medical_history:
            protein_pct = 15  # Lower protein for kidney protection
            carb_pct = 55
            fat_pct = 30

        # Calculate grams
        protein_g = round((calories * protein_pct / 100) / 4)  # 4 cal/g
        carb_g = round((calories * carb_pct / 100) / 4)        # 4 cal/g
        fat_g = round((calories * fat_pct / 100) / 9)          # 9 cal/g

        return {
            'protein': {
                'percentage': protein_pct,
                'grams': protein_g,
                'calories': protein_g * 4
            },
            'carbohydrates': {
                'percentage': carb_pct,
                'grams': carb_g,
                'calories': carb_g * 4
            },
            'fat': {
                'percentage': fat_pct,
                'grams': fat_g,
                'calories': fat_g * 9
            },
            'fiber': {
                'grams': 25 if 'female' in medical_history.lower() else 38,
                'note': 'Recommended daily fiber intake'
            },
            'water': {
                'liters': round(calories / 1000, 1),
                'note': 'Approximately 1 liter per 1000 calories'
            }
        }

    def _assess_health_risks(self, bmi_result: dict, waist_risk: dict,
                              whr_result: dict, medical_history: str, age: int) -> dict:
        """Assess weight-related health risks."""
        risks = []
        risk_level = 'low'

        bmi = bmi_result.get('value', 0)
        bmi_cat = bmi_result.get('category_key', '')

        # BMI-based risks
        if bmi_cat in ['obese_class_2', 'obese_class_3']:
            risks.append({
                'condition': 'Type 2 Diabetes',
                'risk': 'significantly_increased',
                'description': 'Obesity significantly increases insulin resistance and diabetes risk'
            })
            risks.append({
                'condition': 'Cardiovascular Disease',
                'risk': 'significantly_increased',
                'description': 'Higher risk of heart disease, stroke, and hypertension'
            })
            risks.append({
                'condition': 'Sleep Apnea',
                'risk': 'significantly_increased',
                'description': 'Obesity is a major risk factor for obstructive sleep apnea'
            })
            risk_level = 'very_high'

        elif bmi_cat == 'obese_class_1':
            risks.append({
                'condition': 'Type 2 Diabetes',
                'risk': 'moderately_increased',
                'description': 'Obesity increases diabetes risk'
            })
            risks.append({
                'condition': 'Cardiovascular Disease',
                'risk': 'moderately_increased',
                'description': 'Increased risk of heart disease'
            })
            risk_level = 'high'

        elif bmi_cat == 'overweight':
            risks.append({
                'condition': 'Type 2 Diabetes',
                'risk': 'slightly_increased',
                'description': 'Overweight status increases diabetes risk'
            })
            risk_level = 'moderate'

        elif bmi_cat in ['underweight', 'severely_underweight']:
            risks.append({
                'condition': 'Nutritional Deficiency',
                'risk': 'increased',
                'description': 'Low weight may indicate inadequate nutrition'
            })
            risks.append({
                'condition': 'Osteoporosis',
                'risk': 'increased',
                'description': 'Low body weight increases fracture risk'
            })
            risks.append({
                'condition': 'Immune Dysfunction',
                'risk': 'increased',
                'description': 'Undernutrition can impair immune function'
            })
            risk_level = 'moderate' if bmi_cat == 'underweight' else 'high'

        # Waist circumference risk
        if waist_risk.get('risk_level') == 'high':
            risks.append({
                'condition': 'Metabolic Syndrome',
                'risk': 'high',
                'description': 'Central obesity strongly associated with metabolic syndrome'
            })
            if risk_level != 'very_high':
                risk_level = 'high'

        # Age-related considerations
        if age >= 65 and bmi and bmi < 23:
            risks.append({
                'condition': 'Sarcopenia',
                'risk': 'increased',
                'description': 'Older adults with lower BMI may have muscle mass loss'
            })

        return {
            'overall_risk_level': risk_level,
            'specific_risks': risks,
            'modifiable': True,
            'note': 'These risks can be reduced through lifestyle modifications'
        }

    def _generate_recommendations(self, bmi_result: dict, waist_risk: dict,
                                   body_composition: dict, medical_history: str) -> list:
        """Generate personalized nutrition recommendations."""
        recommendations = []
        bmi_cat = bmi_result.get('category_key', '')

        if bmi_cat in ['obese_class_1', 'obese_class_2', 'obese_class_3']:
            recommendations.append({
                'category': 'Weight Management',
                'priority': 'high',
                'recommendation': 'Work with healthcare provider on comprehensive weight loss plan',
                'details': 'Target 5-10% initial weight loss. Consider referral to dietitian.'
            })
            recommendations.append({
                'category': 'Calorie Reduction',
                'priority': 'high',
                'recommendation': 'Create moderate calorie deficit of 500-750 calories/day',
                'details': 'Aim for 1-1.5 lb (0.5-0.7 kg) weight loss per week'
            })

        elif bmi_cat == 'overweight':
            recommendations.append({
                'category': 'Weight Management',
                'priority': 'medium',
                'recommendation': 'Focus on preventing further weight gain and gradual reduction',
                'details': 'Small changes can prevent progression to obesity'
            })

        elif bmi_cat in ['underweight', 'severely_underweight']:
            recommendations.append({
                'category': 'Weight Gain',
                'priority': 'high',
                'recommendation': 'Increase caloric intake with nutrient-dense foods',
                'details': 'Focus on protein-rich foods and healthy calorie sources'
            })
            recommendations.append({
                'category': 'Medical Evaluation',
                'priority': 'high',
                'recommendation': 'Evaluate for underlying causes of low weight',
                'details': 'Rule out malabsorption, thyroid issues, or other conditions'
            })

        # Waist circumference recommendations
        if waist_risk.get('risk_level') in ['increased', 'high']:
            recommendations.append({
                'category': 'Visceral Fat Reduction',
                'priority': 'high',
                'recommendation': 'Focus on reducing abdominal fat',
                'details': 'Combine aerobic exercise with resistance training. Limit refined carbs and sugars.'
            })

        # General recommendations
        recommendations.append({
            'category': 'Balanced Nutrition',
            'priority': 'medium',
            'recommendation': 'Follow a balanced, whole-food diet',
            'details': 'Emphasize vegetables, fruits, lean proteins, whole grains, and healthy fats'
        })

        recommendations.append({
            'category': 'Hydration',
            'priority': 'medium',
            'recommendation': 'Maintain adequate hydration',
            'details': 'Aim for 8-10 glasses of water daily'
        })

        recommendations.append({
            'category': 'Physical Activity',
            'priority': 'high',
            'recommendation': 'Include regular physical activity',
            'details': '150 minutes moderate or 75 minutes vigorous exercise weekly, plus strength training'
        })

        return recommendations


# Singleton instance
nutrition_model = NutritionAssessmentModel()
