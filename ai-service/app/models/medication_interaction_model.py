"""
Medication Interaction Checker
Analyzes potential drug-drug interactions and contraindications
Based on clinical pharmacology principles
"""

from datetime import datetime
from typing import List, Dict


class MedicationInteractionChecker:
    """
    Checks for drug-drug interactions, contraindications, and alerts.
    Uses a comprehensive interaction database with severity classifications.
    """

    # Interaction severity levels
    SEVERITY_LEVELS = {
        'contraindicated': {'level': 5, 'description': 'Do not use together - serious risk'},
        'major': {'level': 4, 'description': 'Significant clinical risk - avoid or monitor closely'},
        'moderate': {'level': 3, 'description': 'May require dose adjustment or monitoring'},
        'minor': {'level': 2, 'description': 'Limited clinical significance'},
        'unknown': {'level': 1, 'description': 'Interaction possible but not well documented'}
    }

    # Drug interaction database (simplified for demonstration)
    # In production, this would connect to a comprehensive drug database like DrugBank, RxNorm
    INTERACTION_DATABASE = {
        # Anticoagulants
        'warfarin': {
            'aspirin': {'severity': 'major', 'effect': 'Increased bleeding risk', 'recommendation': 'Monitor INR closely, consider alternative'},
            'ibuprofen': {'severity': 'major', 'effect': 'Increased bleeding risk and GI bleeding', 'recommendation': 'Avoid combination if possible'},
            'naproxen': {'severity': 'major', 'effect': 'Increased bleeding risk', 'recommendation': 'Use acetaminophen instead'},
            'vitamin k': {'severity': 'moderate', 'effect': 'Decreased anticoagulant effect', 'recommendation': 'Maintain consistent vitamin K intake'},
            'fluconazole': {'severity': 'major', 'effect': 'Increased warfarin effect', 'recommendation': 'Reduce warfarin dose, monitor INR'},
            'metronidazole': {'severity': 'major', 'effect': 'Increased warfarin effect', 'recommendation': 'Monitor INR, may need dose reduction'},
            'amiodarone': {'severity': 'major', 'effect': 'Significantly increased warfarin effect', 'recommendation': 'Reduce warfarin dose by 30-50%'},
        },
        # ACE Inhibitors
        'lisinopril': {
            'potassium': {'severity': 'moderate', 'effect': 'Risk of hyperkalemia', 'recommendation': 'Monitor potassium levels'},
            'spironolactone': {'severity': 'moderate', 'effect': 'Risk of hyperkalemia', 'recommendation': 'Monitor potassium closely'},
            'ibuprofen': {'severity': 'moderate', 'effect': 'Reduced antihypertensive effect, increased renal risk', 'recommendation': 'Monitor blood pressure and kidney function'},
            'lithium': {'severity': 'major', 'effect': 'Increased lithium toxicity risk', 'recommendation': 'Monitor lithium levels closely'},
        },
        'enalapril': {
            'potassium': {'severity': 'moderate', 'effect': 'Risk of hyperkalemia', 'recommendation': 'Monitor potassium levels'},
            'spironolactone': {'severity': 'moderate', 'effect': 'Risk of hyperkalemia', 'recommendation': 'Monitor potassium closely'},
        },
        # Statins
        'simvastatin': {
            'amiodarone': {'severity': 'major', 'effect': 'Increased risk of myopathy/rhabdomyolysis', 'recommendation': 'Do not exceed simvastatin 20mg'},
            'amlodipine': {'severity': 'moderate', 'effect': 'Increased simvastatin levels', 'recommendation': 'Do not exceed simvastatin 20mg'},
            'grapefruit': {'severity': 'major', 'effect': 'Increased statin levels and toxicity', 'recommendation': 'Avoid grapefruit juice'},
            'clarithromycin': {'severity': 'contraindicated', 'effect': 'Severe risk of rhabdomyolysis', 'recommendation': 'Use azithromycin instead'},
            'erythromycin': {'severity': 'major', 'effect': 'Increased risk of myopathy', 'recommendation': 'Consider alternative antibiotic'},
        },
        'atorvastatin': {
            'clarithromycin': {'severity': 'major', 'effect': 'Increased statin levels', 'recommendation': 'Use azithromycin or reduce atorvastatin dose'},
            'grapefruit': {'severity': 'moderate', 'effect': 'Increased atorvastatin levels', 'recommendation': 'Limit grapefruit consumption'},
        },
        # Beta Blockers
        'metoprolol': {
            'verapamil': {'severity': 'major', 'effect': 'Risk of severe bradycardia and heart block', 'recommendation': 'Monitor heart rate closely'},
            'diltiazem': {'severity': 'major', 'effect': 'Risk of bradycardia and hypotension', 'recommendation': 'Use with caution, monitor closely'},
            'clonidine': {'severity': 'moderate', 'effect': 'Rebound hypertension if clonidine stopped', 'recommendation': 'Taper clonidine slowly'},
        },
        # Diabetes medications
        'metformin': {
            'contrast dye': {'severity': 'major', 'effect': 'Risk of lactic acidosis', 'recommendation': 'Hold metformin before/after contrast procedures'},
            'alcohol': {'severity': 'moderate', 'effect': 'Increased risk of lactic acidosis', 'recommendation': 'Limit alcohol consumption'},
        },
        'insulin': {
            'beta blockers': {'severity': 'moderate', 'effect': 'May mask hypoglycemia symptoms', 'recommendation': 'Monitor blood glucose more frequently'},
            'alcohol': {'severity': 'moderate', 'effect': 'Risk of hypoglycemia', 'recommendation': 'Consume alcohol with food'},
        },
        # Antidepressants - SSRIs
        'sertraline': {
            'tramadol': {'severity': 'major', 'effect': 'Risk of serotonin syndrome', 'recommendation': 'Avoid combination or monitor closely'},
            'maoi': {'severity': 'contraindicated', 'effect': 'Severe serotonin syndrome risk', 'recommendation': '14-day washout required'},
            'warfarin': {'severity': 'moderate', 'effect': 'Increased bleeding risk', 'recommendation': 'Monitor for bleeding'},
            'triptans': {'severity': 'moderate', 'effect': 'Risk of serotonin syndrome', 'recommendation': 'Monitor for serotonin syndrome symptoms'},
        },
        'fluoxetine': {
            'maoi': {'severity': 'contraindicated', 'effect': 'Severe serotonin syndrome risk', 'recommendation': '5-week washout required for fluoxetine'},
            'tramadol': {'severity': 'major', 'effect': 'Risk of serotonin syndrome and seizures', 'recommendation': 'Avoid combination'},
            'tamoxifen': {'severity': 'major', 'effect': 'Reduced tamoxifen effectiveness', 'recommendation': 'Use alternative antidepressant'},
        },
        # Antibiotics
        'ciprofloxacin': {
            'antacids': {'severity': 'moderate', 'effect': 'Reduced antibiotic absorption', 'recommendation': 'Take 2 hours before or 6 hours after antacids'},
            'theophylline': {'severity': 'major', 'effect': 'Increased theophylline toxicity', 'recommendation': 'Monitor theophylline levels'},
            'warfarin': {'severity': 'moderate', 'effect': 'Increased warfarin effect', 'recommendation': 'Monitor INR'},
            'tizanidine': {'severity': 'contraindicated', 'effect': 'Severe hypotension and sedation', 'recommendation': 'Do not use together'},
        },
        # Pain medications
        'tramadol': {
            'ssri': {'severity': 'major', 'effect': 'Risk of serotonin syndrome and seizures', 'recommendation': 'Avoid or use with extreme caution'},
            'maoi': {'severity': 'contraindicated', 'effect': 'Severe serotonin syndrome risk', 'recommendation': 'Do not use together'},
            'carbamazepine': {'severity': 'moderate', 'effect': 'Reduced tramadol effectiveness', 'recommendation': 'May need dose adjustment'},
        },
        'oxycodone': {
            'benzodiazepines': {'severity': 'major', 'effect': 'Risk of severe respiratory depression', 'recommendation': 'Avoid combination, FDA black box warning'},
            'alcohol': {'severity': 'major', 'effect': 'Risk of respiratory depression and death', 'recommendation': 'Avoid alcohol completely'},
        },
        # Benzodiazepines
        'alprazolam': {
            'opioids': {'severity': 'major', 'effect': 'Risk of severe respiratory depression', 'recommendation': 'FDA black box warning - avoid combination'},
            'ketoconazole': {'severity': 'major', 'effect': 'Significantly increased alprazolam levels', 'recommendation': 'Avoid combination'},
            'alcohol': {'severity': 'major', 'effect': 'Enhanced CNS depression', 'recommendation': 'Avoid alcohol'},
        },
        # Proton Pump Inhibitors
        'omeprazole': {
            'clopidogrel': {'severity': 'major', 'effect': 'Reduced antiplatelet effect', 'recommendation': 'Use pantoprazole instead'},
            'methotrexate': {'severity': 'moderate', 'effect': 'Increased methotrexate levels', 'recommendation': 'Monitor for methotrexate toxicity'},
        },
        # Thyroid medications
        'levothyroxine': {
            'calcium': {'severity': 'moderate', 'effect': 'Reduced thyroid hormone absorption', 'recommendation': 'Take 4 hours apart'},
            'iron': {'severity': 'moderate', 'effect': 'Reduced thyroid hormone absorption', 'recommendation': 'Take 4 hours apart'},
            'antacids': {'severity': 'moderate', 'effect': 'Reduced absorption', 'recommendation': 'Take 4 hours apart'},
        },
    }

    # Condition contraindications
    CONDITION_CONTRAINDICATIONS = {
        'nsaids': ['kidney disease', 'heart failure', 'gi bleeding', 'peptic ulcer'],
        'metformin': ['kidney disease', 'liver disease', 'heart failure'],
        'beta blockers': ['asthma', 'copd', 'severe bradycardia'],
        'ace inhibitors': ['pregnancy', 'angioedema', 'bilateral renal artery stenosis'],
        'statins': ['liver disease', 'pregnancy', 'breastfeeding'],
        'warfarin': ['bleeding disorder', 'pregnancy', 'severe hypertension'],
        'opioids': ['respiratory depression', 'severe asthma', 'paralytic ileus'],
        'benzodiazepines': ['sleep apnea', 'myasthenia gravis', 'severe respiratory disease'],
    }

    def check_interactions(self, medications: List[str], patient_data: dict = None) -> dict:
        """
        Check for drug-drug interactions and contraindications.

        Args:
            medications: List of medication names
            patient_data: Patient information including medical history, allergies

        Returns:
            Interaction analysis with alerts and recommendations
        """
        interactions = []
        contraindications = []
        alerts = []

        # Normalize medication names
        normalized_meds = [self._normalize_medication_name(med) for med in medications]

        # Check drug-drug interactions
        for i, med1 in enumerate(normalized_meds):
            for med2 in normalized_meds[i+1:]:
                interaction = self._check_pair_interaction(med1, med2)
                if interaction:
                    interactions.append(interaction)

        # Check condition contraindications if patient data provided
        if patient_data:
            medical_history = patient_data.get('medicalHistory', '')
            if isinstance(medical_history, list):
                medical_history = ' '.join(medical_history)
            medical_history = medical_history.lower()

            allergies = patient_data.get('allergies', [])
            if isinstance(allergies, str):
                allergies = [allergies]
            allergies_str = ' '.join(allergies).lower() if allergies else ''

            for med in normalized_meds:
                # Check condition contraindications
                condition_issues = self._check_condition_contraindications(med, medical_history)
                contraindications.extend(condition_issues)

                # Check allergies
                allergy_alert = self._check_allergies(med, allergies_str)
                if allergy_alert:
                    alerts.append(allergy_alert)

        # Generate summary
        summary = self._generate_summary(interactions, contraindications, alerts)

        # Calculate overall risk level
        risk_level = self._calculate_risk_level(interactions, contraindications, alerts)

        return {
            'medications_analyzed': medications,
            'interaction_count': len(interactions),
            'interactions': interactions,
            'contraindications': contraindications,
            'alerts': alerts,
            'risk_level': risk_level,
            'summary': summary,
            'details': {
                'algorithm': 'Rule-based drug interaction checker',
                'database_version': '1.0',
                'analysis_date': datetime.now().isoformat(),
                'disclaimer': 'This tool is for informational purposes. Always consult a pharmacist or physician.'
            }
        }

    def _normalize_medication_name(self, medication: str) -> str:
        """Normalize medication name for lookup."""
        # Convert to lowercase and remove common suffixes
        med = medication.lower().strip()

        # Remove common dosage patterns
        import re
        med = re.sub(r'\d+\s*(mg|mcg|ml|g|iu)\s*', '', med)
        med = re.sub(r'\s*(tablet|capsule|solution|injection|cream|ointment)\s*', '', med)

        # Map brand names to generic (simplified)
        brand_to_generic = {
            'tylenol': 'acetaminophen',
            'advil': 'ibuprofen',
            'motrin': 'ibuprofen',
            'aleve': 'naproxen',
            'coumadin': 'warfarin',
            'lipitor': 'atorvastatin',
            'zocor': 'simvastatin',
            'crestor': 'rosuvastatin',
            'norvasc': 'amlodipine',
            'zestril': 'lisinopril',
            'prinivil': 'lisinopril',
            'vasotec': 'enalapril',
            'lopressor': 'metoprolol',
            'toprol': 'metoprolol',
            'glucophage': 'metformin',
            'synthroid': 'levothyroxine',
            'zoloft': 'sertraline',
            'prozac': 'fluoxetine',
            'xanax': 'alprazolam',
            'prilosec': 'omeprazole',
            'nexium': 'esomeprazole',
            'plavix': 'clopidogrel',
            'ultram': 'tramadol',
        }

        return brand_to_generic.get(med.strip(), med.strip())

    def _check_pair_interaction(self, drug1: str, drug2: str) -> dict:
        """Check for interaction between two drugs."""
        # Check direct interaction
        if drug1 in self.INTERACTION_DATABASE:
            if drug2 in self.INTERACTION_DATABASE[drug1]:
                interaction_info = self.INTERACTION_DATABASE[drug1][drug2]
                return {
                    'drug1': drug1,
                    'drug2': drug2,
                    'severity': interaction_info['severity'],
                    'severity_level': self.SEVERITY_LEVELS[interaction_info['severity']]['level'],
                    'effect': interaction_info['effect'],
                    'recommendation': interaction_info['recommendation']
                }

        # Check reverse
        if drug2 in self.INTERACTION_DATABASE:
            if drug1 in self.INTERACTION_DATABASE[drug2]:
                interaction_info = self.INTERACTION_DATABASE[drug2][drug1]
                return {
                    'drug1': drug2,
                    'drug2': drug1,
                    'severity': interaction_info['severity'],
                    'severity_level': self.SEVERITY_LEVELS[interaction_info['severity']]['level'],
                    'effect': interaction_info['effect'],
                    'recommendation': interaction_info['recommendation']
                }

        # Check drug class interactions
        class_interaction = self._check_class_interaction(drug1, drug2)
        if class_interaction:
            return class_interaction

        return None

    def _check_class_interaction(self, drug1: str, drug2: str) -> dict:
        """Check for interactions based on drug classes."""
        # Drug class mappings
        drug_classes = {
            'ssri': ['sertraline', 'fluoxetine', 'paroxetine', 'citalopram', 'escitalopram', 'fluvoxamine'],
            'nsaids': ['ibuprofen', 'naproxen', 'diclofenac', 'meloxicam', 'celecoxib', 'indomethacin'],
            'opioids': ['oxycodone', 'hydrocodone', 'morphine', 'fentanyl', 'codeine', 'tramadol'],
            'benzodiazepines': ['alprazolam', 'lorazepam', 'diazepam', 'clonazepam', 'temazepam'],
            'maoi': ['phenelzine', 'tranylcypromine', 'selegiline', 'isocarboxazid'],
            'ace_inhibitors': ['lisinopril', 'enalapril', 'ramipril', 'benazepril', 'captopril'],
            'beta_blockers': ['metoprolol', 'atenolol', 'propranolol', 'carvedilol', 'bisoprolol'],
            'triptans': ['sumatriptan', 'rizatriptan', 'zolmitriptan', 'eletriptan'],
        }

        # Get classes for each drug
        drug1_classes = [cls for cls, drugs in drug_classes.items() if drug1 in drugs]
        drug2_classes = [cls for cls, drugs in drug_classes.items() if drug2 in drugs]

        # Class-based interactions
        class_interactions = {
            ('ssri', 'maoi'): {'severity': 'contraindicated', 'effect': 'Risk of fatal serotonin syndrome', 'recommendation': 'Do not combine - requires washout period'},
            ('ssri', 'opioids'): {'severity': 'major', 'effect': 'Risk of serotonin syndrome', 'recommendation': 'Monitor for serotonin syndrome symptoms'},
            ('ssri', 'triptans'): {'severity': 'moderate', 'effect': 'Risk of serotonin syndrome', 'recommendation': 'Use with caution, monitor symptoms'},
            ('opioids', 'benzodiazepines'): {'severity': 'major', 'effect': 'Risk of fatal respiratory depression', 'recommendation': 'FDA black box warning - avoid if possible'},
            ('ace_inhibitors', 'nsaids'): {'severity': 'moderate', 'effect': 'Reduced BP control and kidney risk', 'recommendation': 'Monitor blood pressure and kidney function'},
        }

        for cls1 in drug1_classes:
            for cls2 in drug2_classes:
                key = (cls1, cls2)
                reverse_key = (cls2, cls1)
                if key in class_interactions:
                    info = class_interactions[key]
                    return {
                        'drug1': drug1,
                        'drug2': drug2,
                        'severity': info['severity'],
                        'severity_level': self.SEVERITY_LEVELS[info['severity']]['level'],
                        'effect': info['effect'],
                        'recommendation': info['recommendation'],
                        'class_based': True
                    }
                elif reverse_key in class_interactions:
                    info = class_interactions[reverse_key]
                    return {
                        'drug1': drug2,
                        'drug2': drug1,
                        'severity': info['severity'],
                        'severity_level': self.SEVERITY_LEVELS[info['severity']]['level'],
                        'effect': info['effect'],
                        'recommendation': info['recommendation'],
                        'class_based': True
                    }

        return None

    def _check_condition_contraindications(self, medication: str, medical_history: str) -> List[dict]:
        """Check if medication is contraindicated for patient's conditions."""
        contraindications = []

        # Map medications to their contraindication categories
        med_categories = {
            'ibuprofen': 'nsaids', 'naproxen': 'nsaids', 'diclofenac': 'nsaids',
            'metformin': 'metformin',
            'metoprolol': 'beta blockers', 'atenolol': 'beta blockers', 'propranolol': 'beta blockers',
            'lisinopril': 'ace inhibitors', 'enalapril': 'ace inhibitors', 'ramipril': 'ace inhibitors',
            'atorvastatin': 'statins', 'simvastatin': 'statins', 'rosuvastatin': 'statins',
            'warfarin': 'warfarin',
            'oxycodone': 'opioids', 'morphine': 'opioids', 'hydrocodone': 'opioids',
            'alprazolam': 'benzodiazepines', 'lorazepam': 'benzodiazepines', 'diazepam': 'benzodiazepines',
        }

        category = med_categories.get(medication)
        if category and category in self.CONDITION_CONTRAINDICATIONS:
            for condition in self.CONDITION_CONTRAINDICATIONS[category]:
                if condition in medical_history:
                    contraindications.append({
                        'medication': medication,
                        'condition': condition,
                        'category': category,
                        'severity': 'major',
                        'recommendation': f'Caution: {medication} may be contraindicated with {condition}'
                    })

        return contraindications

    def _check_allergies(self, medication: str, allergies: str) -> dict:
        """Check for medication allergies."""
        # Cross-reactivity groups
        allergy_groups = {
            'penicillin': ['amoxicillin', 'ampicillin', 'penicillin', 'piperacillin'],
            'sulfa': ['sulfamethoxazole', 'sulfasalazine', 'sulfadiazine'],
            'nsaid': ['aspirin', 'ibuprofen', 'naproxen', 'diclofenac'],
            'cephalosporin': ['cephalexin', 'cefazolin', 'ceftriaxone', 'cefuroxime'],
        }

        for allergy_type, related_drugs in allergy_groups.items():
            if allergy_type in allergies:
                if medication in related_drugs:
                    return {
                        'medication': medication,
                        'allergy': allergy_type,
                        'severity': 'contraindicated',
                        'alert': f'ALLERGY ALERT: Patient allergic to {allergy_type} - {medication} may cause reaction'
                    }

        # Direct match
        if medication in allergies:
            return {
                'medication': medication,
                'allergy': medication,
                'severity': 'contraindicated',
                'alert': f'ALLERGY ALERT: Patient has documented allergy to {medication}'
            }

        return None

    def _calculate_risk_level(self, interactions: list, contraindications: list, alerts: list) -> str:
        """Calculate overall risk level."""
        # Check for contraindicated items
        has_contraindicated = any(
            i.get('severity') == 'contraindicated' for i in interactions
        ) or any(
            a.get('severity') == 'contraindicated' for a in alerts
        )

        if has_contraindicated:
            return 'Critical'

        # Check for major interactions
        major_count = sum(1 for i in interactions if i.get('severity') == 'major')
        major_count += len(contraindications)

        if major_count >= 2:
            return 'High'
        elif major_count == 1:
            return 'Moderate'
        elif interactions or contraindications:
            return 'Low'

        return 'None'

    def _generate_summary(self, interactions: list, contraindications: list, alerts: list) -> str:
        """Generate a summary of the interaction analysis."""
        if not interactions and not contraindications and not alerts:
            return "No significant drug interactions or contraindications identified."

        parts = []

        if alerts:
            parts.append(f"ALLERGY ALERTS: {len(alerts)} potential allergy concern(s) found.")

        contraindicated = [i for i in interactions if i.get('severity') == 'contraindicated']
        if contraindicated:
            parts.append(f"CONTRAINDICATED: {len(contraindicated)} combination(s) should not be used together.")

        major = [i for i in interactions if i.get('severity') == 'major']
        if major:
            parts.append(f"Major interactions: {len(major)} significant interaction(s) requiring attention.")

        if contraindications:
            parts.append(f"Condition concerns: {len(contraindications)} medication-condition issue(s) identified.")

        moderate = [i for i in interactions if i.get('severity') == 'moderate']
        if moderate:
            parts.append(f"Moderate interactions: {len(moderate)} interaction(s) may require monitoring.")

        return " ".join(parts)


# Singleton instance
medication_interaction_checker = MedicationInteractionChecker()
