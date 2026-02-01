import mongoose from 'mongoose';
import { env } from './env.js';

export const connectDatabase = async () => {
  try {
    const options = {
      serverSelectionTimeoutMS: 5000,
      socketTimeoutMS: 45000,
    };

    // Enable TLS/SSL for production or if explicitly configured
    // Note: MongoDB Atlas (mongodb+srv://) automatically uses TLS
    if (env.NODE_ENV === 'production' || env.MONGODB_TLS_ENABLED === 'true') {
      // Only add TLS options for non-Atlas connections (mongodb:// not mongodb+srv://)
      if (!env.MONGODB_URI.startsWith('mongodb+srv://')) {
        options.tls = true;
        options.tlsAllowInvalidCertificates = env.MONGODB_TLS_ALLOW_INVALID_CERTS === 'true' || false;
        options.tlsAllowInvalidHostnames = env.MONGODB_TLS_ALLOW_INVALID_HOSTNAMES === 'true' || false;

        // Add certificate paths if provided
        if (env.MONGODB_TLS_CA_FILE) {
          options.tlsCAFile = env.MONGODB_TLS_CA_FILE;
        }
        if (env.MONGODB_TLS_CERT_FILE) {
          options.tlsCertificateKeyFile = env.MONGODB_TLS_CERT_FILE;
        }
      }
    }

    await mongoose.connect(env.MONGODB_URI, options);

    console.log('✅ MongoDB connected successfully');
    console.log(`📦 Database: ${mongoose.connection.name}`);

    // Handle connection events
    mongoose.connection.on('error', (err) => {
      console.error('❌ MongoDB connection error:', err);
    });

    mongoose.connection.on('disconnected', () => {
      console.warn('⚠️  MongoDB disconnected');
    });

    // Graceful shutdown
    process.on('SIGINT', async () => {
      await mongoose.connection.close();
      console.log('MongoDB connection closed due to app termination');
      process.exit(0);
    });

  } catch (error) {
    console.error('❌ MongoDB connection failed:', error.message);
    process.exit(1);
  }
};
