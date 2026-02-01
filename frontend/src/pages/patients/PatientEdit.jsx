import React, { useState, useEffect } from 'react';
import { useNavigate, useParams, Link } from 'react-router-dom';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { useMutation, useQuery } from '@tanstack/react-query';
import toast from 'react-hot-toast';
import { ArrowLeft } from 'lucide-react';
import apiClient from '../../api/client';
import { patientSchema } from '../../schemas/patientSchemas';
import Button from '../../components/common/Button';
import Input from '../../components/common/Input';

const BLOOD_TYPES = ['A+', 'A-', 'B+', 'B-', 'AB+', 'AB-', 'O+', 'O-'];
const GENDERS = ['Male', 'Female', 'Other'];

const PatientEdit = () => {
  const navigate = useNavigate();
  const { id } = useParams();
  const [allergiesList, setAllergiesList] = useState([]);
  const [conditionsList, setConditionsList] = useState([]);

  const {
    register,
    handleSubmit,
    formState: { errors },
    reset,
  } = useForm({
    resolver: zodResolver(patientSchema),
  });

  // Fetch patient data
  const { data: patient, isLoading } = useQuery({
    queryKey: ['patient', id],
    queryFn: async () => {
      const response = await apiClient.get(`/patients/${id}`);
      return response.data.data;
    },
  });

  // Pre-populate form when patient data is loaded
  useEffect(() => {
    if (patient) {
      // Format date of birth for input field
      const dob = patient.dateOfBirth ? new Date(patient.dateOfBirth).toISOString().split('T')[0] : '';

      reset({
        firstName: patient.firstName || '',
        lastName: patient.lastName || '',
        dateOfBirth: dob,
        gender: patient.gender || '',
        bloodType: patient.bloodType || '',
        phone: patient.phone || '',
        email: patient.email || '',
        address: patient.address || '',
        emergencyContactName: patient.emergencyContactName || '',
        emergencyContactPhone: patient.emergencyContactPhone || '',
        emergencyContactRelation: patient.emergencyContactRelation || '',
        insuranceProvider: patient.insuranceProvider || '',
        insurancePolicyNumber: patient.insurancePolicyNumber || '',
      });

      // Set allergies and conditions
      if (patient.allergies && Array.isArray(patient.allergies)) {
        setAllergiesList(patient.allergies);
      }
      if (patient.chronicConditions && Array.isArray(patient.chronicConditions)) {
        setConditionsList(patient.chronicConditions);
      }
    }
  }, [patient, reset]);

  const updatePatient = useMutation({
    mutationFn: async (data) => {
      const payload = {
        ...data,
        allergies: allergiesList,
        chronicConditions: conditionsList,
      };
      const response = await apiClient.put(`/patients/${id}`, payload);
      return response.data;
    },
    onSuccess: (data) => {
      toast.success('Patient updated successfully!');
      navigate(`/patients/${id}`);
    },
    onError: (error) => {
      toast.error(error.response?.data?.error || 'Failed to update patient');
    },
  });

  const onSubmit = (data) => {
    updatePatient.mutate(data);
  };

  const addAllergy = () => {
    const input = document.getElementById('allergy-input');
    if (input.value.trim()) {
      setAllergiesList([...allergiesList, input.value.trim()]);
      input.value = '';
    }
  };

  const addCondition = () => {
    const input = document.getElementById('condition-input');
    if (input.value.trim()) {
      setConditionsList([...conditionsList, input.value.trim()]);
      input.value = '';
    }
  };

  if (isLoading) {
    return (
      <div className="p-6">
        <div className="text-center py-12">
          <div className="inline-block animate-spin rounded-full h-8 w-8 border-b-2 border-indigo-600"></div>
          <p className="mt-2 text-gray-600">Loading patient data...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="p-6">
      {/* Breadcrumb */}
      <div className="mb-4 text-sm text-gray-600">
        <Link to="/dashboard" className="hover:text-indigo-600">Dashboard</Link>
        <span className="mx-2">/</span>
        <Link to="/patients" className="hover:text-indigo-600">Patients</Link>
        <span className="mx-2">/</span>
        <Link to={`/patients/${id}`} className="hover:text-indigo-600">{patient?.patientId}</Link>
        <span className="mx-2">/</span>
        <span className="text-gray-900 font-medium">Edit</span>
      </div>

      {/* Header */}
      <div className="mb-6 flex items-center gap-4">
        <button
          onClick={() => navigate(`/patients/${id}`)}
          className="p-2 hover:bg-gray-100 rounded-lg transition"
        >
          <ArrowLeft className="w-5 h-5" />
        </button>
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Edit Patient</h1>
          <p className="text-gray-600 mt-1">
            {patient?.firstName} {patient?.lastName} ({patient?.patientId})
          </p>
        </div>
      </div>

      <form onSubmit={handleSubmit(onSubmit)} className="bg-white rounded-lg shadow-md p-6 space-y-6">
        {/* Personal Information */}
        <div>
          <h2 className="text-xl font-semibold text-gray-900 mb-4">Personal Information</h2>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <Input
              label="First Name *"
              {...register('firstName')}
              error={errors.firstName?.message}
            />
            <Input
              label="Last Name *"
              {...register('lastName')}
              error={errors.lastName?.message}
            />
            <Input
              label="Date of Birth *"
              type="date"
              {...register('dateOfBirth')}
              error={errors.dateOfBirth?.message}
            />
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Gender *</label>
              <select
                {...register('gender')}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-500"
              >
                <option value="">Select Gender</option>
                {GENDERS.map((gender) => (
                  <option key={gender} value={gender}>{gender}</option>
                ))}
              </select>
              {errors.gender && <p className="mt-1 text-sm text-red-600">{errors.gender.message}</p>}
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Blood Type</label>
              <select
                {...register('bloodType')}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-500"
              >
                <option value="">Select Blood Type</option>
                {BLOOD_TYPES.map((type) => (
                  <option key={type} value={type}>{type}</option>
                ))}
              </select>
            </div>
          </div>
        </div>

        {/* Contact Information */}
        <div>
          <h2 className="text-xl font-semibold text-gray-900 mb-4">Contact Information</h2>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <Input
              label="Phone"
              type="tel"
              {...register('phone')}
              error={errors.phone?.message}
            />
            <Input
              label="Email"
              type="email"
              {...register('email')}
              error={errors.email?.message}
            />
            <div className="md:col-span-2">
              <Input
                label="Address"
                {...register('address')}
                error={errors.address?.message}
              />
            </div>
          </div>
        </div>

        {/* Emergency Contact */}
        <div>
          <h2 className="text-xl font-semibold text-gray-900 mb-4">Emergency Contact</h2>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <Input
              label="Name"
              {...register('emergencyContactName')}
              error={errors.emergencyContactName?.message}
            />
            <Input
              label="Phone"
              type="tel"
              {...register('emergencyContactPhone')}
              error={errors.emergencyContactPhone?.message}
            />
            <Input
              label="Relation"
              {...register('emergencyContactRelation')}
              error={errors.emergencyContactRelation?.message}
            />
          </div>
        </div>

        {/* Medical Information */}
        <div>
          <h2 className="text-xl font-semibold text-gray-900 mb-4">Medical Information</h2>

          <div className="mb-4">
            <label className="block text-sm font-medium text-gray-700 mb-1">Allergies</label>
            <div className="flex gap-2">
              <input
                id="allergy-input"
                type="text"
                className="flex-1 px-3 py-2 border border-gray-300 rounded-lg"
                placeholder="Enter allergy"
              />
              <Button type="button" variant="secondary" onClick={addAllergy}>Add</Button>
            </div>
            <div className="flex flex-wrap gap-2 mt-2">
              {allergiesList.map((allergy, index) => (
                <span
                  key={index}
                  className="px-3 py-1 bg-red-100 text-red-800 rounded-full text-sm flex items-center gap-2"
                >
                  {allergy}
                  <button
                    type="button"
                    onClick={() => setAllergiesList(allergiesList.filter((_, i) => i !== index))}
                    className="text-red-600 hover:text-red-800"
                  >
                    ×
                  </button>
                </span>
              ))}
            </div>
          </div>

          <div className="mb-4">
            <label className="block text-sm font-medium text-gray-700 mb-1">Chronic Conditions</label>
            <div className="flex gap-2">
              <input
                id="condition-input"
                type="text"
                className="flex-1 px-3 py-2 border border-gray-300 rounded-lg"
                placeholder="Enter condition"
              />
              <Button type="button" variant="secondary" onClick={addCondition}>Add</Button>
            </div>
            <div className="flex flex-wrap gap-2 mt-2">
              {conditionsList.map((condition, index) => (
                <span
                  key={index}
                  className="px-3 py-1 bg-yellow-100 text-yellow-800 rounded-full text-sm flex items-center gap-2"
                >
                  {condition}
                  <button
                    type="button"
                    onClick={() => setConditionsList(conditionsList.filter((_, i) => i !== index))}
                    className="text-yellow-600 hover:text-yellow-800"
                  >
                    ×
                  </button>
                </span>
              ))}
            </div>
          </div>
        </div>

        {/* Insurance Information */}
        <div>
          <h2 className="text-xl font-semibold text-gray-900 mb-4">Insurance Information</h2>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <Input
              label="Insurance Provider"
              {...register('insuranceProvider')}
              error={errors.insuranceProvider?.message}
            />
            <Input
              label="Policy Number"
              {...register('insurancePolicyNumber')}
              error={errors.insurancePolicyNumber?.message}
            />
          </div>
        </div>

        {/* Actions */}
        <div className="flex gap-4">
          <Button
            type="submit"
            variant="primary"
            loading={updatePatient.isPending}
          >
            Update Patient
          </Button>
          <Button
            type="button"
            variant="secondary"
            onClick={() => navigate(`/patients/${id}`)}
          >
            Cancel
          </Button>
        </div>
      </form>
    </div>
  );
};

export default PatientEdit;
