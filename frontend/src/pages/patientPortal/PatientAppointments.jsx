import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Calendar,
  Clock,
  MapPin,
  User,
  FileText,
  Edit,
  CheckCircle,
  Plus,
  XCircle,
  AlertTriangle,
} from 'lucide-react';
import Button from '../../components/common/Button';
import Modal from '../../components/common/Modal';
import PatientHeader from '../../components/layout/PatientHeader';
import { usePatientAuthStore } from '../../store/patientAuthStore';
import {
  usePatientAppointments,
  useUpdateAppointmentNotes,
  useCancelPatientAppointment,
} from '../../hooks/patient-portal/usePatientAppointments';

const PatientAppointments = () => {
  const navigate = useNavigate();
  const { isAuthenticated } = usePatientAuthStore();
  const [filter, setFilter] = useState('all'); // all, upcoming, past
  const [selectedAppointment, setSelectedAppointment] = useState(null);
  const [showNotesModal, setShowNotesModal] = useState(false);
  const [showCancelModal, setShowCancelModal] = useState(false);
  const [appointmentToCancel, setAppointmentToCancel] = useState(null);
  const [cancellationReason, setCancellationReason] = useState('');
  const [patientNotes, setPatientNotes] = useState('');

  useEffect(() => {
    if (!isAuthenticated) {
      navigate('/patient/login');
    }
  }, [isAuthenticated, navigate]);

  // Fetch appointments
  const { data: appointmentsData, isLoading } = usePatientAppointments(filter);

  // Update patient notes mutation
  const updateNotesMutation = useUpdateAppointmentNotes();

  // Cancel appointment mutation
  const cancelMutation = useCancelPatientAppointment();

  const handleAddNotes = (appointment) => {
    setSelectedAppointment(appointment);
    setPatientNotes(appointment.patientNotes || '');
    setShowNotesModal(true);
  };

  const handleSaveNotes = () => {
    if (!selectedAppointment) return;
    updateNotesMutation.mutate(
      {
        id: selectedAppointment._id,
        notes: patientNotes,
      },
      {
        onSuccess: () => {
          setShowNotesModal(false);
          setPatientNotes('');
        },
      }
    );
  };

  const handleCancelAppointment = (appointment) => {
    setAppointmentToCancel(appointment);
    setCancellationReason('');
    setShowCancelModal(true);
  };

  const handleConfirmCancel = () => {
    if (!appointmentToCancel) return;
    cancelMutation.mutate(
      {
        id: appointmentToCancel._id,
        reason: cancellationReason,
      },
      {
        onSuccess: () => {
          setShowCancelModal(false);
          setAppointmentToCancel(null);
          setCancellationReason('');
        },
      }
    );
  };

  const canCancelAppointment = (appointment) => {
    if (!['Scheduled', 'Confirmed'].includes(appointment.status)) return false;

    const appointmentDateTime = new Date(appointment.appointmentDate);
    const [hours, minutes] = appointment.appointmentTime.split(':');
    appointmentDateTime.setHours(parseInt(hours), parseInt(minutes), 0, 0);

    const hoursUntil = (appointmentDateTime - new Date()) / (1000 * 60 * 60);
    return hoursUntil >= 24;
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
      weekday: 'short',
      year: 'numeric',
      month: 'short',
      day: 'numeric',
    });
  };

  const formatTime = (time) => {
    // Convert 24-hour time (HH:MM) to 12-hour format
    const [hours, minutes] = time.split(':');
    const hour = parseInt(hours);
    const ampm = hour >= 12 ? 'PM' : 'AM';
    const hour12 = hour % 12 || 12;
    return `${hour12}:${minutes} ${ampm}`;
  };

  const isPastAppointment = (appointment) => {
    const appointmentDate = new Date(appointment.appointmentDate);
    const [hours, minutes] = appointment.appointmentTime.split(':');
    appointmentDate.setHours(parseInt(hours), parseInt(minutes));
    return appointmentDate < new Date();
  };

  const filteredAppointments = appointmentsData?.appointments?.filter((appointment) => {
    if (filter === 'upcoming') {
      return !isPastAppointment(appointment) && ['Scheduled', 'Confirmed'].includes(appointment.status);
    } else if (filter === 'past') {
      return isPastAppointment(appointment) || appointment.status === 'Completed';
    }
    return true;
  }) || [];

  if (!isAuthenticated) {
    return null;
  }

  return (
    <div className="min-h-screen bg-gray-50">
      <PatientHeader
        title="My Appointments"
        subtitle="View and manage your appointments"
        showBackButton={true}
      />

      {/* Main Content */}
      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {/* Header with Book Button */}
        <div className="flex justify-between items-center mb-6">
          {/* Filters */}
          <div className="flex gap-2">
            <button
            onClick={() => setFilter('all')}
            className={`px-4 py-2 rounded-lg font-medium transition ${
              filter === 'all'
                ? 'bg-primary-600 text-white'
                : 'bg-white text-gray-700 hover:bg-gray-50'
            }`}
          >
            All Appointments
          </button>
          <button
            onClick={() => setFilter('upcoming')}
            className={`px-4 py-2 rounded-lg font-medium transition ${
              filter === 'upcoming'
                ? 'bg-primary-600 text-white'
                : 'bg-white text-gray-700 hover:bg-gray-50'
            }`}
          >
            Upcoming
          </button>
          <button
            onClick={() => setFilter('past')}
            className={`px-4 py-2 rounded-lg font-medium transition ${
              filter === 'past'
                ? 'bg-primary-600 text-white'
                : 'bg-white text-gray-700 hover:bg-gray-50'
            }`}
          >
            Past
          </button>
          </div>

          {/* Book Appointment Button */}
          <Button
            onClick={() => navigate('/patient/appointments/book')}
            className="flex items-center gap-2"
          >
            <Plus className="w-4 h-4" />
            Book Appointment
          </Button>
        </div>

        {/* Appointments List */}
        {isLoading ? (
          <div className="text-center py-12">
            <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary-600 mx-auto"></div>
            <p className="mt-4 text-gray-600">Loading appointments...</p>
          </div>
        ) : filteredAppointments.length === 0 ? (
          <div className="text-center py-12 bg-white rounded-lg shadow-md">
            <Calendar className="w-16 h-16 text-gray-400 mx-auto mb-4" />
            <p className="text-gray-600 text-lg">No {filter !== 'all' && filter} appointments found</p>
          </div>
        ) : (
          <div className="space-y-4">
            {filteredAppointments.map((appointment) => (
              <div
                key={appointment._id}
                className="bg-white rounded-lg shadow-md p-6 hover:shadow-lg transition"
              >
                <div className="flex justify-between items-start mb-4">
                  <div className="flex-1">
                    <div className="flex items-center gap-3 mb-2">
                      <h3 className="text-lg font-semibold text-gray-900">
                        {appointment.appointmentType}
                      </h3>
                      <span
                        className={`px-3 py-1 rounded-full text-xs font-medium ${getStatusColor(
                          appointment.status
                        )}`}
                      >
                        {appointment.status}
                      </span>
                    </div>

                    <div className="grid grid-cols-1 md:grid-cols-2 gap-3 text-sm">
                      <div className="flex items-center gap-2 text-gray-600">
                        <Calendar className="w-4 h-4" />
                        <span>{formatDate(appointment.appointmentDate)}</span>
                      </div>
                      <div className="flex items-center gap-2 text-gray-600">
                        <Clock className="w-4 h-4" />
                        <span>{formatTime(appointment.appointmentTime)}</span>
                        <span className="text-gray-400">
                          ({appointment.duration || 30} min)
                        </span>
                      </div>
                      <div className="flex items-center gap-2 text-gray-600">
                        <User className="w-4 h-4" />
                        <span>Dr. {appointment.providerName}</span>
                      </div>
                      {appointment.location && (
                        <div className="flex items-center gap-2 text-gray-600">
                          <MapPin className="w-4 h-4" />
                          <span>{appointment.location}</span>
                        </div>
                      )}
                      {appointment.department && (
                        <div className="flex items-center gap-2 text-gray-600">
                          <FileText className="w-4 h-4" />
                          <span>{appointment.department}</span>
                        </div>
                      )}
                    </div>
                  </div>

                  {/* Action Buttons */}
                  <div className="flex gap-2">
                    {!isPastAppointment(appointment) && appointment.status !== 'Cancelled' && appointment.status !== 'Completed' && (
                      <Button
                        variant="secondary"
                        size="sm"
                        onClick={() => handleAddNotes(appointment)}
                        className="flex items-center gap-2"
                      >
                        <Edit className="w-4 h-4" />
                        {appointment.patientNotes ? 'Edit Notes' : 'Add Notes'}
                      </Button>
                    )}
                    {canCancelAppointment(appointment) && (
                      <Button
                        variant="danger"
                        size="sm"
                        onClick={() => handleCancelAppointment(appointment)}
                        className="flex items-center gap-2"
                      >
                        <XCircle className="w-4 h-4" />
                        Cancel
                      </Button>
                    )}
                  </div>
                </div>

                {/* Reason for Visit */}
                {appointment.reasonForVisit && (
                  <div className="mt-4 p-3 bg-gray-50 rounded-lg">
                    <p className="text-sm font-medium text-gray-700 mb-1">Reason for Visit:</p>
                    <p className="text-sm text-gray-600">{appointment.reasonForVisit}</p>
                  </div>
                )}

                {/* Patient Notes */}
                {appointment.patientNotes && (
                  <div className="mt-4 p-3 bg-blue-50 rounded-lg border border-blue-200">
                    <p className="text-sm font-medium text-blue-900 mb-1 flex items-center gap-2">
                      <FileText className="w-4 h-4" />
                      My Notes:
                    </p>
                    <p className="text-sm text-blue-800">{appointment.patientNotes}</p>
                  </div>
                )}
              </div>
            ))}
          </div>
        )}
      </main>

      {/* Notes Modal */}
      <Modal
        isOpen={showNotesModal}
        onClose={() => setShowNotesModal(false)}
        title="Add/Edit Notes"
      >
        <div className="space-y-4">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">
              Your Notes for this Appointment
            </label>
            <textarea
              value={patientNotes}
              onChange={(e) => setPatientNotes(e.target.value)}
              placeholder="Add any questions, symptoms, or concerns you want to discuss..."
              className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-600 focus:border-transparent outline-none resize-none"
              rows={5}
            />
            <p className="mt-1 text-xs text-gray-500">
              These notes are only visible to you and your healthcare provider.
            </p>
          </div>

          <div className="flex gap-3">
            <Button
              variant="secondary"
              onClick={() => setShowNotesModal(false)}
              className="flex-1"
            >
              Cancel
            </Button>
            <Button
              onClick={handleSaveNotes}
              disabled={updateNotesMutation.isPending}
              className="flex-1 flex items-center justify-center gap-2"
            >
              {updateNotesMutation.isPending ? (
                <>
                  <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-white"></div>
                  Saving...
                </>
              ) : (
                <>
                  <CheckCircle className="w-4 h-4" />
                  Save Notes
                </>
              )}
            </Button>
          </div>
        </div>
      </Modal>

      {/* Cancel Appointment Modal */}
      <Modal
        isOpen={showCancelModal}
        onClose={() => setShowCancelModal(false)}
        title="Cancel Appointment"
      >
        <div className="space-y-4">
          <div className="flex items-start gap-3 p-4 bg-yellow-50 rounded-lg border border-yellow-200">
            <AlertTriangle className="w-5 h-5 text-yellow-600 flex-shrink-0 mt-0.5" />
            <div className="text-sm text-yellow-800">
              <p className="font-medium mb-1">Are you sure you want to cancel this appointment?</p>
              <p>This action cannot be undone. If you need to reschedule, please book a new appointment after cancelling.</p>
            </div>
          </div>

          {appointmentToCancel && (
            <div className="p-4 bg-gray-50 rounded-lg">
              <p className="text-sm text-gray-600 mb-1">Appointment Details:</p>
              <p className="font-medium text-gray-900">{appointmentToCancel.appointmentType}</p>
              <p className="text-sm text-gray-600">
                {new Date(appointmentToCancel.appointmentDate).toLocaleDateString()} at {formatTime(appointmentToCancel.appointmentTime)}
              </p>
              <p className="text-sm text-gray-600">Dr. {appointmentToCancel.providerName}</p>
            </div>
          )}

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">
              Reason for Cancellation (Optional)
            </label>
            <textarea
              value={cancellationReason}
              onChange={(e) => setCancellationReason(e.target.value)}
              placeholder="Please let us know why you're cancelling..."
              className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-600 focus:border-transparent outline-none resize-none"
              rows={3}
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
              onClick={handleConfirmCancel}
              disabled={cancelMutation.isPending}
              className="flex-1 flex items-center justify-center gap-2"
            >
              {cancelMutation.isPending ? (
                <>
                  <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-white"></div>
                  Cancelling...
                </>
              ) : (
                <>
                  <XCircle className="w-4 h-4" />
                  Cancel Appointment
                </>
              )}
            </Button>
          </div>
        </div>
      </Modal>
    </div>
  );
};

export default PatientAppointments;
