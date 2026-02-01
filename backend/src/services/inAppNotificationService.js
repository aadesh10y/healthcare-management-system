import Notification from '../models/Notification.js';
import {
  sendAppointmentConfirmationEmail,
  sendAppointmentReminderEmail,
  sendAppointmentCancellationEmail,
  sendNewMedicalRecordEmail,
} from './notificationService.js';

/**
 * Create in-app notification and optionally send email
 */
export async function createNotification({
  recipientType,
  recipientId,
  type,
  title,
  message,
  resourceType,
  resourceId,
  sendEmail = true,
  emailData = null,
}) {
  try {
    // Create in-app notification
    const notificationData = {
      recipientType,
      type,
      title,
      message,
      resourceType,
      resourceId,
    };

    if (recipientType === 'patient') {
      notificationData.recipientPatient = recipientId;
    } else {
      notificationData.recipientUser = recipientId;
    }

    const notification = await Notification.create(notificationData);

    // Send email if requested and email data provided
    if (sendEmail && emailData) {
      try {
        let emailResult;

        switch (type) {
          case 'appointment_confirmation':
            emailResult = await sendAppointmentConfirmationEmail(
              emailData.email,
              emailData.patientName,
              emailData.appointmentDetails
            );
            break;
          case 'appointment_reminder_24h':
          case 'appointment_reminder_1h':
            emailResult = await sendAppointmentReminderEmail(
              emailData.email,
              emailData.patientName,
              emailData.appointmentDetails,
              type === 'appointment_reminder_24h' ? 24 : 1
            );
            break;
          case 'appointment_cancellation':
            emailResult = await sendAppointmentCancellationEmail(
              emailData.email,
              emailData.patientName,
              emailData.appointmentDetails,
              emailData.reason
            );
            break;
          case 'new_medical_record':
            emailResult = await sendNewMedicalRecordEmail(
              emailData.email,
              emailData.patientName,
              emailData.recordDetails
            );
            break;
        }

        if (emailResult?.success) {
          notification.emailSent = true;
          notification.emailSentAt = new Date();
        } else {
          notification.emailError = emailResult?.error || 'Email send failed';
        }
        await notification.save();
      } catch (emailError) {
        console.error('Email send error:', emailError);
        notification.emailError = emailError.message;
        await notification.save();
      }
    }

    return notification;
  } catch (error) {
    console.error('Create notification error:', error);
    throw error;
  }
}

/**
 * Send appointment confirmation notification
 */
export async function sendAppointmentConfirmation(appointment, patient) {
  const title = 'Appointment Confirmed';
  const formattedDate = new Date(appointment.appointmentDate).toLocaleDateString('en-US', {
    weekday: 'long',
    month: 'long',
    day: 'numeric',
  });
  const message = `Your ${appointment.appointmentType} appointment with ${appointment.providerName} on ${formattedDate} at ${appointment.appointmentTime} has been confirmed.`;

  return createNotification({
    recipientType: 'patient',
    recipientId: patient._id,
    type: 'appointment_confirmation',
    title,
    message,
    resourceType: 'Appointment',
    resourceId: appointment._id,
    sendEmail: !!patient.email,
    emailData: patient.email ? {
      email: patient.email,
      patientName: `${patient.firstName} ${patient.lastName}`,
      appointmentDetails: {
        appointmentDate: appointment.appointmentDate,
        appointmentTime: appointment.appointmentTime,
        providerName: appointment.providerName,
        appointmentType: appointment.appointmentType,
        department: appointment.department,
      },
    } : null,
  });
}

/**
 * Send appointment cancellation notification
 */
export async function sendAppointmentCancellationNotification(appointment, patient, reason) {
  const title = 'Appointment Cancelled';
  const formattedDate = new Date(appointment.appointmentDate).toLocaleDateString('en-US', {
    weekday: 'long',
    month: 'long',
    day: 'numeric',
  });
  const message = `Your ${appointment.appointmentType} appointment with ${appointment.providerName} on ${formattedDate} at ${appointment.appointmentTime} has been cancelled.`;

  return createNotification({
    recipientType: 'patient',
    recipientId: patient._id,
    type: 'appointment_cancellation',
    title,
    message,
    resourceType: 'Appointment',
    resourceId: appointment._id,
    sendEmail: !!patient.email,
    emailData: patient.email ? {
      email: patient.email,
      patientName: `${patient.firstName} ${patient.lastName}`,
      appointmentDetails: {
        appointmentDate: appointment.appointmentDate,
        appointmentTime: appointment.appointmentTime,
        providerName: appointment.providerName,
        appointmentType: appointment.appointmentType,
      },
      reason,
    } : null,
  });
}

/**
 * Send new medical record notification
 */
export async function sendNewMedicalRecordNotification(record, patient, providerName) {
  const title = 'New Medical Record Available';
  const formattedDate = new Date(record.visitDate).toLocaleDateString('en-US', {
    month: 'long',
    day: 'numeric',
    year: 'numeric',
  });
  const message = `A new ${record.recordType} record from your visit on ${formattedDate} is now available in your patient portal.`;

  return createNotification({
    recipientType: 'patient',
    recipientId: patient._id,
    type: 'new_medical_record',
    title,
    message,
    resourceType: 'MedicalRecord',
    resourceId: record._id,
    sendEmail: !!patient.email,
    emailData: patient.email ? {
      email: patient.email,
      patientName: `${patient.firstName} ${patient.lastName}`,
      recordDetails: {
        recordType: record.recordType,
        visitDate: record.visitDate,
        providerName,
      },
    } : null,
  });
}

/**
 * Get unread notification count for a patient
 */
export async function getUnreadCount(patientId) {
  return Notification.countDocuments({
    recipientPatient: patientId,
    isRead: false,
  });
}

/**
 * Get notifications for a patient
 */
export async function getPatientNotifications(patientId, { page = 1, limit = 20 } = {}) {
  const skip = (page - 1) * limit;

  const [notifications, total] = await Promise.all([
    Notification.find({ recipientPatient: patientId })
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(limit),
    Notification.countDocuments({ recipientPatient: patientId }),
  ]);

  return {
    notifications,
    pagination: {
      total,
      page,
      pages: Math.ceil(total / limit),
      limit,
    },
  };
}

/**
 * Mark notification as read
 */
export async function markAsRead(notificationId, patientId) {
  return Notification.findOneAndUpdate(
    { _id: notificationId, recipientPatient: patientId },
    { isRead: true, readAt: new Date() },
    { new: true }
  );
}

/**
 * Mark all notifications as read
 */
export async function markAllAsRead(patientId) {
  return Notification.updateMany(
    { recipientPatient: patientId, isRead: false },
    { isRead: true, readAt: new Date() }
  );
}
