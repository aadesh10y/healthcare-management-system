import React from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { ArrowLeft, User, Activity } from 'lucide-react';
import apiClient from '../../api/client';
import Button from '../../components/common/Button';

const RecordView = () => {
  const { id } = useParams();
  const navigate = useNavigate();

  const { data, isLoading } = useQuery({
    queryKey: ['record', id],
    queryFn: async () => {
      const response = await apiClient.get(`/records/${id}`);
      return response.data.data;
    },
  });

  if (isLoading) {
    return <div className="text-center py-8">Loading...</div>;
  }

  const record = data;

  const parseJsonField = (field) => {
    try {
      return typeof field === 'string' ? JSON.parse(field) : field;
    } catch {
      return null;
    }
  };

  const vitalSigns = parseJsonField(record.vitalSigns);
  const labResults = parseJsonField(record.labResults);

  return (
    <div className="max-w-6xl mx-auto">
      <div className="mb-6">
        <button
          onClick={() => navigate('/records')}
          className="flex items-center gap-2 text-gray-600 hover:text-gray-900 mb-2"
        >
          <ArrowLeft className="w-4 h-4" />
          Back to Records
        </button>
        <div className="flex justify-between items-start">
          <div>
            <h1 className="text-3xl font-bold text-gray-900">Medical Record</h1>
            <p className="text-gray-600 mt-1">
              {new Date(record.visitDate).toLocaleDateString()} - {record.recordType}
            </p>
          </div>
          <Button
            variant="secondary"
            onClick={() => navigate(`/patients/${record.patient._id}`)}
            className="flex items-center gap-2"
          >
            <User className="w-4 h-4" />
            View Patient
          </Button>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Main Content */}
        <div className="lg:col-span-2 space-y-6">
          {/* Patient Info */}
          <div className="bg-white rounded-lg shadow-md p-6">
            <h2 className="text-xl font-semibold text-gray-900 mb-4">Patient Information</h2>
            <div className="grid grid-cols-2 gap-4">
              <InfoItem label="Name" value={`${record.patient.firstName} ${record.patient.lastName}`} />
              <InfoItem label="Patient ID" value={record.patient.patientId} />
              <InfoItem label="Gender" value={record.patient.gender} />
              <InfoItem label="Blood Type" value={record.patient.bloodType || 'N/A'} />
            </div>
          </div>

          {/* Clinical Information */}
          <div className="bg-white rounded-lg shadow-md p-6">
            <h2 className="text-xl font-semibold text-gray-900 mb-4">Clinical Information</h2>
            <div className="space-y-4">
              {record.chiefComplaint && (
                <div>
                  <p className="text-sm font-medium text-gray-600">Chief Complaint</p>
                  <p className="text-gray-900 mt-1">{record.chiefComplaint}</p>
                </div>
              )}
              {record.symptoms && (
                <div>
                  <p className="text-sm font-medium text-gray-600">Symptoms</p>
                  <p className="text-gray-900 mt-1">{record.symptoms}</p>
                </div>
              )}
              {record.diagnosis && (
                <div>
                  <p className="text-sm font-medium text-gray-600">Diagnosis</p>
                  <p className="text-gray-900 mt-1">{record.diagnosis}</p>
                </div>
              )}
              {record.treatmentPlan && (
                <div>
                  <p className="text-sm font-medium text-gray-600">Treatment Plan</p>
                  <p className="text-gray-900 mt-1">{record.treatmentPlan}</p>
                </div>
              )}
              {record.prescriptions && (
                <div>
                  <p className="text-sm font-medium text-gray-600">Prescriptions</p>
                  <p className="text-gray-900 mt-1">{record.prescriptions}</p>
                </div>
              )}
              {record.notes && (
                <div>
                  <p className="text-sm font-medium text-gray-600">Doctor's Notes</p>
                  <p className="text-gray-900 mt-1">{record.notes}</p>
                </div>
              )}
            </div>
          </div>

          {/* Vital Signs */}
          {vitalSigns && (
            <div className="bg-white rounded-lg shadow-md p-6">
              <h2 className="text-xl font-semibold text-gray-900 mb-4">Vital Signs</h2>
              <div className="grid grid-cols-2 md:grid-cols-3 gap-4">
                {vitalSigns.bloodPressureSystolic && vitalSigns.bloodPressureDiastolic && (
                  <VitalCard
                    label="Blood Pressure"
                    value={`${vitalSigns.bloodPressureSystolic}/${vitalSigns.bloodPressureDiastolic}`}
                    unit="mmHg"
                  />
                )}
                {vitalSigns.temperature && (
                  <VitalCard label="Temperature" value={vitalSigns.temperature} unit="°F" />
                )}
                {vitalSigns.pulse && (
                  <VitalCard label="Pulse" value={vitalSigns.pulse} unit="bpm" />
                )}
                {vitalSigns.weight && (
                  <VitalCard label="Weight" value={vitalSigns.weight} unit="kg" />
                )}
                {vitalSigns.height && (
                  <VitalCard label="Height" value={vitalSigns.height} unit="cm" />
                )}
                {vitalSigns.bmi && (
                  <VitalCard label="BMI" value={vitalSigns.bmi} unit="" />
                )}
                {vitalSigns.oxygenSaturation && (
                  <VitalCard label="O2 Saturation" value={vitalSigns.oxygenSaturation} unit="%" />
                )}
              </div>
            </div>
          )}

          {/* Lab Results */}
          {labResults && labResults.length > 0 && (
            <div className="bg-white rounded-lg shadow-md p-6">
              <h2 className="text-xl font-semibold text-gray-900 mb-4">Lab Results</h2>
              <div className="space-y-3">
                {labResults.map((result, index) => (
                  <div key={index} className="p-3 bg-gray-50 rounded-lg">
                    <div className="flex justify-between items-start">
                      <div>
                        <p className="font-medium text-gray-900">{result.testName}</p>
                        {result.notes && (
                          <p className="text-sm text-gray-600 mt-1">{result.notes}</p>
                        )}
                      </div>
                      <div className="text-right">
                        <p className="font-semibold text-gray-900">
                          {result.value} {result.unit}
                        </p>
                        {result.normalRange && (
                          <p className="text-xs text-gray-500">Normal: {result.normalRange}</p>
                        )}
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>

        {/* Sidebar - Risk Assessment & Metadata */}
        <div className="space-y-6">
          {/* Risk Assessment */}
          {record.riskAssessment ? (
            <div className="bg-white rounded-lg shadow-md p-6">
              <div className="flex items-center gap-2 mb-4">
                <Activity className="w-5 h-5 text-primary-600" />
                <h2 className="text-xl font-semibold text-gray-900">AI Risk Assessment</h2>
              </div>
              {record.riskAssessment.calculatedAt && (
                <p className="text-xs text-gray-500 mb-4">
                  Calculated: {new Date(record.riskAssessment.calculatedAt).toLocaleString()}
                </p>
              )}

              {/* Diabetes Risk */}
              {record.riskAssessment.diabetes && (
                <RiskCard
                  title="Diabetes Risk"
                  score={record.riskAssessment.diabetes.score}
                  category={record.riskAssessment.diabetes.category}
                  factors={record.riskAssessment.diabetes.factors}
                  recommendation={record.riskAssessment.diabetes.recommendation}
                  color="blue"
                />
              )}

              {/* Cardiovascular Risk */}
              {record.riskAssessment.cardiovascular && (
                <RiskCard
                  title="Cardiovascular Risk"
                  score={record.riskAssessment.cardiovascular.score}
                  category={record.riskAssessment.cardiovascular.category}
                  factors={record.riskAssessment.cardiovascular.factors}
                  recommendation={record.riskAssessment.cardiovascular.recommendation}
                  color="red"
                  className="mt-4"
                />
              )}
            </div>
          ) : (
            <div className="bg-gray-50 rounded-lg border-2 border-dashed border-gray-300 p-6 text-center">
              <Activity className="w-12 h-12 text-gray-400 mx-auto mb-3" />
              <p className="text-gray-600 text-sm">
                No risk assessment available. Risk assessment requires vital signs data.
              </p>
            </div>
          )}

          {/* Record Metadata */}
          <div className="bg-white rounded-lg shadow-md p-6">
            <h2 className="text-lg font-semibold text-gray-900 mb-4">Record Information</h2>
            <div className="space-y-3 text-sm">
              <div>
                <p className="text-gray-600">Created By</p>
                <p className="text-gray-900 font-medium">{record.createdBy?.fullName}</p>
              </div>
              <div>
                <p className="text-gray-600">Created At</p>
                <p className="text-gray-900">{new Date(record.createdAt).toLocaleString()}</p>
              </div>
              <div>
                <p className="text-gray-600">Status</p>
                <span className="inline-block px-2 py-1 bg-green-100 text-green-800 rounded text-xs">
                  {record.status}
                </span>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

const InfoItem = ({ label, value }) => (
  <div>
    <p className="text-sm font-medium text-gray-600">{label}</p>
    <p className="text-gray-900">{value}</p>
  </div>
);

const VitalCard = ({ label, value, unit }) => (
  <div className="p-3 bg-gray-50 rounded-lg">
    <p className="text-xs text-gray-600 mb-1">{label}</p>
    <p className="text-xl font-semibold text-gray-900">
      {value} <span className="text-sm font-normal text-gray-600">{unit}</span>
    </p>
  </div>
);

const RiskCard = ({ title, score, category, factors, recommendation, color, className = '' }) => {
  const colorClasses = {
    blue: {
      bg: 'bg-blue-50',
      text: 'text-blue-900',
      badge: 'bg-blue-600 text-white',
      border: 'border-blue-200',
    },
    red: {
      bg: 'bg-red-50',
      text: 'text-red-900',
      badge: 'bg-red-600 text-white',
      border: 'border-red-200',
    },
  };

  const classes = colorClasses[color];

  return (
    <div className={`p-4 ${classes.bg} rounded-lg border ${classes.border} ${className}`}>
      <p className={`text-sm font-medium ${classes.text} mb-2`}>{title}</p>
      <div className="flex items-center gap-3 mb-3">
        <div className={`text-3xl font-bold ${classes.text}`}>{score}</div>
        <span className={`px-3 py-1 ${classes.badge} rounded-full text-xs font-medium`}>
          {category}
        </span>
      </div>

      {recommendation && (
        <div className="mb-3 p-2 bg-white bg-opacity-50 rounded">
          <p className="text-xs font-medium text-gray-700 mb-1">Recommendation:</p>
          <p className="text-xs text-gray-600">{recommendation}</p>
        </div>
      )}

      {factors && factors.length > 0 && (
        <div>
          <p className="text-xs font-medium text-gray-700 mb-1">Risk Factors:</p>
          <ul className="text-xs text-gray-600 space-y-1">
            {factors.slice(0, 3).map((factor, index) => (
              <li key={index}>• {factor}</li>
            ))}
            {factors.length > 3 && (
              <li className="text-gray-500">+ {factors.length - 3} more</li>
            )}
          </ul>
        </div>
      )}
    </div>
  );
};

export default RecordView;
