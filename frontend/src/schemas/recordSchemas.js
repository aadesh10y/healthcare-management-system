import { z } from 'zod';

export const vitalSignsSchema = z.object({
  bloodPressureSystolic: z.number().min(50).max(300).optional(),
  bloodPressureDiastolic: z.number().min(30).max(200).optional(),
  temperature: z.number().min(95).max(110).optional(),
  pulse: z.number().min(30).max(200).optional(),
  weight: z.number().min(1).max(500).optional(),
  height: z.number().min(50).max(300).optional(),
  oxygenSaturation: z.number().min(0).max(100).optional(),
});

export const labResultSchema = z.object({
  testName: z.string().min(1, 'Test name is required'),
  value: z.string().min(1, 'Value is required'),
  unit: z.string().optional(),
  normalRange: z.string().optional(),
  notes: z.string().optional(),
});

export const medicalRecordSchema = z.object({
  patientId: z.string().min(1, 'Patient is required'),
  recordType: z.enum(['Consultation', 'Follow-up', 'Emergency', 'Lab Test', 'Procedure'], {
    required_error: 'Please select a record type',
  }),
  visitDate: z.string().optional(),
  chiefComplaint: z.string().optional(),
  symptoms: z.string().optional(),
  diagnosis: z.string().optional(),
  treatmentPlan: z.string().optional(),
  prescriptions: z.string().optional(),
  notes: z.string().optional(),
  vitalSigns: vitalSignsSchema.optional(),
  labResults: z.array(labResultSchema).optional(),
});
