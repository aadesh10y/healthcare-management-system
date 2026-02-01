# Healthcare Management System - API Documentation

## Base URL
```
http://localhost:5000/api
```

## Authentication

All protected endpoints require a Bearer token in the Authorization header:
```
Authorization: Bearer <access_token>
```

Access tokens expire after 15 minutes. Use the refresh token to obtain a new access token.

---

## Table of Contents

1. [Authentication & Authorization](#authentication--authorization)
2. [Two-Factor Authentication](#two-factor-authentication)
3. [Patient Management](#patient-management)
4. [Medical Records](#medical-records)
5. [Admin Operations](#admin-operations)
6. [Patient Portal](#patient-portal)

---

## Authentication & Authorization

### Staff Login
```http
POST /api/auth/login
```

**Request Body:**
```json
{
  "username": "doctor1",
  "password": "Password123!"
}
```

**Success Response (200):**
```json
{
  "success": true,
  "data": {
    "requiresTwoFactor": false,
    "accessToken": "eyJhbGciOiJIUzI1...",
    "refreshToken": "eyJhbGciOiJIUzI1...",
    "user": {
      "id": "507f1f77bcf86cd799439011",
      "username": "doctor1",
      "fullName": "Dr. John Smith",
      "email": "john.smith@hospital.com",
      "roles": [
        {
          "_id": "507f1f77bcf86cd799439012",
          "name": "Doctor",
          "permissions": ["view_patients", "create_records", ...]
        }
      ],
      "twoFactorEnabled": false
    }
  }
}
```

**If 2FA Enabled (200):**
```json
{
  "success": true,
  "data": {
    "requiresTwoFactor": true,
    "username": "doctor1",
    "twoFactorMethod": "totp"
  }
}
```

**Error Response (401):**
```json
{
  "success": false,
  "error": {
    "code": "INVALID_CREDENTIALS",
    "message": "Invalid username or password"
  }
}
```

---

### Verify Two-Factor Code
```http
POST /api/auth/verify-2fa
```

**Request Body:**
```json
{
  "username": "doctor1",
  "code": "123456",
  "method": "totp"
}
```

**Success Response (200):**
```json
{
  "success": true,
  "data": {
    "accessToken": "...",
    "refreshToken": "...",
    "user": { ... }
  }
}
```

---

### Refresh Access Token
```http
POST /api/auth/refresh
```

**Request Body:**
```json
{
  "refreshToken": "eyJhbGciOiJIUzI1..."
}
```

**Success Response (200):**
```json
{
  "success": true,
  "data": {
    "accessToken": "eyJhbGciOiJIUzI1..."
  }
}
```

---

### Get Current User Profile
```http
GET /api/auth/profile
```

**Headers:**
```
Authorization: Bearer <access_token>
```

**Success Response (200):**
```json
{
  "success": true,
  "data": {
    "id": "507f1f77bcf86cd799439011",
    "username": "doctor1",
    "fullName": "Dr. John Smith",
    "email": "john.smith@hospital.com",
    "roles": [...],
    "twoFactorEnabled": true,
    "twoFactorMethod": "totp"
  }
}
```

---

### Change Password
```http
PUT /api/auth/change-password
```

**Headers:**
```
Authorization: Bearer <access_token>
```

**Request Body:**
```json
{
  "currentPassword": "OldPassword123!",
  "newPassword": "NewPassword123!",
  "confirmPassword": "NewPassword123!"
}
```

**Success Response (200):**
```json
{
  "success": true,
  "message": "Password changed successfully"
}
```

**Error Response (400):**
```json
{
  "success": false,
  "error": {
    "code": "PASSWORD_IN_HISTORY",
    "message": "Cannot reuse any of your last 5 passwords"
  }
}
```

---

## Two-Factor Authentication

### Setup TOTP (Authenticator App)
```http
POST /api/2fa/setup/totp
```

**Headers:**
```
Authorization: Bearer <access_token>
```

**Success Response (200):**
```json
{
  "success": true,
  "data": {
    "secret": "JBSWY3DPEHPK3PXP",
    "qrCode": "data:image/png;base64,iVBORw0KG...",
    "backupCodes": [
      "1234-5678-9012",
      "2345-6789-0123",
      ...
    ]
  }
}
```

---

### Verify and Enable TOTP
```http
POST /api/2fa/verify/totp
```

**Headers:**
```
Authorization: Bearer <access_token>
```

**Request Body:**
```json
{
  "code": "123456"
}
```

**Success Response (200):**
```json
{
  "success": true,
  "message": "TOTP 2FA enabled successfully"
}
```

---

### Setup Email 2FA
```http
POST /api/2fa/setup/email
```

**Headers:**
```
Authorization: Bearer <access_token>
```

**Success Response (200):**
```json
{
  "success": true,
  "message": "Verification code sent to your email"
}
```

---

### Setup SMS 2FA
```http
POST /api/2fa/setup/sms
```

**Headers:**
```
Authorization: Bearer <access_token>
```

**Request Body:**
```json
{
  "phoneNumber": "+1234567890"
}
```

**Success Response (200):**
```json
{
  "success": true,
  "message": "Verification code sent to your phone"
}
```

---

### Disable 2FA
```http
POST /api/2fa/disable
```

**Headers:**
```
Authorization: Bearer <access_token>
```

**Request Body:**
```json
{
  "password": "CurrentPassword123!"
}
```

**Success Response (200):**
```json
{
  "success": true,
  "message": "Two-factor authentication disabled"
}
```

---

## Patient Management

### List Patients
```http
GET /api/patients?page=1&limit=10&search=john
```

**Headers:**
```
Authorization: Bearer <access_token>
```

**Required Permission:** `view_patients`

**Query Parameters:**
- `page` (optional): Page number (default: 1)
- `limit` (optional): Items per page (default: 10)
- `search` (optional): Search by patient ID or blood type

**Success Response (200):**
```json
{
  "success": true,
  "data": {
    "patients": [
      {
        "_id": "507f1f77bcf86cd799439011",
        "patientId": "PAT-1234567890-ABC",
        "firstName": "John",
        "lastName": "Doe",
        "dateOfBirth": "1990-01-15",
        "gender": "Male",
        "bloodType": "O+",
        "phone": "+1234567890",
        "email": "john.doe@email.com",
        "isActive": true
      },
      ...
    ],
    "pagination": {
      "total": 150,
      "page": 1,
      "pages": 15,
      "limit": 10
    }
  }
}
```

---

### Get Patient by ID
```http
GET /api/patients/:id
```

**Headers:**
```
Authorization: Bearer <access_token>
```

**Required Permission:** `view_patients`

**Success Response (200):**
```json
{
  "success": true,
  "data": {
    "_id": "507f1f77bcf86cd799439011",
    "patientId": "PAT-1234567890-ABC",
    "firstName": "John",
    "lastName": "Doe",
    "dateOfBirth": "1990-01-15",
    "gender": "Male",
    "bloodType": "O+",
    "phone": "+1234567890",
    "email": "john.doe@email.com",
    "address": "123 Main St, City, State 12345",
    "emergencyContactName": "Jane Doe",
    "emergencyContactPhone": "+0987654321",
    "emergencyContactRelation": "Spouse",
    "allergies": ["Penicillin", "Peanuts"],
    "chronicConditions": ["Hypertension", "Type 2 Diabetes"],
    "insuranceProvider": "HealthInsurance Co.",
    "insurancePolicyNumber": "POL-123456",
    "isActive": true,
    "createdAt": "2024-01-01T00:00:00.000Z",
    "updatedAt": "2024-01-15T00:00:00.000Z"
  }
}
```

---

### Register New Patient
```http
POST /api/patients
```

**Headers:**
```
Authorization: Bearer <access_token>
```

**Required Permission:** `create_patients`

**Request Body:**
```json
{
  "firstName": "John",
  "lastName": "Doe",
  "dateOfBirth": "1990-01-15",
  "gender": "Male",
  "bloodType": "O+",
  "phone": "+1234567890",
  "email": "john.doe@email.com",
  "address": "123 Main St, City, State 12345",
  "emergencyContactName": "Jane Doe",
  "emergencyContactPhone": "+0987654321",
  "emergencyContactRelation": "Spouse",
  "allergies": ["Penicillin"],
  "chronicConditions": ["Hypertension"],
  "insuranceProvider": "HealthInsurance Co.",
  "insurancePolicyNumber": "POL-123456"
}
```

**Success Response (201):**
```json
{
  "success": true,
  "data": {
    "_id": "507f1f77bcf86cd799439011",
    "patientId": "PAT-1704067200000-ABC",
    ...
  },
  "message": "Patient registered successfully"
}
```

---

### Update Patient
```http
PUT /api/patients/:id
```

**Headers:**
```
Authorization: Bearer <access_token>
```

**Required Permission:** `edit_patients`

**Request Body:** (Same as register, all fields optional)

**Success Response (200):**
```json
{
  "success": true,
  "data": { ... },
  "message": "Patient updated successfully"
}
```

---

### Deactivate Patient
```http
DELETE /api/patients/:id
```

**Headers:**
```
Authorization: Bearer <access_token>
```

**Required Permission:** `delete_patients`

**Success Response (200):**
```json
{
  "success": true,
  "message": "Patient deactivated successfully"
}
```

---

## Medical Records

### List Medical Records
```http
GET /api/records?page=1&limit=10&patientId=507f1f77bcf86cd799439011
```

**Headers:**
```
Authorization: Bearer <access_token>
```

**Required Permission:** `view_records`

**Query Parameters:**
- `page` (optional): Page number
- `limit` (optional): Items per page
- `patientId` (optional): Filter by patient ID

**Success Response (200):**
```json
{
  "success": true,
  "data": {
    "records": [
      {
        "_id": "507f1f77bcf86cd799439013",
        "patient": {
          "_id": "507f1f77bcf86cd799439011",
          "firstName": "John",
          "lastName": "Doe",
          "patientId": "PAT-1234567890-ABC"
        },
        "visitDate": "2024-01-15T10:00:00.000Z",
        "recordType": "Consultation",
        "chiefComplaint": "Chest pain",
        "symptoms": "Sharp pain in chest, shortness of breath",
        "diagnosis": "Angina pectoris",
        "treatmentPlan": "Prescribed nitroglycerin, follow-up in 2 weeks",
        "prescriptions": "Nitroglycerin 0.4mg sublingual PRN",
        "vitalSigns": {
          "bloodPressureSystolic": 140,
          "bloodPressureDiastolic": 90,
          "temperature": 98.6,
          "pulse": 78,
          "weight": 75,
          "height": 175,
          "bmi": 24.49,
          "oxygenSaturation": 98
        },
        "riskAssessment": {
          "diabetes": {
            "score": 35,
            "category": "Moderate",
            "factors": ["BMI in moderate range", "Age factor"]
          },
          "cardiovascular": {
            "score": 55,
            "category": "High",
            "factors": ["Elevated blood pressure", "Symptoms present"]
          },
          "calculatedAt": "2024-01-15T10:05:00.000Z"
        },
        "createdBy": {
          "_id": "507f1f77bcf86cd799439012",
          "fullName": "Dr. John Smith"
        },
        "status": "completed",
        "createdAt": "2024-01-15T10:00:00.000Z"
      }
    ],
    "pagination": { ... }
  }
}
```

---

### Get Medical Record by ID
```http
GET /api/records/:id
```

**Headers:**
```
Authorization: Bearer <access_token>
```

**Required Permission:** `view_records`

**Success Response (200):**
```json
{
  "success": true,
  "data": { ... }
}
```

---

### Create Medical Record
```http
POST /api/records
```

**Headers:**
```
Authorization: Bearer <access_token>
```

**Required Permission:** `create_records`

**Request Body:**
```json
{
  "patientId": "507f1f77bcf86cd799439011",
  "recordType": "Consultation",
  "visitDate": "2024-01-15T10:00:00.000Z",
  "chiefComplaint": "Chest pain",
  "symptoms": "Sharp pain in chest",
  "diagnosis": "Angina pectoris",
  "treatmentPlan": "Prescribed medication",
  "prescriptions": "Nitroglycerin 0.4mg",
  "notes": "Patient advised to rest",
  "vitalSigns": {
    "bloodPressureSystolic": 140,
    "bloodPressureDiastolic": 90,
    "temperature": 98.6,
    "pulse": 78,
    "weight": 75,
    "height": 175,
    "oxygenSaturation": 98
  },
  "labResults": [
    {
      "testName": "Complete Blood Count",
      "value": "Normal",
      "unit": "",
      "normalRange": "4.5-11.0",
      "notes": "All values within normal range"
    }
  ]
}
```

**Success Response (201):**
```json
{
  "success": true,
  "data": {
    "_id": "507f1f77bcf86cd799439013",
    ...
    "riskAssessment": {
      "diabetes": { ... },
      "cardiovascular": { ... }
    }
  },
  "message": "Medical record created successfully"
}
```

**Note:** AI risk assessment is automatically calculated if vital signs are provided.

---

### Update Medical Record
```http
PUT /api/records/:id
```

**Headers:**
```
Authorization: Bearer <access_token>
```

**Required Permission:** `edit_records`

**Request Body:** (Same as create, all fields optional)

**Success Response (200):**
```json
{
  "success": true,
  "data": { ... },
  "message": "Medical record updated successfully"
}
```

---

### Recalculate Risk Assessment
```http
POST /api/records/:id/recalculate-risk
```

**Headers:**
```
Authorization: Bearer <access_token>
```

**Required Permission:** `edit_records`

**Success Response (200):**
```json
{
  "success": true,
  "data": {
    "riskAssessment": {
      "diabetes": { ... },
      "cardiovascular": { ... }
    }
  },
  "message": "Risk assessment recalculated successfully"
}
```

---

## Admin Operations

### Get System Statistics
```http
GET /api/admin/stats
```

**Headers:**
```
Authorization: Bearer <access_token>
```

**Required Permission:** `manage_users`

**Success Response (200):**
```json
{
  "success": true,
  "data": {
    "users": {
      "total": 25,
      "active": 23,
      "locked": 1,
      "expiringPasswords": 3
    },
    "patients": {
      "total": 1250
    },
    "records": {
      "total": 5680
    },
    "security": {
      "recentLogins24h": 45,
      "failedLogins24h": 3
    }
  }
}
```

---

### List Users
```http
GET /api/admin/users?page=1&limit=10&search=doctor
```

**Headers:**
```
Authorization: Bearer <access_token>
```

**Required Permission:** `manage_users`

**Success Response (200):**
```json
{
  "success": true,
  "data": {
    "users": [
      {
        "_id": "507f1f77bcf86cd799439012",
        "username": "doctor1",
        "fullName": "Dr. John Smith",
        "email": "john.smith@hospital.com",
        "roles": [
          {
            "_id": "507f1f77bcf86cd799439015",
            "name": "Doctor",
            "description": "Medical doctor with full patient access"
          }
        ],
        "isActive": true,
        "twoFactorEnabled": true,
        "twoFactorMethod": "totp",
        "createdAt": "2024-01-01T00:00:00.000Z"
      }
    ],
    "pagination": { ... }
  }
}
```

---

### Create User
```http
POST /api/admin/users
```

**Headers:**
```
Authorization: Bearer <access_token>
```

**Required Permission:** `manage_users`

**Request Body:**
```json
{
  "username": "newdoctor",
  "email": "new.doctor@hospital.com",
  "password": "TempPassword123!",
  "fullName": "Dr. Jane Doe",
  "phoneNumber": "+1234567890",
  "roles": ["507f1f77bcf86cd799439015"]
}
```

**Success Response (201):**
```json
{
  "success": true,
  "data": { ... },
  "message": "User created successfully. User must change password on first login."
}
```

---

### Update User
```http
PUT /api/admin/users/:id
```

**Headers:**
```
Authorization: Bearer <access_token>
```

**Required Permission:** `manage_users`

**Request Body:**
```json
{
  "fullName": "Dr. Jane Smith",
  "email": "jane.smith@hospital.com",
  "phoneNumber": "+0987654321",
  "roles": ["507f1f77bcf86cd799439015", "507f1f77bcf86cd799439016"]
}
```

**Success Response (200):**
```json
{
  "success": true,
  "data": { ... },
  "message": "User updated successfully"
}
```

---

### Unlock User Account
```http
POST /api/admin/users/:id/unlock
```

**Headers:**
```
Authorization: Bearer <access_token>
```

**Required Permission:** `manage_users`

**Success Response (200):**
```json
{
  "success": true,
  "message": "User account unlocked successfully"
}
```

---

### Toggle User Status
```http
POST /api/admin/users/:id/toggle-status
```

**Headers:**
```
Authorization: Bearer <access_token>
```

**Required Permission:** `manage_users`

**Success Response (200):**
```json
{
  "success": true,
  "data": {
    "isActive": false
  },
  "message": "User deactivated successfully"
}
```

---

### Reset User Password
```http
POST /api/admin/users/:id/reset-password
```

**Headers:**
```
Authorization: Bearer <access_token>
```

**Required Permission:** `manage_users`

**Request Body:**
```json
{
  "newPassword": "NewTempPassword123!"
}
```

**Success Response (200):**
```json
{
  "success": true,
  "message": "Password reset successfully. User must change password on next login."
}
```

---

### List Roles
```http
GET /api/admin/roles
```

**Headers:**
```
Authorization: Bearer <access_token>
```

**Required Permission:** `manage_roles`

**Success Response (200):**
```json
{
  "success": true,
  "data": [
    {
      "_id": "507f1f77bcf86cd799439015",
      "name": "Doctor",
      "description": "Medical doctor with full patient access",
      "permissions": [
        "view_patients",
        "create_patients",
        "edit_patients",
        "view_records",
        "create_records",
        "edit_records"
      ]
    },
    ...
  ]
}
```

---

### Get Role by ID
```http
GET /api/admin/roles/:id
```

**Headers:**
```
Authorization: Bearer <access_token>
```

**Required Permission:** `manage_roles`

**Success Response (200):**
```json
{
  "success": true,
  "data": {
    "_id": "507f1f77bcf86cd799439015",
    "name": "Doctor",
    "description": "Medical doctor with full patient access",
    "permissions": [ ... ],
    "userCount": 12
  }
}
```

---

### Get Audit Logs
```http
GET /api/admin/audit-logs?page=1&limit=20&action=LOGIN&startDate=2024-01-01&endDate=2024-01-31
```

**Headers:**
```
Authorization: Bearer <access_token>
```

**Required Permission:** `view_audit_logs`

**Query Parameters:**
- `page` (optional): Page number
- `limit` (optional): Items per page
- `userId` (optional): Filter by user ID
- `action` (optional): Filter by action (CREATE, UPDATE, DELETE, LOGIN, etc.)
- `resource` (optional): Filter by resource (Patient, MedicalRecord, User)
- `username` (optional): Filter by username
- `startDate` (optional): Start date (ISO 8601)
- `endDate` (optional): End date (ISO 8601)

**Success Response (200):**
```json
{
  "success": true,
  "data": {
    "logs": [
      {
        "_id": "507f1f77bcf86cd799439020",
        "userId": "507f1f77bcf86cd799439012",
        "username": "doctor1",
        "action": "LOGIN",
        "resource": null,
        "resourceId": null,
        "ipAddress": "192.168.1.100",
        "userAgent": "Mozilla/5.0...",
        "details": {},
        "timestamp": "2024-01-15T08:30:00.000Z"
      },
      ...
    ],
    "pagination": { ... }
  }
}
```

---

## Patient Portal

### Patient Registration
```http
POST /api/patient-portal/register
```

**Public Endpoint**

**Request Body:**
```json
{
  "patientId": "PAT-1234567890-ABC",
  "dateOfBirth": "1990-01-15",
  "portalUsername": "johndoe",
  "portalPassword": "SecurePassword123!",
  "confirmPassword": "SecurePassword123!"
}
```

**Success Response (201):**
```json
{
  "success": true,
  "message": "Portal access enabled successfully. You can now log in."
}
```

**Error Response (400):**
```json
{
  "success": false,
  "error": {
    "code": "VERIFICATION_FAILED",
    "message": "Date of birth does not match our records."
  }
}
```

---

### Patient Login
```http
POST /api/patient-portal/login
```

**Public Endpoint**

**Request Body:**
```json
{
  "portalUsername": "johndoe",
  "portalPassword": "SecurePassword123!"
}
```

**Success Response (200):**
```json
{
  "success": true,
  "data": {
    "accessToken": "eyJhbGciOiJIUzI1...",
    "refreshToken": "eyJhbGciOiJIUzI1...",
    "patient": {
      "id": "507f1f77bcf86cd799439011",
      "patientId": "PAT-1234567890-ABC",
      "firstName": "John",
      "lastName": "Doe",
      "dateOfBirth": "1990-01-15",
      "gender": "Male",
      "bloodType": "O+"
    }
  }
}
```

---

### Get Patient Profile
```http
GET /api/patient-portal/profile
```

**Headers:**
```
Authorization: Bearer <patient_access_token>
```

**Success Response (200):**
```json
{
  "success": true,
  "data": {
    "id": "507f1f77bcf86cd799439011",
    "patientId": "PAT-1234567890-ABC",
    "firstName": "John",
    "lastName": "Doe",
    "dateOfBirth": "1990-01-15",
    "gender": "Male",
    "bloodType": "O+",
    "phone": "+1234567890",
    "email": "john.doe@email.com",
    "address": "123 Main St, City, State 12345",
    "emergencyContact": {
      "name": "Jane Doe",
      "phone": "+0987654321",
      "relation": "Spouse"
    },
    "allergies": ["Penicillin"],
    "chronicConditions": ["Hypertension"]
  }
}
```

---

### Get Patient's Medical Records
```http
GET /api/patient-portal/records?page=1&limit=10
```

**Headers:**
```
Authorization: Bearer <patient_access_token>
```

**Success Response (200):**
```json
{
  "success": true,
  "data": {
    "records": [ ... ],
    "pagination": { ... }
  }
}
```

---

### Update Patient Contact Information
```http
PUT /api/patient-portal/profile
```

**Headers:**
```
Authorization: Bearer <patient_access_token>
```

**Request Body:**
```json
{
  "phone": "+1234567890",
  "email": "newemail@example.com",
  "address": "456 New St, City, State 12345"
}
```

**Success Response (200):**
```json
{
  "success": true,
  "message": "Profile updated successfully"
}
```

---

## Error Codes

| Code | HTTP Status | Description |
|------|-------------|-------------|
| VALIDATION_ERROR | 400 | Request validation failed |
| INVALID_CREDENTIALS | 401 | Invalid username or password |
| NO_TOKEN | 401 | Authorization token missing |
| INVALID_TOKEN | 401 | Authorization token invalid or expired |
| TOKEN_EXPIRED | 401 | Access token expired (use refresh token) |
| ACCOUNT_LOCKED | 403 | Account locked due to failed login attempts |
| FORBIDDEN | 403 | Insufficient permissions |
| NOT_FOUND | 404 | Resource not found |
| USER_EXISTS | 400 | Username or email already exists |
| PASSWORD_IN_HISTORY | 400 | Password was used recently |
| RATE_LIMIT_EXCEEDED | 429 | Too many requests |
| SERVER_ERROR | 500 | Internal server error |

---

## Rate Limiting

- **Authentication Endpoints**: 5 requests per 15 minutes
- **General API**: 100 requests per 15 minutes

When rate limit is exceeded, the API returns:
```json
{
  "success": false,
  "error": {
    "code": "RATE_LIMIT_EXCEEDED",
    "message": "Too many requests, please try again later"
  }
}
```

---

## Permissions

| Permission | Description |
|-----------|-------------|
| view_patients | View patient records |
| create_patients | Register new patients |
| edit_patients | Update patient information |
| delete_patients | Deactivate patients |
| view_records | View medical records |
| create_records | Create medical records |
| edit_records | Update medical records |
| delete_records | Delete medical records |
| manage_users | Create, update, and manage users |
| manage_roles | View and manage roles |
| view_audit_logs | View system audit logs |

---

## Notes

- All timestamps are in ISO 8601 format (UTC)
- All dates should be in YYYY-MM-DD format
- Encrypted fields (patient data) are automatically decrypted in responses
- Audit logs are created automatically for all CREATE, UPDATE, DELETE operations
- AI risk assessment is calculated automatically when vital signs are provided
- Patient portal uses separate authentication tokens from staff system
