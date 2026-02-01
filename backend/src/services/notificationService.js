import nodemailer from 'nodemailer';
import { env } from '../config/env.js';

// Email transporter
let emailTransporter = null;

/**
 * Initialize email transporter
 */
function getEmailTransporter() {
  if (!emailTransporter && env.MAIL_USER && env.MAIL_PASS) {
    emailTransporter = nodemailer.createTransport({
      host: env.MAIL_HOST,
      port: env.MAIL_PORT,
      secure: env.MAIL_SECURE,
      auth: {
        user: env.MAIL_USER,
        pass: env.MAIL_PASS,
      },
    });
  }
  return emailTransporter;
}

/**
 * Send email
 */
export async function sendEmail(to, subject, text, html) {
  try {
    const transporter = getEmailTransporter();

    if (!transporter) {
      console.warn('Email transporter not configured');
      return { success: false, error: 'Email service not configured' };
    }

    const mailOptions = {
      from: env.MAIL_FROM,
      to,
      subject,
      text,
      html,
    };

    const info = await transporter.sendMail(mailOptions);

    console.log('Email sent:', info.messageId);

    return { success: true, messageId: info.messageId };

  } catch (error) {
    console.error('Send email error:', error);
    return { success: false, error: error.message };
  }
}

/**
 * Send 2FA code via email
 */
export async function send2FAEmailCode(email, code, userName) {
  const subject = 'Your Two-Factor Authentication Code';
  const text = `Your verification code is: ${code}\n\nThis code will expire in ${env.VERIFICATION_CODE_EXPIRY_MINUTES} minutes.\n\nIf you didn't request this code, please ignore this email.`;
  const html = `
    <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
      <h2>Two-Factor Authentication</h2>
      <p>Hello ${userName},</p>
      <p>Your verification code is:</p>
      <div style="background-color: #f4f4f4; padding: 20px; text-align: center; font-size: 32px; font-weight: bold; letter-spacing: 5px;">
        ${code}
      </div>
      <p>This code will expire in ${env.VERIFICATION_CODE_EXPIRY_MINUTES} minutes.</p>
      <p>If you didn't request this code, please ignore this email.</p>
      <hr style="margin: 20px 0;">
      <p style="font-size: 12px; color: #666;">Healthcare Management System</p>
    </div>
  `;

  return await sendEmail(email, subject, text, html);
}

/**
 * Send password change notification
 */
export async function sendPasswordChangeNotification(email, userName) {
  const subject = 'Password Changed Successfully';
  const text = `Hello ${userName},\n\nYour password has been changed successfully.\n\nIf you didn't make this change, please contact your administrator immediately.`;
  const html = `
    <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
      <h2>Password Changed</h2>
      <p>Hello ${userName},</p>
      <p>Your password has been changed successfully.</p>
      <p><strong>If you didn't make this change, please contact your administrator immediately.</strong></p>
      <hr style="margin: 20px 0;">
      <p style="font-size: 12px; color: #666;">Healthcare Management System</p>
    </div>
  `;

  return await sendEmail(email, subject, text, html);
}

/**
 * Send account locked notification
 */
export async function sendAccountLockedNotification(email, userName, lockUntil) {
  const subject = 'Account Locked - Security Alert';
  const text = `Hello ${userName},\n\nYour account has been locked due to multiple failed login attempts.\n\nIt will be automatically unlocked at: ${lockUntil}\n\nIf you didn't attempt to login, please contact your administrator.`;
  const html = `
    <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
      <h2 style="color: #d32f2f;">Account Locked</h2>
      <p>Hello ${userName},</p>
      <p>Your account has been locked due to multiple failed login attempts.</p>
      <p><strong>Unlock Time:</strong> ${lockUntil}</p>
      <p>If you didn't attempt to login, please contact your administrator immediately.</p>
      <hr style="margin: 20px 0;">
      <p style="font-size: 12px; color: #666;">Healthcare Management System</p>
    </div>
  `;

  return await sendEmail(email, subject, text, html);
}

/**
 * Send password expiry warning
 */
export async function sendPasswordExpiryWarning(email, userName, daysRemaining) {
  const subject = 'Password Expiring Soon';
  const text = `Hello ${userName},\n\nYour password will expire in ${daysRemaining} days.\n\nPlease change your password before it expires to avoid account lockout.`;
  const html = `
    <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
      <h2 style="color: #ff9800;">Password Expiring Soon</h2>
      <p>Hello ${userName},</p>
      <p>Your password will expire in <strong>${daysRemaining} days</strong>.</p>
      <p>Please change your password before it expires to avoid account lockout.</p>
      <hr style="margin: 20px 0;">
      <p style="font-size: 12px; color: #666;">Healthcare Management System</p>
    </div>
  `;

  return await sendEmail(email, subject, text, html);
}

/**
 * Send patient portal credentials
 */
export async function sendPatientPortalCredentials(email, patientName, patientId, username, temporaryPassword, portalUrl) {
  const subject = 'Your Patient Portal Access Credentials';
  const text = `Hello ${patientName},\n\nYour patient portal access has been activated!\n\nPatient ID: ${patientId}\nUsername: ${username}\nTemporary Password: ${temporaryPassword}\n\nPortal URL: ${portalUrl}\n\nIMPORTANT: For security reasons, you will be required to change your password upon first login.\n\nPlease keep your credentials secure and do not share them with anyone.\n\nIf you did not request portal access, please contact our office immediately.`;

  const html = `
    <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto; padding: 20px; border: 1px solid #e0e0e0; border-radius: 8px;">
      <div style="text-align: center; padding: 20px; background: linear-gradient(135deg, #667eea 0%, #764ba2 100%); border-radius: 8px 8px 0 0; margin: -20px -20px 20px -20px;">
        <h1 style="color: white; margin: 0;">🏥 Patient Portal Access</h1>
      </div>

      <p style="font-size: 16px;">Hello <strong>${patientName}</strong>,</p>

      <p>Your patient portal access has been activated! You can now view your medical records, test results, and manage your healthcare information online.</p>

      <div style="background: #f5f5f5; padding: 20px; border-radius: 8px; margin: 20px 0;">
        <h3 style="margin-top: 0; color: #333;">Your Credentials</h3>
        <table style="width: 100%; border-collapse: collapse;">
          <tr>
            <td style="padding: 8px 0; font-weight: bold; color: #666;">Patient ID:</td>
            <td style="padding: 8px 0;"><code style="background: #fff; padding: 4px 8px; border-radius: 4px; font-size: 14px;">${patientId}</code></td>
          </tr>
          <tr>
            <td style="padding: 8px 0; font-weight: bold; color: #666;">Username:</td>
            <td style="padding: 8px 0;"><code style="background: #fff; padding: 4px 8px; border-radius: 4px; font-size: 14px;">${username}</code></td>
          </tr>
          <tr>
            <td style="padding: 8px 0; font-weight: bold; color: #666;">Temporary Password:</td>
            <td style="padding: 8px 0;"><code style="background: #fff; padding: 4px 8px; border-radius: 4px; font-size: 14px;">${temporaryPassword}</code></td>
          </tr>
        </table>
      </div>

      <div style="background: #fff3cd; border-left: 4px solid #ffc107; padding: 15px; margin: 20px 0;">
        <p style="margin: 0; color: #856404;"><strong>⚠️ IMPORTANT:</strong> For security reasons, you will be required to change your password upon first login.</p>
      </div>

      <div style="text-align: center; margin: 30px 0;">
        <a href="${portalUrl}" style="display: inline-block; padding: 12px 30px; background: linear-gradient(135deg, #667eea 0%, #764ba2 100%); color: white; text-decoration: none; border-radius: 6px; font-weight: bold;">Access Patient Portal</a>
      </div>

      <div style="background: #e3f2fd; border-left: 4px solid #2196f3; padding: 15px; margin: 20px 0;">
        <p style="margin: 0; color: #1565c0;"><strong>🔒 Security Tips:</strong></p>
        <ul style="margin: 10px 0; padding-left: 20px; color: #1565c0;">
          <li>Keep your credentials secure and confidential</li>
          <li>Do not share your username or password with anyone</li>
          <li>Use a strong, unique password when changing it</li>
          <li>Log out after each session</li>
        </ul>
      </div>

      <p style="color: #d32f2f; font-weight: bold;">If you did not request portal access, please contact our office immediately.</p>

      <hr style="margin: 30px 0; border: none; border-top: 1px solid #e0e0e0;">

      <p style="font-size: 12px; color: #666; text-align: center;">
        Healthcare Management System<br>
        This is an automated message, please do not reply to this email.
      </p>
    </div>
  `;

  return await sendEmail(email, subject, text, html);
}

/**
 * Send appointment confirmation email
 */
export async function sendAppointmentConfirmationEmail(email, patientName, appointmentDetails) {
  const { appointmentDate, appointmentTime, providerName, appointmentType, department } = appointmentDetails;

  const formattedDate = new Date(appointmentDate).toLocaleDateString('en-US', {
    weekday: 'long',
    year: 'numeric',
    month: 'long',
    day: 'numeric',
  });

  const subject = 'Appointment Confirmed - Healthcare System';
  const text = `Hello ${patientName},\n\nYour appointment has been confirmed.\n\nDate: ${formattedDate}\nTime: ${appointmentTime}\nType: ${appointmentType}\nProvider: ${providerName}\nDepartment: ${department || 'N/A'}\n\nPlease arrive 15 minutes before your scheduled time.\n\nIf you need to reschedule or cancel, please do so at least 24 hours in advance.`;

  const html = `
    <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto; padding: 20px; border: 1px solid #e0e0e0; border-radius: 8px;">
      <div style="text-align: center; padding: 20px; background: linear-gradient(135deg, #4F46E5 0%, #7C3AED 100%); border-radius: 8px 8px 0 0; margin: -20px -20px 20px -20px;">
        <h1 style="color: white; margin: 0;">Appointment Confirmed</h1>
      </div>

      <p style="font-size: 16px;">Hello <strong>${patientName}</strong>,</p>
      <p>Your appointment has been confirmed:</p>

      <div style="background: #f0fdf4; padding: 20px; border-radius: 8px; margin: 20px 0; border-left: 4px solid #22c55e;">
        <table style="width: 100%; border-collapse: collapse;">
          <tr>
            <td style="padding: 8px 0; font-weight: bold; color: #666;">Date:</td>
            <td style="padding: 8px 0;">${formattedDate}</td>
          </tr>
          <tr>
            <td style="padding: 8px 0; font-weight: bold; color: #666;">Time:</td>
            <td style="padding: 8px 0;">${appointmentTime}</td>
          </tr>
          <tr>
            <td style="padding: 8px 0; font-weight: bold; color: #666;">Type:</td>
            <td style="padding: 8px 0;">${appointmentType}</td>
          </tr>
          <tr>
            <td style="padding: 8px 0; font-weight: bold; color: #666;">Provider:</td>
            <td style="padding: 8px 0;">${providerName}</td>
          </tr>
          ${department ? `<tr><td style="padding: 8px 0; font-weight: bold; color: #666;">Department:</td><td style="padding: 8px 0;">${department}</td></tr>` : ''}
        </table>
      </div>

      <p>Please arrive <strong>15 minutes</strong> before your scheduled time.</p>
      <p>If you need to reschedule or cancel, please do so at least 24 hours in advance.</p>

      <hr style="margin: 30px 0; border: none; border-top: 1px solid #e0e0e0;">
      <p style="font-size: 12px; color: #666; text-align: center;">Healthcare Management System</p>
    </div>
  `;

  return await sendEmail(email, subject, text, html);
}

/**
 * Send appointment reminder email (24hr or 1hr)
 */
export async function sendAppointmentReminderEmail(email, patientName, appointmentDetails, hoursUntil) {
  const { appointmentDate, appointmentTime, providerName, appointmentType, location } = appointmentDetails;

  const formattedDate = new Date(appointmentDate).toLocaleDateString('en-US', {
    weekday: 'long',
    year: 'numeric',
    month: 'long',
    day: 'numeric',
  });

  const timeLabel = hoursUntil === 24 ? 'tomorrow' : 'in 1 hour';
  const subject = `Appointment Reminder - ${hoursUntil === 24 ? 'Tomorrow' : 'Starting Soon'}`;

  const text = `Hello ${patientName},\n\nThis is a reminder that your appointment is ${timeLabel}.\n\nDate: ${formattedDate}\nTime: ${appointmentTime}\nProvider: ${providerName}\nType: ${appointmentType}${location ? `\nLocation: ${location}` : ''}\n\nIf you need to reschedule, please contact us as soon as possible.`;

  const html = `
    <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto; padding: 20px; border: 1px solid #e0e0e0; border-radius: 8px;">
      <div style="text-align: center; padding: 20px; background: linear-gradient(135deg, #F59E0B 0%, #D97706 100%); border-radius: 8px 8px 0 0; margin: -20px -20px 20px -20px;">
        <h1 style="color: white; margin: 0;">Appointment Reminder</h1>
      </div>

      <p style="font-size: 16px;">Hello <strong>${patientName}</strong>,</p>
      <p>This is a reminder that your appointment is <strong>${timeLabel}</strong>:</p>

      <div style="background: #FEF3C7; padding: 20px; border-radius: 8px; margin: 20px 0; border-left: 4px solid #F59E0B;">
        <table style="width: 100%; border-collapse: collapse;">
          <tr>
            <td style="padding: 8px 0; font-weight: bold; color: #666;">Date:</td>
            <td style="padding: 8px 0;">${formattedDate}</td>
          </tr>
          <tr>
            <td style="padding: 8px 0; font-weight: bold; color: #666;">Time:</td>
            <td style="padding: 8px 0;">${appointmentTime}</td>
          </tr>
          <tr>
            <td style="padding: 8px 0; font-weight: bold; color: #666;">Type:</td>
            <td style="padding: 8px 0;">${appointmentType}</td>
          </tr>
          <tr>
            <td style="padding: 8px 0; font-weight: bold; color: #666;">Provider:</td>
            <td style="padding: 8px 0;">${providerName}</td>
          </tr>
          ${location ? `<tr><td style="padding: 8px 0; font-weight: bold; color: #666;">Location:</td><td style="padding: 8px 0;">${location}</td></tr>` : ''}
        </table>
      </div>

      <p>If you need to reschedule, please contact us as soon as possible.</p>

      <hr style="margin: 30px 0; border: none; border-top: 1px solid #e0e0e0;">
      <p style="font-size: 12px; color: #666; text-align: center;">Healthcare Management System</p>
    </div>
  `;

  return await sendEmail(email, subject, text, html);
}

/**
 * Send appointment cancellation email
 */
export async function sendAppointmentCancellationEmail(email, patientName, appointmentDetails, reason) {
  const { appointmentDate, appointmentTime, providerName, appointmentType } = appointmentDetails;

  const formattedDate = new Date(appointmentDate).toLocaleDateString('en-US', {
    weekday: 'long',
    year: 'numeric',
    month: 'long',
    day: 'numeric',
  });

  const subject = 'Appointment Cancelled';
  const text = `Hello ${patientName},\n\nYour appointment has been cancelled.\n\nOriginal Date: ${formattedDate}\nTime: ${appointmentTime}\nProvider: ${providerName}\nType: ${appointmentType}\n\nReason: ${reason || 'Not specified'}\n\nIf you did not request this cancellation or need to reschedule, please contact us.`;

  const html = `
    <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto; padding: 20px; border: 1px solid #e0e0e0; border-radius: 8px;">
      <div style="text-align: center; padding: 20px; background: linear-gradient(135deg, #DC2626 0%, #B91C1C 100%); border-radius: 8px 8px 0 0; margin: -20px -20px 20px -20px;">
        <h1 style="color: white; margin: 0;">Appointment Cancelled</h1>
      </div>

      <p style="font-size: 16px;">Hello <strong>${patientName}</strong>,</p>
      <p>Your appointment has been cancelled:</p>

      <div style="background: #FEE2E2; padding: 20px; border-radius: 8px; margin: 20px 0; border-left: 4px solid #DC2626;">
        <table style="width: 100%; border-collapse: collapse;">
          <tr>
            <td style="padding: 8px 0; font-weight: bold; color: #666;">Original Date:</td>
            <td style="padding: 8px 0;">${formattedDate}</td>
          </tr>
          <tr>
            <td style="padding: 8px 0; font-weight: bold; color: #666;">Time:</td>
            <td style="padding: 8px 0;">${appointmentTime}</td>
          </tr>
          <tr>
            <td style="padding: 8px 0; font-weight: bold; color: #666;">Type:</td>
            <td style="padding: 8px 0;">${appointmentType}</td>
          </tr>
          <tr>
            <td style="padding: 8px 0; font-weight: bold; color: #666;">Provider:</td>
            <td style="padding: 8px 0;">${providerName}</td>
          </tr>
          ${reason ? `<tr><td style="padding: 8px 0; font-weight: bold; color: #666;">Reason:</td><td style="padding: 8px 0;">${reason}</td></tr>` : ''}
        </table>
      </div>

      <p>If you did not request this cancellation or need to reschedule, please contact us.</p>

      <hr style="margin: 30px 0; border: none; border-top: 1px solid #e0e0e0;">
      <p style="font-size: 12px; color: #666; text-align: center;">Healthcare Management System</p>
    </div>
  `;

  return await sendEmail(email, subject, text, html);
}

/**
 * Send new medical record notification email
 */
export async function sendNewMedicalRecordEmail(email, patientName, recordDetails) {
  const { recordType, visitDate, providerName } = recordDetails;

  const formattedDate = new Date(visitDate).toLocaleDateString('en-US', {
    year: 'numeric',
    month: 'long',
    day: 'numeric',
  });

  const subject = 'New Medical Record Available';
  const text = `Hello ${patientName},\n\nA new medical record has been added to your patient portal.\n\nRecord Type: ${recordType}\nVisit Date: ${formattedDate}\nProvider: ${providerName}\n\nYou can view this record by logging into your patient portal.`;

  const html = `
    <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto; padding: 20px; border: 1px solid #e0e0e0; border-radius: 8px;">
      <div style="text-align: center; padding: 20px; background: linear-gradient(135deg, #10B981 0%, #059669 100%); border-radius: 8px 8px 0 0; margin: -20px -20px 20px -20px;">
        <h1 style="color: white; margin: 0;">New Medical Record Available</h1>
      </div>

      <p style="font-size: 16px;">Hello <strong>${patientName}</strong>,</p>
      <p>A new medical record has been added to your patient portal:</p>

      <div style="background: #D1FAE5; padding: 20px; border-radius: 8px; margin: 20px 0; border-left: 4px solid #10B981;">
        <table style="width: 100%; border-collapse: collapse;">
          <tr>
            <td style="padding: 8px 0; font-weight: bold; color: #666;">Record Type:</td>
            <td style="padding: 8px 0;">${recordType}</td>
          </tr>
          <tr>
            <td style="padding: 8px 0; font-weight: bold; color: #666;">Visit Date:</td>
            <td style="padding: 8px 0;">${formattedDate}</td>
          </tr>
          <tr>
            <td style="padding: 8px 0; font-weight: bold; color: #666;">Provider:</td>
            <td style="padding: 8px 0;">${providerName}</td>
          </tr>
        </table>
      </div>

      <p>You can view this record by logging into your patient portal.</p>

      <hr style="margin: 30px 0; border: none; border-top: 1px solid #e0e0e0;">
      <p style="font-size: 12px; color: #666; text-align: center;">Healthcare Management System</p>
    </div>
  `;

  return await sendEmail(email, subject, text, html);
}
