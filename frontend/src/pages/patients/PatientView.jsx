import React, { useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { Edit2, ArrowLeft, FileText, Shield, ShieldOff, KeyRound, Copy, CheckCircle2 } from 'lucide-react';
import apiClient from '../../api/client';
import Button from '../../components/common/Button';
import Modal from '../../components/common/Modal';
import { useAuthStore } from '../../store/authStore';
import toast from 'react-hot-toast';

const PatientView = () => {
  const { id } = useParams();
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const { hasPermission } = useAuthStore();
  const [showCredentialsModal, setShowCredentialsModal] = useState(false);
  const [credentials, setCredentials] = useState(null);
  const [copiedField, setCopiedField] = useState(null);

  const { data, isLoading } = useQuery({
    queryKey: ['patient', id],
    queryFn: async () => {
      const response = await apiClient.get(`/patients/${id}`);
      return response.data.data;
    },
  });

  const enablePortalMutation = useMutation({
    mutationFn: async (patientId) => {
      const response = await apiClient.post(`/admin/patients/${patientId}/enable-portal`);
      return response.data;
    },
    onSuccess: (data) => {
      queryClient.invalidateQueries(['patient', id]);
      setCredentials(data.data.credentials);
      setShowCredentialsModal(true);
      toast.success('Patient portal enabled successfully');
    },
    onError: (error) => {
      toast.error(error.response?.data?.error?.message || 'Failed to enable portal');
    },
  });

  const disablePortalMutation = useMutation({
    mutationFn: async (patientId) => {
      const response = await apiClient.post(`/admin/patients/${patientId}/disable-portal`);
      return response.data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries(['patient', id]);
      toast.success('Patient portal disabled successfully');
    },
    onError: (error) => {
      toast.error(error.response?.data?.error?.message || 'Failed to disable portal');
    },
  });

  const resetPasswordMutation = useMutation({
    mutationFn: async (patientId) => {
      const response = await apiClient.post(`/admin/patients/${patientId}/reset-portal-password`);
      return response.data;
    },
    onSuccess: (data) => {
      setCredentials(data.data.credentials);
      setShowCredentialsModal(true);
      toast.success('Portal password reset successfully');
    },
    onError: (error) => {
      toast.error(error.response?.data?.error?.message || 'Failed to reset password');
    },
  });

  if (isLoading) {
    return <div className="text-center py-8">Loading...</div>;
  }

  const patient = data;

  const calculateAge = (dob) => {
    const birthDate = new Date(dob);
    const today = new Date();
    let age = today.getFullYear() - birthDate.getFullYear();
    const monthDiff = today.getMonth() - birthDate.getMonth();
    if (monthDiff < 0 || (monthDiff === 0 && today.getDate() < birthDate.getDate())) {
      age--;
    }
    return age;
  };

  const parseJsonField = (field) => {
    try {
      return JSON.parse(field);
    } catch {
      return [];
    }
  };

  const handleCopy = async (text, field) => {
    try {
      await navigator.clipboard.writeText(text);
      setCopiedField(field);
      toast.success('Copied to clipboard');
      setTimeout(() => setCopiedField(null), 2000);
    } catch (error) {
      toast.error('Failed to copy');
    }
  };

  const handleEnablePortal = () => {
    if (!patient.email) {
      toast.error('Patient must have an email address to enable portal access');
      return;
    }
    if (window.confirm(`Enable patient portal access for ${patient.firstName} ${patient.lastName}?`)) {
      enablePortalMutation.mutate(patient._id);
    }
  };

  const handleDisablePortal = () => {
    if (window.confirm(`Disable patient portal access for ${patient.firstName} ${patient.lastName}?`)) {
      disablePortalMutation.mutate(patient._id);
    }
  };

  const handleResetPassword = () => {
    if (window.confirm(`Reset portal password for ${patient.firstName} ${patient.lastName}?`)) {
      resetPasswordMutation.mutate(patient._id);
    }
  };

  return (
    <div className="max-w-6xl mx-auto">
      <div className="mb-6 flex justify-between items-center">
        <div>
          <button
            onClick={() => navigate('/patients')}
            className="flex items-center gap-2 text-gray-600 hover:text-gray-900 mb-2"
          >
            <ArrowLeft className="w-4 h-4" />
            Back to Patients
          </button>
          <h1 className="text-3xl font-bold text-gray-900">
            {patient?.firstName} {patient?.lastName}
          </h1>
          <p className="text-gray-600 mt-1">Patient ID: {patient?.patientId}</p>
        </div>
        <div className="flex gap-3">
          {hasPermission('edit_patients') && (
            <Button
              variant="secondary"
              onClick={() => navigate(`/patients/${id}/edit`)}
              className="flex items-center gap-2"
            >
              <Edit2 className="w-4 h-4" />
              Edit
            </Button>
          )}
          {hasPermission('view_records') && (
            <Button
              variant="primary"
              onClick={() => navigate(`/records?patient=${id}`)}
              className="flex items-center gap-2"
            >
              <FileText className="w-4 h-4" />
              Medical Records
            </Button>
          )}
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        {/* Personal Information */}
        <div className="bg-white rounded-lg shadow-md p-6">
          <h2 className="text-xl font-semibold text-gray-900 mb-4">Personal Information</h2>
          <div className="space-y-3">
            <InfoItem label="Age" value={`${calculateAge(patient?.dateOfBirth)} years`} />
            <InfoItem label="Gender" value={patient?.gender} />
            <InfoItem label="Blood Type" value={patient?.bloodType || 'N/A'} />
            <InfoItem label="Date of Birth" value={new Date(patient?.dateOfBirth).toLocaleDateString()} />
          </div>
        </div>

        {/* Contact Information */}
        <div className="bg-white rounded-lg shadow-md p-6">
          <h2 className="text-xl font-semibold text-gray-900 mb-4">Contact Information</h2>
          <div className="space-y-3">
            <InfoItem label="Phone" value={patient?.phone || 'N/A'} />
            <InfoItem label="Email" value={patient?.email || 'N/A'} />
            <InfoItem label="Address" value={patient?.address || 'N/A'} multiline />
          </div>
        </div>

        {/* Emergency Contact */}
        <div className="bg-white rounded-lg shadow-md p-6">
          <h2 className="text-xl font-semibold text-gray-900 mb-4">Emergency Contact</h2>
          <div className="space-y-3">
            <InfoItem label="Name" value={patient?.emergencyContactName || 'N/A'} />
            <InfoItem label="Phone" value={patient?.emergencyContactPhone || 'N/A'} />
            <InfoItem label="Relation" value={patient?.emergencyContactRelation || 'N/A'} />
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6 mt-6">
        {/* Medical Information */}
        <div className="bg-white rounded-lg shadow-md p-6">
          <h2 className="text-xl font-semibold text-gray-900 mb-4">Medical Information</h2>

          <div className="mb-4">
            <h3 className="text-sm font-medium text-gray-700 mb-2">Allergies</h3>
            {patient?.allergies && parseJsonField(patient.allergies).length > 0 ? (
              <div className="flex flex-wrap gap-2">
                {parseJsonField(patient.allergies).map((allergy, index) => (
                  <span
                    key={index}
                    className="px-3 py-1 bg-red-100 text-red-800 rounded-full text-sm"
                  >
                    {allergy}
                  </span>
                ))}
              </div>
            ) : (
              <p className="text-gray-500 text-sm">No known allergies</p>
            )}
          </div>

          <div>
            <h3 className="text-sm font-medium text-gray-700 mb-2">Chronic Conditions</h3>
            {patient?.chronicConditions && parseJsonField(patient.chronicConditions).length > 0 ? (
              <div className="flex flex-wrap gap-2">
                {parseJsonField(patient.chronicConditions).map((condition, index) => (
                  <span
                    key={index}
                    className="px-3 py-1 bg-yellow-100 text-yellow-800 rounded-full text-sm"
                  >
                    {condition}
                  </span>
                ))}
              </div>
            ) : (
              <p className="text-gray-500 text-sm">No chronic conditions</p>
            )}
          </div>
        </div>

        {/* Insurance Information */}
        <div className="bg-white rounded-lg shadow-md p-6">
          <h2 className="text-xl font-semibold text-gray-900 mb-4">Insurance Information</h2>
          <div className="space-y-3">
            <InfoItem label="Provider" value={patient?.insuranceProvider || 'N/A'} />
            <InfoItem label="Policy Number" value={patient?.insurancePolicyNumber || 'N/A'} />
          </div>
        </div>
      </div>

      {/* Patient Portal Management */}
      {hasPermission('manage_users') && (
        <div className="mt-6 bg-white rounded-lg shadow-md p-6">
          <div className="flex items-center gap-3 mb-4">
            <Shield className="w-6 h-6 text-primary-600" />
            <h2 className="text-xl font-semibold text-gray-900">Patient Portal Access</h2>
          </div>

          <div className="flex items-center justify-between mb-4 p-4 bg-gray-50 rounded-lg">
            <div>
              <p className="font-medium text-gray-900">
                Status:{' '}
                <span className={patient?.portalEnabled ? 'text-green-600' : 'text-gray-500'}>
                  {patient?.portalEnabled ? 'Enabled' : 'Disabled'}
                </span>
              </p>
              {patient?.portalEnabled && patient?.portalUsername && (
                <p className="text-sm text-gray-600 mt-1">
                  Username: <span className="font-mono">{patient.portalUsername}</span>
                </p>
              )}
            </div>

            <div className="flex gap-2">
              {!patient?.portalEnabled ? (
                <Button
                  variant="primary"
                  onClick={handleEnablePortal}
                  disabled={enablePortalMutation.isPending}
                  className="flex items-center gap-2"
                >
                  <Shield className="w-4 h-4" />
                  {enablePortalMutation.isPending ? 'Enabling...' : 'Enable Portal'}
                </Button>
              ) : (
                <>
                  <Button
                    variant="secondary"
                    onClick={handleResetPassword}
                    disabled={resetPasswordMutation.isPending}
                    className="flex items-center gap-2"
                  >
                    <KeyRound className="w-4 h-4" />
                    {resetPasswordMutation.isPending ? 'Resetting...' : 'Reset Password'}
                  </Button>
                  <Button
                    variant="danger"
                    onClick={handleDisablePortal}
                    disabled={disablePortalMutation.isPending}
                    className="flex items-center gap-2"
                  >
                    <ShieldOff className="w-4 h-4" />
                    {disablePortalMutation.isPending ? 'Disabling...' : 'Disable Portal'}
                  </Button>
                </>
              )}
            </div>
          </div>

          {!patient?.email && (
            <div className="bg-yellow-50 border-l-4 border-yellow-400 p-4 rounded">
              <p className="text-sm text-yellow-800">
                Patient must have an email address to enable portal access. Please update patient information first.
              </p>
            </div>
          )}

          <div className="mt-4 text-sm text-gray-600">
            <p className="mb-2">
              <strong>About Patient Portal:</strong>
            </p>
            <ul className="list-disc list-inside space-y-1 text-gray-600">
              <li>Enables patients to view their medical records online</li>
              <li>Secure login credentials will be sent to patient's email</li>
              <li>Patients must change password on first login</li>
              <li>All portal access is logged for HIPAA compliance</li>
            </ul>
          </div>
        </div>
      )}

      {/* Credentials Modal */}
      {showCredentialsModal && credentials && (
        <Modal
          isOpen={showCredentialsModal}
          onClose={() => {
            setShowCredentialsModal(false);
            setCredentials(null);
          }}
          title="Patient Portal Credentials"
        >
          <div className="space-y-4">
            <div className="bg-blue-50 border-l-4 border-blue-400 p-4 rounded">
              <p className="text-sm text-blue-800 font-medium mb-2">
                Credentials have been sent to the patient's email.
              </p>
              <p className="text-sm text-blue-700">
                Keep these credentials secure as a backup. The patient will be required to change their password on first login.
              </p>
            </div>

            <div className="space-y-3">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Patient ID</label>
                <div className="flex items-center gap-2">
                  <input
                    type="text"
                    value={credentials.patientId}
                    readOnly
                    className="flex-1 px-3 py-2 border border-gray-300 rounded-lg bg-gray-50 font-mono text-sm"
                  />
                  <button
                    onClick={() => handleCopy(credentials.patientId, 'patientId')}
                    className="p-2 text-gray-600 hover:text-gray-900 hover:bg-gray-100 rounded"
                  >
                    {copiedField === 'patientId' ? (
                      <CheckCircle2 className="w-5 h-5 text-green-600" />
                    ) : (
                      <Copy className="w-5 h-5" />
                    )}
                  </button>
                </div>
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Username</label>
                <div className="flex items-center gap-2">
                  <input
                    type="text"
                    value={credentials.username}
                    readOnly
                    className="flex-1 px-3 py-2 border border-gray-300 rounded-lg bg-gray-50 font-mono text-sm"
                  />
                  <button
                    onClick={() => handleCopy(credentials.username, 'username')}
                    className="p-2 text-gray-600 hover:text-gray-900 hover:bg-gray-100 rounded"
                  >
                    {copiedField === 'username' ? (
                      <CheckCircle2 className="w-5 h-5 text-green-600" />
                    ) : (
                      <Copy className="w-5 h-5" />
                    )}
                  </button>
                </div>
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Temporary Password</label>
                <div className="flex items-center gap-2">
                  <input
                    type="text"
                    value={credentials.temporaryPassword}
                    readOnly
                    className="flex-1 px-3 py-2 border border-gray-300 rounded-lg bg-gray-50 font-mono text-sm"
                  />
                  <button
                    onClick={() => handleCopy(credentials.temporaryPassword, 'password')}
                    className="p-2 text-gray-600 hover:text-gray-900 hover:bg-gray-100 rounded"
                  >
                    {copiedField === 'password' ? (
                      <CheckCircle2 className="w-5 h-5 text-green-600" />
                    ) : (
                      <Copy className="w-5 h-5" />
                    )}
                  </button>
                </div>
              </div>
            </div>

            <div className="mt-6 flex justify-end">
              <Button
                variant="primary"
                onClick={() => {
                  setShowCredentialsModal(false);
                  setCredentials(null);
                }}
              >
                Done
              </Button>
            </div>
          </div>
        </Modal>
      )}
    </div>
  );
};

const InfoItem = ({ label, value, multiline = false }) => (
  <div>
    <p className="text-sm font-medium text-gray-600">{label}</p>
    <p className={`text-gray-900 ${multiline ? '' : 'truncate'}`}>{value}</p>
  </div>
);

export default PatientView;
