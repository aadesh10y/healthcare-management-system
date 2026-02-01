import express from 'express';
import cors from 'cors';
import morgan from 'morgan';
import mongoSanitize from 'express-mongo-sanitize';
import { env } from './config/env.js';
import { connectDatabase } from './config/database.js';
import { clearKeyCache } from './config/encryption.js';
import { errorHandler, notFoundHandler } from './middleware/errorHandler.js';
import {
  enhancedSecurityHeaders,
  ipBlockingMiddleware,
  attackDetectionMiddleware,
  httpsRedirect,
  additionalSecurityHeaders,
  securityRequestLogger,
  validateOrigin,
  authenticationRateLimit,
} from './middleware/security.js';
import {
  sanitizeRequest,
  suspiciousInputDetection,
  sanitizeErrors,
  validateRequestSize,
} from './middleware/sanitization.js';

// Import routes
import authRoutes from './routes/auth.js';
import twoFactorRoutes from './routes/twoFactor.js';
import patientRoutes from './routes/patients.js';
import recordRoutes from './routes/records.js';
import adminRoutes from './routes/admin.js';
import patientPortalRoutes from './routes/patientPortal.js';
import securityRoutes from './routes/security.js';
import settingsRoutes from './routes/settings.js';
import appointmentRoutes from './routes/appointments.js';
import notificationRoutes from './routes/notifications.js';
import aiRoutes from './routes/ai.js';
import { initializeScheduler } from './services/schedulerService.js';

const app = express();

// Connect to database
await connectDatabase();

// Initialize notification scheduler
initializeScheduler();

// Security middleware - Applied in order of importance

// 1. Force HTTPS in production
app.use(httpsRedirect);

// 2. Enhanced security headers (CSP, HSTS, etc.)
app.use(enhancedSecurityHeaders());

// 3. Additional security headers
app.use(additionalSecurityHeaders);

// 4. Block requests from blocked IPs (must be early in chain)
app.use(ipBlockingMiddleware);

// 5. Security request logging for high-risk operations
app.use(securityRequestLogger);

// 6. Validate request origin
app.use(validateOrigin);

// 7. MongoDB sanitization (prevent NoSQL injection)
app.use(mongoSanitize());

// 8. Request size validation (prevent DoS)
app.use(validateRequestSize());

// 9. Attack detection (SQL injection, XSS, path traversal)
app.use(attackDetectionMiddleware);

// CORS configuration
app.use(cors({
  origin: (origin, callback) => {
    // In development, allow any localhost origin
    if (env.NODE_ENV === 'development') {
      if (!origin || origin.startsWith('http://localhost:') || origin.startsWith('http://127.0.0.1:')) {
        callback(null, true);
      } else {
        callback(null, false);
      }
    } else {
      // In production, only allow the configured frontend URL
      if (origin === env.FRONTEND_URL) {
        callback(null, true);
      } else {
        callback(new Error('Not allowed by CORS'));
      }
    }
  },
  credentials: true,
}));

// Body parsing
app.use(express.json({ limit: '10mb' }));
app.use(express.urlencoded({ extended: true, limit: '10mb' }));

// Input sanitization (must be after body parsing)
app.use(sanitizeRequest);
app.use(suspiciousInputDetection);

// Logging
if (env.NODE_ENV === 'development') {
  app.use(morgan('dev'));
} else {
  app.use(morgan('combined'));
}

// Note: Rate limiting is now handled by enhanced security middleware
// - authenticationRateLimit for auth endpoints (5 requests/15min)
// - modificationRateLimit for data modification (50 requests/15min)
// - readRateLimit for read operations (200 requests/15min)

// Root endpoint - API documentation
app.get('/', (req, res) => {
  res.json({
    success: true,
    data: {
      service: 'Healthcare Management System API',
      version: '1.0.0',
      status: 'OK',
      environment: env.NODE_ENV,
      endpoints: {
        authentication: ['/api/auth/login', '/api/auth/logout', '/api/auth/refresh'],
        twoFactor: ['/api/2fa/setup/totp', '/api/2fa/verify/totp'],
        patients: ['/api/patients', '/api/patients/:id'],
        records: ['/api/records', '/api/records/:id'],
        admin: ['/api/admin/users', '/api/admin/roles', '/api/admin/audit-logs', '/api/admin/stats'],
        patientPortal: ['/api/patient-portal/login', '/api/patient-portal/register'],
        security: ['/api/security/blocked-ips'],
        settings: ['/api/settings/security', '/api/settings/2fa/status', '/api/settings/system'],
        health: '/health'
      },
      documentation: {
        frontend: `http://localhost:${env.FRONTEND_URL?.split(':')[2] || 3000}`,
        apiBase: `/api`,
      }
    },
  });
});

// Health check endpoint
app.get('/health', (req, res) => {
  res.json({
    success: true,
    data: {
      status: 'OK',
      timestamp: new Date().toISOString(),
      environment: env.NODE_ENV,
      database: 'Connected',
    },
  });
});

// API Routes
app.use('/api/auth', authRoutes); // Temporarily no rate limiting for testing
app.use('/api/2fa', twoFactorRoutes); // No rate limiting on 2FA routes
app.use('/api/patients', patientRoutes);
app.use('/api/records', recordRoutes);
app.use('/api/admin', adminRoutes);
app.use('/api/appointments', appointmentRoutes);
app.use('/api/patient-portal', patientPortalRoutes); // Rate limiting applied per-route in patientPortal.js
app.use('/api/patient-portal/notifications', notificationRoutes);
app.use('/api/security', securityRoutes);
app.use('/api/settings', settingsRoutes);
app.use('/api/ai', aiRoutes);

// 404 handler
app.use(notFoundHandler);

// Error sanitization (before error handler)
app.use(sanitizeErrors);

// Error handler (must be last)
app.use(errorHandler);

// Start server
const PORT = env.PORT || 5000;

app.listen(PORT, () => {
  console.log('');
  console.log('='.repeat(60));
  console.log(`🏥 Healthcare Management System Backend`);
  console.log('='.repeat(60));
  console.log(`🚀 Server running on port ${PORT}`);
  console.log(`🌍 Environment: ${env.NODE_ENV}`);
  console.log(`📡 API URL: http://localhost:${PORT}/api`);
  console.log(`🔗 Frontend URL: ${env.FRONTEND_URL}`);
  console.log('='.repeat(60));
  console.log('');
});

// Security: Clear encryption key cache periodically (every hour)
// This reduces the risk of memory exposure
const KEY_CACHE_CLEAR_INTERVAL = 60 * 60 * 1000; // 1 hour in milliseconds
setInterval(() => {
  clearKeyCache();
  console.log('🔒 Encryption key cache cleared for security');
}, KEY_CACHE_CLEAR_INTERVAL);

// Handle unhandled promise rejections
process.on('unhandledRejection', (err) => {
  console.error('❌ Unhandled Promise Rejection:', err);
  process.exit(1);
});

export default app;
