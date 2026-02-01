"""
Lab Result Interpreter
Automatically analyzes and interprets laboratory test results
Provides clinical context and significance
"""

from datetime import datetime
from typing import List, Dict, Optional


class LabResultInterpreter:
    """
    Interprets laboratory test results with clinical context.
    Identifies abnormal values and provides explanations.
    """

    # Reference ranges (adult values, may vary by lab)
    REFERENCE_RANGES = {
        # Complete Blood Count (CBC)
        'wbc': {'name': 'White Blood Cell Count', 'unit': 'K/uL', 'min': 4.5, 'max': 11.0,
                'critical_low': 2.0, 'critical_high': 30.0},
        'rbc': {'name': 'Red Blood Cell Count', 'unit': 'M/uL',
                'male': {'min': 4.5, 'max': 5.5}, 'female': {'min': 4.0, 'max': 5.0}},
        'hemoglobin': {'name': 'Hemoglobin', 'unit': 'g/dL',
                       'male': {'min': 13.5, 'max': 17.5, 'critical_low': 7.0, 'critical_high': 20.0},
                       'female': {'min': 12.0, 'max': 16.0, 'critical_low': 7.0, 'critical_high': 20.0}},
        'hematocrit': {'name': 'Hematocrit', 'unit': '%',
                       'male': {'min': 38.8, 'max': 50.0}, 'female': {'min': 34.9, 'max': 44.5}},
        'platelets': {'name': 'Platelet Count', 'unit': 'K/uL', 'min': 150, 'max': 400,
                      'critical_low': 50, 'critical_high': 1000},
        'mcv': {'name': 'Mean Corpuscular Volume', 'unit': 'fL', 'min': 80, 'max': 100},
        'mch': {'name': 'Mean Corpuscular Hemoglobin', 'unit': 'pg', 'min': 27, 'max': 33},
        'mchc': {'name': 'Mean Corpuscular Hemoglobin Concentration', 'unit': 'g/dL', 'min': 32, 'max': 36},

        # Basic Metabolic Panel (BMP)
        'glucose': {'name': 'Glucose (Fasting)', 'unit': 'mg/dL', 'min': 70, 'max': 100,
                    'critical_low': 50, 'critical_high': 400},
        'bun': {'name': 'Blood Urea Nitrogen', 'unit': 'mg/dL', 'min': 7, 'max': 20},
        'creatinine': {'name': 'Creatinine', 'unit': 'mg/dL',
                       'male': {'min': 0.7, 'max': 1.3}, 'female': {'min': 0.6, 'max': 1.1}},
        'sodium': {'name': 'Sodium', 'unit': 'mEq/L', 'min': 136, 'max': 145,
                   'critical_low': 120, 'critical_high': 160},
        'potassium': {'name': 'Potassium', 'unit': 'mEq/L', 'min': 3.5, 'max': 5.0,
                      'critical_low': 2.5, 'critical_high': 6.5},
        'chloride': {'name': 'Chloride', 'unit': 'mEq/L', 'min': 98, 'max': 106},
        'co2': {'name': 'Carbon Dioxide', 'unit': 'mEq/L', 'min': 23, 'max': 29},
        'calcium': {'name': 'Calcium', 'unit': 'mg/dL', 'min': 8.5, 'max': 10.5,
                    'critical_low': 6.0, 'critical_high': 13.0},

        # Lipid Panel
        'cholesterol': {'name': 'Total Cholesterol', 'unit': 'mg/dL', 'min': 0, 'max': 200,
                        'desirable': 200, 'borderline': 239, 'high': 240},
        'ldl': {'name': 'LDL Cholesterol', 'unit': 'mg/dL', 'min': 0, 'max': 100,
                'optimal': 100, 'near_optimal': 129, 'borderline': 159, 'high': 189, 'very_high': 190},
        'hdl': {'name': 'HDL Cholesterol', 'unit': 'mg/dL', 'min': 40, 'max': 200,
                'low': 40, 'good': 60},
        'triglycerides': {'name': 'Triglycerides', 'unit': 'mg/dL', 'min': 0, 'max': 150,
                          'normal': 150, 'borderline': 199, 'high': 499, 'very_high': 500},

        # Liver Function Tests
        'alt': {'name': 'Alanine Aminotransferase (ALT)', 'unit': 'U/L', 'min': 7, 'max': 56},
        'ast': {'name': 'Aspartate Aminotransferase (AST)', 'unit': 'U/L', 'min': 10, 'max': 40},
        'alp': {'name': 'Alkaline Phosphatase', 'unit': 'U/L', 'min': 44, 'max': 147},
        'bilirubin': {'name': 'Total Bilirubin', 'unit': 'mg/dL', 'min': 0.1, 'max': 1.2},
        'albumin': {'name': 'Albumin', 'unit': 'g/dL', 'min': 3.5, 'max': 5.5},
        'total_protein': {'name': 'Total Protein', 'unit': 'g/dL', 'min': 6.0, 'max': 8.3},

        # Thyroid Panel
        'tsh': {'name': 'Thyroid Stimulating Hormone', 'unit': 'mIU/L', 'min': 0.4, 'max': 4.0},
        't4': {'name': 'Thyroxine (T4)', 'unit': 'mcg/dL', 'min': 4.5, 'max': 12.0},
        't3': {'name': 'Triiodothyronine (T3)', 'unit': 'ng/dL', 'min': 80, 'max': 200},
        'free_t4': {'name': 'Free T4', 'unit': 'ng/dL', 'min': 0.8, 'max': 1.8},

        # Diabetes Markers
        'hba1c': {'name': 'Hemoglobin A1c', 'unit': '%', 'min': 0, 'max': 5.7,
                  'normal': 5.7, 'prediabetes': 6.4, 'diabetes': 6.5},

        # Kidney Function
        'egfr': {'name': 'Estimated GFR', 'unit': 'mL/min/1.73m²', 'min': 90, 'max': 200,
                 'normal': 90, 'mild': 60, 'moderate': 30, 'severe': 15},

        # Urinalysis
        'urine_protein': {'name': 'Urine Protein', 'unit': 'mg/dL', 'min': 0, 'max': 14},
        'urine_glucose': {'name': 'Urine Glucose', 'unit': 'mg/dL', 'min': 0, 'max': 15},

        # Cardiac Markers
        'troponin': {'name': 'Troponin I', 'unit': 'ng/mL', 'min': 0, 'max': 0.04,
                     'critical_high': 0.4},
        'bnp': {'name': 'BNP', 'unit': 'pg/mL', 'min': 0, 'max': 100},
        'ck': {'name': 'Creatine Kinase', 'unit': 'U/L',
               'male': {'min': 39, 'max': 308}, 'female': {'min': 26, 'max': 192}},

        # Inflammatory Markers
        'crp': {'name': 'C-Reactive Protein', 'unit': 'mg/L', 'min': 0, 'max': 3.0},
        'esr': {'name': 'Erythrocyte Sedimentation Rate', 'unit': 'mm/hr',
                'male': {'min': 0, 'max': 15}, 'female': {'min': 0, 'max': 20}},

        # Iron Studies
        'iron': {'name': 'Serum Iron', 'unit': 'mcg/dL', 'min': 60, 'max': 170},
        'ferritin': {'name': 'Ferritin', 'unit': 'ng/mL',
                     'male': {'min': 20, 'max': 500}, 'female': {'min': 20, 'max': 200}},
        'tibc': {'name': 'Total Iron Binding Capacity', 'unit': 'mcg/dL', 'min': 250, 'max': 370},

        # Vitamins
        'vitamin_d': {'name': 'Vitamin D (25-OH)', 'unit': 'ng/mL', 'min': 30, 'max': 100,
                      'deficient': 20, 'insufficient': 30},
        'vitamin_b12': {'name': 'Vitamin B12', 'unit': 'pg/mL', 'min': 200, 'max': 900},
        'folate': {'name': 'Folate', 'unit': 'ng/mL', 'min': 2.7, 'max': 17.0},
    }

    def interpret(self, lab_results: Dict, patient_data: dict = None) -> dict:
        """
        Interpret laboratory results.

        Args:
            lab_results: Dictionary of test name to value
            patient_data: Patient demographics for gender-specific ranges

        Returns:
            Comprehensive interpretation with findings and recommendations
        """
        gender = 'unknown'
        if patient_data:
            gender = patient_data.get('gender', '').lower()

        interpretations = []
        abnormal_results = []
        critical_results = []
        normal_results = []

        for test_key, value in lab_results.items():
            if value is None:
                continue

            test_key_lower = test_key.lower().replace(' ', '_').replace('-', '_')

            # Try to find matching reference range
            ref_range = self._find_reference_range(test_key_lower)
            if not ref_range:
                continue

            try:
                numeric_value = float(value)
            except (ValueError, TypeError):
                continue

            interpretation = self._interpret_single_result(
                test_key_lower, numeric_value, ref_range, gender
            )

            interpretations.append(interpretation)

            if interpretation['status'] == 'critical':
                critical_results.append(interpretation)
            elif interpretation['status'] in ['high', 'low']:
                abnormal_results.append(interpretation)
            else:
                normal_results.append(interpretation)

        # Generate panel interpretations
        panel_insights = self._generate_panel_insights(interpretations, lab_results, gender)

        # Generate overall assessment
        overall_assessment = self._generate_overall_assessment(
            critical_results, abnormal_results, normal_results
        )

        return {
            'total_tests': len(interpretations),
            'critical_count': len(critical_results),
            'abnormal_count': len(abnormal_results),
            'normal_count': len(normal_results),
            'critical_results': critical_results,
            'abnormal_results': abnormal_results,
            'normal_results': normal_results,
            'panel_insights': panel_insights,
            'overall_assessment': overall_assessment,
            'details': {
                'algorithm': 'Clinical laboratory result interpreter',
                'interpretation_date': datetime.now().isoformat(),
                'disclaimer': 'Interpretations are for informational purposes. Clinical correlation required.'
            }
        }

    def _find_reference_range(self, test_key: str) -> dict:
        """Find reference range for a test."""
        # Direct match
        if test_key in self.REFERENCE_RANGES:
            return self.REFERENCE_RANGES[test_key]

        # Try common aliases
        aliases = {
            'hgb': 'hemoglobin',
            'hct': 'hematocrit',
            'plt': 'platelets',
            'wbc_count': 'wbc',
            'rbc_count': 'rbc',
            'fasting_glucose': 'glucose',
            'blood_glucose': 'glucose',
            'serum_creatinine': 'creatinine',
            'total_cholesterol': 'cholesterol',
            'a1c': 'hba1c',
            'hemoglobin_a1c': 'hba1c',
            'gfr': 'egfr',
            'sgpt': 'alt',
            'sgot': 'ast',
            'alk_phos': 'alp',
            'vit_d': 'vitamin_d',
            'vit_b12': 'vitamin_b12',
        }

        if test_key in aliases:
            return self.REFERENCE_RANGES.get(aliases[test_key])

        return None

    def _interpret_single_result(self, test_key: str, value: float,
                                  ref_range: dict, gender: str) -> dict:
        """Interpret a single test result."""
        test_name = ref_range.get('name', test_key)
        unit = ref_range.get('unit', '')

        # Get gender-specific or general ranges
        if gender in ['male', 'female'] and gender in ref_range:
            ranges = ref_range[gender]
        else:
            ranges = ref_range

        min_val = ranges.get('min', 0)
        max_val = ranges.get('max', float('inf'))
        critical_low = ranges.get('critical_low')
        critical_high = ranges.get('critical_high')

        # Determine status
        status = 'normal'
        interpretation = ''
        clinical_significance = ''

        if critical_low is not None and value < critical_low:
            status = 'critical'
            interpretation = f"Critically low ({value} {unit})"
            clinical_significance = self._get_critical_significance(test_key, 'low')
        elif critical_high is not None and value > critical_high:
            status = 'critical'
            interpretation = f"Critically high ({value} {unit})"
            clinical_significance = self._get_critical_significance(test_key, 'high')
        elif value < min_val:
            status = 'low'
            interpretation = f"Below normal range ({value} {unit}, normal: {min_val}-{max_val})"
            clinical_significance = self._get_low_significance(test_key)
        elif value > max_val:
            status = 'high'
            interpretation = f"Above normal range ({value} {unit}, normal: {min_val}-{max_val})"
            clinical_significance = self._get_high_significance(test_key)
        else:
            interpretation = f"Within normal range ({value} {unit})"

        return {
            'test': test_name,
            'test_key': test_key,
            'value': value,
            'unit': unit,
            'reference_range': f"{min_val}-{max_val}",
            'status': status,
            'interpretation': interpretation,
            'clinical_significance': clinical_significance
        }

    def _get_critical_significance(self, test_key: str, direction: str) -> str:
        """Get clinical significance for critical values."""
        critical_meanings = {
            'glucose': {
                'low': 'Severe hypoglycemia - risk of seizures, loss of consciousness. Immediate treatment required.',
                'high': 'Severe hyperglycemia - risk of diabetic ketoacidosis or hyperosmolar state. Immediate evaluation needed.'
            },
            'potassium': {
                'low': 'Severe hypokalemia - risk of cardiac arrhythmias, muscle weakness. IV replacement may be needed.',
                'high': 'Severe hyperkalemia - risk of cardiac arrest. Immediate intervention required.'
            },
            'sodium': {
                'low': 'Severe hyponatremia - risk of cerebral edema, seizures. Careful correction needed.',
                'high': 'Severe hypernatremia - risk of neurological damage. Gradual correction required.'
            },
            'hemoglobin': {
                'low': 'Severe anemia - may require blood transfusion.',
                'high': 'Marked polycythemia - risk of thrombosis.'
            },
            'platelets': {
                'low': 'Severe thrombocytopenia - significant bleeding risk.',
                'high': 'Marked thrombocytosis - risk of clotting or bleeding.'
            },
            'troponin': {
                'high': 'Elevated troponin suggests myocardial injury. Evaluate for acute coronary syndrome.'
            },
            'calcium': {
                'low': 'Severe hypocalcemia - risk of tetany, seizures, cardiac arrhythmias.',
                'high': 'Severe hypercalcemia - risk of cardiac arrhythmias, altered mental status.'
            },
            'wbc': {
                'low': 'Severe leukopenia - high infection risk. May need isolation precautions.',
                'high': 'Marked leukocytosis - evaluate for infection, leukemia, or other cause.'
            }
        }

        return critical_meanings.get(test_key, {}).get(direction, 'Critical value - immediate medical attention required.')

    def _get_low_significance(self, test_key: str) -> str:
        """Get clinical significance for low values."""
        low_meanings = {
            'hemoglobin': 'Anemia - may cause fatigue, weakness, shortness of breath. Evaluate cause.',
            'hematocrit': 'May indicate anemia, blood loss, or overhydration.',
            'platelets': 'Thrombocytopenia - increased bleeding risk. Evaluate cause.',
            'wbc': 'Leukopenia - may indicate bone marrow suppression, viral infection, or medication effect.',
            'glucose': 'Hypoglycemia - may cause shakiness, confusion, sweating. Check for causes.',
            'sodium': 'Hyponatremia - may indicate fluid overload, SIADH, or other causes.',
            'potassium': 'Hypokalemia - may cause muscle weakness, arrhythmias. Check medications.',
            'calcium': 'Hypocalcemia - may cause muscle cramps, tingling, cardiac effects.',
            'albumin': 'May indicate liver disease, malnutrition, or protein loss.',
            'iron': 'May indicate iron deficiency. Check for blood loss or dietary insufficiency.',
            'ferritin': 'Iron deficiency - may develop iron deficiency anemia if not addressed.',
            'vitamin_d': 'Vitamin D deficiency - may affect bone health, immune function.',
            'vitamin_b12': 'B12 deficiency - may cause anemia, neurological symptoms.',
            'tsh': 'May indicate hyperthyroidism (low TSH with high T4/T3).',
            't4': 'May indicate hypothyroidism or pituitary dysfunction.',
            'hdl': 'Low HDL increases cardiovascular disease risk.',
            'egfr': 'Reduced kidney function. May indicate chronic kidney disease.',
        }

        return low_meanings.get(test_key, 'Below normal - clinical correlation recommended.')

    def _get_high_significance(self, test_key: str) -> str:
        """Get clinical significance for high values."""
        high_meanings = {
            'glucose': 'Hyperglycemia - may indicate diabetes or impaired glucose tolerance.',
            'hba1c': 'Elevated A1c indicates poor blood sugar control over past 2-3 months.',
            'cholesterol': 'Hypercholesterolemia - increased cardiovascular disease risk.',
            'ldl': 'Elevated LDL ("bad cholesterol") - increased atherosclerosis risk.',
            'triglycerides': 'Hypertriglyceridemia - cardiovascular risk factor. Also check for pancreatitis risk if very high.',
            'alt': 'May indicate liver cell injury. Common causes: fatty liver, hepatitis, medications.',
            'ast': 'May indicate liver injury, but also found in heart and muscle.',
            'bilirubin': 'May indicate liver dysfunction, bile duct obstruction, or hemolysis.',
            'creatinine': 'Elevated creatinine indicates reduced kidney function.',
            'bun': 'May indicate kidney dysfunction, dehydration, or high protein intake.',
            'tsh': 'May indicate hypothyroidism (high TSH with low T4).',
            'wbc': 'Leukocytosis - may indicate infection, inflammation, or blood disorder.',
            'hemoglobin': 'Polycythemia - may be primary or secondary to hypoxia, dehydration.',
            'potassium': 'Hyperkalemia - may cause cardiac arrhythmias. Check kidney function, medications.',
            'sodium': 'Hypernatremia - usually indicates dehydration or free water loss.',
            'calcium': 'Hypercalcemia - evaluate for hyperparathyroidism, malignancy, other causes.',
            'crp': 'Elevated CRP indicates inflammation. May be acute or chronic.',
            'esr': 'Elevated ESR is a nonspecific marker of inflammation.',
            'bnp': 'Elevated BNP may indicate heart failure or cardiac stress.',
            'ferritin': 'May indicate iron overload, inflammation, or liver disease.',
            'uric_acid': 'Hyperuricemia - risk factor for gout and kidney stones.',
        }

        return high_meanings.get(test_key, 'Above normal - clinical correlation recommended.')

    def _generate_panel_insights(self, interpretations: List[dict], lab_results: dict, gender: str) -> List[str]:
        """Generate insights from patterns across multiple tests."""
        insights = []

        # Create a lookup for easy access
        results = {i['test_key']: i for i in interpretations}

        # Anemia pattern
        if 'hemoglobin' in results and results['hemoglobin']['status'] == 'low':
            mcv = results.get('mcv')
            if mcv:
                if mcv['status'] == 'low':
                    insights.append("Microcytic anemia pattern (low Hgb + low MCV) - consider iron deficiency, thalassemia.")
                elif mcv['status'] == 'high':
                    insights.append("Macrocytic anemia pattern (low Hgb + high MCV) - consider B12/folate deficiency.")

        # Kidney function
        if 'creatinine' in results and 'bun' in results:
            if results['creatinine']['status'] == 'high' and results['bun']['status'] == 'high':
                insights.append("Elevated BUN and creatinine suggest kidney dysfunction. Calculate eGFR for staging.")

        # Liver function pattern
        alt_high = results.get('alt', {}).get('status') == 'high'
        ast_high = results.get('ast', {}).get('status') == 'high'
        if alt_high or ast_high:
            if alt_high and ast_high:
                insights.append("Elevated liver enzymes (AST/ALT) - evaluate for hepatic causes.")
            elif ast_high and not alt_high:
                insights.append("Isolated AST elevation - consider cardiac or muscle origin.")

        # Lipid panel interpretation
        if 'cholesterol' in results or 'ldl' in results:
            chol = results.get('cholesterol', {})
            ldl = results.get('ldl', {})
            hdl = results.get('hdl', {})
            tg = results.get('triglycerides', {})

            if ldl.get('status') == 'high' and hdl.get('status') == 'low':
                insights.append("Atherogenic lipid profile (high LDL, low HDL) - increased cardiovascular risk.")

        # Diabetes markers
        if 'glucose' in results and 'hba1c' in results:
            if results['glucose']['status'] == 'high' and results['hba1c']['status'] == 'high':
                insights.append("Elevated glucose and HbA1c consistent with diabetes mellitus.")
            elif results['glucose']['status'] == 'high' and results['hba1c']['status'] == 'normal':
                insights.append("Elevated glucose with normal A1c - may indicate stress hyperglycemia or new-onset diabetes.")

        # Thyroid pattern
        if 'tsh' in results:
            tsh_status = results['tsh']['status']
            t4_result = results.get('t4') or results.get('free_t4')
            if tsh_status == 'high' and t4_result and t4_result['status'] == 'low':
                insights.append("Pattern consistent with primary hypothyroidism (high TSH, low T4).")
            elif tsh_status == 'low' and t4_result and t4_result['status'] == 'high':
                insights.append("Pattern consistent with hyperthyroidism (low TSH, high T4).")

        # Electrolyte imbalances
        na = results.get('sodium', {})
        k = results.get('potassium', {})
        if na.get('status') in ['high', 'low'] or k.get('status') in ['high', 'low']:
            insights.append("Electrolyte imbalance detected - evaluate fluid status and medications.")

        return insights

    def _generate_overall_assessment(self, critical: list, abnormal: list, normal: list) -> str:
        """Generate overall assessment summary."""
        if critical:
            critical_tests = ', '.join([r['test'] for r in critical])
            return f"CRITICAL VALUES PRESENT: {critical_tests}. Immediate medical attention required. Other abnormalities also noted."

        if len(abnormal) >= 3:
            return f"Multiple abnormal results ({len(abnormal)} tests). Comprehensive clinical evaluation recommended."

        if abnormal:
            abnormal_tests = ', '.join([r['test'] for r in abnormal[:3]])
            return f"Abnormal results noted: {abnormal_tests}. Clinical correlation advised."

        if normal:
            return "All tested parameters within normal limits. Routine monitoring as appropriate."

        return "Insufficient data for comprehensive assessment."


# Singleton instance
lab_interpreter = LabResultInterpreter()
