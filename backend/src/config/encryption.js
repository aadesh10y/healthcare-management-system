import crypto from 'crypto';
import { env } from './env.js';

const ALGORITHM = 'aes-256-cbc';
const KEY_LENGTH = 32; // 256 bits
const IV_LENGTH = 16; // 128 bits
const ITERATIONS = 480000; // PBKDF2 iterations as per README

// Key versioning for rotation support
const CURRENT_KEY_VERSION = 'v1';

// Cache for derived keys by version
const keyCache = new Map();

/**
 * Derive encryption key from password and salt using PBKDF2
 * @param {string} password - Encryption key from env
 * @param {string} salt - Salt from env (NEVER CHANGE THIS!)
 * @param {string} version - Key version identifier
 * @returns {Buffer} - Derived key
 */
function deriveKey(password, salt, version = CURRENT_KEY_VERSION) {
  // Return cached key if available
  if (keyCache.has(version)) {
    return keyCache.get(version);
  }

  // Derive the key
  const derivedKey = crypto.pbkdf2Sync(
    password,
    salt,
    ITERATIONS,
    KEY_LENGTH,
    'sha256'
  );

  // Cache the key
  keyCache.set(version, derivedKey);

  return derivedKey;
}

/**
 * Clear key cache (for security)
 * Should be called periodically or on key rotation
 */
export function clearKeyCache() {
  keyCache.clear();
}

/**
 * Encrypt plaintext using AES-256-CBC with key versioning
 * @param {string} plaintext - Data to encrypt
 * @returns {string} - Encrypted data in format: version:iv:encryptedData
 */
export function encrypt(plaintext) {
  if (!plaintext) return null;

  try {
    // Check if data is already encrypted (has version prefix and correct format)
    // Format: v1:hex_iv:hex_encrypted_data
    const encryptedPattern = /^v\d+:[a-f0-9]{32}:[a-f0-9]+$/;
    if (typeof plaintext === 'string' && encryptedPattern.test(plaintext)) {
      // Data is already encrypted, return as-is
      return plaintext;
    }

    // Derive key from environment variables with current version
    const key = deriveKey(env.ENCRYPTION_KEY, env.ENCRYPTION_SALT, CURRENT_KEY_VERSION);

    // Generate random IV
    const iv = crypto.randomBytes(IV_LENGTH);

    // Create cipher
    const cipher = crypto.createCipheriv(ALGORITHM, key, iv);

    // Encrypt
    let encrypted = cipher.update(plaintext, 'utf8', 'hex');
    encrypted += cipher.final('hex');

    // Return version + IV + encrypted data for future key rotation support
    return CURRENT_KEY_VERSION + ':' + iv.toString('hex') + ':' + encrypted;
  } catch (error) {
    console.error('Encryption error:', error.message);
    throw new Error('Encryption failed');
  }
}

/**
 * Decrypt ciphertext using AES-256-CBC with key version detection
 * @param {string} ciphertext - Data to decrypt in format: version:iv:encryptedData or iv:encryptedData (legacy)
 * @returns {string} - Decrypted plaintext
 */
export function decrypt(ciphertext) {
  if (!ciphertext) return null;

  try {
    // Split ciphertext into parts
    const parts = ciphertext.split(':');

    let version = CURRENT_KEY_VERSION;
    let iv, encryptedData;

    // Detect format: version:iv:data (new) or iv:data (legacy)
    if (parts.length === 3) {
      // New format with version
      version = parts[0];
      iv = Buffer.from(parts[1], 'hex');
      encryptedData = parts[2];
    } else if (parts.length === 2) {
      // Legacy format without version (backward compatibility)
      iv = Buffer.from(parts[0], 'hex');
      encryptedData = parts[1];
    } else {
      throw new Error('Invalid ciphertext format');
    }

    // Derive key with appropriate version
    const key = deriveKey(env.ENCRYPTION_KEY, env.ENCRYPTION_SALT, version);

    // Create decipher
    const decipher = crypto.createDecipheriv(ALGORITHM, key, iv);

    // Decrypt
    let decrypted = decipher.update(encryptedData, 'hex', 'utf8');
    decrypted += decipher.final('utf8');

    return decrypted;
  } catch (error) {
    console.error('Decryption error:', error.message);
    throw new Error('Decryption failed - data may be corrupted or salt changed');
  }
}

/**
 * Encrypt specific fields in an object
 * @param {Object} obj - Object with fields to encrypt
 * @param {string[]} fields - Array of field names to encrypt
 * @returns {Object} - Object with encrypted fields
 */
export function encryptFields(obj, fields) {
  const result = { ...obj };

  for (const field of fields) {
    if (result[field] !== undefined && result[field] !== null) {
      result[field] = encrypt(String(result[field]));
    }
  }

  return result;
}

/**
 * Decrypt specific fields in an object
 * @param {Object} obj - Object with encrypted fields
 * @param {string[]} fields - Array of field names to decrypt
 * @returns {Object} - Object with decrypted fields
 */
export function decryptFields(obj, fields) {
  const result = { ...obj };

  for (const field of fields) {
    if (result[field] !== undefined && result[field] !== null) {
      try {
        result[field] = decrypt(result[field]);
      } catch (error) {
        console.error(`Failed to decrypt field '${field}':`, error.message);
        result[field] = '[DECRYPTION ERROR]';
      }
    }
  }

  return result;
}
