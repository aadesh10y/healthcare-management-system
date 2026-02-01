# Design and Development of Secure Healthcare Data Management System with Artificial Intelligence (AI)-Based Risk Assessment, Patient Self-Service Portal, and Multi-Layer Security for Public Hospitals in Kathmandu Valley

A comprehensive healthcare data management system featuring AI-based risk assessment, patient self-service portal, two-factor authentication, advanced encryption, role-based access control (RBAC), and RESTful API for public hospitals in Kathmandu Valley.

## Table of Contents

- [Features](#features)
- [Technology Stack](#technology-stack)
- [Project Structure](#project-structure)
- [Installation](#installation)
- [Running the Application](#running-the-application)
- [Default Credentials](#default-credentials)
- [Security Features](#security-features)
- [AI Risk Assessment](#ai-risk-assessment)
- [API Documentation](#api-documentation)
- [Production Deployment](#production-deployment)

## Features

### 1. Multi-Layer Security

#### Data Encryption
- **AES-256-GCM Encryption**: All sensitive patient data encrypted at rest
- **PBKDF2 Key Derivation**: Secure key generation with high iteration counts
- **Encrypted Fields**: Names, contact info, medical records, vital signs, lab results, diagnoses, prescriptions, risk assessments

#### Two-Factor Authentication (2FA)
- **TOTP Authenticator**: Support for Google Authenticator, Authy, Microsoft Authenticator
- **Email 2FA**: Verification codes sent via email
- **Backup Codes**: 10 one-time-use backup codes for account recovery
- **QR Code Generation**: Easy setup with mobile authenticator apps
- **Mandatory 2FA**: Configurable mandatory 2FA for all users

#### Advanced Password Security
- **Password Expiration**: Passwords expire every 90 days
- **Password History**: Prevents reuse of last 5 passwords
- **Failed Login Protection**: Account locks for 15 minutes after 5 failed attempts
- **Strong Password Requirements**: Minimum 8 characters with uppercase, lowercase, digit, and special character
- **Force Password Change**: Required on first login and when password expires

#### Role-Based Access Control (RBAC)
- **Fine-Grained Permissions**: 11 different permission types
- **5 Predefined Roles**: Admin, Doctor, Nurse, Receptionist, Lab Technician
- **Permission Inheritance**: Users can have multiple roles
- **Dynamic Authorization**: Route-level permission checking

#### Audit Logging
- **Comprehensive Tracking**: All data access and modifications logged
- **User Actions**: CREATE, READ, UPDATE, DELETE, LOGIN, LOGOUT, 2FA events
- **IP Address & User Agent**: Track request origins
- **HIPAA/HITECH Compliant**: Full audit trails for compliance

### 2. AI-Based Risk Assessment

The system includes a comprehensive AI risk assessment engine with multiple specialized models:

#### Risk Assessment Models
- **Diabetes Risk Assessment**: Rule-based AI using ADA (American Diabetes Association) guidelines
- **Cardiovascular Disease Risk**: Algorithm based on ACC/AHA and Framingham principles
- **Chronic Kidney Disease (CKD) Risk**: KDIGO guidelines-based assessment with eGFR calculation and CKD staging (G1-G5)

#### Additional AI Features
- **Mental Health Screening**: Depression and anxiety screening based on symptoms
- **Medication Interaction Checker**: Identifies potential drug interactions
- **Health Trend Analysis**: Analyzes vital signs over time for patterns
- **Hospital Readmission Prediction**: 30-day readmission risk assessment
- **Personalized Lifestyle Recommendations**: Custom recommendations across 7 categories
- **Lab Result Interpretation**: Automated interpretation with clinical context
- **Nutrition Assessment**: BMI calculation and nutritional recommendations

#### Risk Assessment Features
- **Real-time Assessment**: Automatic risk calculation when creating medical records
- **Risk Scores**: Numerical scores with Low, Moderate, High, Very High categories
- **Risk Factors**: Detailed list of contributing factors
- **Clinical Recommendations**: Personalized recommendations based on risk level
- **CKD Staging**: Automatic eGFR calculation and CKD stage classification

### 3. Patient Self-Service Portal

- **Patient Registration**: Self-registration linked to existing patient records
- **Secure Login**: Separate JWT-based authentication for patients
- **View Medical Records**: Access complete medical history
- **View Risk Assessment**: Personal health risk scores and recommendations
- **Update Contact Info**: Manage personal and emergency contact details
- **In-App Notifications**: Real-time notifications for new records and appointments
- **Appointment Reminders**: Automated email reminders (24hr and 1hr before)

### 4. User Roles & Permissions

| Role | Permissions |
|------|-------------|
| **Admin** | Full system access, user management, role management, audit logs, delete operations |
| **Doctor** | View/edit patients, create/edit/view medical records, view risk assessments |
| **Nurse** | View patients, create/edit/view medical records, update vital signs |
| **Receptionist** | Register patients, view/edit patient demographic info |
| **Lab Technician** | View patients, create lab results, view medical records |

### 5. RESTful API

- **JWT Authentication**: Secure token-based authentication with refresh tokens
- **Access & Refresh Tokens**: Short-lived access tokens (15m), long-lived refresh tokens (7d)
- **API RBAC**: Permission-based endpoint access control
- **CORS Support**: Configurable cross-origin resource sharing
- **Rate Limiting**: Protection against API abuse
- **Input Validation**: Zod schema validation for all inputs
- **Standardized Responses**: Consistent JSON response structure

### 6. Notification System

- **Email Notifications**: Gmail SMTP integration
- **Appointment Reminders**: Automated 24-hour and 1-hour reminders
- **In-App Notifications**: Real-time notifications for patients
- **New Record Alerts**: Patients notified when new records are added
- **Account Security Alerts**: Password change and login notifications

### 7. Modern React Frontend

- **React 18**: Latest React framework with hooks
- **Vite**: Fast build tool and development server
- **React Router 6**: Client-side routing with protected routes
- **TanStack Query**: Efficient data fetching and caching
- **Zustand**: Lightweight state management
- **Tailwind CSS**: Utility-first CSS framework
- **Recharts**: Data visualization for health trends
- **Responsive Design**: Mobile-friendly interface
- **Role-Based Dashboard**: Different views based on user role

## Technology Stack

### Backend (Node.js)
- **Node.js 18+**: JavaScript runtime
- **Express.js 4.18**: Web framework
- **MongoDB 8.0**: NoSQL database
- **Mongoose 8.0**: MongoDB ODM
- **JWT (jsonwebtoken 9.0)**: Token-based authentication
- **bcryptjs 2.4**: Password hashing (12 salt rounds)
- **Speakeasy**: TOTP generation and verification
- **QRCode**: QR code generation for 2FA
- **Nodemailer 6.9**: Email functionality
- **Helmet**: Security headers
- **express-rate-limit**: Rate limiting
- **express-mongo-sanitize**: NoSQL injection prevention
- **Zod**: Schema validation
- **node-cron**: Scheduled tasks (appointment reminders)

### AI Service (Python)
- **Python 3.8+**: Runtime
- **Flask 3.0**: Lightweight web framework
- **Flask-CORS**: Cross-origin support

### Frontend (React)
- **React 18.2**: UI framework
- **Vite 5.0**: Build tool
- **React Router 6.21**: Navigation
- **TanStack Query 5.17**: Data fetching
- **Zustand 4.4**: State management
- **Axios 1.6**: HTTP client
- **Tailwind CSS 3.4**: Styling
- **Recharts 2.10**: Charts
- **Lucide React**: Icons
- **React Hook Form 7.49**: Form handling
- **react-hot-toast**: Notifications

### Database
- **MongoDB**: NoSQL document database
- **Mongoose**: ODM with schema validation

### Security
- **bcryptjs**: Password hashing (12 salt rounds)
- **AES-256-GCM**: Symmetric encryption for sensitive data
- **HMAC-SHA256**: Message authentication
- **express-mongo-sanitize**: NoSQL injection prevention
- **Helmet.js**: Security headers (CSP, HSTS, etc.)
- **Rate Limiting**: API abuse prevention

## Project Structure

```
healthcare-system/
├── backend/                        # Node.js/Express backend
│   ├── src/
│   │   ├── config/                # Configuration files
│   │   │   └── env.js            # Environment configuration
│   │   ├── middleware/           # Express middleware
│   │   │   ├── auth.js           # JWT authentication
│   │   │   ├── rbac.js           # Role-based access control
│   │   │   ├── auditLog.js       # Audit logging
│   │   │   ├── security.js       # Security middleware
│   │   │   ├── sanitization.js   # Input sanitization
│   │   │   └── errorHandler.js   # Error handling
│   │   ├── models/               # Mongoose models
│   │   │   ├── User.js           # Staff user model
│   │   │   ├── Patient.js        # Patient model
│   │   │   ├── MedicalRecord.js  # Medical records
│   │   │   ├── Role.js           # Roles and permissions
│   │   │   ├── AuditLog.js       # Audit logs
│   │   │   ├── Appointment.js    # Appointments
│   │   │   └── Notification.js   # Patient notifications
│   │   ├── routes/               # API routes
│   │   │   ├── auth.js           # Authentication routes
│   │   │   ├── patients.js       # Patient management
│   │   │   ├── records.js        # Medical records
│   │   │   ├── admin.js          # Admin operations
│   │   │   ├── ai.js             # AI assessment routes
│   │   │   ├── twoFactor.js      # 2FA routes
│   │   │   ├── patientPortal.js  # Patient portal
│   │   │   └── appointments.js   # Appointment management
│   │   ├── services/             # Business logic
│   │   │   ├── aiService.js      # AI service client
│   │   │   ├── emailService.js   # Email notifications
│   │   │   └── inAppNotificationService.js
│   │   ├── utils/                # Utilities
│   │   │   ├── encryption.js     # AES-256 encryption
│   │   │   ├── validators.js     # Zod schemas
│   │   │   └── constants.js      # Constants
│   │   ├── scripts/              # Utility scripts
│   │   │   └── seed.js           # Database seeding
│   │   └── server.js             # Express server entry
│   ├── package.json
│   └── .env                      # Environment variables
│
├── frontend/                      # React frontend
│   ├── src/
│   │   ├── components/           # Reusable components
│   │   │   ├── common/           # Common UI components
│   │   │   ├── layout/           # Layout components
│   │   │   └── forms/            # Form components
│   │   ├── pages/                # Page components
│   │   │   ├── Dashboard.jsx     # Main dashboard
│   │   │   ├── Login.jsx         # Staff login
│   │   │   ├── Patients/         # Patient management
│   │   │   ├── Records/          # Medical records
│   │   │   ├── Admin/            # Admin pages
│   │   │   └── PatientPortal/    # Patient portal
│   │   ├── hooks/                # Custom React hooks
│   │   ├── services/             # API services
│   │   │   └── api.js            # Axios instance
│   │   ├── stores/               # Zustand stores
│   │   │   └── authStore.js      # Auth state
│   │   ├── utils/                # Utilities
│   │   ├── App.jsx               # Main app component
│   │   └── main.jsx              # Entry point
│   ├── package.json
│   ├── vite.config.js
│   ├── tailwind.config.js
│   └── postcss.config.js
│
├── ai-service/                    # Python AI service
│   ├── app/
│   │   ├── main.py               # Flask entry point
│   │   ├── models/               # AI models
│   │   │   ├── diabetes_model.py
│   │   │   ├── cardiovascular_model.py
│   │   │   ├── kidney_model.py
│   │   │   ├── mental_health_model.py
│   │   │   ├── medication_interaction_model.py
│   │   │   ├── health_trends_model.py
│   │   │   ├── readmission_model.py
│   │   │   ├── lifestyle_model.py
│   │   │   ├── lab_interpreter_model.py
│   │   │   └── nutrition_model.py
│   │   └── routes/
│   │       └── assessment.py     # Assessment endpoints
│   ├── requirements.txt
│   └── .env
│
├── package.json                   # Root package.json (workspaces)
├── docker-compose.yml            # Docker configuration
└── README.md
```

## Installation

### Prerequisites
- Node.js 18+ and npm
- Python 3.8+
- MongoDB 6.0+ (running locally or MongoDB Atlas)
- Git

### Step 1: Clone the Repository
```bash
git clone <repository-url>
cd propro
```

### Step 2: Install All Dependencies
```bash
# Install all dependencies (backend, frontend, and AI service)
npm run install:all
```

Or install individually:
```bash
# Backend
cd backend && npm install

# Frontend
cd frontend && npm install

# AI Service
cd ai-service && pip install -r requirements.txt
```

### Step 3: Configure Environment Variables

#### Backend (.env)
Create `backend/.env`:
```env
# Server Configuration
NODE_ENV=development
PORT=5002

# MongoDB Configuration
MONGODB_URI=mongodb://localhost:27017/healthcare

# Security Keys (CHANGE IN PRODUCTION!)
JWT_SECRET=your-jwt-secret-key-min-32-characters
JWT_REFRESH_SECRET=your-refresh-secret-key-min-32-characters
ENCRYPTION_KEY=12345678901234567890123456789012
ENCRYPTION_SALT=your-encryption-salt-NEVER-CHANGE

# JWT Expiration
JWT_ACCESS_EXPIRY=15m
JWT_REFRESH_EXPIRY=7d

# Email Configuration (Gmail SMTP)
MAIL_HOST=smtp.gmail.com
MAIL_PORT=587
MAIL_SECURE=false
MAIL_USER=your-email@gmail.com
MAIL_PASS=your-app-password
MAIL_FROM=Healthcare System <your-email@gmail.com>

# AI Service URL
AI_SERVICE_URL=http://localhost:5001/api/ai

# Frontend URL (for CORS)
FRONTEND_URL=http://localhost:3000

# Password Policy
PASSWORD_EXPIRY_DAYS=90
PASSWORD_HISTORY_COUNT=5
MAX_LOGIN_ATTEMPTS=5
ACCOUNT_LOCK_DURATION_MINUTES=15

# 2FA Configuration
TOTP_ISSUER=Healthcare System
VERIFICATION_CODE_EXPIRY_MINUTES=10
BACKUP_CODES_COUNT=10
```

#### AI Service (.env)
Create `ai-service/.env`:
```env
FLASK_ENV=development
PORT=5001
HOST=0.0.0.0
DEBUG=True
```

### Step 4: Start MongoDB
Ensure MongoDB is running:
```bash
# macOS with Homebrew
brew services start mongodb-community

# Or start manually
mongod --dbpath /path/to/data
```

### Step 5: Seed the Database
```bash
cd backend
npm run seed
```

## Running the Application

### Development Mode (All Services)
From the project root:
```bash
npm run dev
```

This starts all three services concurrently:
- **Backend**: http://localhost:5002
- **Frontend**: http://localhost:3000
- **AI Service**: http://localhost:5001

### Run Services Individually

**Backend:**
```bash
cd backend
npm run dev
```

**Frontend:**
```bash
cd frontend
npm run dev
```

**AI Service:**
```bash
cd ai-service
PYTHONPATH=/path/to/ai-service python3 app/main.py
```

### Production Mode
```bash
# Build frontend
npm run build:frontend

# Start backend
npm run start:backend
```

## Default Credentials

### Admin Account
- **Username**: `admin`
- **Password**: `Admin@123`
- **Role**: Admin (full access)
- **2FA**: Required - will be prompted to set up on first login

**Important**: Change the admin password immediately after first login!

### Test Users (after seeding)
| Username | Password | Role |
|----------|----------|------|
| admin | Admin@123 | Admin |
| doctor1 | Doctor@123 | Doctor |
| nurse1 | Nurse@123 | Nurse |
| receptionist1 | Reception@123 | Receptionist |
| labtech1 | LabTech@123 | Lab Technician |

## Security Features

### Encrypted Data Fields

#### Patient Information
- First name, Last name
- Date of birth
- Phone number, Email address
- Physical address
- Emergency contact details
- Allergies, Chronic conditions

#### Medical Records
- Chief complaint, Diagnosis
- Symptoms, Treatment plan
- Prescriptions, Doctor's notes
- Vital signs (JSON)
- Lab results (JSON)
- Risk assessments (JSON)

### Two-Factor Authentication Flow

1. User logs in with username/password
2. If 2FA is enabled, user is prompted for verification
3. Options: TOTP code from authenticator app OR email code
4. Backup codes available for emergency access
5. Session established after successful 2FA

### Password Requirements

- Minimum 8 characters
- At least one uppercase letter
- At least one lowercase letter
- At least one digit
- At least one special character
- Cannot be same as last 5 passwords
- Must be changed every 90 days

## AI Risk Assessment

### Available Endpoints

| Endpoint | Description |
|----------|-------------|
| `POST /api/ai/assess-risk/:patientId` | Comprehensive risk assessment (diabetes, cardiovascular, kidney) |
| `POST /api/ai/assess-diabetes/:patientId` | Diabetes risk only |
| `POST /api/ai/assess-cardiovascular/:patientId` | Cardiovascular risk only |
| `POST /api/ai/assess-kidney/:patientId` | Kidney disease risk with CKD staging |
| `POST /api/ai/screen-mental-health/:patientId` | Mental health screening |
| `POST /api/ai/check-medications/:patientId` | Medication interaction check |
| `POST /api/ai/analyze-trends/:patientId` | Health trend analysis |
| `POST /api/ai/predict-readmission/:patientId` | Readmission risk prediction |
| `POST /api/ai/lifestyle-recommendations/:patientId` | Personalized lifestyle recommendations |
| `POST /api/ai/interpret-labs/:patientId` | Lab result interpretation |
| `POST /api/ai/assess-nutrition/:patientId` | Nutrition assessment |
| `POST /api/ai/comprehensive-assessment/:patientId` | All assessments combined |

### Risk Assessment Example

**Request:**
```json
POST /api/ai/assess-risk/696cd233117d1c88a4709ac6
{
  "vitalSigns": {
    "systolic": 165,
    "diastolic": 100,
    "pulse": 85,
    "bmi": 32.8
  },
  "labResults": {
    "creatinine": 2.3,
    "egfr": 35,
    "glucose": 192,
    "hba1c": 9.2,
    "hemoglobin": 9.8
  }
}
```

**Response:**
```json
{
  "success": true,
  "data": {
    "diabetes": {
      "score": 55,
      "category": "High",
      "factors": ["Age 60 years", "BMI 32.8 (Obese)", "Hypertension"],
      "recommendation": "Schedule diabetes screening soon"
    },
    "cardiovascular": {
      "score": 65,
      "category": "High",
      "factors": ["Stage 2 Hypertension", "Obesity", "Male gender"],
      "recommendation": "Cardiology screening recommended"
    },
    "kidney": {
      "score": 80,
      "category": "Very High",
      "details": {
        "ckd_stage": "G3b",
        "egfr": 31.7
      },
      "factors": ["CKD Stage G3b", "Hypertension", "Anemia"],
      "recommendation": "URGENT: Nephrology referral recommended"
    }
  }
}
```

## API Documentation

### Base URLs
- **Backend API**: `http://localhost:5002/api`
- **AI Service**: `http://localhost:5001/api/ai`

### Authentication

#### Login
```http
POST /api/auth/login
Content-Type: application/json

{
  "username": "admin",
  "password": "Admin@123"
}
```

#### 2FA Verification
```http
POST /api/2fa/verify
Content-Type: application/json

{
  "userId": "...",
  "code": "123456",
  "method": "totp"
}
```

### Protected Routes (Require Bearer Token)

All routes below require:
```
Authorization: Bearer <access_token>
```

#### Patients
- `GET /api/patients` - List patients
- `POST /api/patients` - Create patient
- `GET /api/patients/:id` - Get patient
- `PUT /api/patients/:id` - Update patient
- `DELETE /api/patients/:id` - Delete patient

#### Medical Records
- `GET /api/records` - List records
- `POST /api/records` - Create record (includes AI risk assessment)
- `GET /api/records/:id` - Get record
- `PUT /api/records/:id` - Update record
- `DELETE /api/records/:id` - Delete record

#### Admin
- `GET /api/admin/users` - List users
- `POST /api/admin/users` - Create user
- `GET /api/admin/audit-logs` - View audit logs
- `GET /api/admin/roles` - List roles

## Production Deployment Checklist

### Security
- [ ] Change all secret keys to secure random values
- [ ] Use strong, unique `ENCRYPTION_SALT` (never change after deployment)
- [ ] Enable HTTPS/SSL (TLS 1.3)
- [ ] Configure CORS for production domains only
- [ ] Set `NODE_ENV=production`
- [ ] Enable rate limiting
- [ ] Set up firewall rules

### Database
- [ ] Use MongoDB Atlas or production MongoDB cluster
- [ ] Enable authentication on MongoDB
- [ ] Configure database backups
- [ ] Set up replica set for high availability

### Application
- [ ] Use PM2 or similar process manager
- [ ] Configure reverse proxy (Nginx)
- [ ] Enable application logging
- [ ] Set up monitoring (health checks)
- [ ] Configure log rotation

### Frontend
- [ ] Build production bundle (`npm run build`)
- [ ] Serve through CDN
- [ ] Enable gzip compression

## Troubleshooting

### Common Issues

**TOTP codes not working**
- Ensure server time is synchronized (use NTP)
- Check that the TOTP secret was saved correctly

**AI Service not responding**
- Verify AI service is running on port 5001
- Check PYTHONPATH is set correctly

**MongoDB connection failed**
- Ensure MongoDB is running
- Check MONGODB_URI in .env

**2FA email not sending**
- Verify Gmail app password (not regular password)
- Check email configuration in .env

## Version History

- **v3.0** (Current)
  - Migrated to Node.js/Express backend
  - Added comprehensive AI risk assessment (diabetes, cardiovascular, kidney)
  - Implemented 10 AI models for health analysis
  - Added patient portal with in-app notifications
  - Modern React frontend with Vite and Tailwind CSS
  - Appointment scheduling with reminders
  - Enhanced encryption with AES-256-GCM

- **v2.0**
  - Added 2FA, Patient Portal, basic AI Risk Assessment
  - REST API, React Frontend

- **v1.0**
  - Initial release with RBAC, encryption, audit logging

## License

This project is developed for academic purposes as a thesis project for public hospitals in Kathmandu Valley.

## Author

Developed for Final Semester Thesis
**Topic**: Design and Development of Secure Healthcare Data Management System with AI-Based Risk Assessment, Patient Self-Service Portal, and Multi-Layer Security
**Target**: Public Hospitals in Kathmandu Valley
