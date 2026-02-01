import cron from 'node-cron';
import Appointment from '../models/Appointment.js';
import Notification from '../models/Notification.js';
import {
  sendAppointmentReminderEmail,
} from './notificationService.js';

/**
 * Process appointment reminders
 * This function finds appointments needing reminders and sends them
 */
async function processAppointmentReminders() {
  const now = new Date();

  // Calculate time windows for reminders
  // 24-hour reminder: appointments between 23-25 hours from now
  const in23Hours = new Date(now.getTime() + 23 * 60 * 60 * 1000);
  const in25Hours = new Date(now.getTime() + 25 * 60 * 60 * 1000);

  // 1-hour reminder: appointments between 45 minutes and 1.5 hours from now
  const in45Minutes = new Date(now.getTime() + 45 * 60 * 1000);
  const in90Minutes = new Date(now.getTime() + 90 * 60 * 1000);

  try {
    // Find appointments needing 24-hour reminder
    const appointments24h = await Appointment.find({
      appointmentDate: { $gte: in23Hours, $lt: in25Hours },
      status: { $in: ['Scheduled', 'Confirmed'] },
      reminderSent: false,
    }).populate('patient');

    console.log(`Found ${appointments24h.length} appointments needing 24hr reminder`);

    for (const appointment of appointments24h) {
      const patient = appointment.patient;
      if (!patient || !patient.portalEnabled || !patient.isActive) continue;

      try {
        const title = 'Appointment Tomorrow';
        const formattedDate = new Date(appointment.appointmentDate).toLocaleDateString('en-US', {
          weekday: 'long',
          month: 'long',
          day: 'numeric',
        });
        const message = `Reminder: Your ${appointment.appointmentType} appointment with ${appointment.providerName} is tomorrow at ${appointment.appointmentTime}.`;

        // Create in-app notification
        const notification = await Notification.create({
          recipientType: 'patient',
          recipientPatient: patient._id,
          type: 'appointment_reminder_24h',
          title,
          message,
          resourceType: 'Appointment',
          resourceId: appointment._id,
        });

        // Send email if patient has email
        if (patient.email) {
          try {
            const emailResult = await sendAppointmentReminderEmail(
              patient.email,
              `${patient.firstName} ${patient.lastName}`,
              {
                appointmentDate: appointment.appointmentDate,
                appointmentTime: appointment.appointmentTime,
                providerName: appointment.providerName,
                appointmentType: appointment.appointmentType,
                location: appointment.location,
              },
              24
            );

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

        // Mark reminder as sent
        appointment.reminderSent = true;
        appointment.reminderSentAt = new Date();
        await appointment.save();

        console.log(`24h reminder sent for appointment ${appointment._id}`);
      } catch (error) {
        console.error(`Failed to send 24h reminder for appointment ${appointment._id}:`, error);
      }
    }

    // Find appointments needing 1-hour reminder
    const appointments1h = await Appointment.find({
      appointmentDate: { $gte: in45Minutes, $lt: in90Minutes },
      status: { $in: ['Scheduled', 'Confirmed'] },
      reminder1hSent: false,
    }).populate('patient');

    console.log(`Found ${appointments1h.length} appointments needing 1hr reminder`);

    for (const appointment of appointments1h) {
      const patient = appointment.patient;
      if (!patient || !patient.portalEnabled || !patient.isActive) continue;

      try {
        const title = 'Appointment in 1 Hour';
        const message = `Reminder: Your ${appointment.appointmentType} appointment with ${appointment.providerName} is in 1 hour at ${appointment.appointmentTime}.`;

        // Create in-app notification
        const notification = await Notification.create({
          recipientType: 'patient',
          recipientPatient: patient._id,
          type: 'appointment_reminder_1h',
          title,
          message,
          resourceType: 'Appointment',
          resourceId: appointment._id,
        });

        // Send email if patient has email
        if (patient.email) {
          try {
            const emailResult = await sendAppointmentReminderEmail(
              patient.email,
              `${patient.firstName} ${patient.lastName}`,
              {
                appointmentDate: appointment.appointmentDate,
                appointmentTime: appointment.appointmentTime,
                providerName: appointment.providerName,
                appointmentType: appointment.appointmentType,
                location: appointment.location,
              },
              1
            );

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

        // Mark 1h reminder as sent
        appointment.reminder1hSent = true;
        appointment.reminder1hSentAt = new Date();
        await appointment.save();

        console.log(`1h reminder sent for appointment ${appointment._id}`);
      } catch (error) {
        console.error(`Failed to send 1h reminder for appointment ${appointment._id}:`, error);
      }
    }
  } catch (error) {
    console.error('Error processing appointment reminders:', error);
  }
}

/**
 * Initialize scheduler
 */
export function initializeScheduler() {
  // Run every 15 minutes to check for appointments needing reminders
  cron.schedule('*/15 * * * *', () => {
    console.log('Running appointment reminder check...');
    processAppointmentReminders();
  });

  console.log('Scheduler initialized - reminders will be checked every 15 minutes');

  // Run immediately on startup (delayed by 10 seconds to allow DB connection)
  setTimeout(() => {
    console.log('Running initial appointment reminder check...');
    processAppointmentReminders();
  }, 10000);
}

export { processAppointmentReminders };
