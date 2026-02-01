import React, { useState, useEffect } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import {
  ArrowLeft,
  FileText,
  Calendar,
  Activity,
  User,
  Download,
  Printer,
} from 'lucide-react';
import Button from '../../components/common/Button';
import PatientHeader from '../../components/layout/PatientHeader';
import { usePatientAuthStore } from '../../store/patientAuthStore';
import { usePatientRecords, usePatientRecord } from '../../hooks/patient-portal/usePatientRecords';
import toast from 'react-hot-toast';

const PatientRecords = () => {
  const navigate = useNavigate();
  const { id } = useParams();
  const { patient, isAuthenticated } = usePatientAuthStore();
  const [page, setPage] = useState(1);

  // Redirect if not authenticated
  useEffect(() => {
    if (!isAuthenticated) {
      navigate('/patient/login');
    }
  }, [isAuthenticated, navigate]);

  // Use custom hooks for data fetching
  const { data: recordsData, isLoading } = usePatientRecords({ page, limit: 10 });
  const { data: singleRecord, isLoading: isLoadingRecord } = usePatientRecord(id);

  if (!isAuthenticated || !patient) {
    return null;
  }

  // Single Record View
  if (id) {
    if (isLoadingRecord) {
      return <div className="text-center py-8">Loading...</div>;
    }

    if (!singleRecord) {
      return <div className="text-center py-8">Record not found</div>;
    }

    const parseJsonField = (field) => {
      try {
        return typeof field === 'string' ? JSON.parse(field) : field;
      } catch {
        return null;
      }
    };

    const vitalSigns = parseJsonField(singleRecord.vitalSigns);
    const labResults = parseJsonField(singleRecord.labResults);

    const handlePrint = () => {
      window.print();
    };

    const handleDownload = () => {
      const recordContent = `
MEDICAL RECORD
==============
Date: ${new Date(singleRecord.visitDate).toLocaleDateString()}
Record Type: ${singleRecord.recordType}
Patient: ${patient.firstName} ${patient.lastName}

${singleRecord.chiefComplaint ? `Chief Complaint: ${singleRecord.chiefComplaint}\n` : ''}${singleRecord.symptoms ? `Symptoms: ${singleRecord.symptoms}\n` : ''}${singleRecord.diagnosis ? `Diagnosis: ${singleRecord.diagnosis}\n` : ''}${singleRecord.treatmentPlan ? `Treatment Plan: ${singleRecord.treatmentPlan}\n` : ''}${singleRecord.prescriptions ? `Prescriptions: ${singleRecord.prescriptions}\n` : ''}${singleRecord.notes ? `Doctor's Notes: ${singleRecord.notes}\n` : ''}
${vitalSigns ? `
VITAL SIGNS
-----------
${vitalSigns.bloodPressureSystolic && vitalSigns.bloodPressureDiastolic ? `Blood Pressure: ${vitalSigns.bloodPressureSystolic}/${vitalSigns.bloodPressureDiastolic} mmHg\n` : ''}${vitalSigns.temperature ? `Temperature: ${vitalSigns.temperature}°F\n` : ''}${vitalSigns.pulse ? `Pulse: ${vitalSigns.pulse} bpm\n` : ''}${vitalSigns.weight ? `Weight: ${vitalSigns.weight} kg\n` : ''}${vitalSigns.height ? `Height: ${vitalSigns.height} cm\n` : ''}${vitalSigns.bmi ? `BMI: ${vitalSigns.bmi}\n` : ''}${vitalSigns.oxygenSaturation ? `O2 Saturation: ${vitalSigns.oxygenSaturation}%\n` : ''}` : ''}
${labResults && labResults.length > 0 ? `
LAB RESULTS
-----------
${labResults.map(r => `${r.testName}: ${r.value} ${r.unit || ''}\n${r.normalRange ? `  Normal Range: ${r.normalRange}\n` : ''}${r.notes ? `  Notes: ${r.notes}\n` : ''}`).join('\n')}` : ''}
${singleRecord.riskAssessment ? `
AI RISK ASSESSMENT
-----------------
${singleRecord.riskAssessment.diabetes ? `Diabetes Risk: ${singleRecord.riskAssessment.diabetes.category} (${singleRecord.riskAssessment.diabetes.score}%)\n  Factors: ${singleRecord.riskAssessment.diabetes.factors.join(', ')}\n` : ''}${singleRecord.riskAssessment.cardiovascular ? `Cardiovascular Risk: ${singleRecord.riskAssessment.cardiovascular.category} (${singleRecord.riskAssessment.cardiovascular.score}%)\n  Factors: ${singleRecord.riskAssessment.cardiovascular.factors.join(', ')}\n` : ''}` : ''}
---
Created by: ${singleRecord.createdBy?.fullName || 'Unknown'}
Created on: ${new Date(singleRecord.createdAt).toLocaleDateString()}
      `.trim();

      const blob = new Blob([recordContent], { type: 'text/plain' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `medical-record-${new Date(singleRecord.visitDate).toISOString().split('T')[0]}.txt`;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      URL.revokeObjectURL(url);
      toast.success('Record downloaded successfully');
    };

    return (
      <div className="min-h-screen bg-gray-50">
        <PatientHeader />

        {/* Content */}
        <main className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
          <button
            onClick={() => navigate('/patient/records')}
            className="flex items-center gap-2 text-gray-600 hover:text-gray-900 mb-6"
          >
            <ArrowLeft className="w-4 h-4" />
            Back to Records
          </button>

          <div className="bg-white rounded-lg shadow-md p-6 mb-6">
            <div className="flex justify-between items-start mb-4">
              <div>
                <h1 className="text-2xl font-bold text-gray-900">Medical Record</h1>
                <p className="text-gray-600 mt-1">
                  {new Date(singleRecord.visitDate).toLocaleDateString()} - {singleRecord.recordType}
                </p>
              </div>
              <div className="flex items-center gap-3">
                <span className="px-3 py-1 bg-blue-100 text-blue-800 rounded-full text-sm">
                  {singleRecord.recordType}
                </span>
                <Button
                  variant="secondary"
                  size="sm"
                  onClick={handlePrint}
                  className="flex items-center gap-2 print:hidden"
                >
                  <Printer className="w-4 h-4" />
                  Print
                </Button>
                <Button
                  variant="secondary"
                  size="sm"
                  onClick={handleDownload}
                  className="flex items-center gap-2 print:hidden"
                >
                  <Download className="w-4 h-4" />
                  Download
                </Button>
              </div>
            </div>

            {/* Clinical Information */}
            <div className="space-y-4">
              {singleRecord.chiefComplaint && (
                <InfoSection label="Chief Complaint" value={singleRecord.chiefComplaint} />
              )}
              {singleRecord.symptoms && (
                <InfoSection label="Symptoms" value={singleRecord.symptoms} />
              )}
              {singleRecord.diagnosis && (
                <InfoSection label="Diagnosis" value={singleRecord.diagnosis} />
              )}
              {singleRecord.treatmentPlan && (
                <InfoSection label="Treatment Plan" value={singleRecord.treatmentPlan} />
              )}
              {singleRecord.prescriptions && (
                <InfoSection label="Prescriptions" value={singleRecord.prescriptions} />
              )}
              {singleRecord.notes && (
                <InfoSection label="Doctor's Notes" value={singleRecord.notes} />
              )}
            </div>

            {/* Vital Signs */}
            {vitalSigns && (
              <div className="mt-6 pt-6 border-t border-gray-200">
                <h3 className="font-semibold text-gray-900 mb-4">Vital Signs</h3>
                <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4">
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
                  {vitalSigns.pulse && <VitalCard label="Pulse" value={vitalSigns.pulse} unit="bpm" />}
                  {vitalSigns.weight && <VitalCard label="Weight" value={vitalSigns.weight} unit="kg" />}
                  {vitalSigns.height && <VitalCard label="Height" value={vitalSigns.height} unit="cm" />}
                  {vitalSigns.bmi && <VitalCard label="BMI" value={vitalSigns.bmi} unit="" />}
                  {vitalSigns.oxygenSaturation && (
                    <VitalCard label="O2 Saturation" value={vitalSigns.oxygenSaturation} unit="%" />
                  )}
                </div>
              </div>
            )}

            {/* Lab Results */}
            {labResults && labResults.length > 0 && (
              <div className="mt-6 pt-6 border-t border-gray-200">
                <h3 className="font-semibold text-gray-900 mb-4">Lab Results</h3>
                <div className="space-y-3">
                  {labResults.map((result, index) => (
                    <div key={index} className="p-3 bg-gray-50 rounded-lg">
                      <div className="flex justify-between items-start">
                        <div>
                          <p className="font-medium text-gray-900">{result.testName}</p>
                          {result.notes && <p className="text-sm text-gray-600 mt-1">{result.notes}</p>}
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

            {/* Risk Assessment */}
            {singleRecord.riskAssessment && (
              <div className="mt-6 pt-6 border-t border-gray-200">
                <div className="flex items-center gap-2 mb-4">
                  <Activity className="w-5 h-5 text-primary-600" />
                  <h3 className="font-semibold text-gray-900">AI Risk Assessment</h3>
                </div>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  {singleRecord.riskAssessment.diabetes && (
                    <RiskCard
                      title="Diabetes Risk"
                      score={singleRecord.riskAssessment.diabetes.score}
                      category={singleRecord.riskAssessment.diabetes.category}
                      factors={singleRecord.riskAssessment.diabetes.factors}
                    />
                  )}
                  {singleRecord.riskAssessment.cardiovascular && (
                    <RiskCard
                      title="Cardiovascular Risk"
                      score={singleRecord.riskAssessment.cardiovascular.score}
                      category={singleRecord.riskAssessment.cardiovascular.category}
                      factors={singleRecord.riskAssessment.cardiovascular.factors}
                    />
                  )}
                </div>
              </div>
            )}

            {/* Record Info */}
            <div className="mt-6 pt-6 border-t border-gray-200">
              <p className="text-sm text-gray-600">
                Created by: {singleRecord.createdBy?.fullName || 'Unknown'}
                {' • '}
                {new Date(singleRecord.createdAt).toLocaleDateString()}
              </p>
            </div>
          </div>
        </main>
      </div>
    );
  }

  // Records List View
  return (
    <div className="min-h-screen bg-gray-50">
      <PatientHeader
        title="My Medical Records"
        subtitle="View your medical history"
        showBackButton={true}
      />

      {/* Content */}
      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <button
          onClick={() => navigate('/patient/dashboard')}
          className="flex items-center gap-2 text-gray-600 hover:text-gray-900 mb-6"
        >
          <ArrowLeft className="w-4 h-4" />
          Back to Dashboard
        </button>

        <div className="bg-white rounded-lg shadow-md p-6">
          <h1 className="text-2xl font-bold text-gray-900 mb-6">My Medical Records</h1>

          {isLoading ? (
            <div className="text-center py-8">Loading...</div>
          ) : recordsData?.records?.length === 0 ? (
            <div className="text-center py-8 text-gray-500">No medical records found</div>
          ) : (
            <>
              <div className="space-y-4">
                {recordsData?.records?.map((record) => (
                  <div
                    key={record._id}
                    className="border border-gray-200 rounded-lg p-4 hover:bg-gray-50 cursor-pointer"
                    onClick={() => navigate(`/patient/records/${record._id}`)}
                  >
                    <div className="flex justify-between items-start">
                      <div className="flex-1">
                        <div className="flex items-center gap-2 mb-2">
                          <Calendar className="w-4 h-4 text-gray-400" />
                          <span className="text-sm text-gray-600">
                            {new Date(record.visitDate).toLocaleDateString()}
                          </span>
                          <span className="px-2 py-1 bg-blue-100 text-blue-800 rounded text-xs">
                            {record.recordType}
                          </span>
                        </div>

                        {record.diagnosis && (
                          <p className="text-sm text-gray-700 mb-2">
                            <span className="font-medium">Diagnosis:</span> {record.diagnosis}
                          </p>
                        )}

                        {record.riskAssessment && (
                          <div className="flex gap-2 mt-3">
                            {record.riskAssessment.diabetes && (
                              <span
                                className={`px-2 py-1 rounded text-xs font-medium ${getRiskColor(
                                  record.riskAssessment.diabetes.category
                                )}`}
                              >
                                Diabetes: {record.riskAssessment.diabetes.category}
                              </span>
                            )}
                            {record.riskAssessment.cardiovascular && (
                              <span
                                className={`px-2 py-1 rounded text-xs font-medium ${getRiskColor(
                                  record.riskAssessment.cardiovascular.category
                                )}`}
                              >
                                CV: {record.riskAssessment.cardiovascular.category}
                              </span>
                            )}
                          </div>
                        )}
                      </div>
                      <FileText className="w-5 h-5 text-gray-400" />
                    </div>
                  </div>
                ))}
              </div>

              {/* Pagination */}
              {recordsData?.pagination && recordsData.pagination.pages > 1 && (
                <div className="flex justify-center gap-2 mt-6">
                  <Button variant="secondary" disabled={page === 1} onClick={() => setPage(page - 1)}>
                    Previous
                  </Button>
                  <span className="px-4 py-2 text-gray-700">
                    Page {page} of {recordsData.pagination.pages}
                  </span>
                  <Button
                    variant="secondary"
                    disabled={page === recordsData.pagination.pages}
                    onClick={() => setPage(page + 1)}
                  >
                    Next
                  </Button>
                </div>
              )}
            </>
          )}
        </div>
      </main>
    </div>
  );
};

const InfoSection = ({ label, value }) => (
  <div>
    <p className="text-sm font-medium text-gray-600">{label}</p>
    <p className="text-gray-900 mt-1">{value}</p>
  </div>
);

const VitalCard = ({ label, value, unit }) => (
  <div className="p-3 bg-gray-50 rounded-lg">
    <p className="text-xs text-gray-600 mb-1">{label}</p>
    <p className="text-lg font-semibold text-gray-900">
      {value} <span className="text-sm font-normal text-gray-600">{unit}</span>
    </p>
  </div>
);

const RiskCard = ({ title, score, category, factors }) => {
  const getColor = (cat) => {
    const colors = {
      Low: { bg: 'bg-green-50', text: 'text-green-900', badge: 'bg-green-600 text-white' },
      Moderate: { bg: 'bg-yellow-50', text: 'text-yellow-900', badge: 'bg-yellow-600 text-white' },
      High: { bg: 'bg-orange-50', text: 'text-orange-900', badge: 'bg-orange-600 text-white' },
      'Very High': { bg: 'bg-red-50', text: 'text-red-900', badge: 'bg-red-600 text-white' },
    };
    return colors[cat] || colors.Low;
  };

  const colors = getColor(category);

  return (
    <div className={`p-4 ${colors.bg} rounded-lg`}>
      <p className={`text-sm font-medium ${colors.text} mb-2`}>{title}</p>
      <div className="flex items-center gap-3 mb-3">
        <div className={`text-3xl font-bold ${colors.text}`}>{score}</div>
        <span className={`px-3 py-1 ${colors.badge} rounded-full text-xs font-medium`}>
          {category}
        </span>
      </div>
      {factors && factors.length > 0 && (
        <div>
          <p className="text-xs font-medium text-gray-700 mb-1">Risk Factors:</p>
          <ul className="text-xs text-gray-600 space-y-1">
            {factors.slice(0, 3).map((factor, index) => (
              <li key={index}>• {factor}</li>
            ))}
            {factors.length > 3 && <li className="text-gray-500">+ {factors.length - 3} more</li>}
          </ul>
        </div>
      )}
    </div>
  );
};

const getRiskColor = (category) => {
  const colors = {
    Low: 'bg-green-100 text-green-800',
    Moderate: 'bg-yellow-100 text-yellow-800',
    High: 'bg-orange-100 text-orange-800',
    'Very High': 'bg-red-100 text-red-800',
    Unknown: 'bg-gray-100 text-gray-800',
  };
  return colors[category] || colors.Unknown;
};

export default PatientRecords;
