import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Calendar,
  Clock,
  User,
  Building2,
  FileText,
  ChevronLeft,
  ChevronRight,
  CheckCircle,
  AlertCircle,
  Loader2,
} from 'lucide-react';
import Button from '../../components/common/Button';
import PatientHeader from '../../components/layout/PatientHeader';
import { usePatientAuthStore } from '../../store/patientAuthStore';
import {
  useDepartments,
  useProviders,
  useAppointmentTypes,
  useAvailableSlots,
  useBookAppointment,
} from '../../hooks/patient-portal/usePatientBooking';

const PatientBookAppointment = () => {
  const navigate = useNavigate();
  const { isAuthenticated } = usePatientAuthStore();

  // Step state
  const [currentStep, setCurrentStep] = useState(1);
  const totalSteps = 5;

  // Form state
  const [selectedDepartment, setSelectedDepartment] = useState(null);
  const [selectedProvider, setSelectedProvider] = useState(null);
  const [selectedAppointmentType, setSelectedAppointmentType] = useState(null);
  const [selectedDate, setSelectedDate] = useState(null);
  const [selectedTimeSlot, setSelectedTimeSlot] = useState(null);
  const [reasonForVisit, setReasonForVisit] = useState('');

  // Calendar state
  const [currentMonth, setCurrentMonth] = useState(new Date());

  useEffect(() => {
    if (!isAuthenticated) {
      navigate('/patient/login');
    }
  }, [isAuthenticated, navigate]);

  // Fetch departments
  const { data: departmentsData, isLoading: loadingDepartments } = useDepartments();

  // Fetch providers when department is selected
  const { data: providersData, isLoading: loadingProviders } = useProviders(selectedDepartment?.id);

  // Fetch appointment types
  const { data: appointmentTypesData, isLoading: loadingTypes } = useAppointmentTypes();

  // Fetch available slots when date is selected
  const { data: slotsData, isLoading: loadingSlots } = useAvailableSlots({
    date: selectedDate,
    departmentId: selectedDepartment?.id,
    providerId: selectedProvider?.id,
    appointmentType: selectedAppointmentType?.id,
  });

  // Book appointment mutation
  const bookMutation = useBookAppointment();

  // Generate calendar days
  const generateCalendarDays = () => {
    const year = currentMonth.getFullYear();
    const month = currentMonth.getMonth();

    const firstDay = new Date(year, month, 1);
    const lastDay = new Date(year, month + 1, 0);
    const startDay = firstDay.getDay();
    const totalDays = lastDay.getDate();

    const days = [];

    // Add empty cells for days before the first day of the month
    for (let i = 0; i < startDay; i++) {
      days.push(null);
    }

    // Add days of the month
    for (let day = 1; day <= totalDays; day++) {
      days.push(new Date(year, month, day));
    }

    return days;
  };

  const isDateSelectable = (date) => {
    if (!date) return false;

    const today = new Date();
    today.setHours(0, 0, 0, 0);

    const maxDate = new Date();
    maxDate.setDate(maxDate.getDate() + 90);

    // Can't book in the past
    if (date < today) return false;

    // Can't book more than 90 days ahead
    if (date > maxDate) return false;

    // Can't book on weekends
    const dayOfWeek = date.getDay();
    if (dayOfWeek === 0 || dayOfWeek === 6) return false;

    return true;
  };

  const formatDateForApi = (date) => {
    return date.toISOString().split('T')[0];
  };

  const formatDisplayDate = (dateString) => {
    const date = new Date(dateString);
    return date.toLocaleDateString('en-US', {
      weekday: 'long',
      year: 'numeric',
      month: 'long',
      day: 'numeric',
    });
  };

  const handleDateSelect = (date) => {
    if (!isDateSelectable(date)) return;
    setSelectedDate(formatDateForApi(date));
    setSelectedTimeSlot(null); // Reset time slot when date changes
  };

  const handleNext = () => {
    if (currentStep < totalSteps) {
      setCurrentStep(currentStep + 1);
    }
  };

  const handleBack = () => {
    if (currentStep > 1) {
      setCurrentStep(currentStep - 1);
    }
  };

  const handleBookAppointment = () => {
    bookMutation.mutate(
      {
        appointmentDate: selectedDate,
        appointmentTime: selectedTimeSlot.time,
        appointmentType: selectedAppointmentType.id,
        departmentId: selectedDepartment.id,
        providerId: selectedProvider.id,
        reasonForVisit,
      },
      {
        onSuccess: (data) => {
          navigate('/patient/appointments', {
            state: { newBooking: data?.data?.appointment },
          });
        },
      }
    );
  };

  const canProceed = () => {
    switch (currentStep) {
      case 1:
        return !!selectedDepartment;
      case 2:
        return !!selectedProvider;
      case 3:
        return !!selectedAppointmentType;
      case 4:
        return !!selectedDate && !!selectedTimeSlot;
      case 5:
        return true;
      default:
        return false;
    }
  };

  const renderStepIndicator = () => (
    <div className="flex items-center justify-center mb-8">
      {[1, 2, 3, 4, 5].map((step) => (
        <React.Fragment key={step}>
          <div
            className={`w-10 h-10 rounded-full flex items-center justify-center font-semibold ${
              step === currentStep
                ? 'bg-primary-600 text-white'
                : step < currentStep
                ? 'bg-green-500 text-white'
                : 'bg-gray-200 text-gray-500'
            }`}
          >
            {step < currentStep ? <CheckCircle className="w-5 h-5" /> : step}
          </div>
          {step < 5 && (
            <div
              className={`w-12 h-1 ${
                step < currentStep ? 'bg-green-500' : 'bg-gray-200'
              }`}
            />
          )}
        </React.Fragment>
      ))}
    </div>
  );

  const renderStep1 = () => (
    <div>
      <h2 className="text-xl font-semibold text-gray-900 mb-2">Select Department</h2>
      <p className="text-gray-600 mb-6">Choose the department for your appointment</p>

      {loadingDepartments ? (
        <div className="flex justify-center py-8">
          <Loader2 className="w-8 h-8 animate-spin text-primary-600" />
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {departmentsData?.departments?.map((dept) => (
            <div
              key={dept.id}
              onClick={() => {
                setSelectedDepartment(dept);
                setSelectedProvider(null); // Reset provider when department changes
              }}
              className={`p-4 rounded-lg border-2 cursor-pointer transition ${
                selectedDepartment?.id === dept.id
                  ? 'border-primary-600 bg-primary-50'
                  : 'border-gray-200 hover:border-primary-300 hover:bg-gray-50'
              }`}
            >
              <div className="flex items-start gap-3">
                <Building2 className={`w-6 h-6 ${
                  selectedDepartment?.id === dept.id ? 'text-primary-600' : 'text-gray-400'
                }`} />
                <div>
                  <h3 className="font-medium text-gray-900">{dept.name}</h3>
                  <p className="text-sm text-gray-500 mt-1">{dept.description}</p>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );

  const renderStep2 = () => (
    <div>
      <h2 className="text-xl font-semibold text-gray-900 mb-2">Select Provider</h2>
      <p className="text-gray-600 mb-6">Choose your preferred healthcare provider</p>

      {loadingProviders ? (
        <div className="flex justify-center py-8">
          <Loader2 className="w-8 h-8 animate-spin text-primary-600" />
        </div>
      ) : providersData?.providers?.length === 0 ? (
        <div className="text-center py-8 text-gray-500">
          <AlertCircle className="w-12 h-12 mx-auto mb-3 text-gray-400" />
          <p>No providers available for this department</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {providersData?.providers?.map((provider) => (
            <div
              key={provider.id}
              onClick={() => setSelectedProvider(provider)}
              className={`p-4 rounded-lg border-2 cursor-pointer transition ${
                selectedProvider?.id === provider.id
                  ? 'border-primary-600 bg-primary-50'
                  : 'border-gray-200 hover:border-primary-300 hover:bg-gray-50'
              }`}
            >
              <div className="flex items-start gap-3">
                <User className={`w-6 h-6 ${
                  selectedProvider?.id === provider.id ? 'text-primary-600' : 'text-gray-400'
                }`} />
                <div>
                  <h3 className="font-medium text-gray-900">{provider.name}</h3>
                  <p className="text-sm text-gray-500 mt-1">{provider.specialization}</p>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );

  const renderStep3 = () => (
    <div>
      <h2 className="text-xl font-semibold text-gray-900 mb-2">Appointment Type</h2>
      <p className="text-gray-600 mb-6">Select the type of appointment you need</p>

      {loadingTypes ? (
        <div className="flex justify-center py-8">
          <Loader2 className="w-8 h-8 animate-spin text-primary-600" />
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-4">
          {appointmentTypesData?.appointmentTypes?.map((type) => (
            <div
              key={type.id}
              onClick={() => setSelectedAppointmentType(type)}
              className={`p-4 rounded-lg border-2 cursor-pointer transition ${
                selectedAppointmentType?.id === type.id
                  ? 'border-primary-600 bg-primary-50'
                  : 'border-gray-200 hover:border-primary-300 hover:bg-gray-50'
              }`}
            >
              <div className="flex items-center justify-between">
                <div>
                  <h3 className="font-medium text-gray-900">{type.name}</h3>
                  <p className="text-sm text-gray-500 mt-1">{type.description}</p>
                </div>
                <div className="text-right">
                  <span className="inline-flex items-center gap-1 text-sm text-gray-600">
                    <Clock className="w-4 h-4" />
                    {type.duration} min
                  </span>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );

  const renderStep4 = () => {
    const calendarDays = generateCalendarDays();
    const monthNames = [
      'January', 'February', 'March', 'April', 'May', 'June',
      'July', 'August', 'September', 'October', 'November', 'December'
    ];

    return (
      <div>
        <h2 className="text-xl font-semibold text-gray-900 mb-2">Select Date & Time</h2>
        <p className="text-gray-600 mb-6">Choose your preferred date and available time slot</p>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
          {/* Calendar */}
          <div className="bg-white rounded-lg border border-gray-200 p-4">
            <div className="flex items-center justify-between mb-4">
              <button
                onClick={() => setCurrentMonth(new Date(currentMonth.getFullYear(), currentMonth.getMonth() - 1))}
                className="p-2 hover:bg-gray-100 rounded-lg"
              >
                <ChevronLeft className="w-5 h-5" />
              </button>
              <h3 className="font-semibold text-gray-900">
                {monthNames[currentMonth.getMonth()]} {currentMonth.getFullYear()}
              </h3>
              <button
                onClick={() => setCurrentMonth(new Date(currentMonth.getFullYear(), currentMonth.getMonth() + 1))}
                className="p-2 hover:bg-gray-100 rounded-lg"
              >
                <ChevronRight className="w-5 h-5" />
              </button>
            </div>

            <div className="grid grid-cols-7 gap-1 mb-2">
              {['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'].map((day) => (
                <div key={day} className="text-center text-xs font-medium text-gray-500 py-2">
                  {day}
                </div>
              ))}
            </div>

            <div className="grid grid-cols-7 gap-1">
              {calendarDays.map((date, index) => {
                const isSelectable = isDateSelectable(date);
                const isSelected = date && selectedDate === formatDateForApi(date);
                const isToday = date && formatDateForApi(date) === formatDateForApi(new Date());

                return (
                  <div
                    key={index}
                    onClick={() => date && handleDateSelect(date)}
                    className={`
                      aspect-square flex items-center justify-center text-sm rounded-lg
                      ${!date ? '' : isSelectable ? 'cursor-pointer' : 'cursor-not-allowed'}
                      ${isSelected ? 'bg-primary-600 text-white' : ''}
                      ${!isSelected && isToday ? 'bg-primary-100 text-primary-700' : ''}
                      ${!isSelected && isSelectable ? 'hover:bg-gray-100' : ''}
                      ${!isSelectable && date ? 'text-gray-300' : 'text-gray-900'}
                    `}
                  >
                    {date?.getDate()}
                  </div>
                );
              })}
            </div>

            <div className="mt-4 flex items-center gap-4 text-xs text-gray-500">
              <div className="flex items-center gap-1">
                <div className="w-3 h-3 rounded bg-primary-100" />
                Today
              </div>
              <div className="flex items-center gap-1">
                <div className="w-3 h-3 rounded bg-gray-200" />
                Unavailable
              </div>
            </div>
          </div>

          {/* Time Slots */}
          <div>
            {!selectedDate ? (
              <div className="text-center py-12 text-gray-500">
                <Calendar className="w-12 h-12 mx-auto mb-3 text-gray-400" />
                <p>Select a date to see available time slots</p>
              </div>
            ) : loadingSlots ? (
              <div className="flex justify-center py-12">
                <Loader2 className="w-8 h-8 animate-spin text-primary-600" />
              </div>
            ) : slotsData?.slots?.length === 0 ? (
              <div className="text-center py-12 text-gray-500">
                <AlertCircle className="w-12 h-12 mx-auto mb-3 text-gray-400" />
                <p>No available slots for this date</p>
                <p className="text-sm mt-1">Try selecting a different date</p>
              </div>
            ) : (
              <div>
                <h4 className="font-medium text-gray-900 mb-3">
                  Available slots for {formatDisplayDate(selectedDate)}
                </h4>
                <div className="grid grid-cols-3 gap-2 max-h-80 overflow-y-auto">
                  {slotsData?.slots?.map((slot) => (
                    <button
                      key={slot.time}
                      onClick={() => setSelectedTimeSlot(slot)}
                      className={`py-2 px-3 text-sm rounded-lg border transition ${
                        selectedTimeSlot?.time === slot.time
                          ? 'border-primary-600 bg-primary-600 text-white'
                          : 'border-gray-200 hover:border-primary-300 hover:bg-primary-50'
                      }`}
                    >
                      {slot.formattedTime}
                    </button>
                  ))}
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
    );
  };

  const renderStep5 = () => (
    <div>
      <h2 className="text-xl font-semibold text-gray-900 mb-2">Review & Confirm</h2>
      <p className="text-gray-600 mb-6">Review your appointment details before confirming</p>

      <div className="bg-gray-50 rounded-lg p-6 mb-6">
        <h3 className="font-semibold text-gray-900 mb-4">Appointment Summary</h3>

        <div className="space-y-4">
          <div className="flex items-start gap-3">
            <Building2 className="w-5 h-5 text-gray-400 mt-0.5" />
            <div>
              <p className="text-sm text-gray-500">Department</p>
              <p className="font-medium text-gray-900">{selectedDepartment?.name}</p>
            </div>
          </div>

          <div className="flex items-start gap-3">
            <User className="w-5 h-5 text-gray-400 mt-0.5" />
            <div>
              <p className="text-sm text-gray-500">Provider</p>
              <p className="font-medium text-gray-900">{selectedProvider?.name}</p>
              <p className="text-sm text-gray-500">{selectedProvider?.specialization}</p>
            </div>
          </div>

          <div className="flex items-start gap-3">
            <FileText className="w-5 h-5 text-gray-400 mt-0.5" />
            <div>
              <p className="text-sm text-gray-500">Appointment Type</p>
              <p className="font-medium text-gray-900">{selectedAppointmentType?.name}</p>
              <p className="text-sm text-gray-500">{selectedAppointmentType?.duration} minutes</p>
            </div>
          </div>

          <div className="flex items-start gap-3">
            <Calendar className="w-5 h-5 text-gray-400 mt-0.5" />
            <div>
              <p className="text-sm text-gray-500">Date & Time</p>
              <p className="font-medium text-gray-900">{formatDisplayDate(selectedDate)}</p>
              <p className="text-sm text-gray-500">{selectedTimeSlot?.formattedTime}</p>
            </div>
          </div>
        </div>
      </div>

      <div className="mb-6">
        <label className="block text-sm font-medium text-gray-700 mb-2">
          Reason for Visit (Optional)
        </label>
        <textarea
          value={reasonForVisit}
          onChange={(e) => setReasonForVisit(e.target.value)}
          placeholder="Briefly describe your symptoms or reason for this appointment..."
          className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-transparent resize-none"
          rows={3}
        />
      </div>

      <div className="bg-yellow-50 border border-yellow-200 rounded-lg p-4">
        <div className="flex gap-3">
          <AlertCircle className="w-5 h-5 text-yellow-600 flex-shrink-0" />
          <div className="text-sm text-yellow-800">
            <p className="font-medium mb-1">Cancellation Policy</p>
            <p>Appointments must be cancelled at least 24 hours in advance. For same-day cancellations, please call our office directly.</p>
          </div>
        </div>
      </div>
    </div>
  );

  if (!isAuthenticated) {
    return null;
  }

  return (
    <div className="min-h-screen bg-gray-50">
      <PatientHeader
        title="Book Appointment"
        subtitle="Schedule a new appointment online"
        showBackButton={true}
      />

      <main className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <div className="bg-white rounded-lg shadow-md p-6">
          {renderStepIndicator()}

          {/* Step Content */}
          <div className="min-h-[400px]">
            {currentStep === 1 && renderStep1()}
            {currentStep === 2 && renderStep2()}
            {currentStep === 3 && renderStep3()}
            {currentStep === 4 && renderStep4()}
            {currentStep === 5 && renderStep5()}
          </div>

          {/* Navigation Buttons */}
          <div className="flex justify-between mt-8 pt-6 border-t border-gray-200">
            <Button
              variant="secondary"
              onClick={currentStep === 1 ? () => navigate('/patient/appointments') : handleBack}
            >
              {currentStep === 1 ? 'Cancel' : 'Back'}
            </Button>

            {currentStep < totalSteps ? (
              <Button
                onClick={handleNext}
                disabled={!canProceed()}
              >
                Continue
              </Button>
            ) : (
              <Button
                onClick={handleBookAppointment}
                disabled={bookMutation.isPending}
                className="flex items-center gap-2"
              >
                {bookMutation.isPending ? (
                  <>
                    <Loader2 className="w-4 h-4 animate-spin" />
                    Booking...
                  </>
                ) : (
                  <>
                    <CheckCircle className="w-4 h-4" />
                    Confirm Booking
                  </>
                )}
              </Button>
            )}
          </div>
        </div>
      </main>
    </div>
  );
};

export default PatientBookAppointment;
