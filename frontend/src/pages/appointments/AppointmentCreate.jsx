import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useQuery, useMutation } from '@tanstack/react-query';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { Calendar, Clock, User, MapPin, FileText, Save, ArrowLeft, Search } from 'lucide-react';
import Button from '../../components/common/Button';
import Input from '../../components/common/Input';
import apiClient from '../../api/client';
import toast from 'react-hot-toast';

const appointmentSchema = z.object({
  patientId: z.string().min(1, 'Patient is required'),
  appointmentDate: z.string().min(1, 'Date is required'),
  appointmentTime: z.string().regex(/^([0-1][0-9]|2[0-3]):[0-5][0-9]$/, 'Invalid time format (HH:MM)'),
  duration: z.number().min(15).max(480).optional(),
  appointmentType: z.string().min(1, 'Appointment type is required'),
  department: z.string().optional(),
  providerName: z.string().min(2, 'Provider name is required'),
  location: z.string().optional(),
  reasonForVisit: z.string().optional(),
  staffNotes: z.string().optional(),
});

const AppointmentCreate = () => {
  const navigate = useNavigate();
  const [searchTerm, setSearchTerm] = useState('');
  const [showPatientSearch, setShowPatientSearch] = useState(false);
  const [selectedPatient, setSelectedPatient] = useState(null);

  const {
    register,
    handleSubmit,
    setValue,
    formState: { errors },
  } = useForm({
    resolver: zodResolver(appointmentSchema),
    defaultValues: {
      duration: 30,
      appointmentDate: new Date().toISOString().split('T')[0],
    },
  });

  // Search patients
  const { data: patientsData } = useQuery({
    queryKey: ['patients-search', searchTerm],
    queryFn: async () => {
      if (!searchTerm || searchTerm.length < 2) return { patients: [] };
      const response = await apiClient.get('/patients', {
        params: { search: searchTerm, limit: 10 },
      });
      return response.data.data;
    },
    enabled: searchTerm.length >= 2,
  });

  // Create appointment mutation
  const createMutation = useMutation({
    mutationFn: async (data) => {
      const response = await apiClient.post('/appointments', data);
      return response.data;
    },
    onSuccess: () => {
      toast.success('Appointment created successfully');
      navigate('/appointments');
    },
    onError: (error) => {
      toast.error(error.response?.data?.error?.message || 'Failed to create appointment');
    },
  });

  const onSubmit = (data) => {
    createMutation.mutate(data);
  };

  const handleSelectPatient = (patient) => {
    setSelectedPatient(patient);
    setValue('patientId', patient._id);
    setShowPatientSearch(false);
    setSearchTerm('');
  };

  return (
    <div className="p-6">
      {/* Header */}
      <div className="mb-6">
        <button
          onClick={() => navigate('/appointments')}
          className="flex items-center gap-2 text-gray-600 hover:text-gray-900 mb-4"
        >
          <ArrowLeft className="w-4 h-4" />
          Back to Appointments
        </button>
        <h1 className="text-2xl font-bold text-gray-900">Create New Appointment</h1>
        <p className="text-gray-600 mt-1">Schedule a new appointment for a patient</p>
      </div>

      <form onSubmit={handleSubmit(onSubmit)} className="max-w-4xl">
        <div className="bg-white rounded-lg shadow-md p-6 space-y-6">
          {/* Patient Selection */}
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">
              Patient *
            </label>
            {selectedPatient ? (
              <div className="flex items-center justify-between p-4 border border-gray-300 rounded-lg bg-gray-50">
                <div>
                  <p className="font-medium text-gray-900">
                    {selectedPatient.firstName} {selectedPatient.lastName}
                  </p>
                  <p className="text-sm text-gray-600">ID: {selectedPatient.patientId}</p>
                  {selectedPatient.phone && (
                    <p className="text-sm text-gray-600">Phone: {selectedPatient.phone}</p>
                  )}
                </div>
                <Button
                  type="button"
                  variant="secondary"
                  size="sm"
                  onClick={() => {
                    setSelectedPatient(null);
                    setValue('patientId', '');
                  }}
                >
                  Change
                </Button>
              </div>
            ) : (
              <div>
                <div className="relative">
                  <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 w-5 h-5" />
                  <input
                    type="text"
                    placeholder="Search by name or patient ID..."
                    value={searchTerm}
                    onChange={(e) => {
                      setSearchTerm(e.target.value);
                      setShowPatientSearch(true);
                    }}
                    onFocus={() => setShowPatientSearch(true)}
                    className="pl-10 pr-4 py-2 w-full border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-600 focus:border-transparent outline-none"
                  />
                </div>

                {/* Search Results */}
                {showPatientSearch && patientsData?.patients && patientsData.patients.length > 0 && (
                  <div className="mt-2 border border-gray-300 rounded-lg bg-white shadow-lg max-h-60 overflow-y-auto">
                    {patientsData.patients.map((patient) => (
                      <button
                        key={patient._id}
                        type="button"
                        onClick={() => handleSelectPatient(patient)}
                        className="w-full p-3 text-left hover:bg-gray-50 border-b border-gray-100 last:border-0"
                      >
                        <p className="font-medium text-gray-900">
                          {patient.firstName} {patient.lastName}
                        </p>
                        <p className="text-sm text-gray-600">
                          ID: {patient.patientId}
                          {patient.phone && ` • ${patient.phone}`}
                        </p>
                      </button>
                    ))}
                  </div>
                )}
              </div>
            )}
            {errors.patientId && (
              <p className="mt-1 text-sm text-red-600">{errors.patientId.message}</p>
            )}
          </div>

          {/* Appointment Details */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {/* Date */}
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                <Calendar className="w-4 h-4 inline mr-2" />
                Date *
              </label>
              <input
                type="date"
                {...register('appointmentDate')}
                className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-600 focus:border-transparent outline-none"
              />
              {errors.appointmentDate && (
                <p className="mt-1 text-sm text-red-600">{errors.appointmentDate.message}</p>
              )}
            </div>

            {/* Time */}
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                <Clock className="w-4 h-4 inline mr-2" />
                Time * (24-hour format)
              </label>
              <input
                type="time"
                {...register('appointmentTime')}
                className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-600 focus:border-transparent outline-none"
              />
              {errors.appointmentTime && (
                <p className="mt-1 text-sm text-red-600">{errors.appointmentTime.message}</p>
              )}
            </div>

            {/* Duration */}
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Duration (minutes)
              </label>
              <input
                type="number"
                {...register('duration', { valueAsNumber: true })}
                min="15"
                max="480"
                step="15"
                className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-600 focus:border-transparent outline-none"
              />
              {errors.duration && (
                <p className="mt-1 text-sm text-red-600">{errors.duration.message}</p>
              )}
            </div>

            {/* Appointment Type */}
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                <FileText className="w-4 h-4 inline mr-2" />
                Appointment Type *
              </label>
              <select
                {...register('appointmentType')}
                className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-600 focus:border-transparent outline-none"
              >
                <option value="">Select type</option>
                <option value="Consultation">Consultation</option>
                <option value="Follow-up">Follow-up</option>
                <option value="Lab Test">Lab Test</option>
                <option value="Imaging">Imaging</option>
                <option value="Vaccination">Vaccination</option>
                <option value="Physical Exam">Physical Exam</option>
                <option value="Dental">Dental</option>
                <option value="Mental Health">Mental Health</option>
                <option value="Specialist Consultation">Specialist Consultation</option>
                <option value="Emergency">Emergency</option>
                <option value="Other">Other</option>
              </select>
              {errors.appointmentType && (
                <p className="mt-1 text-sm text-red-600">{errors.appointmentType.message}</p>
              )}
            </div>

            {/* Department */}
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Department
              </label>
              <select
                {...register('department')}
                className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-600 focus:border-transparent outline-none"
              >
                <option value="">Select department</option>
                <option value="General Practice">General Practice</option>
                <option value="Cardiology">Cardiology</option>
                <option value="Neurology">Neurology</option>
                <option value="Orthopedics">Orthopedics</option>
                <option value="Pediatrics">Pediatrics</option>
                <option value="Dermatology">Dermatology</option>
                <option value="Psychiatry">Psychiatry</option>
                <option value="Radiology">Radiology</option>
                <option value="Laboratory">Laboratory</option>
                <option value="Emergency">Emergency</option>
                <option value="Other">Other</option>
              </select>
            </div>

            {/* Provider Name */}
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                <User className="w-4 h-4 inline mr-2" />
                Provider Name *
              </label>
              <input
                type="text"
                {...register('providerName')}
                placeholder="Dr. Smith"
                className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-600 focus:border-transparent outline-none"
              />
              {errors.providerName && (
                <p className="mt-1 text-sm text-red-600">{errors.providerName.message}</p>
              )}
            </div>
          </div>

          {/* Location */}
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">
              <MapPin className="w-4 h-4 inline mr-2" />
              Location
            </label>
            <input
              type="text"
              {...register('location')}
              placeholder="Room 101, Building A"
              className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-600 focus:border-transparent outline-none"
            />
          </div>

          {/* Reason for Visit */}
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">
              Reason for Visit
            </label>
            <textarea
              {...register('reasonForVisit')}
              rows={3}
              placeholder="Brief description of the reason for the appointment..."
              className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-600 focus:border-transparent outline-none resize-none"
            />
          </div>

          {/* Staff Notes */}
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">
              Staff Notes (Internal)
            </label>
            <textarea
              {...register('staffNotes')}
              rows={3}
              placeholder="Internal notes (not visible to patient)..."
              className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-600 focus:border-transparent outline-none resize-none"
            />
          </div>

          {/* Actions */}
          <div className="flex gap-4 pt-4">
            <Button
              type="button"
              variant="secondary"
              onClick={() => navigate('/appointments')}
              className="flex-1"
            >
              Cancel
            </Button>
            <Button
              type="submit"
              disabled={createMutation.isPending}
              className="flex-1 flex items-center justify-center gap-2"
            >
              {createMutation.isPending ? (
                <>
                  <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-white"></div>
                  Creating...
                </>
              ) : (
                <>
                  <Save className="w-4 h-4" />
                  Create Appointment
                </>
              )}
            </Button>
          </div>
        </div>
      </form>
    </div>
  );
};

export default AppointmentCreate;
