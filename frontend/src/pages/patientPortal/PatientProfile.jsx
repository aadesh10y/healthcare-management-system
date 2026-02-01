import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { ArrowLeft, User, Save } from 'lucide-react';
import Button from '../../components/common/Button';
import Input from '../../components/common/Input';
import PatientHeader from '../../components/layout/PatientHeader';
import { usePatientAuthStore } from '../../store/patientAuthStore';
import { usePatientProfile, useUpdatePatientProfile } from '../../hooks/patient-portal/usePatientProfile';

const PatientProfile = () => {
  const navigate = useNavigate();
  const { patient, isAuthenticated } = usePatientAuthStore();
  const [formData, setFormData] = useState({
    phone: '',
    email: '',
    address: '',
  });

  // Redirect if not authenticated
  useEffect(() => {
    if (!isAuthenticated) {
      navigate('/patient/login');
    }
  }, [isAuthenticated, navigate]);

  // Use custom hooks
  const { data: profile, isLoading } = usePatientProfile();
  const updateMutation = useUpdatePatientProfile();

  // Populate form data when profile loads
  useEffect(() => {
    if (profile) {
      setFormData({
        phone: profile.phone || '',
        email: profile.email || '',
        address: profile.address || '',
      });
    }
  }, [profile]);


  const handleSubmit = (e) => {
    e.preventDefault();
    updateMutation.mutate(formData);
  };

  const handleChange = (e) => {
    setFormData({
      ...formData,
      [e.target.name]: e.target.value,
    });
  };

  if (!isAuthenticated || !patient) {
    return null;
  }

  return (
    <div className="min-h-screen bg-gray-50">
      <PatientHeader
        title="My Profile"
        subtitle="Update your contact information"
        showBackButton={true}
      />

      {/* Content */}
      <main className="max-w-3xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <button
          onClick={() => navigate('/patient/dashboard')}
          className="flex items-center gap-2 text-gray-600 hover:text-gray-900 mb-6"
        >
          <ArrowLeft className="w-4 h-4" />
          Back to Dashboard
        </button>

        <div className="bg-white rounded-lg shadow-md p-6">
          <div className="flex items-center gap-3 mb-6">
            <User className="w-6 h-6 text-primary-600" />
            <h1 className="text-2xl font-bold text-gray-900">My Profile</h1>
          </div>

          {isLoading ? (
            <div className="text-center py-8">Loading...</div>
          ) : (
            <>
              {/* Read-Only Information */}
              <div className="mb-8 p-4 bg-gray-50 rounded-lg">
                <h2 className="font-semibold text-gray-900 mb-4">Personal Information</h2>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <InfoItem label="Patient ID" value={profile?.patientId} />
                  <InfoItem
                    label="Name"
                    value={`${profile?.firstName} ${profile?.lastName}`}
                  />
                  <InfoItem
                    label="Date of Birth"
                    value={new Date(profile?.dateOfBirth).toLocaleDateString()}
                  />
                  <InfoItem label="Gender" value={profile?.gender} />
                  <InfoItem label="Blood Type" value={profile?.bloodType || 'Not recorded'} />
                </div>
                <p className="text-xs text-gray-500 mt-4">
                  Contact your healthcare provider to update personal information
                </p>
              </div>

              {/* Editable Contact Information */}
              <form onSubmit={handleSubmit} className="space-y-4">
                <h2 className="font-semibold text-gray-900 mb-4">Contact Information</h2>

                <Input
                  label="Phone Number"
                  name="phone"
                  type="tel"
                  value={formData.phone}
                  onChange={handleChange}
                  placeholder="Enter your phone number"
                />

                <Input
                  label="Email Address"
                  name="email"
                  type="email"
                  value={formData.email}
                  onChange={handleChange}
                  placeholder="Enter your email address"
                />

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    Address
                  </label>
                  <textarea
                    name="address"
                    value={formData.address}
                    onChange={handleChange}
                    rows={3}
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-transparent"
                    placeholder="Enter your address"
                  />
                </div>

                <div className="flex justify-end gap-2 pt-4">
                  <Button
                    type="button"
                    variant="secondary"
                    onClick={() => navigate('/patient/dashboard')}
                  >
                    Cancel
                  </Button>
                  <Button
                    type="submit"
                    variant="primary"
                    disabled={updateMutation.isPending}
                    className="flex items-center gap-2"
                  >
                    <Save className="w-4 h-4" />
                    {updateMutation.isPending ? 'Saving...' : 'Save Changes'}
                  </Button>
                </div>
              </form>

              {/* Medical Information */}
              {(profile?.allergies?.length > 0 || profile?.chronicConditions?.length > 0) && (
                <div className="mt-8 pt-8 border-t border-gray-200">
                  <h2 className="font-semibold text-gray-900 mb-4">Medical Information</h2>

                  {profile.allergies && profile.allergies.length > 0 && (
                    <div className="mb-4">
                      <p className="text-sm font-medium text-gray-700 mb-2">Allergies</p>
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

                  {profile.chronicConditions && profile.chronicConditions.length > 0 && (
                    <div>
                      <p className="text-sm font-medium text-gray-700 mb-2">
                        Chronic Conditions
                      </p>
                      <div className="flex flex-wrap gap-2">
                        {profile.chronicConditions.map((condition, index) => (
                          <span
                            key={index}
                            className="px-3 py-1 bg-blue-100 text-blue-800 rounded-full text-sm"
                          >
                            {condition}
                          </span>
                        ))}
                      </div>
                    </div>
                  )}

                  <p className="text-xs text-gray-500 mt-4">
                    Contact your healthcare provider to update medical information
                  </p>
                </div>
              )}

              {/* Emergency Contact */}
              {profile?.emergencyContact && (profile.emergencyContact.name || profile.emergencyContact.phone) && (
                <div className="mt-8 pt-8 border-t border-gray-200">
                  <h2 className="font-semibold text-gray-900 mb-4">Emergency Contact</h2>
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    {profile.emergencyContact.name && (
                      <InfoItem label="Name" value={profile.emergencyContact.name} />
                    )}
                    {profile.emergencyContact.phone && (
                      <InfoItem label="Phone" value={profile.emergencyContact.phone} />
                    )}
                    {profile.emergencyContact.relation && (
                      <InfoItem label="Relation" value={profile.emergencyContact.relation} />
                    )}
                  </div>
                  <p className="text-xs text-gray-500 mt-4">
                    Contact your healthcare provider to update emergency contact
                  </p>
                </div>
              )}
            </>
          )}
        </div>
      </main>
    </div>
  );
};

const InfoItem = ({ label, value }) => (
  <div>
    <p className="text-xs text-gray-600">{label}</p>
    <p className="text-sm font-medium text-gray-900">{value || 'Not provided'}</p>
  </div>
);

export default PatientProfile;
