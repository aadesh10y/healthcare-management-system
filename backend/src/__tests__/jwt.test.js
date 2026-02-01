import { describe, it, expect, beforeAll } from '@jest/globals';
import {
  generateAccessToken,
  generateRefreshToken,
  verifyAccessToken,
  verifyRefreshToken,
} from '../utils/jwt.js';

describe('JWT Utilities', () => {
  const testPayload = {
    userId: '123456789',
    username: 'testuser',
    roles: ['Doctor'],
  };

  const patientPayload = {
    patientId: '987654321',
    type: 'patient',
  };

  describe('Access Token', () => {
    it('should generate a valid access token', () => {
      const token = generateAccessToken(testPayload);

      expect(token).toBeTruthy();
      expect(typeof token).toBe('string');
      expect(token.split('.')).toHaveLength(3); // JWT has 3 parts
    });

    it('should verify and decode access token', () => {
      const token = generateAccessToken(testPayload);
      const decoded = verifyAccessToken(token);

      expect(decoded).toBeTruthy();
      expect(decoded.userId).toBe(testPayload.userId);
      expect(decoded.username).toBe(testPayload.username);
      expect(decoded.roles).toEqual(testPayload.roles);
    });

    it('should include expiry in access token', () => {
      const token = generateAccessToken(testPayload);
      const decoded = verifyAccessToken(token);

      expect(decoded.exp).toBeTruthy();
      expect(decoded.iat).toBeTruthy();
      expect(decoded.exp).toBeGreaterThan(decoded.iat);
    });

    it('should reject invalid access token', () => {
      const invalidToken = 'invalid.token.here';

      expect(() => {
        verifyAccessToken(invalidToken);
      }).toThrow();
    });

    it('should reject tampered access token', () => {
      const token = generateAccessToken(testPayload);
      const tampered = token.slice(0, -5) + 'xxxxx';

      expect(() => {
        verifyAccessToken(tampered);
      }).toThrow();
    });

    it('should handle patient access tokens', () => {
      const token = generateAccessToken(patientPayload);
      const decoded = verifyAccessToken(token);

      expect(decoded.patientId).toBe(patientPayload.patientId);
      expect(decoded.type).toBe('patient');
    });
  });

  describe('Refresh Token', () => {
    it('should generate a valid refresh token', () => {
      const token = generateRefreshToken(testPayload);

      expect(token).toBeTruthy();
      expect(typeof token).toBe('string');
      expect(token.split('.')).toHaveLength(3);
    });

    it('should verify and decode refresh token', () => {
      const token = generateRefreshToken(testPayload);
      const decoded = verifyRefreshToken(token);

      expect(decoded).toBeTruthy();
      expect(decoded.userId).toBe(testPayload.userId);
    });

    it('should have longer expiry than access token', () => {
      const accessToken = generateAccessToken(testPayload);
      const refreshToken = generateRefreshToken(testPayload);

      const accessDecoded = verifyAccessToken(accessToken);
      const refreshDecoded = verifyRefreshToken(refreshToken);

      const accessExpiry = accessDecoded.exp - accessDecoded.iat;
      const refreshExpiry = refreshDecoded.exp - refreshDecoded.iat;

      expect(refreshExpiry).toBeGreaterThan(accessExpiry);
    });

    it('should reject invalid refresh token', () => {
      const invalidToken = 'invalid.refresh.token';

      expect(() => {
        verifyRefreshToken(invalidToken);
      }).toThrow();
    });

    it('should handle patient refresh tokens', () => {
      const token = generateRefreshToken(patientPayload);
      const decoded = verifyRefreshToken(token);

      expect(decoded.patientId).toBe(patientPayload.patientId);
      expect(decoded.type).toBe('patient');
    });
  });

  describe('Token Security', () => {
    it('should generate different tokens for same payload', () => {
      const token1 = generateAccessToken(testPayload);
      const token2 = generateAccessToken(testPayload);

      // Tokens should be different due to different iat
      expect(token1).not.toBe(token2);
    });

    it('should not expose secret in token', () => {
      const token = generateAccessToken(testPayload);

      // JWT should not contain the secret key
      expect(token).not.toContain('secret');
    });

    it('should encode payload properly', () => {
      const payload = {
        userId: '123',
        specialChars: '!@#$%^&*()',
        unicode: '你好世界',
      };

      const token = generateAccessToken(payload);
      const decoded = verifyAccessToken(token);

      expect(decoded.specialChars).toBe(payload.specialChars);
      expect(decoded.unicode).toBe(payload.unicode);
    });
  });

  describe('Edge Cases', () => {
    it('should handle empty payload', () => {
      const token = generateAccessToken({});
      const decoded = verifyAccessToken(token);

      expect(decoded).toBeTruthy();
      expect(decoded.iat).toBeTruthy();
      expect(decoded.exp).toBeTruthy();
    });

    it('should handle payload with null values', () => {
      const payload = {
        userId: '123',
        optionalField: null,
      };

      const token = generateAccessToken(payload);
      const decoded = verifyAccessToken(token);

      expect(decoded.userId).toBe(payload.userId);
      expect(decoded.optionalField).toBe(null);
    });

    it('should preserve array values in payload', () => {
      const payload = {
        userId: '123',
        roles: ['Admin', 'Doctor', 'Nurse'],
        permissions: ['read', 'write', 'delete'],
      };

      const token = generateAccessToken(payload);
      const decoded = verifyAccessToken(token);

      expect(decoded.roles).toEqual(payload.roles);
      expect(decoded.permissions).toEqual(payload.permissions);
    });
  });
});
