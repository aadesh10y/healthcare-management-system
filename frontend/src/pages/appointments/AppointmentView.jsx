import React, { useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { useForm } from 'react-hook-form';
import {
  Calendar,
  Clock,
  User,
  MapPin,
  FileText,
  ArrowLeft,
  Edit,
  Save,
  X,
  Trash2,
  CheckCircle,
} from 'lucide-react';
import Button from '../../components/common/Button';
import Modal from '../../components/common/Modal';
import apiClient from '../../api/client';
import { useAuthStore } from '../../store/authStore';
import toast from 'react-hot-toast';

const AppointmentView = () => {
  const { id } = useParams();
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const { hasPermission } = useAuthStore();
  const [isEditing, setIsEditing] = useState(false);
  const [showCancelModal, setShowCancelModal] = useState(false);
  const [cancellationReason, setCancellationReason] = useState('');

  const { register, handleSubmit, reset } = useForm();

  // Fetch appointment
  const { data: appointment, isLoading } = useQuery({
    queryKey: ['appointment', id],
    queryFn: async () => {
      const response = await apiClient.get(`/appointments/${id}`);
      return response.data.data;
    },
  });

  // Update appointment mutation
  const updateMutation = useMutation({
    mutationFn: async (data) => {
      const response = await apiClient.put(`/appointments/${id}`, data);
      return response.data;
    },
    onSuccess: () => {
      toast.success('Appointment updated successfully');
      setIsEditing(false);
      queryClient.invalidateQueries(['appointment', id]);
      queryClient.invalidateQueries(['appointments']);
    },
    onError: (error) => {
      toast.error(error.response?.data?.error?.message || 'Failed to update appointment');
    },
  });

  // Cancel appointment mutation
  const cancelMutation = useMutation({
    mutationFn: async () => {
      const response = await apiClient.delete(`/appointments/${id}`, {
        data: { cancellationReason },
      });
      return response.data;
    },
    onSuccess: () => {
      toast.success('Appointment cancelled successfully');
      setShowCancelModal(false);
      queryClient.invalidateQueries(['appointment', id]);
      queryClient.invalidateQueries(['appointments']);
    },
    onError: (error) => {
      toast.error(error.response?.data?.error?.message || 'Failed to cancel appointment');
    },
  });

  const onSubmit = (data) => {
    // Only include changed fields
    const updates = {};
    if (data.appointmentDate) updates.appointmentDate = data.appointmentDate;
    if (data.appointmentTime) updates.appointmentTime = data.appointmentTime;
    if (data.duration) updates.duration = parseInt(data.duration);
    if (data.appointmentType) updates.appointmentType = data.appointmentType;
    if (data.department) updates.department = data.department;
    if (data.providerName) updates.providerName = data.providerName;
    if (data.location !== undefined) updates.location = data.location;
    if (data.reasonForVisit !== undefined) updates.reasonForVisit = data.reasonForVisit;
    if (data.staffNotes !== undefined) updates.staffNotes = data.staffNotes;
    if (data.status) updates.status = data.status;

    updateMutation.mutate(updates);
  };

  const handleCancelAppointment = () => {
    if (!cancellationReason.trim()) {
      toast.error('Please provide a cancellation reason');
      return;
    }
    cancelMutation.mutate();
  };

  const getStatusColor = (status) => {
    const colors = {
      Scheduled: 'bg-blue-100 text-blue-800',
      Confirmed: 'bg-green-100 text-green-800',
      'Checked In': 'bg-purple-100 text-purple-800',
      'In Progress': 'bg-yellow-100 text-yellow-800',
      Completed: 'bg-gray-100 text-gray-800',
      Cancelled: 'bg-red-100 text-red-800',
      'No Show': 'bg-orange-100 text-orange-800',
    };
    return colors[status] || 'bg-gray-100 text-gray-800';
  };

  const formatDate = (date) => {
    return new Date(date).toLocaleDateString('en-US', {
      weekday: 'long',
      year: 'numeric',
      month: 'long',
      day: 'numeric',
    });
  };

  const formatTime = (time) => {
    const [hours, minutes] = time.split(':');
    const hour = parseInt(hours);
    const ampm = hour >= 12 ? 'PM' : 'AM';
    const hour12 = hour % 12 || 12;
    return `${hour12}:${minutes} ${ampm}`;
  };

  if (isLoading) {
    return (
      <div className="p-6">
        <div className="text-center py-12">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary-600 mx-auto"></div>
          <p className="mt-4 text-gray-600">Loading appointment...</p>
        </div>
      </div>
    );
  }

  if (!appointment) {
    return (
      <div className="p-6">
        <div className="text-center py-12">
          <p className="text-gray-600">Appointment not found</p>
          <Button onClick={() => navigate('/appointments')} className="mt-4">
            Back to Appointments
          </Button>
        </div>
      </div>
    );
  }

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
        <div className="flex justify-between items-start">
          <div>
            <h1 className="text-2xl font-bold text-gray-900">Appointment Details</h1>
            <p className="text-gray-600 mt-1">
              {appointment.patient?.firstName} {appointment.patient?.lastName} (
              {appointment.patient?.patientId})
            </p>
          </div>
          <div className="flex items-center gap-3">
            <span
              className={`px-4 py-2 rounded-full text-sm font-medium ${getStatusColor(
                appointment.status
              )}`}
            >
              {appointment.status}
            </span>
            {hasPermission('edit_patients') && appointment.status !== 'Cancelled' && (
              <>
                {!isEditing ? (
                  <Button
                    variant="secondary"
                    size="sm"
                    onClick={() => {
                      setIsEditing(true);
                      reset(appointment);
                    }}
                  >
                    <Edit className="w-4 h-4 mr-2" />
                    Edit
                  </Button>
                ) : (
                  <Button
                    variant="secondary"
                    size="sm"
                    onClick={() => setIsEditing(false)}
                  >
                    <X className="w-4 h-4 mr-2" />
                    Cancel Edit
                  </Button>
                )}
              </>
            )}
            {hasPermission('delete_patients') &&
              appointment.status !== 'Cancelled' &&
              appointment.status !== 'Completed' && (
                <Button
                  variant="danger"
                  size="sm"
                  onClick={() => setShowCancelModal(true)}
                >
                  <Trash2 className="w-4 h-4 mr-2" />
                  Cancel Appointment
                </Button>
              )}
          </div>
        </div>
      </div>

      <form onSubmit={handleSubmit(onSubmit)}>
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {/* Main Info */}
          <div className="lg:col-span-2 space-y-6">
            {/* Appointment Details */}
            <div className="bg-white rounded-lg shadow-md p-6">
              <h2 className="text-lg font-semibold text-gray-900 mb-4">
                Appointment Information
              </h2>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {/* Date */}
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    <Calendar className="w-4 h-4 inline mr-2" />
                    Date
                  </label>
                  {isEditing ? (
                    <input
                      type="date"
                      {...register('appointmentDate')}
                      defaultValue={appointment.appointmentDate?.split('T')[0]}
                      className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-600 outline-none"
                    />
                  ) : (
                    <p className="text-gray-900">{formatDate(appointment.appointmentDate)}</p>
                  )}
                </div>

                {/* Time */}
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    <Clock className="w-4 h-4 inline mr-2" />
                    Time
                  </label>
                  {isEditing ? (
                    <input
                      type="time"
                      {...register('appointmentTime')}
                      defaultValue={appointment.appointmentTime}
                      className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-600 outline-none"
                    />
                  ) : (
                    <p className="text-gray-900">{formatTime(appointment.appointmentTime)}</p>
                  )}
                </div>

                {/* Duration */}
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    Duration
                  </label>
                  {isEditing ? (
                    <input
                      type="number"
                      {...register('duration')}
                      defaultValue={appointment.duration || 30}
                      min="15"
                      max="480"
                      step="15"
                      className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-600 outline-none"
                    />
                  ) : (
                    <p className="text-gray-900">{appointment.duration || 30} minutes</p>
                  )}
                </div>

                {/* Type */}
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    <FileText className="w-4 h-4 inline mr-2" />
                    Type
                  </label>
                  {isEditing ? (
                    <select
                      {...register('appointmentType')}
                      defaultValue={appointment.appointmentType}
                      className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-600 outline-none"
                    >
                      <option value="Consultation">Consultation</option>
                      <option value="Follow-up">Follow-up</option>
                      <option value="Lab Test">Lab Test</option>
                      <option value="Imaging">Imaging</option>
                      <option value="Vaccination">Vaccination</option>
                      <option value="Physical Exam">Physical Exam</option>
                      <option value="Other">Other</option>
                    </select>
                  ) : (
                    <p className="text-gray-900">{appointment.appointmentType}</p>
                  )}
                </div>

                {/* Department */}
                {(isEditing || appointment.department) && (
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">
                      Department
                    </label>
                    {isEditing ? (
                      <select
                        {...register('department')}
                        defaultValue={appointment.department || ''}
                        className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-600 outline-none"
                      >
                        <option value="">Not specified</option>
                        <option value="General Practice">General Practice</option>
                        <option value="Cardiology">Cardiology</option>
                        <option value="Neurology">Neurology</option>
                        <option value="Orthopedics">Orthopedics</option>
                        <option value="Pediatrics">Pediatrics</option>
                        <option value="Other">Other</option>
                      </select>
                    ) : (
                      <p className="text-gray-900">{appointment.department || 'Not specified'}</p>
                    )}
                  </div>
                )}

                {/* Provider */}
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    <User className="w-4 h-4 inline mr-2" />
                    Provider
                  </label>
                  {isEditing ? (
                    <input
                      type="text"
                      {...register('providerName')}
                      defaultValue={appointment.providerName}
                      className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-600 outline-none"
                    />
                  ) : (
                    <p className="text-gray-900">Dr. {appointment.providerName}</p>
                  )}
                </div>

                {/* Location */}
                {(isEditing || appointment.location) && (
                  <div className="md:col-span-2">
                    <label className="block text-sm font-medium text-gray-700 mb-2">
                      <MapPin className="w-4 h-4 inline mr-2" />
                      Location
                    </label>
                    {isEditing ? (
                      <input
                        type="text"
                        {...register('location')}
                        defaultValue={appointment.location || ''}
                        className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-600 outline-none"
                      />
                    ) : (
                      <p className="text-gray-900">{appointment.location || 'Not specified'}</p>
                    )}
                  </div>
                )}

                {/* Status (editing only) */}
                {isEditing && (
                  <div className="md:col-span-2">
                    <label className="block text-sm font-medium text-gray-700 mb-2">
                      Status
                    </label>
                    <select
                      {...register('status')}
                      defaultValue={appointment.status}
                      className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-600 outline-none"
                    >
                      <option value="Scheduled">Scheduled</option>
                      <option value="Confirmed">Confirmed</option>
                      <option value="Checked In">Checked In</option>
                      <option value="In Progress">In Progress</option>
                      <option value="Completed">Completed</option>
                      <option value="No Show">No Show</option>
                    </select>
                  </div>
                )}
              </div>
            </div>

            {/* Reason & Notes */}
            <div className="bg-white rounded-lg shadow-md p-6">
              <h2 className="text-lg font-semibold text-gray-900 mb-4">Notes</h2>

              {/* Reason for Visit */}
              <div className="mb-4">
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Reason for Visit
                </label>
                {isEditing ? (
                  <textarea
                    {...register('reasonForVisit')}
                    defaultValue={appointment.reasonForVisit || ''}
                    rows={3}
                    className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-600 outline-none resize-none"
                  />
                ) : (
                  <p className="text-gray-900">{appointment.reasonForVisit || 'Not specified'}</p>
                )}
              </div>

              {/* Patient Notes */}
              {appointment.patientNotes && (
                <div className="mb-4 p-4 bg-blue-50 border border-blue-200 rounded-lg">
                  <label className="block text-sm font-medium text-blue-900 mb-2">
                    Patient Notes
                  </label>
                  <p className="text-blue-800">{appointment.patientNotes}</p>
                </div>
              )}

              {/* Staff Notes */}
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Staff Notes (Internal)
                </label>
                {isEditing ? (
                  <textarea
                    {...register('staffNotes')}
                    defaultValue={appointment.staffNotes || ''}
                    rows={3}
                    className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-600 outline-none resize-none"
                  />
                ) : (
                  <p className="text-gray-900">{appointment.staffNotes || 'No staff notes'}</p>
                )}
              </div>
            </div>

            {/* Save Button */}
            {isEditing && (
              <div className="flex gap-4">
                <Button
                  type="button"
                  variant="secondary"
                  onClick={() => setIsEditing(false)}
                  className="flex-1"
                >
                  Cancel
                </Button>
                <Button
                  type="submit"
                  disabled={updateMutation.isPending}
                  className="flex-1 flex items-center justify-center gap-2"
                >
                  {updateMutation.isPending ? (
                    <>
                      <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-white"></div>
                      Saving...
                    </>
                  ) : (
                    <>
                      <Save className="w-4 h-4" />
                      Save Changes
                    </>
                  )}
                </Button>
              </div>
            )}
          </div>

          {/* Sidebar */}
          <div className="space-y-6">
            {/* Patient Info */}
            <div className="bg-white rounded-lg shadow-md p-6">
              <h2 className="text-lg font-semibold text-gray-900 mb-4">Patient Information</h2>
              <div className="space-y-3">
                <div>
                  <p className="text-sm text-gray-600">Name</p>
                  <p className="font-medium text-gray-900">
                    {appointment.patient?.firstName} {appointment.patient?.lastName}
                  </p>
                </div>
                <div>
                  <p className="text-sm text-gray-600">Patient ID</p>
                  <p className="font-medium text-gray-900">{appointment.patient?.patientId}</p>
                </div>
                {appointment.patient?.phone && (
                  <div>
                    <p className="text-sm text-gray-600">Phone</p>
                    <p className="font-medium text-gray-900">{appointment.patient?.phone}</p>
                  </div>
                )}
                {appointment.patient?.email && (
                  <div>
                    <p className="text-sm text-gray-600">Email</p>
                    <p className="font-medium text-gray-900">{appointment.patient?.email}</p>
                  </div>
                )}
                <Button
                  variant="secondary"
                  size="sm"
                  onClick={() => navigate(`/patients/${appointment.patient?._id}`)}
                  className="w-full mt-4"
                >
                  View Patient Profile
                </Button>
              </div>
            </div>

            {/* Metadata */}
            <div className="bg-white rounded-lg shadow-md p-6">
              <h2 className="text-lg font-semibold text-gray-900 mb-4">Appointment History</h2>
              <div className="space-y-3 text-sm">
                <div>
                  <p className="text-gray-600">Created by</p>
                  <p className="text-gray-900">{appointment.createdBy?.fullName || 'Unknown'}</p>
                </div>
                <div>
                  <p className="text-gray-600">Created on</p>
                  <p className="text-gray-900">
                    {new Date(appointment.createdAt).toLocaleString()}
                  </p>
                </div>
                {appointment.updatedBy && (
                  <>
                    <div>
                      <p className="text-gray-600">Last updated by</p>
                      <p className="text-gray-900">{appointment.updatedBy?.fullName}</p>
                    </div>
                    <div>
                      <p className="text-gray-600">Last updated on</p>
                      <p className="text-gray-900">
                        {new Date(appointment.updatedAt).toLocaleString()}
                      </p>
                    </div>
                  </>
                )}
                {appointment.status === 'Cancelled' && appointment.cancelledBy && (
                  <>
                    <div className="pt-3 border-t border-gray-200">
                      <p className="text-gray-600">Cancelled by</p>
                      <p className="text-gray-900">{appointment.cancelledBy?.fullName}</p>
                    </div>
                    <div>
                      <p className="text-gray-600">Cancelled on</p>
                      <p className="text-gray-900">
                        {new Date(appointment.cancelledAt).toLocaleString()}
                      </p>
                    </div>
                    {appointment.cancellationReason && (
                      <div>
                        <p className="text-gray-600">Reason</p>
                        <p className="text-gray-900">{appointment.cancellationReason}</p>
                      </div>
                    )}
                  </>
                )}
              </div>
            </div>
          </div>
        </div>
      </form>

      {/* Cancel Modal */}
      <Modal
        isOpen={showCancelModal}
        onClose={() => setShowCancelModal(false)}
        title="Cancel Appointment"
      >
        <div className="space-y-4">
          <p className="text-gray-700">
            Are you sure you want to cancel this appointment? This action cannot be undone.
          </p>
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">
              Cancellation Reason *
            </label>
            <textarea
              value={cancellationReason}
              onChange={(e) => setCancellationReason(e.target.value)}
              rows={3}
              placeholder="Please provide a reason for cancellation..."
              className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-600 outline-none resize-none"
            />
          </div>
          <div className="flex gap-3">
            <Button
              variant="secondary"
              onClick={() => setShowCancelModal(false)}
              className="flex-1"
            >
              Keep Appointment
            </Button>
            <Button
              variant="danger"
              onClick={handleCancelAppointment}
              disabled={cancelMutation.isPending}
              className="flex-1"
            >
              {cancelMutation.isPending ? 'Cancelling...' : 'Cancel Appointment'}
            </Button>
          </div>
        </div>
      </Modal>
    </div>
  );
};

export default AppointmentView;
