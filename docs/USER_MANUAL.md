# Healthcare Management System - User Manual

## Table of Contents

1. [Introduction](#introduction)
2. [Getting Started](#getting-started)
3. [Staff Portal](#staff-portal)
4. [Patient Portal](#patient-portal)
5. [Security Features](#security-features)
6. [Troubleshooting](#troubleshooting)

---

## Introduction

The Healthcare Management System is a comprehensive HIPAA-compliant platform designed for hospitals in the Kathmandu Valley region. It provides secure management of patient records, AI-powered risk assessments, and self-service patient portals.

### Key Features

- **Secure Authentication**: Multi-factor authentication with TOTP, Email, or SMS
- **Role-Based Access Control**: Granular permissions for different staff roles
- **Encrypted Data**: AES-256 encryption for sensitive patient information
- **AI Risk Assessment**: Automated diabetes and cardiovascular risk calculation
- **Patient Portal**: Self-service access for patients to view their records
- **Audit Logging**: Complete audit trail of all system activities
- **Multi-language Support**: Ready for internationalization

---

## Getting Started

### System Requirements

**For Staff Users:**
- Modern web browser (Chrome 90+, Firefox 88+, Safari 14+, Edge 90+)
- Stable internet connection
- Two-factor authentication device (smartphone with authenticator app, or phone number for SMS)

**For Patient Users:**
- Modern web browser
- Valid Patient ID (provided by hospital)
- Date of birth on record

### Accessing the System

**Staff Login:**
1. Navigate to `http://your-hospital-domain.com/login`
2. Enter your username and password
3. If 2FA is enabled, enter your verification code
4. You'll be redirected to your dashboard

**Patient Portal:**
1. Navigate to `http://your-hospital-domain.com/patient/login`
2. First-time users: Click "Register here" and follow the registration process
3. Returning users: Enter your username and password

---

## Staff Portal

### Roles and Permissions

The system supports the following roles:

| Role | Permissions |
|------|-------------|
| **Admin** | Full system access including user management and audit logs |
| **Doctor** | View and create patient records, full medical record access |
| **Nurse** | View and update patient records, create medical records |
| **Receptionist** | Patient registration and basic information management |
| **Lab Technician** | View patient records, add lab results |

---

### Dashboard

After logging in, you'll see your personalized dashboard with:

- **Quick Statistics**: Patient count, recent records, pending tasks
- **Recent Activity**: Latest medical records and patient registrations
- **Quick Actions**: Shortcuts to common tasks based on your role
- **Alerts**: Password expiry warnings, account security notifications

---

### Patient Management

#### Registering a New Patient

1. Click **"Patients"** in the sidebar
2. Click **"Register Patient"** button
3. Fill in the patient information form:
   - **Personal Information**: Name, date of birth, gender, blood type
   - **Contact Information**: Phone, email, address
   - **Emergency Contact**: Name, phone, relationship
   - **Medical Information**: Known allergies, chronic conditions
   - **Insurance Information**: Provider, policy number

4. Click **"Register Patient"**
5. A unique Patient ID will be generated automatically

#### Viewing Patient Records

1. Navigate to **"Patients"** from the sidebar
2. Use the search bar to find patients by:
   - Patient ID
   - Name (first or last)
   - Blood type
3. Click on a patient to view their complete profile
4. From the patient profile, you can:
   - View medical history
   - See risk assessments
   - Update patient information (if you have edit permissions)
   - Create new medical records

#### Updating Patient Information

1. Navigate to the patient's profile
2. Click **"Edit Patient"** button
3. Update the necessary fields
4. Click **"Save Changes"**
5. All changes are automatically logged in the audit trail

---

### Medical Records

#### Creating a Medical Record

1. From the **"Records"** menu, click **"Create Record"**
2. **Select Patient**: Search and select the patient
3. **Visit Information**:
   - Record Type: Consultation, Follow-up, Emergency, Lab Test, or Procedure
   - Visit Date and Time
4. **Clinical Information**:
   - Chief Complaint: Main reason for visit
   - Symptoms: Detailed symptom description
   - Diagnosis: Medical diagnosis
   - Treatment Plan: Recommended treatment
   - Prescriptions: Medications prescribed
   - Doctor's Notes: Additional observations
5. **Vital Signs** (automatically triggers AI risk assessment):
   - Blood Pressure (Systolic/Diastolic)
   - Temperature
   - Pulse Rate
   - Weight and Height (BMI auto-calculated)
   - Oxygen Saturation
6. **Lab Results** (optional):
   - Click "Add Lab Result"
   - Enter test name, value, unit, and normal range
7. Click **"Create Record"**

#### AI Risk Assessment

When you enter vital signs, the system automatically calculates:

- **Diabetes Risk Score**: Based on BMI, age, family history, and chronic conditions
- **Cardiovascular Risk Score**: Based on blood pressure, BMI, age, and lifestyle factors

Risk categories:
- **Low**: 0-30 points (Green)
- **Moderate**: 31-50 points (Yellow)
- **High**: 51-75 points (Orange)
- **Very High**: 76-100 points (Red)

**Recommendations based on risk scores:**
- **Low**: Continue routine checkups
- **Moderate**: Lifestyle modifications recommended
- **High**: Immediate medical consultation advised
- **Very High**: Urgent medical intervention required

#### Viewing Medical Records

1. Navigate to **"Records"** from sidebar
2. Filter records by:
   - Patient
   - Date range
   - Record type
3. Click on a record to view full details including:
   - Clinical information
   - Vital signs
   - Lab results
   - AI risk assessment
   - Doctor information and timestamps

---

### Two-Factor Authentication (2FA)

#### Setting Up 2FA

1. Click on your profile icon → **"Setup 2FA"**
2. Choose your preferred method:

**TOTP (Authenticator App) - Recommended:**
1. Install an authenticator app (Google Authenticator, Authy, Microsoft Authenticator)
2. Scan the QR code displayed
3. Enter the 6-digit code from your app
4. Save the backup codes in a secure location
5. Click **"Enable TOTP"**

**Email 2FA:**
1. Select "Email" option
2. A code will be sent to your registered email
3. Enter the code to verify
4. Click **"Enable Email 2FA"**

**SMS 2FA:**
1. Select "SMS" option
2. Enter your phone number
3. A code will be sent via SMS
4. Enter the code to verify
5. Click **"Enable SMS 2FA"**

#### Using Backup Codes

If you lose access to your 2FA device:
1. During login, click **"Use backup code"**
2. Enter one of your saved backup codes
3. Each backup code can only be used once
4. Contact admin to regenerate backup codes if all are used

---

### Admin Features

#### User Management

**Creating a New User:**
1. Navigate to **"Admin"** → **"User Management"**
2. Click **"Create User"**
3. Fill in user details:
   - Username
   - Full Name
   - Email
   - Phone Number
   - Password (temporary)
   - Roles (select one or more)
4. Click **"Create User"**
5. The user will be forced to change password on first login

**Managing Existing Users:**
- **Edit User**: Update user information and roles
- **Unlock Account**: Unlock accounts locked due to failed login attempts
- **Reset Password**: Generate a temporary password for users
- **Activate/Deactivate**: Enable or disable user accounts

#### Role Management

1. Navigate to **"Admin"** → **"Role Management"**
2. View all roles and their permissions
3. Click on a role to see:
   - Permission details grouped by category
   - Number of users with this role
   - Permission descriptions

**Permission Categories:**
- **Patient Management**: Create, view, edit, delete patients
- **Medical Records**: Create, view, edit, delete records
- **User Management**: Manage system users and roles
- **Security & Audit**: View audit logs and security events

#### Audit Logs

1. Navigate to **"Admin"** → **"Audit Logs"**
2. Use filters to search logs:
   - Username
   - Action (CREATE, UPDATE, DELETE, LOGIN, etc.)
   - Resource (Patient, MedicalRecord, User)
   - Date Range
3. Click **"Export"** to download logs as CSV
4. View detailed information for each log entry:
   - Timestamp
   - User who performed the action
   - Action type
   - Resource affected
   - IP address
   - Additional details

---

## Patient Portal

### Registration

**First-Time Registration:**
1. Navigate to the patient portal: `http://your-hospital-domain.com/patient/login`
2. Click **"Register here"**
3. Enter your information:
   - **Patient ID**: Found on your medical records or appointment card
   - **Date of Birth**: Must match hospital records
   - **Username**: Create a unique username
   - **Password**: Must meet security requirements:
     - At least 8 characters
     - One uppercase letter
     - One lowercase letter
     - One number
     - One special character (@$!%*?&)
4. Click **"Register"**
5. You'll be redirected to login page

### Dashboard

After logging in, your dashboard shows:
- **Statistics**: Total records, Patient ID, Blood type
- **Profile Information**: Your personal and medical information
- **Recent Medical Records**: Latest visits and diagnoses
- **Health Alerts**: Important risk assessment warnings
- **Quick Actions**: View all records, update profile

### Viewing Medical Records

1. From dashboard, click **"View Medical Records"**
2. Browse all your medical records chronologically
3. Click on any record to view full details:
   - Visit information
   - Clinical details (diagnosis, treatment)
   - Vital signs
   - Lab results
   - AI risk assessment scores

### Updating Profile

You can update your contact information:
1. Click **"Update Profile"**
2. Modify updatable fields:
   - Phone number
   - Email address
   - Home address
3. Click **"Save Changes"**

**Note:** Personal information (name, date of birth, gender) can only be updated by hospital staff.

### Understanding Your Risk Scores

**Diabetes Risk:**
- Shows your calculated diabetes risk based on BMI, age, and medical history
- Risk factors are listed (e.g., "BMI in high range", "Family history")
- Follow your doctor's recommendations for high-risk scores

**Cardiovascular Risk:**
- Shows your heart disease risk based on blood pressure, BMI, and other factors
- Higher scores indicate need for lifestyle changes or medical intervention
- Consult your healthcare provider for personalized advice

---

## Security Features

### Password Policy

Your password must:
- Be at least 8 characters long
- Contain at least one uppercase letter
- Contain at least one lowercase letter
- Contain at least one number
- Contain at least one special character (@$!%*?&)
- Not be one of your last 5 passwords
- Be changed every 90 days

### Password Expiry

- Passwords expire after 90 days
- You'll receive notifications 7 days before expiry
- Upon expiry, you'll be forced to change password

### Account Lockout

- After 5 failed login attempts, your account will be locked for 30 minutes
- Contact system administrator to unlock account earlier
- All failed login attempts are logged

### Data Encryption

All sensitive patient data is encrypted with AES-256 encryption:
- Patient names and contact information
- Medical records and diagnoses
- Lab results
- Insurance information

### Audit Trail

All actions in the system are logged:
- User login/logout
- Patient record creation and updates
- Medical record access
- Permission changes
- Failed login attempts

---

## Troubleshooting

### Common Issues

**Problem: Cannot log in - "Invalid credentials"**
- **Solution**: Verify your username and password are correct
- Check if Caps Lock is on
- If you've forgotten your password, contact your administrator

**Problem: Account is locked**
- **Solution**: Wait 30 minutes or contact administrator to unlock
- This happens after 5 failed login attempts

**Problem: 2FA code not working**
- **Solution (TOTP)**: Ensure your device's time is synchronized
- **Solution (Email/SMS)**: Wait for new code (codes expire after 10 minutes)
- Use backup code as alternative

**Problem: Password expired**
- **Solution**: Click "Change Password" link and create a new password
- New password must meet all security requirements

**Problem: Cannot create medical record - "No vital signs data"**
- **Solution**: Enter at least basic vital signs (blood pressure, pulse, temperature)
- Vital signs are required for AI risk assessment

**Problem: Patient not found during record creation**
- **Solution**: Verify the patient is registered in the system
- Check spelling of patient name or use Patient ID to search

**Problem: Cannot access certain features**
- **Solution**: Check with administrator about your role permissions
- Some features require specific permissions

**Problem: Patient portal registration fails - "Verification failed"**
- **Solution**: Ensure your date of birth exactly matches hospital records
- Contact hospital staff if your records need updating
- Verify you're using the correct Patient ID

**Problem: AI risk assessment not showing**
- **Solution**: Risk assessment requires vital signs data
- Recalculate risk by editing the record and updating vital signs

### Getting Help

**For Staff Users:**
- Contact IT Department: it-support@your-hospital.com
- System Administrator: admin@your-hospital.com
- Phone: +977-XXXX-XXXX

**For Patients:**
- Patient Services: patient-help@your-hospital.com
- Reception Desk: +977-XXXX-XXXX
- Visit hospital reception for in-person assistance

---

## Best Practices

### For Healthcare Staff

1. **Always log out** when leaving your workstation
2. **Never share your credentials** with colleagues
3. **Verify patient identity** before accessing records
4. **Enter complete information** in medical records
5. **Review risk assessments** before finalizing records
6. **Update patient information** when they inform you of changes
7. **Use strong passwords** and enable 2FA
8. **Report suspicious activity** to administrators

### For Patients

1. **Keep your login credentials secure**
2. **Use a strong, unique password**
3. **Log out after viewing your records**
4. **Don't access the portal on public computers**
5. **Review your medical records regularly**
6. **Report any discrepancies** to hospital staff
7. **Update your contact information** when it changes
8. **Take note of health risk warnings**

---

## Glossary

- **2FA**: Two-Factor Authentication - additional security layer requiring two forms of verification
- **AI Risk Assessment**: Automated calculation of health risks using machine learning algorithms
- **Audit Log**: Record of all system activities for security and compliance
- **BMI**: Body Mass Index - calculated from height and weight
- **Encrypted Data**: Information scrambled to prevent unauthorized access
- **Patient ID**: Unique identifier assigned to each patient
- **RBAC**: Role-Based Access Control - permissions based on user roles
- **TOTP**: Time-based One-Time Password - codes that change every 30 seconds
- **Vital Signs**: Basic measurements like blood pressure, temperature, pulse

---

## Appendix: Keyboard Shortcuts

| Shortcut | Action |
|----------|--------|
| `Ctrl/Cmd + K` | Quick search (patients, records) |
| `Ctrl/Cmd + N` | New record (where applicable) |
| `Ctrl/Cmd + S` | Save current form |
| `Esc` | Close modal/dialog |
| `Tab` | Navigate between form fields |

---

**Last Updated:** December 2024
**Version:** 1.0.0
**Support:** support@your-hospital.com
