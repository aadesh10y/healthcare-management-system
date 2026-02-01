import React, { useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  FileText,
  User,
  Activity,
  Calendar,
  AlertCircle,
} from 'lucide-react';
import Button from '../../components/common/Button';
import PatientHeader from '../../components/layout/PatientHeader';
import { usePatientAuthStore } from '../../store/patientAuthStore';
import { usePatientProfile } from '../../hooks/patient-portal/usePatientProfile';
import { usePatientRecords } from '../../hooks/patient-portal/usePatientRecords';
import { usePatientNextAppointment } from '../../hooks/patient-portal/usePatientAppointments';

const PatientDashboard = () => {
  const navigate = useNavigate();
  const { patient, isAuthenticated } = usePatientAuthStore();

  // Redirect if not authenticated
  useEffect(() => {
    if (!isAuthenticated) {
      navigate('/patient/login');
    }
  }, [isAuthenticated, navigate]);

  // Use custom hooks for data fetching
  const { data: profile } = usePatientProfile();
  const { data: recordsData } = usePatientRecords({ limit: 5 });
  const { data: nextAppointment } = usePatientNextAppointment();

  if (!isAuthenticated || !patient) {
    return null;
  }

  const latestRecords = recordsData?.records?.slice(0, 3) || [];
  const hasHighRisk = latestRecords.some(
    (record) =>
      record.riskAssessment?.diabetes?.category === 'High' ||
      record.riskAssessment?.diabetes?.category === 'Very High' ||
      record.riskAssessment?.cardiovascular?.category === 'High' ||
      record.riskAssessment?.cardiovascular?.category === 'Very High'
  );

  return (
    <div className="min-h-screen bg-gray-50">
      <PatientHeader />

      {/* Main Content */}
      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {/* High Risk Alert */}
        {hasHighRisk && (
          <div className="mb-6 bg-orange-50 border-l-4 border-orange-400 p-4 rounded-lg">
            <div className="flex items-start">
              <AlertCircle className="w-5 h-5 text-orange-400 mt-0.5 mr-3" />
              <div>
                <h3 className="text-sm font-medium text-orange-800">Health Alert</h3>
                <p className="text-sm text-orange-700 mt-1">
                  Your recent assessment shows high risk factors. Please consult with your healthcare
                  provider for personalized advice.
                </p>
              </div>
            </div>
          </div>
        )}

        {/* Next Appointment Widget */}
        {nextAppointment && (
          <div className="mb-6 bg-gradient-to-r from-blue-50 to-indigo-50 border border-blue-200 p-6 rounded-lg">
            <div className="flex items-start justify-between">
              <div className="flex items-start gap-4 flex-1">
                <div className="p-3 bg-blue-600 rounded-lg">
                  <Calendar className="w-6 h-6 text-white" />
                </div>
                <div className="flex-1">
                  <h3 className="text-lg font-semibold text-gray-900 mb-2">
                    Next Appointment
                  </h3>
                  <div className="space-y-1 text-sm text-gray-700">
                    <p className="font-medium text-base">{nextAppointment.appointmentType}</p>
                    <p>
                      <Calendar className="w-4 h-4 inline mr-2" />
                      {new Date(nextAppointment.appointmentDate).toLocaleDateString('en-US', {
                        weekday: 'long',
                        year: 'numeric',
                        month: 'long',
                        day: 'numeric',
                      })}
                    </p>
                    <p>
                      <User className="w-4 h-4 inline mr-2" />
                      Dr. {nextAppointment.providerName}
                    </p>
                  </div>
                </div>
              </div>
              <Button
                variant="secondary"
                size="sm"
                onClick={() => navigate('/patient/appointments')}
              >
                View All
              </Button>
            </div>
          </div>
        )}

        {/* Stats Cards */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-8">
          <StatCard
            title="Total Records"
            value={recordsData?.pagination?.total || 0}
            icon={<FileText className="w-6 h-6" />}
            color="blue"
          />
          <StatCard
            title="Patient ID"
            value={patient.patientId}
            icon={<User className="w-6 h-6" />}
            color="green"
            valueClassName="text-xl"
          />
          <StatCard
            title="Blood Type"
            value={patient.bloodType || 'Not recorded'}
            icon={<Activity className="w-6 h-6" />}
            color="purple"
            valueClassName="text-xl"
          />
        </div>

        {/* Quick Actions */}
        <div className="bg-white rounded-lg shadow-md p-6 mb-8">
          <h2 className="text-xl font-semibold text-gray-900 mb-4">Quick Actions</h2>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <Button
              variant="secondary"
              onClick={() => navigate('/patient/appointments')}
              className="flex items-center justify-center gap-2"
            >
              <Calendar className="w-5 h-5" />
              View Appointments
            </Button>
            <Button
              variant="secondary"
              onClick={() => navigate('/patient/records')}
              className="flex items-center justify-center gap-2"
            >
              <FileText className="w-5 h-5" />
              View Medical Records
            </Button>
            <Button
              variant="secondary"
              onClick={() => navigate('/patient/profile')}
              className="flex items-center justify-center gap-2"
            >
              <User className="w-5 h-5" />
              Update Profile
            </Button>
          </div>
        </div>

        {/* Patient Information */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {/* Profile Summary */}
          <div className="bg-white rounded-lg shadow-md p-6">
            <h2 className="text-lg font-semibold text-gray-900 mb-4 flex items-center gap-2">
              <User className="w-5 h-5" />
              Profile Information
            </h2>
            {profile ? (
              <div className="space-y-3">
                <InfoItem label="Name" value={`${profile.firstName} ${profile.lastName}`} />
                <InfoItem label="Date of Birth" value={new Date(profile.dateOfBirth).toLocaleDateString()} />
                <InfoItem label="Gender" value={profile.gender} />
                <InfoItem label="Blood Type" value={profile.bloodType || 'Not recorded'} />
                {profile.phone && <InfoItem label="Phone" value={profile.phone} />}
                {profile.email && <InfoItem label="Email" value={profile.email} />}
              </div>
            ) : (
              <p className="text-gray-500">Loading...</p>
            )}
          </div>

          {/* Recent Records */}
          <div className="lg:col-span-2 bg-white rounded-lg shadow-md p-6">
            <div className="flex justify-between items-center mb-4">
              <h2 className="text-lg font-semibold text-gray-900 flex items-center gap-2">
                <FileText className="w-5 h-5" />
                Recent Medical Records
              </h2>
              <Button
                variant="ghost"
                size="sm"
                onClick={() => navigate('/patient/records')}
              >
                View All
              </Button>
            </div>

            {latestRecords.length > 0 ? (
              <div className="space-y-4">
                {latestRecords.map((record) => (
                  <div
                    key={record._id}
                    className="border border-gray-200 rounded-lg p-4 hover:bg-gray-50 cursor-pointer"
                    onClick={() => navigate(`/patient/records/${record._id}`)}
                  >
                    <div className="flex justify-between items-start mb-2">
                      <div>
                        <div className="flex items-center gap-2 mb-1">
                          <Calendar className="w-4 h-4 text-gray-400" />
                          <span className="text-sm text-gray-600">
                            {new Date(record.visitDate).toLocaleDateString()}
                          </span>
                        </div>
                        <h3 className="font-medium text-gray-900">{record.recordType}</h3>
                      </div>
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
                            className={`px-2 py-1 rounded text-xs font-medium ${getRiskBadgeColor(
                              record.riskAssessment.diabetes.category
                            )}`}
                          >
                            Diabetes: {record.riskAssessment.diabetes.category}
                          </span>
                        )}
                        {record.riskAssessment.cardiovascular && (
                          <span
                            className={`px-2 py-1 rounded text-xs font-medium ${getRiskBadgeColor(
                              record.riskAssessment.cardiovascular.category
                            )}`}
                          >
                            CV: {record.riskAssessment.cardiovascular.category}
                          </span>
                        )}
                      </div>
                    )}
                  </div>
                ))}
              </div>
            ) : (
              <p className="text-center text-gray-500 py-8">No medical records found</p>
            )}
          </div>
        </div>

        {/* Health Tips */}
        {profile?.allergies && profile.allergies.length > 0 && (
          <div className="mt-6 bg-yellow-50 rounded-lg p-6 border border-yellow-200">
            <h3 className="font-semibold text-yellow-900 mb-2 flex items-center gap-2">
              <AlertCircle className="w-5 h-5" />
              Allergies
            </h3>
            <div className="flex flex-wrap gap-2">
              {profile.allergies.map((allergy, index) => (
                <span
                  key={index}
                  className="px-3 py-1 bg-yellow-100 text-yellow-800 rounded-full text-sm"
                >
                  {allergy}
                </span>
              ))}
            </div>
          </div>
        )}
      </main>
    </div>
  );
};

const StatCard = ({ title, value, icon, color, valueClassName = 'text-3xl' }) => {
  const colors = {
    blue: 'bg-blue-100 text-blue-600',
    green: 'bg-green-100 text-green-600',
    purple: 'bg-purple-100 text-purple-600',
  };

  return (
    <div className="bg-white rounded-lg shadow-md p-6">
      <div className="flex items-center justify-between">
        <div>
          <p className="text-sm font-medium text-gray-600">{title}</p>
          <p className={`${valueClassName} font-bold text-gray-900 mt-2`}>{value}</p>
        </div>
        <div className={`p-3 rounded-full ${colors[color]}`}>{icon}</div>
      </div>
    </div>
  );
};

const InfoItem = ({ label, value }) => (
  <div>
    <p className="text-xs text-gray-600">{label}</p>
    <p className="text-sm font-medium text-gray-900">{value}</p>
  </div>
);

const getRiskBadgeColor = (category) => {
  const colors = {
    'Very Low': 'bg-green-100 text-green-800',
    Low: 'bg-green-100 text-green-800',
    Moderate: 'bg-yellow-100 text-yellow-800',
    High: 'bg-orange-100 text-orange-800',
    'Very High': 'bg-red-100 text-red-800',
    Unknown: 'bg-gray-100 text-gray-800',
  };
  return colors[category] || colors.Unknown;
};

export default PatientDashboard;
