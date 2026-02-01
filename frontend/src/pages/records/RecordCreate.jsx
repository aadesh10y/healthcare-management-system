import React, { useState, useEffect } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { useMutation, useQuery } from '@tanstack/react-query';
import toast from 'react-hot-toast';
import apiClient from '../../api/client';
import { medicalRecordSchema } from '../../schemas/recordSchemas';
import Button from '../../components/common/Button';
import Input from '../../components/common/Input';
import { Search, Plus, Trash2 } from 'lucide-react';

const RECORD_TYPES = ['Consultation', 'Follow-up', 'Emergency', 'Lab Test', 'Procedure'];

const RecordCreate = () => {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const preselectedPatientId = searchParams.get('patient');

  const [selectedPatient, setSelectedPatient] = useState(null);
  const [patientSearch, setPatientSearch] = useState('');
  const [labResults, setLabResults] = useState([]);
  const [showRiskAssessment, setShowRiskAssessment] = useState(false);
  const [riskData, setRiskData] = useState(null);

  const {
    register,
    handleSubmit,
    watch,
    setValue,
    formState: { errors },
  } = useForm({
    resolver: zodResolver(medicalRecordSchema),
    defaultValues: {
      recordType: 'Consultation',
      visitDate: new Date().toISOString().split('T')[0],
    },
  });

  // Auto-calculate BMI when weight and height change
  const weight = watch('vitalSigns.weight');
  const height = watch('vitalSigns.height');

  useEffect(() => {
    if (weight && height) {
      const heightM = height / 100;
      const bmi = (weight / (heightM * heightM)).toFixed(2);
      setValue('vitalSigns.bmi', parseFloat(bmi));
    }
  }, [weight, height, setValue]);

  // Load preselected patient
  useEffect(() => {
    if (preselectedPatientId) {
      apiClient.get(`/patients/${preselectedPatientId}`)
        .then(response => {
          setSelectedPatient(response.data.data);
          setValue('patientId', preselectedPatientId);
        })
        .catch(error => {
          console.error('Failed to load patient:', error);
          toast.error('Failed to load patient');
        });
    }
  }, [preselectedPatientId, setValue]);

  // Search patients
  const { data: searchResults } = useQuery({
    queryKey: ['patients', patientSearch],
    queryFn: async () => {
      if (!patientSearch || patientSearch.length < 2) return { patients: [] };
      const response = await apiClient.get('/patients', {
        params: { search: patientSearch, limit: 5 },
      });
      return response.data.data;
    },
    enabled: patientSearch.length >= 2,
  });

  const createRecord = useMutation({
    mutationFn: async (data) => {
      const payload = {
        ...data,
        // Convert date to ISO datetime format
        visitDate: data.visitDate ? new Date(data.visitDate).toISOString() : undefined,
        labResults: labResults.length > 0 ? labResults : undefined,
        vitalSigns: {
          bloodPressureSystolic: data.vitalSigns?.bloodPressureSystolic,
          bloodPressureDiastolic: data.vitalSigns?.bloodPressureDiastolic,
          temperature: data.vitalSigns?.temperature,
          pulse: data.vitalSigns?.pulse,
          weight: data.vitalSigns?.weight,
          height: data.vitalSigns?.height,
          bmi: data.vitalSigns?.bmi,
          oxygenSaturation: data.vitalSigns?.oxygenSaturation,
        },
      };

      // Remove undefined vital signs
      Object.keys(payload.vitalSigns).forEach(key => {
        if (payload.vitalSigns[key] === undefined || payload.vitalSigns[key] === '') {
          delete payload.vitalSigns[key];
        }
      });

      const response = await apiClient.post('/records', payload);
      return response.data;
    },
    onSuccess: (data) => {
      if (data.data.riskAssessment) {
        setRiskData(data.data.riskAssessment);
        setShowRiskAssessment(true);
        toast.success('Medical record created with AI risk assessment!');
      } else {
        toast.success('Medical record created successfully!');
        navigate(`/records/${data.data.id}`);
      }
    },
  });

  const onSubmit = (data) => {
    if (!selectedPatient) {
      toast.error('Please select a patient');
      return;
    }
    createRecord.mutate(data);
  };

  const addLabResult = () => {
    setLabResults([...labResults, { testName: '', value: '', unit: '', normalRange: '', notes: '' }]);
  };

  const updateLabResult = (index, field, value) => {
    const updated = [...labResults];
    updated[index][field] = value;
    setLabResults(updated);
  };

  const removeLabResult = (index) => {
    setLabResults(labResults.filter((_, i) => i !== index));
  };

  if (showRiskAssessment && riskData) {
    return (
      <div className="max-w-4xl mx-auto">
        <div className="bg-white rounded-lg shadow-md p-6">
          <h2 className="text-2xl font-bold text-gray-900 mb-6">AI Risk Assessment Results</h2>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-6 mb-6">
            <RiskCard
              title="Diabetes Risk"
              score={riskData.diabetes.score}
              category={riskData.diabetes.category}
              factors={riskData.diabetes.factors}
              recommendation={riskData.diabetes.recommendation}
              color="blue"
            />
            <RiskCard
              title="Cardiovascular Risk"
              score={riskData.cardiovascular.score}
              category={riskData.cardiovascular.category}
              factors={riskData.cardiovascular.factors}
              recommendation={riskData.cardiovascular.recommendation}
              color="red"
            />
          </div>

          <Button
            variant="primary"
            onClick={() => navigate(`/records`)}
          >
            View Medical Records
          </Button>
        </div>
      </div>
    );
  }

  return (
    <div className="max-w-6xl mx-auto">
      <h1 className="text-3xl font-bold text-gray-900 mb-6">Create Medical Record</h1>

      <form onSubmit={handleSubmit(onSubmit)} className="space-y-6">
        {/* Patient Selection */}
        <div className="bg-white rounded-lg shadow-md p-6">
          <h2 className="text-xl font-semibold text-gray-900 mb-4">Patient Information</h2>

          {selectedPatient ? (
            <div className="flex items-center justify-between p-4 bg-primary-50 rounded-lg">
              <div>
                <p className="font-semibold text-gray-900">
                  {selectedPatient.firstName} {selectedPatient.lastName}
                </p>
                <p className="text-sm text-gray-600">Patient ID: {selectedPatient.patientId}</p>
              </div>
              <Button
                type="button"
                variant="secondary"
                onClick={() => {
                  setSelectedPatient(null);
                  setValue('patientId', '');
                }}
              >
                Change Patient
              </Button>
            </div>
          ) : (
            <div>
              <div className="relative mb-2">
                <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 w-5 h-5" />
                <input
                  type="text"
                  placeholder="Search patient by ID or name..."
                  value={patientSearch}
                  onChange={(e) => setPatientSearch(e.target.value)}
                  className="w-full pl-10 pr-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-primary-500"
                />
              </div>
              {searchResults?.patients?.length > 0 && (
                <div className="border border-gray-200 rounded-lg mt-2 max-h-60 overflow-y-auto">
                  {searchResults.patients.map((patient) => (
                    <button
                      key={patient._id}
                      type="button"
                      onClick={() => {
                        setSelectedPatient(patient);
                        setValue('patientId', patient._id);
                        setPatientSearch('');
                      }}
                      className="w-full p-3 text-left hover:bg-gray-50 border-b border-gray-100 last:border-b-0"
                    >
                      <p className="font-medium text-gray-900">
                        {patient.firstName} {patient.lastName}
                      </p>
                      <p className="text-sm text-gray-600">ID: {patient.patientId}</p>
                    </button>
                  ))}
                </div>
              )}
            </div>
          )}
        </div>

        {/* Visit Information */}
        <div className="bg-white rounded-lg shadow-md p-6">
          <h2 className="text-xl font-semibold text-gray-900 mb-4">Visit Information</h2>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Record Type *</label>
              <select
                {...register('recordType')}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-primary-500"
              >
                {RECORD_TYPES.map((type) => (
                  <option key={type} value={type}>{type}</option>
                ))}
              </select>
              {errors.recordType && <p className="mt-1 text-sm text-red-600">{errors.recordType.message}</p>}
            </div>
            <Input
              label="Visit Date"
              type="date"
              {...register('visitDate')}
              error={errors.visitDate?.message}
            />
          </div>
        </div>

        {/* Clinical Information */}
        <div className="bg-white rounded-lg shadow-md p-6">
          <h2 className="text-xl font-semibold text-gray-900 mb-4">Clinical Information</h2>
          <div className="space-y-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Chief Complaint</label>
              <textarea
                {...register('chiefComplaint')}
                rows={2}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-primary-500"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Symptoms</label>
              <textarea
                {...register('symptoms')}
                rows={2}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-primary-500"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Diagnosis</label>
              <textarea
                {...register('diagnosis')}
                rows={2}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-primary-500"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Treatment Plan</label>
              <textarea
                {...register('treatmentPlan')}
                rows={2}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-primary-500"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Prescriptions</label>
              <textarea
                {...register('prescriptions')}
                rows={2}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-primary-500"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Doctor's Notes</label>
              <textarea
                {...register('notes')}
                rows={3}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-primary-500"
              />
            </div>
          </div>
        </div>

        {/* Vital Signs */}
        <div className="bg-white rounded-lg shadow-md p-6">
          <h2 className="text-xl font-semibold text-gray-900 mb-4">Vital Signs (Required for AI Risk Assessment)</h2>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <Input
              label="Blood Pressure (Systolic)"
              type="number"
              placeholder="120"
              {...register('vitalSigns.bloodPressureSystolic', { valueAsNumber: true })}
              error={errors.vitalSigns?.bloodPressureSystolic?.message}
            />
            <Input
              label="Blood Pressure (Diastolic)"
              type="number"
              placeholder="80"
              {...register('vitalSigns.bloodPressureDiastolic', { valueAsNumber: true })}
              error={errors.vitalSigns?.bloodPressureDiastolic?.message}
            />
            <Input
              label="Temperature (°F)"
              type="number"
              step="0.1"
              placeholder="98.6"
              {...register('vitalSigns.temperature', { valueAsNumber: true })}
              error={errors.vitalSigns?.temperature?.message}
            />
            <Input
              label="Pulse (bpm)"
              type="number"
              placeholder="72"
              {...register('vitalSigns.pulse', { valueAsNumber: true })}
              error={errors.vitalSigns?.pulse?.message}
            />
            <Input
              label="Weight (kg)"
              type="number"
              step="0.1"
              placeholder="70"
              {...register('vitalSigns.weight', { valueAsNumber: true })}
              error={errors.vitalSigns?.weight?.message}
            />
            <Input
              label="Height (cm)"
              type="number"
              step="0.1"
              placeholder="170"
              {...register('vitalSigns.height', { valueAsNumber: true })}
              error={errors.vitalSigns?.height?.message}
            />
            <Input
              label="BMI (auto-calculated)"
              type="number"
              step="0.01"
              readOnly
              {...register('vitalSigns.bmi', { valueAsNumber: true })}
              className="bg-gray-50"
            />
            <Input
              label="Oxygen Saturation (%)"
              type="number"
              placeholder="98"
              {...register('vitalSigns.oxygenSaturation', { valueAsNumber: true })}
              error={errors.vitalSigns?.oxygenSaturation?.message}
            />
          </div>
        </div>

        {/* Lab Results */}
        <div className="bg-white rounded-lg shadow-md p-6">
          <div className="flex justify-between items-center mb-4">
            <h2 className="text-xl font-semibold text-gray-900">Lab Results</h2>
            <Button type="button" variant="secondary" onClick={addLabResult} className="flex items-center gap-2">
              <Plus className="w-4 h-4" />
              Add Lab Test
            </Button>
          </div>

          {labResults.length === 0 ? (
            <p className="text-gray-500 text-sm">No lab results added</p>
          ) : (
            <div className="space-y-4">
              {labResults.map((result, index) => (
                <div key={index} className="p-4 border border-gray-200 rounded-lg">
                  <div className="grid grid-cols-1 md:grid-cols-5 gap-3">
                    <input
                      type="text"
                      placeholder="Test Name"
                      value={result.testName}
                      onChange={(e) => updateLabResult(index, 'testName', e.target.value)}
                      className="px-3 py-2 border border-gray-300 rounded-lg"
                    />
                    <input
                      type="text"
                      placeholder="Value"
                      value={result.value}
                      onChange={(e) => updateLabResult(index, 'value', e.target.value)}
                      className="px-3 py-2 border border-gray-300 rounded-lg"
                    />
                    <input
                      type="text"
                      placeholder="Unit"
                      value={result.unit}
                      onChange={(e) => updateLabResult(index, 'unit', e.target.value)}
                      className="px-3 py-2 border border-gray-300 rounded-lg"
                    />
                    <input
                      type="text"
                      placeholder="Normal Range"
                      value={result.normalRange}
                      onChange={(e) => updateLabResult(index, 'normalRange', e.target.value)}
                      className="px-3 py-2 border border-gray-300 rounded-lg"
                    />
                    <button
                      type="button"
                      onClick={() => removeLabResult(index)}
                      className="px-3 py-2 text-red-600 hover:bg-red-50 rounded-lg flex items-center justify-center"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Actions */}
        <div className="flex gap-4">
          <Button
            type="submit"
            variant="primary"
            loading={createRecord.isPending}
          >
            Create Record & Calculate Risk
          </Button>
          <Button
            type="button"
            variant="secondary"
            onClick={() => navigate('/records')}
          >
            Cancel
          </Button>
        </div>
      </form>
    </div>
  );
};

const RiskCard = ({ title, score, category, factors, recommendation, color }) => {
  const colorClasses = {
    blue: {
      bg: 'bg-blue-50',
      border: 'border-blue-200',
      text: 'text-blue-900',
      badge: 'bg-blue-100 text-blue-800',
    },
    red: {
      bg: 'bg-red-50',
      border: 'border-red-200',
      text: 'text-red-900',
      badge: 'bg-red-100 text-red-800',
    },
  };

  const classes = colorClasses[color];

  return (
    <div className={`p-6 ${classes.bg} ${classes.border} border rounded-lg`}>
      <h3 className={`text-lg font-semibold ${classes.text} mb-2`}>{title}</h3>
      <div className="flex items-center gap-3 mb-4">
        <div className={`text-4xl font-bold ${classes.text}`}>{score}</div>
        <span className={`px-3 py-1 ${classes.badge} rounded-full text-sm font-medium`}>
          {category}
        </span>
      </div>

      {recommendation && (
        <div className="mb-4 p-3 bg-white bg-opacity-70 rounded">
          <p className="text-xs font-medium text-gray-700 mb-1">Recommendation:</p>
          <p className="text-sm text-gray-700">{recommendation}</p>
        </div>
      )}

      {factors && factors.length > 0 && (
        <div>
          <p className="text-sm font-medium text-gray-700 mb-2">Risk Factors:</p>
          <ul className="text-sm text-gray-600 space-y-1">
            {factors.map((factor, index) => (
              <li key={index}>• {factor}</li>
            ))}
          </ul>
        </div>
      )}
    </div>
  );
};

export default RecordCreate;
