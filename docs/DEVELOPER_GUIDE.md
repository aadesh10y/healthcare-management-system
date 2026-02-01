# Healthcare Management System - Developer Guide

## Table of Contents

1. [Architecture Overview](#architecture-overview)
2. [Tech Stack](#tech-stack)
3. [Project Structure](#project-structure)
4. [Development Setup](#development-setup)
5. [Database Design](#database-design)
6. [Security Implementation](#security-implementation)
7. [API Design Patterns](#api-design-patterns)
8. [Frontend Architecture](#frontend-architecture)
9. [Testing Strategy](#testing-strategy)
10. [Deployment](#deployment)
11. [Common Development Tasks](#common-development-tasks)

---

## Architecture Overview

The system follows a **three-tier architecture** with clear separation of concerns:

```
┌─────────────────────────────────────────────────────────┐
│                    Frontend (React)                      │
│  - Vite bundler                                         │
│  - React Router for navigation                          │
│  - Zustand for global state                            │
│  - React Query for server state                        │
│  - TailwindCSS for styling                             │
└─────────────────────────────────────────────────────────┘
                            ↓ HTTP/REST
┌─────────────────────────────────────────────────────────┐
│                Backend (Node.js/Express)                 │
│  - RESTful API                                          │
│  - JWT authentication                                   │
│  - RBAC authorization                                   │
│  - AES-256 field encryption                            │
│  - Audit logging middleware                            │
└─────────────────────────────────────────────────────────┘
          ↓                              ↓
┌─────────────────────┐      ┌─────────────────────────┐
│  MongoDB Database   │      │  AI Service (Python)    │
│  - Mongoose ODM     │      │  - Flask REST API       │
│  - Encrypted fields │      │  - Scikit-learn models  │
│  - Indexes          │      │  - Risk calculation     │
└─────────────────────┘      └─────────────────────────┘
```

### Design Principles

1. **Security by Default**: Encryption, authentication, and authorization at every layer
2. **Separation of Concerns**: Clear boundaries between presentation, business logic, and data
3. **Stateless API**: JWT-based authentication for scalability
4. **Fail-Safe**: Graceful degradation when AI service is unavailable
5. **Audit Everything**: Comprehensive logging for compliance and debugging

---

## Tech Stack

### Backend
- **Runtime**: Node.js 18+
- **Framework**: Express.js 4.x
- **Database**: MongoDB 6.x with Mongoose ODM
- **Authentication**: jsonwebtoken, bcryptjs
- **Encryption**: Node.js crypto (AES-256-CBC, PBKDF2)
- **2FA**: speakeasy (TOTP), nodemailer (Email), twilio (SMS)
- **Validation**: Zod
- **Security**: helmet, cors, express-mongo-sanitize, express-rate-limit
- **Testing**: Jest, Supertest

### Frontend
- **Framework**: React 18
- **Build Tool**: Vite 5.x
- **Routing**: React Router 6.x
- **State Management**: Zustand 4.x
- **Server State**: TanStack Query (React Query) 5.x
- **Forms**: React Hook Form with Zod resolver
- **Styling**: TailwindCSS 3.x
- **Icons**: Lucide React
- **HTTP Client**: Axios
- **Notifications**: React Hot Toast
- **Testing**: Vitest, React Testing Library

### AI Service
- **Framework**: Flask 3.x
- **ML Libraries**: scikit-learn, numpy, pandas
- **API**: Flask-CORS

### Development Tools
- **Version Control**: Git
- **Package Manager**: npm
- **Code Quality**: ESLint, Prettier
- **Documentation**: Markdown, JSDoc

---

## Project Structure

```
propro/
├── backend/
│   ├── src/
│   │   ├── config/              # Configuration files
│   │   │   ├── database.js      # MongoDB connection
│   │   │   ├── encryption.js    # AES-256 encryption utilities
│   │   │   └── env.js           # Environment variables validation
│   │   ├── models/              # Mongoose models
│   │   │   ├── User.js
│   │   │   ├── Patient.js
│   │   │   ├── MedicalRecord.js
│   │   │   ├── Role.js
│   │   │   ├── AuditLog.js
│   │   │   ├── PasswordHistory.js
│   │   │   └── VerificationCode.js
│   │   ├── routes/              # Express routes
│   │   │   ├── auth.js
│   │   │   ├── twoFactor.js
│   │   │   ├── patients.js
│   │   │   ├── records.js
│   │   │   ├── admin.js
│   │   │   └── patientPortal.js
│   │   ├── middleware/          # Custom middleware
│   │   │   ├── auth.js          # JWT verification
│   │   │   ├── rbac.js          # Permission checking
│   │   │   ├── auditLog.js      # Audit trail creation
│   │   │   ├── validation.js    # Zod validation
│   │   │   └── errorHandler.js  # Global error handling
│   │   ├── services/            # Business logic
│   │   │   ├── authService.js
│   │   │   ├── twoFactorService.js
│   │   │   ├── encryptionService.js
│   │   │   ├── passwordService.js
│   │   │   ├── notificationService.js
│   │   │   └── aiService.js
│   │   ├── utils/               # Utility functions
│   │   │   ├── validators.js    # Zod schemas
│   │   │   ├── jwt.js          # JWT utilities
│   │   │   └── constants.js    # Constants
│   │   ├── __tests__/          # Test files
│   │   └── server.js           # Express app entry
│   ├── package.json
│   ├── jest.config.js
│   └── .env
│
├── frontend/
│   ├── src/
│   │   ├── components/
│   │   │   ├── common/         # Reusable components
│   │   │   ├── layout/         # Layout components
│   │   │   └── forms/          # Form components
│   │   ├── pages/              # Page components
│   │   │   ├── auth/
│   │   │   ├── dashboard/
│   │   │   ├── patients/
│   │   │   ├── records/
│   │   │   ├── admin/
│   │   │   └── patientPortal/
│   │   ├── store/              # Zustand stores
│   │   ├── api/                # API client & queries
│   │   ├── schemas/            # Zod validation schemas
│   │   ├── utils/              # Utility functions
│   │   ├── App.jsx
│   │   ├── main.jsx
│   │   └── index.css
│   ├── public/
│   ├── package.json
│   ├── vite.config.js
│   └── tailwind.config.js
│
├── ai-service/
│   ├── app/
│   │   ├── models/
│   │   │   ├── diabetes_model.py
│   │   │   └── cardiovascular_model.py
│   │   ├── services/
│   │   │   ├── risk_calculator.py
│   │   │   └── data_processor.py
│   │   ├── routes/
│   │   │   └── assessment.py
│   │   └── main.py
│   └── requirements.txt
│
├── docs/                       # Documentation
│   ├── API_DOCUMENTATION.md
│   ├── USER_MANUAL.md
│   └── DEVELOPER_GUIDE.md
│
├── docker-compose.yml
└── README.md
```

---

## Development Setup

### Prerequisites
- Node.js 18+
- MongoDB 6+
- Python 3.9+ (for AI service)
- npm or yarn

### Initial Setup

1. **Clone the repository**
```bash
git clone https://github.com/your-org/healthcare-system.git
cd healthcare-system
```

2. **Backend Setup**
```bash
cd backend
npm install
cp .env.example .env
# Edit .env with your configuration
npm run seed  # Seed initial data (roles, admin user)
npm run dev   # Start development server
```

3. **Frontend Setup**
```bash
cd frontend
npm install
cp .env.example .env
# Edit .env with API URL
npm run dev   # Start Vite dev server
```

4. **AI Service Setup**
```bash
cd ai-service
python -m venv venv
source venv/bin/activate  # On Windows: venv\Scripts\activate
pip install -r requirements.txt
cp .env.example .env
python app/main.py  # Start Flask server
```

5. **MongoDB Setup**
```bash
# Using Docker
docker run -d -p 27017:27017 --name healthcare-mongo mongo:6

# Or use local MongoDB installation
mongod --dbpath /path/to/data
```

### Environment Variables

**Backend (.env):**
```env
NODE_ENV=development
PORT=5000
MONGODB_URI=mongodb://localhost:27017/healthcare
FRONTEND_URL=http://localhost:5173

JWT_ACCESS_SECRET=your-super-secret-access-key
JWT_REFRESH_SECRET=your-super-secret-refresh-key
JWT_ACCESS_EXPIRY=15m
JWT_REFRESH_EXPIRY=7d

ENCRYPTION_KEY=your-32-character-encryption-key
ENCRYPTION_SALT=your-fixed-salt-value

TOTP_ISSUER=Healthcare System
EMAIL_HOST=smtp.gmail.com
EMAIL_PORT=587
EMAIL_USER=your-email@gmail.com
EMAIL_PASSWORD=your-app-password

TWILIO_ACCOUNT_SID=your-twilio-sid
TWILIO_AUTH_TOKEN=your-twilio-token
TWILIO_PHONE_NUMBER=+1234567890

AI_SERVICE_URL=http://localhost:5001
```

**Frontend (.env):**
```env
VITE_API_URL=http://localhost:5000/api
```

**AI Service (.env):**
```env
FLASK_ENV=development
FLASK_PORT=5001
```

---

## Database Design

### Key Design Decisions

1. **Encryption at Application Level**: Sensitive fields encrypted before storage
2. **Soft Deletes**: `isActive` flag instead of hard deletes
3. **Audit Trail**: Separate AuditLog collection for compliance
4. **Reference Relationships**: ObjectId references with `populate()`
5. **JSON Storage**: Complex objects (vitalSigns, labResults) stored as encrypted JSON strings

### Schema Patterns

**Encrypted Fields Pattern:**
```javascript
// Pre-save hook encrypts fields
patientSchema.pre('save', function(next) {
  for (const field of ENCRYPTED_FIELDS) {
    if (this.isModified(field) && this[field]) {
      this[field] = encrypt(String(this[field]));
    }
  }
  next();
});

// Post-find hook decrypts fields
patientSchema.post('find', function(docs) {
  docs.forEach(doc => {
    for (const field of ENCRYPTED_FIELDS) {
      if (doc[field]) {
        doc[field] = decrypt(doc[field]);
      }
    }
  });
});
```

**Indexed Fields:**
```javascript
// Patient model
patientSchema.index({ patientId: 1 }, { unique: true });
patientSchema.index({ isActive: 1 });
patientSchema.index({ createdAt: -1 });

// MedicalRecord model
medicalRecordSchema.index({ patient: 1, visitDate: -1 });
medicalRecordSchema.index({ createdAt: -1 });

// AuditLog model
auditLogSchema.index({ userId: 1, timestamp: -1 });
auditLogSchema.index({ action: 1, timestamp: -1 });
```

---

## Security Implementation

### Encryption

**AES-256-CBC with PBKDF2 Key Derivation:**

```javascript
// Key derivation
function deriveKey(password, salt) {
  return crypto.pbkdf2Sync(
    password,
    salt,
    480000,      // 480,000 iterations (OWASP recommendation 2023)
    32,          // 256 bits
    'sha256'
  );
}

// Encryption
function encrypt(plaintext) {
  const key = deriveKey(env.ENCRYPTION_KEY, env.ENCRYPTION_SALT);
  const iv = crypto.randomBytes(IV_LENGTH);  // Random IV for each encryption
  const cipher = crypto.createCipheriv(ALGORITHM, key, iv);
  let encrypted = cipher.update(plaintext, 'utf8', 'hex');
  encrypted += cipher.final('hex');
  return iv.toString('hex') + ':' + encrypted;  // Store IV with ciphertext
}
```

**Critical Rules:**
1. **NEVER change ENCRYPTION_SALT** - all data becomes unrecoverable
2. Use separate IVs for each encryption (already implemented)
3. Back up encryption keys securely
4. Rotate keys annually (requires data migration)

### Authentication Flow

```
1. User submits credentials
   ↓
2. Validate username/password
   ↓
3. Check account lock status
   ↓
4. Check password expiry
   ↓
5. If 2FA enabled → send code/request TOTP
   ↓
6. Verify 2FA code
   ↓
7. Generate access & refresh tokens
   ↓
8. Return tokens + user data
```

### RBAC Implementation

```javascript
// Middleware checks permission
export function requirePermission(permission) {
  return async (req, res, next) => {
    // Get user's roles and permissions
    const userPermissions = req.user.roles
      .flatMap(role => role.permissions);

    if (!userPermissions.includes(permission)) {
      // Log permission denial
      await createAuditLog({
        userId: req.user._id,
        action: 'PERMISSION_DENIED',
        details: { requiredPermission: permission }
      });

      return res.status(403).json({
        success: false,
        error: { code: 'FORBIDDEN', message: 'Insufficient permissions' }
      });
    }

    next();
  };
}
```

---

## API Design Patterns

### Standard Response Format

**Success Response:**
```javascript
{
  success: true,
  data: { ... },
  message: "Optional success message"
}
```

**Error Response:**
```javascript
{
  success: false,
  error: {
    code: 'ERROR_CODE',
    message: 'Human-readable message',
    details: { ... }  // Optional validation details
  }
}
```

### Pagination Pattern

```javascript
{
  success: true,
  data: {
    items: [...],
    pagination: {
      total: 150,
      page: 1,
      pages: 15,
      limit: 10
    }
  }
}
```

### Error Handling

```javascript
// Global error handler
app.use((error, req, res, next) => {
  // Log error
  console.error(error);

  // Validation errors (Zod)
  if (error.name === 'ZodError') {
    return res.status(400).json({
      success: false,
      error: {
        code: 'VALIDATION_ERROR',
        message: 'Validation failed',
        details: error.errors
      }
    });
  }

  // JWT errors
  if (error.name === 'JsonWebTokenError') {
    return res.status(401).json({
      success: false,
      error: {
        code: 'INVALID_TOKEN',
        message: 'Invalid or expired token'
      }
    });
  }

  // Default error
  res.status(500).json({
    success: false,
    error: {
      code: 'SERVER_ERROR',
      message: 'An unexpected error occurred'
    }
  });
});
```

---

## Frontend Architecture

### State Management Strategy

**Zustand (Global Client State):**
- Authentication state
- UI state (modals, notifications)
- User preferences

**React Query (Server State):**
- Patient data
- Medical records
- User profiles
- Audit logs

**Example:**
```javascript
// Zustand store
const useAuthStore = create((set) => ({
  user: null,
  accessToken: null,
  login: (user, token) => set({ user, accessToken: token }),
  logout: () => set({ user: null, accessToken: null })
}));

// React Query
const { data, isLoading } = useQuery({
  queryKey: ['patients', page],
  queryFn: () => fetchPatients(page),
  staleTime: 5 * 60 * 1000  // Consider fresh for 5 minutes
});
```

### Component Patterns

**Container/Presentational Pattern:**
```javascript
// Container (logic)
function PatientListContainer() {
  const { data, isLoading } = usePatients();
  const navigate = useNavigate();

  if (isLoading) return <Loader />;

  return <PatientList patients={data.patients} onSelect={navigate} />;
}

// Presentational (UI)
function PatientList({ patients, onSelect }) {
  return (
    <table>
      {patients.map(patient => (
        <PatientRow key={patient.id} patient={patient} onClick={onSelect} />
      ))}
    </table>
  );
}
```

### Form Handling with Validation

```javascript
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';

const schema = z.object({
  firstName: z.string().min(2),
  email: z.string().email()
});

function PatientForm() {
  const { register, handleSubmit, formState: { errors } } = useForm({
    resolver: zodResolver(schema)
  });

  const mutation = useMutation({
    mutationFn: createPatient,
    onSuccess: () => queryClient.invalidateQueries(['patients'])
  });

  return (
    <form onSubmit={handleSubmit(mutation.mutate)}>
      <Input {...register('firstName')} error={errors.firstName} />
      <Input {...register('email')} error={errors.email} />
      <button type="submit">Submit</button>
    </form>
  );
}
```

---

## Testing Strategy

### Backend Testing

**Unit Tests (Services):**
```javascript
describe('Encryption Service', () => {
  it('should encrypt and decrypt correctly', () => {
    const plaintext = 'sensitive data';
    const encrypted = encrypt(plaintext);
    const decrypted = decrypt(encrypted);

    expect(encrypted).not.toBe(plaintext);
    expect(decrypted).toBe(plaintext);
  });
});
```

**Integration Tests (API):**
```javascript
describe('POST /api/patients', () => {
  it('should create a patient', async () => {
    const response = await request(app)
      .post('/api/patients')
      .set('Authorization', `Bearer ${token}`)
      .send(patientData)
      .expect(201);

    expect(response.body.success).toBe(true);
    expect(response.body.data.patientId).toBeTruthy();
  });
});
```

### Frontend Testing

**Component Tests:**
```javascript
import { render, screen, fireEvent } from '@testing-library/react';

test('renders patient form', () => {
  render(<PatientForm />);
  expect(screen.getByLabelText(/first name/i)).toBeInTheDocument();
});

test('submits form with valid data', async () => {
  const onSubmit = jest.fn();
  render(<PatientForm onSubmit={onSubmit} />);

  fireEvent.change(screen.getByLabelText(/first name/i), {
    target: { value: 'John' }
  });

  fireEvent.click(screen.getByText(/submit/i));

  await waitFor(() => {
    expect(onSubmit).toHaveBeenCalledWith(expect.objectContaining({
      firstName: 'John'
    }));
  });
});
```

### Running Tests

```bash
# Backend
cd backend
npm test                  # Run all tests
npm test -- --coverage    # With coverage
npm test encryption.test  # Specific test file

# Frontend
cd frontend
npm test                  # Run all tests
npm test -- --ui          # Interactive UI
npm test -- --coverage    # With coverage
```

---

## Deployment

### Production Checklist

- [ ] Update all environment variables for production
- [ ] Set `NODE_ENV=production`
- [ ] Use strong, unique JWT secrets
- [ ] Enable HTTPS/SSL
- [ ] Set secure cookie flags
- [ ] Configure CORS for production domain only
- [ ] Set up database backups
- [ ] Enable MongoDB authentication
- [ ] Set up monitoring and logging
- [ ] Configure rate limiting
- [ ] Review and test all security features
- [ ] Perform security audit
- [ ] Test disaster recovery procedures

### Docker Deployment

```yaml
# docker-compose.yml (production)
version: '3.8'

services:
  mongodb:
    image: mongo:6
    restart: always
    environment:
      MONGO_INITDB_ROOT_USERNAME: admin
      MONGO_INITDB_ROOT_PASSWORD: ${MONGO_PASSWORD}
    volumes:
      - mongo-data:/data/db
    networks:
      - healthcare-net

  backend:
    build: ./backend
    restart: always
    environment:
      NODE_ENV: production
      MONGODB_URI: mongodb://admin:${MONGO_PASSWORD}@mongodb:27017/healthcare?authSource=admin
    ports:
      - "5000:5000"
    depends_on:
      - mongodb
    networks:
      - healthcare-net

  ai-service:
    build: ./ai-service
    restart: always
    ports:
      - "5001:5001"
    networks:
      - healthcare-net

  frontend:
    build: ./frontend
    restart: always
    ports:
      - "80:80"
    depends_on:
      - backend
    networks:
      - healthcare-net

volumes:
  mongo-data:

networks:
  healthcare-net:
```

### Build Commands

```bash
# Backend
cd backend
npm run build  # If using TypeScript
npm start      # Production start

# Frontend
cd frontend
npm run build  # Creates dist/ folder
# Serve dist/ with nginx or other static server

# AI Service
cd ai-service
pip install -r requirements.txt
gunicorn -w 4 -b 0.0.0.0:5001 app.main:app
```

---

## Common Development Tasks

### Adding a New Route

1. **Create route file:**
```javascript
// backend/src/routes/newFeature.js
import express from 'express';
import { authenticate } from '../middleware/auth.js';
import { requirePermission } from '../middleware/rbac.js';

const router = express.Router();

router.get('/', authenticate, requirePermission('view_feature'), async (req, res) => {
  // Implementation
});

export default router;
```

2. **Register in server.js:**
```javascript
import newFeatureRoutes from './routes/newFeature.js';
app.use('/api/new-feature', newFeatureRoutes);
```

3. **Add frontend API client:**
```javascript
// frontend/src/api/client.js
export const fetchNewFeature = () => apiClient.get('/new-feature');
```

4. **Create React Query hook:**
```javascript
export function useNewFeature() {
  return useQuery({
    queryKey: ['new-feature'],
    queryFn: fetchNewFeature
  });
}
```

### Adding a New Permission

1. **Add to Role model:**
```javascript
// backend/src/models/Role.js
const PERMISSIONS = [
  // ... existing permissions
  'new_permission_name'
];
```

2. **Update seed script:**
```javascript
// Add permission to appropriate roles
await Role.findOneAndUpdate(
  { name: 'Doctor' },
  { $addToSet: { permissions: 'new_permission_name' } }
);
```

3. **Protect routes:**
```javascript
router.post('/endpoint', requirePermission('new_permission_name'), handler);
```

### Adding a New Encrypted Field

1. **Add to model:**
```javascript
const ENCRYPTED_FIELDS = ['existing', 'newField'];

const schema = new Schema({
  newField: { type: String }
});

// Hooks automatically handle encryption/decryption
```

2. **Update validation:**
```javascript
export const schema = z.object({
  newField: z.string().min(1)
});
```

### Debugging Tips

**Backend Debugging:**
```javascript
// Add debug logging
import debug from 'debug';
const log = debug('healthcare:patients');

log('Processing patient:', patient.id);
```

**Frontend Debugging:**
```javascript
// React Query DevTools
import { ReactQueryDevtools } from '@tanstack/react-query-devtools';

<ReactQueryDevtools initialIsOpen={false} />
```

**Database Debugging:**
```javascript
// Enable Mongoose debug mode
mongoose.set('debug', true);
```

---

## Performance Optimization

### Backend
- Use database indexes effectively
- Implement caching with Redis (future enhancement)
- Use pagination for large datasets
- Optimize N+1 queries with proper `populate()`
- Compress responses with `compression` middleware

### Frontend
- Code splitting with React.lazy()
- Optimize bundle size (tree shaking)
- Use React Query caching effectively
- Implement virtual scrolling for large lists
- Optimize images and assets

---

## Security Best Practices

1. **Never log sensitive data** (passwords, tokens, encrypted data)
2. **Always validate input** on both client and server
3. **Use parameterized queries** (Mongoose does this)
4. **Keep dependencies updated** (`npm audit fix`)
5. **Follow OWASP Top 10** guidelines
6. **Implement CSP headers**
7. **Use HTTPS in production**
8. **Rotate secrets regularly**
9. **Monitor for security vulnerabilities**
10. **Perform regular security audits**

---

## Contributing Guidelines

1. Create feature branch from `main`
2. Follow existing code style
3. Write tests for new features
4. Update documentation
5. Submit pull request with description
6. Request code review
7. Squash commits before merging

---

## Resources

- [Express.js Documentation](https://expressjs.com/)
- [React Documentation](https://react.dev/)
- [MongoDB Manual](https://docs.mongodb.com/)
- [OWASP Security Guidelines](https://owasp.org/)
- [JWT Best Practices](https://tools.ietf.org/html/rfc8725)

---

**Last Updated:** December 2024
**Version:** 1.0.0
