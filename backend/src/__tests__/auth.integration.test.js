import { describe, it, expect, beforeAll, afterAll } from '@jest/globals';
import request from 'supertest';
import mongoose from 'mongoose';
import app from '../server.js';
import User from '../models/User.js';
import Role from '../models/Role.js';

describe('Authentication API Integration Tests', () => {
  let testUser;
  let doctorRole;

  beforeAll(async () => {
    // Create a test role
    doctorRole = await Role.create({
      name: 'Doctor',
      description: 'Medical doctor',
      permissions: ['view_patients', 'create_records', 'view_records'],
    });

    // Create a test user
    testUser = await User.create({
      username: 'testdoctor',
      email: 'test@example.com',
      password: '$2a$12$testhashedpassword', // Mock hashed password
      fullName: 'Test Doctor',
      roles: [doctorRole._id],
      isActive: true,
      passwordExpiresAt: new Date(Date.now() + 90 * 24 * 60 * 60 * 1000),
    });
  });

  afterAll(async () => {
    // Clean up test data
    await User.deleteMany({ username: 'testdoctor' });
    await Role.deleteMany({ name: 'Doctor' });
    await mongoose.connection.close();
  });

  describe('POST /api/auth/login', () => {
    it('should reject login with missing credentials', async () => {
      const response = await request(app)
        .post('/api/auth/login')
        .send({})
        .expect(400);

      expect(response.body.success).toBe(false);
      expect(response.body.error.code).toBe('VALIDATION_ERROR');
    });

    it('should reject login with invalid username', async () => {
      const response = await request(app)
        .post('/api/auth/login')
        .send({
          username: 'nonexistentuser',
          password: 'Password123!',
        })
        .expect(401);

      expect(response.body.success).toBe(false);
      expect(response.body.error.code).toBe('INVALID_CREDENTIALS');
    });

    it('should reject login with invalid password', async () => {
      const response = await request(app)
        .post('/api/auth/login')
        .send({
          username: 'testdoctor',
          password: 'WrongPassword123!',
        })
        .expect(401);

      expect(response.body.success).toBe(false);
    });

    it('should enforce rate limiting on login attempts', async () => {
      // Make multiple rapid login attempts
      const attempts = [];
      for (let i = 0; i < 6; i++) {
        attempts.push(
          request(app).post('/api/auth/login').send({
            username: 'testdoctor',
            password: 'test',
          })
        );
      }

      const responses = await Promise.all(attempts);
      const rateLimited = responses.some((r) => r.status === 429);

      expect(rateLimited).toBe(true);
    });
  });

  describe('GET /api/auth/profile', () => {
    it('should reject unauthenticated requests', async () => {
      const response = await request(app)
        .get('/api/auth/profile')
        .expect(401);

      expect(response.body.success).toBe(false);
      expect(response.body.error.code).toBe('NO_TOKEN');
    });

    it('should reject requests with invalid token', async () => {
      const response = await request(app)
        .get('/api/auth/profile')
        .set('Authorization', 'Bearer invalid-token')
        .expect(401);

      expect(response.body.success).toBe(false);
    });
  });

  describe('POST /api/auth/refresh', () => {
    it('should reject refresh without token', async () => {
      const response = await request(app)
        .post('/api/auth/refresh')
        .send({})
        .expect(400);

      expect(response.body.success).toBe(false);
      expect(response.body.error.code).toBe('NO_REFRESH_TOKEN');
    });

    it('should reject invalid refresh token', async () => {
      const response = await request(app)
        .post('/api/auth/refresh')
        .send({ refreshToken: 'invalid-token' })
        .expect(401);

      expect(response.body.success).toBe(false);
    });
  });

  describe('PUT /api/auth/change-password', () => {
    it('should reject unauthenticated password change', async () => {
      const response = await request(app)
        .put('/api/auth/change-password')
        .send({
          currentPassword: 'Old123!',
          newPassword: 'New123!',
          confirmPassword: 'New123!',
        })
        .expect(401);

      expect(response.body.success).toBe(false);
    });

    it('should validate password requirements', async () => {
      const response = await request(app)
        .put('/api/auth/change-password')
        .set('Authorization', 'Bearer valid-token-here')
        .send({
          currentPassword: 'Old123!',
          newPassword: 'weak',
          confirmPassword: 'weak',
        })
        .expect(400);

      expect(response.body.success).toBe(false);
      expect(response.body.error.code).toBe('VALIDATION_ERROR');
    });
  });

  describe('Health Check', () => {
    it('should return healthy status', async () => {
      const response = await request(app)
        .get('/health')
        .expect(200);

      expect(response.body.success).toBe(true);
      expect(response.body.data.status).toBe('OK');
      expect(response.body.data.database).toBe('Connected');
    });
  });

  describe('404 Handler', () => {
    it('should return 404 for unknown routes', async () => {
      const response = await request(app)
        .get('/api/nonexistent-route')
        .expect(404);

      expect(response.body.success).toBe(false);
      expect(response.body.error.code).toBe('NOT_FOUND');
    });
  });
});
