import dotenv from 'dotenv';
import { sendPatientPortalCredentials } from '../services/notificationService.js';

dotenv.config();

async function testEmail() {
  console.log('📧 Testing email configuration...\n');
  console.log('Email Config:');
  console.log('- Host:', process.env.MAIL_HOST);
  console.log('- Port:', process.env.MAIL_PORT);
  console.log('- User:', process.env.MAIL_USER);
  console.log('- From:', process.env.MAIL_FROM);
  console.log('- Pass:', process.env.MAIL_PASS ? '***configured***' : 'NOT SET');
  console.log('');

  console.log('Sending test email...\n');

  const result = await sendPatientPortalCredentials(
    'aadeshworld4@gmail.com', // Your email
    'Test Patient',
    'PAT-000002',
    'testuser123',
    'TestPass@123',
    'http://localhost:3000/patient/login'
  );

  if (result.success) {
    console.log('✅ Email sent successfully!');
    console.log('📬 Check your inbox at: aadeshworld4@gmail.com');
    console.log('Message ID:', result.messageId);
  } else {
    console.log('❌ Email failed to send');
    console.log('Error:', result.error);
  }

  process.exit(result.success ? 0 : 1);
}

testEmail();
