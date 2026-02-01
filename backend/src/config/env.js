import dotenv from 'dotenv';

dotenv.config();

export const env = {
  // Server
  NODE_ENV: process.env.NODE_ENV || 'development',
  PORT: parseInt(process.env.PORT) || 5000,

  // Database
  MONGODB_URI: process.env.MONGODB_URI || 'mongodb://localhost:27017/healthcare',
  MONGODB_TLS_ENABLED: process.env.MONGODB_TLS_ENABLED || 'false',
  MONGODB_TLS_ALLOW_INVALID_CERTS: process.env.MONGODB_TLS_ALLOW_INVALID_CERTS || 'false',
  MONGODB_TLS_ALLOW_INVALID_HOSTNAMES: process.env.MONGODB_TLS_ALLOW_INVALID_HOSTNAMES || 'false',
  MONGODB_TLS_CA_FILE: process.env.MONGODB_TLS_CA_FILE || null,
  MONGODB_TLS_CERT_FILE: process.env.MONGODB_TLS_CERT_FILE || null,

  // Security
  JWT_SECRET: process.env.JWT_SECRET || 'your-super-secret-jwt-key-change-this-in-production',
  JWT_REFRESH_SECRET: process.env.JWT_REFRESH_SECRET || 'your-super-secret-refresh-key',
  ENCRYPTION_KEY: process.env.ENCRYPTION_KEY || 'your-encryption-key-must-be-32',
  ENCRYPTION_SALT: process.env.ENCRYPTION_SALT || 'your-encryption-salt',

  // JWT Expiration
  JWT_ACCESS_EXPIRY: process.env.JWT_ACCESS_EXPIRY || '15m',
  JWT_REFRESH_EXPIRY: process.env.JWT_REFRESH_EXPIRY || '7d',

  // Email
  MAIL_HOST: process.env.MAIL_HOST || 'smtp.gmail.com',
  MAIL_PORT: parseInt(process.env.MAIL_PORT) || 587,
  MAIL_SECURE: process.env.MAIL_SECURE === 'true',
  MAIL_USER: process.env.MAIL_USER,
  MAIL_PASS: process.env.MAIL_PASS,
  MAIL_FROM: process.env.MAIL_FROM || 'Healthcare System <noreply@healthcare.com>',

  // SMS (Twilio)
  TWILIO_ACCOUNT_SID: process.env.TWILIO_ACCOUNT_SID,
  TWILIO_AUTH_TOKEN: process.env.TWILIO_AUTH_TOKEN,
  TWILIO_PHONE_NUMBER: process.env.TWILIO_PHONE_NUMBER,

  // AI Service
  AI_SERVICE_URL: process.env.AI_SERVICE_URL || 'http://localhost:5001/api/ai',

  // Frontend
  FRONTEND_URL: process.env.FRONTEND_URL || 'http://localhost:3000',

  // Password Policy
  PASSWORD_EXPIRY_DAYS: parseInt(process.env.PASSWORD_EXPIRY_DAYS) || 90,
  PASSWORD_HISTORY_COUNT: parseInt(process.env.PASSWORD_HISTORY_COUNT) || 5,
  MAX_LOGIN_ATTEMPTS: parseInt(process.env.MAX_LOGIN_ATTEMPTS) || 5,
  ACCOUNT_LOCK_DURATION_MINUTES: parseInt(process.env.ACCOUNT_LOCK_DURATION_MINUTES) || 15,

  // 2FA
  TOTP_ISSUER: process.env.TOTP_ISSUER || 'Healthcare System',
  VERIFICATION_CODE_EXPIRY_MINUTES: parseInt(process.env.VERIFICATION_CODE_EXPIRY_MINUTES) || 10,
  BACKUP_CODES_COUNT: parseInt(process.env.BACKUP_CODES_COUNT) || 10,
};
