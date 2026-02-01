# TOTP 2FA Implementation Guide

## Overview

TOTP (Time-based One-Time Password) 2FA has been successfully implemented in the Healthcare Management System. This guide explains how to set up and use 2FA.

---

## Features

✅ **TOTP Authenticator Support**
- Google Authenticator
- Authy
- Microsoft Authenticator
- Any TOTP-compatible app

✅ **Security Features**
- 6-digit codes
- 30-second time window
- 10 backup recovery codes
- QR code generation for easy setup
- Audit logging for all 2FA events

✅ **User-Friendly**
- QR code scanning
- Manual secret entry option
- Backup codes for account recovery
- Optional (not mandatory) for users

---

## Quick Start

### Step 1: Generate QR Code

Run the setup script:

```bash
node setup-2fa-admin.js
```

This will:
1. Generate a TOTP secret
2. Create a QR code
3. Save everything to `admin-2fa-setup.html`

### Step 2: Scan QR Code

1. Open `admin-2fa-setup.html` in your browser
2. Download an authenticator app if you don't have one:
   - **iOS**: App Store → "Google Authenticator" or "Authy"
   - **Android**: Play Store → "Google Authenticator" or "Authy"
3. Open the app and scan the QR code
4. The app will start generating 6-digit codes

### Step 3: Verify and Enable

Run the verification script with your 6-digit code:

```bash
node verify-2fa.js YOUR_SECRET_HERE 123456
```

Replace:
- `YOUR_SECRET_HERE` with the secret from step 1
- `123456` with the current code from your app

This will:
1. Verify your code
2. Enable 2FA for the account
3. Generate 10 backup codes (SAVE THESE!)

### Step 4: Test Login

Test the complete 2FA login flow:

```bash
node test-2fa-login.js
```

This interactive script will:
1. Log in with username/password
2. Prompt for your 6-digit 2FA code
3. Complete authentication
4. Display your tokens

---

## API Endpoints

### Setup TOTP

**POST** `/api/2fa/setup/totp`

Headers:
```
Authorization: Bearer YOUR_ACCESS_TOKEN
```

Response:
```json
{
  "success": true,
  "data": {
    "secret": "MN3FI3SAOI3F42JEJFJCCY2I...",
    "qrCode": "data:image/png;base64,...",
    "message": "Scan the QR code with your authenticator app"
  }
}
```

### Verify TOTP and Enable

**POST** `/api/2fa/verify/totp`

Headers:
```
Authorization: Bearer YOUR_ACCESS_TOKEN
```

Body:
```json
{
  "secret": "MN3FI3SAOI3F42JEJFJCCY2I...",
  "code": "123456"
}
```

Response:
```json
{
  "success": true,
  "data": {
    "backupCodes": [
      "ABCD-EFGH-IJKL",
      "MNOP-QRST-UVWX",
      ...
    ],
    "message": "TOTP 2FA enabled successfully"
  }
}
```

### Login with 2FA

**Step 1:** Regular login

**POST** `/api/auth/login`

Body:
```json
{
  "username": "admin",
  "password": "Admin@123"
}
```

Response (if 2FA enabled):
```json
{
  "success": true,
  "requiresTwoFactor": true,
  "twoFactorMethod": "totp",
  "userId": "507f1f77bcf86cd799439011",
  "username": "admin"
}
```

**Step 2:** Verify 2FA code

**POST** `/api/2fa/verify`

Body:
```json
{
  "userId": "507f1f77bcf86cd799439011",
  "code": "123456",
  "method": "totp"
}
```

Response:
```json
{
  "success": true,
  "data": {
    "user": { ... },
    "accessToken": "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...",
    "refreshToken": "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9..."
  }
}
```

### Disable 2FA

**POST** `/api/2fa/disable`

Headers:
```
Authorization: Bearer YOUR_ACCESS_TOKEN
```

Body:
```json
{
  "password": "Admin@123"
}
```

### Get Backup Codes

**GET** `/api/2fa/backup-codes`

Headers:
```
Authorization: Bearer YOUR_ACCESS_TOKEN
```

---

## Backup Codes

### What are backup codes?

- 10 one-time use codes
- Use if you lose access to your authenticator app
- Each code can only be used once
- New codes generated when you regenerate them

### When to use backup codes

- Lost your phone
- Authenticator app not working
- New phone without app access
- Emergency access needed

### How to use

During 2FA verification, enter a backup code instead of the TOTP code.

### Storing backup codes

✅ **Good places:**
- Password manager (1Password, LastPass, Bitwarden)
- Encrypted file
- Physical paper in a safe

❌ **Bad places:**
- Plain text file
- Email
- Unencrypted cloud storage
- Sticky note on monitor

---

## Troubleshooting

### "Invalid verification code"

**Causes:**
- Code expired (they change every 30 seconds)
- Time sync issue between server and phone
- Wrong code entered

**Solutions:**
1. Wait for a new code to appear in your app
2. Try the new code immediately
3. Check your phone's time settings (use automatic time)
4. Run `ntpdate -s time.apple.com` to sync server time (macOS)

### "2FA not required" during login

**Cause:** 2FA is not enabled for the account

**Solution:** Run the setup scripts in order:
1. `node setup-2fa-admin.js`
2. Scan QR code
3. `node verify-2fa.js SECRET CODE`

### Lost authenticator app access

**Solution:** Use a backup code

1. During 2FA prompt, enter a backup code instead
2. After logging in, disable 2FA
3. Set up 2FA again with your new device

### Server time drift

TOTP codes are time-based. If your server time is off:

```bash
# Check server time
date

# Sync time (macOS)
sudo ntpdate -s time.apple.com

# Sync time (Linux)
sudo ntpdate -s time.nist.gov
```

---

## Security Best Practices

### For Users

1. ✅ Enable 2FA on your account
2. ✅ Save backup codes securely
3. ✅ Use a reputable authenticator app
4. ✅ Keep your phone secure with a PIN/biometric
5. ❌ Don't share your secret key
6. ❌ Don't take screenshots of QR codes

### For Administrators

1. ✅ Encourage (or require) staff to enable 2FA
2. ✅ Provide clear setup instructions
3. ✅ Have a process for backup code recovery
4. ✅ Monitor 2FA setup/disable events in audit logs
5. ✅ Keep server time synchronized
6. ❌ Don't store secrets in plain text
7. ❌ Don't disable 2FA for high-privilege accounts

---

## Database Schema

### User Model (2FA fields)

```javascript
{
  twoFactorEnabled: Boolean,        // Is 2FA enabled?
  twoFactorMethod: String,           // 'totp' or 'email'
  totpSecret: String,                // Encrypted TOTP secret
  backupCodes: [{                    // Hashed backup codes
    code: String,                    // Bcrypt hashed
    used: Boolean                    // Has it been used?
  }]
}
```

---

## Configuration

### Environment Variables

```env
# 2FA Configuration
TOTP_ISSUER=Healthcare System
VERIFICATION_CODE_EXPIRY_MINUTES=10
BACKUP_CODES_COUNT=10
```

### JWT Configuration

```env
JWT_ACCESS_EXPIRY=15m
JWT_REFRESH_EXPIRY=7d
```

---

## Scripts Reference

| Script | Purpose |
|--------|---------|
| `setup-2fa-admin.js` | Generate QR code for admin |
| `verify-2fa.js` | Verify code and enable 2FA |
| `test-2fa-login.js` | Test complete 2FA login flow |
| `test-2fa.js` | Quick test of TOTP generation |

---

## Next Steps

### For Production

1. **Make 2FA Mandatory** (optional)
   - Update login flow to require 2FA for all staff
   - Give users a grace period to set up

2. **Monitor Audit Logs**
   - Track 2FA setup events
   - Monitor failed 2FA attempts
   - Alert on suspicious activity

3. **Backup Code Management**
   - Implement backup code regeneration UI
   - Add backup code expiry
   - Track backup code usage

4. **Recovery Process**
   - Define process for users who lose access
   - Admin override capability
   - Identity verification for recovery

5. **Frontend Integration**
   - Add 2FA setup page to admin panel
   - Add 2FA prompt during login
   - Display backup codes after setup
   - Allow users to disable/re-enable 2FA

---

## Support

For issues or questions:
1. Check the Troubleshooting section above
2. Review audit logs for error details
3. Test with the provided scripts
4. Check server time synchronization

---

**Healthcare Management System - TOTP 2FA**
Version 1.0 - January 2026
