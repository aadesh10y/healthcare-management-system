# Healthcare Management System - Setup Guide

## 🎉 What's Been Built

A comprehensive healthcare data management system with:

### ✅ Completed Features

#### Backend (Node.js + Express + MongoDB)
- **Authentication System**
  - JWT-based authentication with access & refresh tokens
  - Secure password hashing with bcrypt (12 rounds)
  - Password expiry (90 days) and history tracking (last 5 passwords)
  - Account lockout after failed login attempts
  - Password strength validation

- **Database Models** (Mongoose + MongoDB)
  - User model with roles and permissions
  - Patient model with field-level AES-256 encryption
  - Medical Record model with encryption
  - Role model with RBAC permissions
  - Audit Log for compliance
  - Password History tracking
  - Verification Code for 2FA

- **Security Features**
  - AES-256-CBC field-level encryption for sensitive data
  - PBKDF2 key derivation (480,000 iterations)
  - Role-Based Access Control (RBAC) middleware
  - Comprehensive audit logging
  - Rate limiting
  - Helmet.js security headers
  - MongoDB injection prevention
  - CORS configuration

- **Middleware**
  - JWT authentication middleware
  - Permission-based authorization
  - Error handling with standardized responses
  - Audit logging middleware

- **Services**
  - Authentication service
  - Password security service
  - Notification service (Email/SMS ready)
  - Encryption service

#### Frontend (React + Vite + TailwindCSS)
- **Core Infrastructure**
  - React 18 with Vite for fast builds
  - TailwindCSS for styling
  - Zustand for state management
  - React Query for data fetching (configured)
  - React Router for navigation
  - Axios with interceptors for API calls
  - React Hook Form + Zod for validation

- **Authentication Flow**
  - Login page with validation
  - Auto token refresh on expiry
  - Protected routes
  - Change password functionality
  - Logout functionality

- **UI Components**
  - Reusable Button component
  - Reusable Input component
  - Layout with Header and Sidebar
  - Dashboard page
  - Role-based navigation

- **Features**
  - Automatic token refresh
  - Toast notifications
  - Error handling
  - Loading states
  - Responsive design

### 📂 Project Structure

```
propro/
├── backend/                      # Express.js backend
│   ├── src/
│   │   ├── config/              # Database, encryption, env config ✅
│   │   ├── models/              # 7 Mongoose models ✅
│   │   ├── routes/              # Auth routes ✅
│   │   ├── middleware/          # Auth, RBAC, error handling ✅
│   │   ├── services/            # Auth, password, notification ✅
│   │   ├── utils/               # Validators, JWT, constants ✅
│   │   ├── scripts/             # Database seeding ✅
│   │   └── server.js            # Express app ✅
│   ├── package.json             ✅
│   └── .env                     ✅
│
├── frontend/                     # React frontend
│   ├── src/
│   │   ├── components/          # Button, Input, Layout, Header, Sidebar ✅
│   │   ├── pages/               # Login, Dashboard, ChangePassword ✅
│   │   ├── store/               # Auth store (Zustand) ✅
│   │   ├── api/                 # API client with interceptors ✅
│   │   ├── App.jsx              ✅
│   │   └── main.jsx             ✅
│   ├── package.json             ✅
│   └── .env                     ✅
│
├── docker-compose.yml           ✅
├── package.json                 ✅
└── .gitignore                   ✅
```

## 🚀 Quick Start

### Prerequisites
- Node.js 18+ and npm
- MongoDB (local or Docker)
- Git

### Step 1: Install Dependencies

```bash
# Install root dependencies
npm install

# Install backend dependencies
cd backend
npm install

# Install frontend dependencies
cd ../frontend
npm install
```

### Step 2: Start MongoDB

**Option A: Using Docker**
```bash
# From project root
docker-compose up -d mongodb
```

**Option B: Local MongoDB**
```bash
# Make sure MongoDB is running on localhost:27017
mongod
```

### Step 3: Seed Database

```bash
# From project root
cd backend
npm run seed
```

This will create:
- 5 roles (Admin, Doctor, Nurse, Receptionist, Lab Technician)
- Admin user: `admin` / `Admin@123`
- Doctor user: `doctor1` / `Doctor@123`

### Step 4: Start Development Servers

**Terminal 1 - Backend:**
```bash
cd backend
npm run dev
```
Backend runs on: http://localhost:5000

**Terminal 2 - Frontend:**
```bash
cd frontend
npm run dev
```
Frontend runs on: http://localhost:3000

### Step 5: Access the Application

Open http://localhost:3000 and login with:
- **Admin:** `admin` / `Admin@123`
- **Doctor:** `doctor1` / `Doctor@123`

## 🔐 Default Credentials

| Role | Username | Password |
|------|----------|----------|
| Admin | admin | Admin@123 |
| Doctor | doctor1 | Doctor@123 |

**⚠️ IMPORTANT:** Change these passwords in production!

## 🧪 Testing the System

1. **Login** - Test both admin and doctor accounts
2. **Dashboard** - View the dashboard after login
3. **Change Password** - Navigate to change password (forced for admin on first login)
4. **Logout** - Test logout functionality
5. **Token Refresh** - Leave the app idle for 15+ min to see auto token refresh

## 📝 API Endpoints Available

### Authentication
- `POST /api/auth/login` - Staff login
- `POST /api/auth/logout` - Logout
- `POST /api/auth/refresh` - Refresh access token
- `GET /api/auth/profile` - Get user profile
- `PUT /api/auth/change-password` - Change password
- `PUT /api/auth/profile` - Update profile

### Health Check
- `GET /health` - Server health status

## 🔧 Environment Variables

### Backend (.env)
- `MONGODB_URI` - MongoDB connection string
- `JWT_SECRET` - Secret for access tokens
- `JWT_REFRESH_SECRET` - Secret for refresh tokens
- `ENCRYPTION_KEY` - AES-256 encryption key (32 bytes)
- `ENCRYPTION_SALT` - Salt for key derivation (NEVER CHANGE!)
- `FRONTEND_URL` - Frontend URL for CORS

### Frontend (.env)
- `VITE_API_URL` - Backend API URL

## 🛠️ What's Next to Implement

### High Priority
1. **Patient Management Routes & Pages**
   - Create/Read/Update patients
   - Patient list with search
   - Patient detail view

2. **Medical Records**
   - Create medical records
   - View patient records
   - Vital signs input

3. **AI Risk Assessment Service** (Python/Flask)
   - Diabetes risk calculation
   - Cardiovascular risk calculation
   - Integration with backend

4. **Two-Factor Authentication**
   - TOTP support
   - Email/SMS codes
   - Backup codes

### Medium Priority
5. **Admin Panel**
   - User management
   - Role management
   - Audit logs viewer

6. **Patient Portal**
   - Patient self-registration
   - View own records
   - Risk assessment view

### Lower Priority
7. **Additional Features**
   - Data export (PDF/CSV)
   - Advanced search
   - Notifications
   - Reports and analytics

## 📊 System Architecture

```
┌─────────────┐     ┌──────────────┐     ┌──────────────┐
│   Frontend  │────▶│   Backend    │────▶│   MongoDB    │
│   (React)   │◀────│  (Express)   │◀────│   Database   │
└─────────────┘     └──────────────┘     └──────────────┘
                          │
                          ▼
                    ┌──────────────┐
                    │  AI Service  │
                    │   (Flask)    │
                    └──────────────┘
```

## 🔒 Security Features Implemented

- ✅ AES-256-CBC encryption for sensitive patient data
- ✅ PBKDF2 key derivation (480,000 iterations)
- ✅ JWT access tokens (15 min expiry) + refresh tokens (7 days)
- ✅ Bcrypt password hashing (12 rounds)
- ✅ Password strength validation
- ✅ Password history tracking (prevents reuse of last 5)
- ✅ Password expiry (90 days)
- ✅ Account lockout (5 failed attempts = 15 min lock)
- ✅ Role-Based Access Control (RBAC)
- ✅ Audit logging (all CREATE/UPDATE/DELETE/LOGIN operations)
- ✅ Rate limiting (100 req/15min general, 5 req/15min for auth)
- ✅ Helmet.js security headers
- ✅ MongoDB injection prevention
- ✅ CORS configuration

## 🐛 Troubleshooting

### MongoDB Connection Error
```bash
# Check if MongoDB is running
docker ps  # or
mongosh
```

### Port Already in Use
```bash
# Kill process on port 5000
lsof -ti:5000 | xargs kill -9

# Kill process on port 3000
lsof -ti:3000 | xargs kill -9
```

### Cannot Login
- Make sure you've run the seed script
- Check MongoDB connection
- Check backend console for errors

## 📚 Technology Stack

### Backend
- Node.js 20
- Express.js 4
- MongoDB + Mongoose
- JWT (jsonwebtoken)
- Bcrypt for password hashing
- Crypto for AES-256 encryption
- Zod for validation
- Nodemailer (configured, ready to use)
- Twilio (configured, ready to use)

### Frontend
- React 18
- Vite 5
- TailwindCSS 3
- Zustand (state management)
- React Query (data fetching)
- React Router 6
- React Hook Form + Zod
- Axios
- Lucide React (icons)
- React Hot Toast

## 📖 Resources

- [MongoDB Documentation](https://docs.mongodb.com/)
- [Express.js Guide](https://expressjs.com/)
- [React Documentation](https://react.dev/)
- [TailwindCSS](https://tailwindcss.com/)
- [Zustand](https://github.com/pmndrs/zustand)
- [React Query](https://tanstack.com/query/latest)

## 🤝 Contributing

This is an academic thesis project. See implementation plan for full feature roadmap.

## 📄 License

MIT
