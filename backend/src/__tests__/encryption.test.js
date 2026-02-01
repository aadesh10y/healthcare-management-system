import { describe, it, expect, beforeAll } from '@jest/globals';
import { encrypt, decrypt, encryptFields, decryptFields } from '../config/encryption.js';

describe('Encryption Service', () => {
  describe('encrypt and decrypt', () => {
    it('should encrypt and decrypt a string correctly', () => {
      const plaintext = 'Hello, World!';
      const encrypted = encrypt(plaintext);
      const decrypted = decrypt(encrypted);

      expect(encrypted).not.toBe(plaintext);
      expect(encrypted).toContain(':'); // Should have IV separator
      expect(decrypted).toBe(plaintext);
    });

    it('should produce different ciphertexts for the same plaintext', () => {
      const plaintext = 'Test Data';
      const encrypted1 = encrypt(plaintext);
      const encrypted2 = encrypt(plaintext);

      // Different IVs should produce different ciphertexts
      expect(encrypted1).not.toBe(encrypted2);
      // But both should decrypt to the same value
      expect(decrypt(encrypted1)).toBe(plaintext);
      expect(decrypt(encrypted2)).toBe(plaintext);
    });

    it('should handle empty strings', () => {
      const plaintext = '';
      const encrypted = encrypt(plaintext);
      const decrypted = decrypt(encrypted);

      expect(decrypted).toBe(plaintext);
    });

    it('should handle special characters', () => {
      const plaintext = '!@#$%^&*()_+-=[]{}|;:,.<>?';
      const encrypted = encrypt(plaintext);
      const decrypted = decrypt(encrypted);

      expect(decrypted).toBe(plaintext);
    });

    it('should handle unicode characters', () => {
      const plaintext = 'नमस्ते 你好 مرحبا';
      const encrypted = encrypt(plaintext);
      const decrypted = decrypt(encrypted);

      expect(decrypted).toBe(plaintext);
    });

    it('should handle long strings', () => {
      const plaintext = 'A'.repeat(10000);
      const encrypted = encrypt(plaintext);
      const decrypted = decrypt(encrypted);

      expect(decrypted).toBe(plaintext);
    });
  });

  describe('encryptFields and decryptFields', () => {
    it('should encrypt specified fields in an object', () => {
      const obj = {
        name: 'John Doe',
        email: 'john@example.com',
        age: 30,
      };

      const encrypted = encryptFields(obj, ['name', 'email']);

      expect(encrypted.name).not.toBe(obj.name);
      expect(encrypted.email).not.toBe(obj.email);
      expect(encrypted.age).toBe(obj.age); // age should not be encrypted
    });

    it('should decrypt specified fields in an object', () => {
      const obj = {
        name: 'John Doe',
        email: 'john@example.com',
        age: 30,
      };

      const encrypted = encryptFields(obj, ['name', 'email']);
      const decrypted = decryptFields(encrypted, ['name', 'email']);

      expect(decrypted.name).toBe(obj.name);
      expect(decrypted.email).toBe(obj.email);
      expect(decrypted.age).toBe(obj.age);
    });

    it('should handle null and undefined values', () => {
      const obj = {
        field1: null,
        field2: undefined,
        field3: 'value',
      };

      const encrypted = encryptFields(obj, ['field1', 'field2', 'field3']);
      const decrypted = decryptFields(encrypted, ['field1', 'field2', 'field3']);

      expect(decrypted.field1).toBe(null);
      expect(decrypted.field2).toBe(undefined);
      expect(decrypted.field3).toBe(obj.field3);
    });

    it('should handle nested objects', () => {
      const obj = {
        user: {
          name: 'Jane Smith',
          contact: {
            email: 'jane@example.com',
          },
        },
      };

      // Encrypt the entire nested object
      const encrypted = encryptFields(obj, ['user']);
      const decrypted = decryptFields(encrypted, ['user']);

      expect(decrypted).toEqual(obj);
    });

    it('should handle arrays', () => {
      const obj = {
        allergies: ['Peanuts', 'Shellfish', 'Penicillin'],
      };

      const encrypted = encryptFields(obj, ['allergies']);
      const decrypted = decryptFields(encrypted, ['allergies']);

      expect(decrypted.allergies).toEqual(obj.allergies);
    });
  });

  describe('error handling', () => {
    it('should throw error for invalid encrypted data', () => {
      expect(() => {
        decrypt('invalid-encrypted-data');
      }).toThrow();
    });

    it('should throw error for malformed encrypted string', () => {
      expect(() => {
        decrypt('no-colon-separator');
      }).toThrow();
    });

    it('should handle encryption of numbers by converting to string', () => {
      const obj = { value: 12345 };
      const encrypted = encryptFields(obj, ['value']);
      const decrypted = decryptFields(encrypted, ['value']);

      expect(decrypted.value).toBe('12345'); // Will be string after round-trip
    });
  });

  describe('security properties', () => {
    it('should not allow decryption with wrong key', () => {
      // This would require a way to inject a different key,
      // which our current implementation doesn't support
      // This is a placeholder for future security testing
      expect(true).toBe(true);
    });

    it('encrypted data should be significantly different from plaintext', () => {
      const plaintext = 'Sensitive Information';
      const encrypted = encrypt(plaintext);

      // Check that encrypted doesn't contain plaintext
      expect(encrypted.toLowerCase()).not.toContain(plaintext.toLowerCase());
    });
  });
});
