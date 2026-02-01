# Healthcare Management System - Deployment Guide

## Table of Contents
1. [Prerequisites](#prerequisites)
2. [Environment Setup](#environment-setup)
3. [Security Checklist](#security-checklist)
4. [Docker Deployment](#docker-deployment)
5. [Production Deployment](#production-deployment)
6. [Database Setup](#database-setup)
7. [SSL/TLS Configuration](#ssltls-configuration)
8. [Monitoring & Logging](#monitoring--logging)
9. [Backup & Recovery](#backup--recovery)
10. [Troubleshooting](#troubleshooting)

---

## Prerequisites

### System Requirements
- **OS**: Linux (Ubuntu 22.04 LTS recommended) or macOS
- **CPU**: Minimum 4 cores (8+ cores recommended for production)
- **RAM**: Minimum 8GB (16GB+ recommended for production)
- **Storage**: Minimum 50GB SSD (100GB+ recommended for production)
- **Network**: Static IP address for production

### Required Software
- **Docker**: Version 24.0+
- **Docker Compose**: Version 2.20+
- **Node.js**: Version 20.x LTS (if running without Docker)
- **Python**: Version 3.11+ (for AI service)
- **MongoDB**: Version 7.0+ (for non-Docker deployments)
- **Nginx**: Latest stable (for production reverse proxy)

---

## Environment Setup

### 1. Generate Secure Secrets

**CRITICAL**: Generate cryptographically secure secrets for production:

```bash
# Generate JWT secrets (64 characters)
node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"

# Generate encryption key and salt (NEVER lose these!)
node -e "console.log('ENCRYPTION_KEY:', require('crypto').randomBytes(32).toString('hex'))"
node -e "console.log('ENCRYPTION_SALT:', require('crypto').randomBytes(32).toString('hex'))"
```

**⚠️ CRITICAL WARNING**:
- **ENCRYPTION_SALT must NEVER change** after initial setup
- Changing it will make all encrypted data unrecoverable
- **BACKUP** encryption salt in multiple secure locations
- Store in password manager, encrypted vault, or secrets management system

### 2. Configure Environment Files

Create production environment files:

#### Backend (.env)
```bash
cp backend/.env.production.example backend/.env
```

Edit `backend/.env` and set:
- All security secrets (generated above)
- MongoDB connection string
- Email/SMS credentials (SendGrid, Twilio)
- Frontend URL (production domain)
- AI service URL

#### AI Service (.env)
```bash
cp ai-service/.env.production.example ai-service/.env
```

Edit `ai-service/.env` and configure production settings.

#### Frontend (.env)
```bash
cp frontend/.env.production.example frontend/.env
```

Edit `frontend/.env` and set:
- Production API URL
- Analytics/monitoring IDs

### 3. File Permissions

Ensure environment files are secure:
```bash
chmod 600 backend/.env
chmod 600 ai-service/.env
chmod 600 frontend/.env
```

---

## Security Checklist

Before deploying to production, verify:

### Secrets & Keys
- [ ] JWT_SECRET changed from default (min 64 characters)
- [ ] JWT_REFRESH_SECRET changed from default
- [ ] ENCRYPTION_KEY generated securely (32 bytes/64 hex chars)
- [ ] ENCRYPTION_SALT generated securely and **BACKED UP**
- [ ] MongoDB credentials changed from default
- [ ] All default passwords changed

### Database
- [ ] MongoDB authentication enabled
- [ ] MongoDB SSL/TLS enabled
- [ ] Database firewall rules configured
- [ ] Regular backup schedule configured

### Application
- [ ] NODE_ENV=production set
- [ ] Debug mode disabled (FLASK_DEBUG=0)
- [ ] Error stack traces hidden in production
- [ ] Rate limiting configured
- [ ] CORS origins restricted to production domains
- [ ] Security headers enabled

### Network
- [ ] Firewall configured (UFW/iptables)
- [ ] Only necessary ports exposed (80, 443)
- [ ] Internal services not publicly accessible
- [ ] DDoS protection enabled (Cloudflare, AWS Shield)

### SSL/TLS
- [ ] SSL certificates obtained (Let's Encrypt or commercial CA)
- [ ] HTTPS enforced (HTTP redirects to HTTPS)
- [ ] HSTS enabled
- [ ] TLS 1.2+ only (disable older versions)

### Monitoring
- [ ] Error tracking configured (Sentry)
- [ ] Logging configured
- [ ] Health checks enabled
- [ ] Alerting configured (email, Slack, PagerDuty)

### Compliance
- [ ] Audit logging enabled
- [ ] Password policy enforced
- [ ] 2FA enabled for all admin accounts
- [ ] Data encryption verified
- [ ] Privacy policy updated
- [ ] GDPR/HIPAA compliance reviewed

---

## Docker Deployment

### Development Mode

```bash
# Start all services (MongoDB, Backend, AI Service, Frontend)
docker-compose --profile full up

# Or start backend services only (no frontend hot reload)
docker-compose up mongodb backend ai-service

# View logs
docker-compose logs -f backend

# Access services:
# - Frontend: http://localhost:3000
# - Backend API: http://localhost:5000/api
# - AI Service: http://localhost:5001/api/ai
# - MongoDB: localhost:27017
```

### Production Mode

```bash
# Build production images
BUILD_TARGET=production docker-compose build

# Start in production mode (detached)
BUILD_TARGET=production NODE_ENV=production docker-compose --profile production up -d

# Check status
docker-compose ps

# View logs
docker-compose logs -f

# Stop services
docker-compose down

# Remove all containers and volumes (WARNING: deletes data)
docker-compose down -v
```

---

## Production Deployment

### Option 1: VPS/Cloud Server (AWS EC2, DigitalOcean, Linode)

#### 1. Server Setup

```bash
# Update system
sudo apt update && sudo apt upgrade -y

# Install Docker
curl -fsSL https://get.docker.com | sh
sudo usermod -aG docker $USER

# Install Docker Compose
sudo apt install docker-compose-plugin

# Install Nginx (reverse proxy)
sudo apt install nginx

# Install Certbot (SSL certificates)
sudo apt install certbot python3-certbot-nginx
```

#### 2. Clone Repository

```bash
git clone <repository-url> healthcare
cd healthcare
```

#### 3. Configure Environment

```bash
# Copy environment files
cp backend/.env.production.example backend/.env
cp ai-service/.env.production.example ai-service/.env
cp frontend/.env.production.example frontend/.env

# Edit each .env file with production values
nano backend/.env
nano ai-service/.env
nano frontend/.env
```

#### 4. Build and Deploy

```bash
# Build production images
BUILD_TARGET=production docker-compose build

# Start services
BUILD_TARGET=production docker-compose up -d mongodb backend ai-service

# Seed database (production mode - creates admin only)
docker-compose exec backend npm run seed
```

#### 5. Configure Nginx Reverse Proxy

Create `/etc/nginx/sites-available/healthcare`:

```nginx
server {
    listen 80;
    server_name yourdomain.com www.yourdomain.com;

    # Redirect to HTTPS
    return 301 https://$server_name$request_uri;
}

server {
    listen 443 ssl http2;
    server_name yourdomain.com www.yourdomain.com;

    # SSL Configuration
    ssl_certificate /etc/letsencrypt/live/yourdomain.com/fullchain.pem;
    ssl_certificate_key /etc/letsencrypt/live/yourdomain.com/privkey.pem;
    ssl_protocols TLSv1.2 TLSv1.3;
    ssl_ciphers HIGH:!aNULL:!MD5;
    ssl_prefer_server_ciphers on;

    # Security Headers
    add_header Strict-Transport-Security "max-age=31536000; includeSubDomains; preload" always;
    add_header X-Frame-Options "DENY" always;
    add_header X-Content-Type-Options "nosniff" always;
    add_header X-XSS-Protection "1; mode=block" always;
    add_header Referrer-Policy "strict-origin-when-cross-origin" always;

    # Proxy to Backend API
    location /api/ {
        proxy_pass http://localhost:5000;
        proxy_http_version 1.1;
        proxy_set_header Upgrade $http_upgrade;
        proxy_set_header Connection 'upgrade';
        proxy_set_header Host $host;
        proxy_set_header X-Real-IP $remote_addr;
        proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
        proxy_set_header X-Forwarded-Proto $scheme;
        proxy_cache_bypass $http_upgrade;
    }

    # Proxy to Frontend (or serve static build)
    location / {
        root /var/www/healthcare/frontend/dist;
        try_files $uri $uri/ /index.html;

        # Cache static assets
        location ~* \.(js|css|png|jpg|jpeg|gif|ico|svg|woff|woff2)$ {
            expires 1y;
            add_header Cache-Control "public, immutable";
        }
    }

    # Health check
    location /health {
        access_log off;
        return 200 "healthy\n";
    }
}
```

Enable site:
```bash
sudo ln -s /etc/nginx/sites-available/healthcare /etc/nginx/sites-enabled/
sudo nginx -t
sudo systemctl reload nginx
```

#### 6. Obtain SSL Certificate

```bash
sudo certbot --nginx -d yourdomain.com -d www.yourdomain.com
```

### Option 2: Kubernetes (AWS EKS, GKE, AKS)

(Kubernetes manifests would go here - requires k8s configuration files)

### Option 3: Platform as a Service (Heroku, Railway, Render)

Each service can be deployed separately:

**Backend**: Deploy as Node.js app
**AI Service**: Deploy as Python app
**Frontend**: Build and deploy static files
**MongoDB**: Use managed service (MongoDB Atlas)

---

## Database Setup

### MongoDB Atlas (Recommended for Production)

1. Create MongoDB Atlas account
2. Create new cluster (M10+ for production)
3. Configure IP whitelist (allow application server IPs)
4. Create database user with strong password
5. Get connection string
6. Update `MONGODB_URI` in backend/.env

### Self-Hosted MongoDB

```bash
# Install MongoDB
wget -qO - https://www.mongodb.org/static/pgp/server-7.0.asc | sudo apt-key add -
echo "deb [ arch=amd64,arm64 ] https://repo.mongodb.org/apt/ubuntu jammy/mongodb-org/7.0 multiverse" | sudo tee /etc/apt/sources.list.d/mongodb-org-7.0.list
sudo apt update
sudo apt install -y mongodb-org

# Start MongoDB
sudo systemctl start mongod
sudo systemctl enable mongod

# Secure MongoDB
mongo
> use admin
> db.createUser({
    user: "admin",
    pwd: "secure-password",
    roles: [ { role: "root", db: "admin" } ]
  })
> exit

# Enable authentication
sudo nano /etc/mongod.conf
# Add:
# security:
#   authorization: enabled

sudo systemctl restart mongod
```

### Database Seeding

```bash
# Production mode (creates admin user only)
SEED_MODE=production npm run seed

# Development mode (creates sample data)
npm run seed
```

---

## SSL/TLS Configuration

### Let's Encrypt (Free)

```bash
# Install Certbot
sudo apt install certbot python3-certbot-nginx

# Obtain certificate
sudo certbot --nginx -d yourdomain.com

# Auto-renewal (already configured)
sudo systemctl status certbot.timer
```

### Commercial Certificate

1. Purchase SSL certificate from CA
2. Generate CSR:
   ```bash
   openssl req -new -newkey rsa:2048 -nodes -keyout yourdomain.key -out yourdomain.csr
   ```
3. Submit CSR to CA
4. Download certificate files
5. Configure Nginx with certificate

---

## Monitoring & Logging

### Application Logs

```bash
# Docker logs
docker-compose logs -f backend
docker-compose logs -f ai-service

# Application logs (if mounted volumes)
tail -f /var/log/healthcare/app.log
tail -f /var/log/healthcare/error.log
tail -f /var/log/healthcare/audit.log
```

### Error Tracking (Sentry)

1. Create Sentry account
2. Create new project
3. Get DSN
4. Update environment variables:
   ```
   SENTRY_DSN=https://...@sentry.io/...
   ```

### Health Checks

Monitor these endpoints:
- Backend: `https://yourdomain.com/api/health`
- AI Service: `http://localhost:5001/api/ai/health`

Set up external monitoring (UptimeRobot, Pingdom, AWS CloudWatch).

### Performance Monitoring

- Enable application performance monitoring (APM)
- Monitor response times, error rates
- Set up alerts for degraded performance

---

## Backup & Recovery

### Database Backups

#### Automated Daily Backup

```bash
#!/bin/bash
# /opt/scripts/mongodb-backup.sh

DATE=$(date +%Y%m%d_%H%M%S)
BACKUP_DIR="/backups/mongodb"
MONGO_URI="mongodb://admin:password@localhost:27017"

# Create backup
mongodump --uri="$MONGO_URI" --out="$BACKUP_DIR/backup_$DATE"

# Compress
tar -czf "$BACKUP_DIR/backup_$DATE.tar.gz" "$BACKUP_DIR/backup_$DATE"
rm -rf "$BACKUP_DIR/backup_$DATE"

# Keep only last 30 days
find $BACKUP_DIR -type f -mtime +30 -delete

# Upload to S3 (optional)
# aws s3 cp "$BACKUP_DIR/backup_$DATE.tar.gz" s3://your-bucket/backups/
```

Schedule with cron:
```bash
sudo crontab -e
# Add: 0 2 * * * /opt/scripts/mongodb-backup.sh
```

#### Restore from Backup

```bash
# Extract backup
tar -xzf backup_20240120_020000.tar.gz

# Restore
mongorestore --uri="mongodb://admin:password@localhost:27017" backup_20240120_020000/
```

### Encryption Key Backup

**CRITICAL**: Backup `ENCRYPTION_SALT` securely:

1. Store in password manager (1Password, LastPass, Bitwarden)
2. Print and store in physical safe
3. Store in cloud secrets manager (AWS Secrets Manager, HashiCorp Vault)
4. Give copy to trusted team member (encrypted)

Loss of encryption salt = **ALL encrypted data is permanently unrecoverable**.

---

## Troubleshooting

### Common Issues

#### 1. Docker Build Fails

```bash
# Clear Docker cache
docker system prune -a

# Rebuild without cache
docker-compose build --no-cache
```

#### 2. MongoDB Connection Refused

```bash
# Check MongoDB status
docker-compose ps mongodb

# Check logs
docker-compose logs mongodb

# Verify connection string
echo $MONGODB_URI
```

#### 3. CORS Errors

- Verify `FRONTEND_URL` in backend/.env matches actual frontend domain
- Check CORS configuration in backend/src/server.js

#### 4. 2FA Not Working

- Check email/SMS credentials
- Verify Twilio configuration
- Test email sending manually

#### 5. Encryption Errors

- Verify `ENCRYPTION_KEY` and `ENCRYPTION_SALT` are set
- Ensure they haven't changed since initial setup
- Check they're exactly 64 hex characters (32 bytes)

### Debug Mode

Enable debug logging:
```bash
# Backend
NODE_ENV=development npm run dev

# AI Service
FLASK_DEBUG=1 python app/main.py
```

### Support

For issues:
1. Check logs: `docker-compose logs -f`
2. Review documentation
3. Check GitHub issues
4. Contact system administrator

---

## Post-Deployment Checklist

After deployment, verify:

- [ ] All services running: `docker-compose ps`
- [ ] Health checks passing
- [ ] Admin login works
- [ ] 2FA setup works
- [ ] Patient registration works
- [ ] Medical record creation works
- [ ] AI risk assessment works
- [ ] Email notifications work
- [ ] SMS notifications work (if configured)
- [ ] Audit logs being created
- [ ] SSL certificate valid
- [ ] Database backups scheduled
- [ ] Monitoring alerts configured
- [ ] Security headers present (check: securityheaders.com)
- [ ] Performance acceptable
- [ ] Mobile responsive
- [ ] All default passwords changed
- [ ] Documentation updated
- [ ] Team trained on system

---

## Maintenance

### Regular Tasks

**Daily**:
- Monitor error logs
- Check service health
- Review security alerts

**Weekly**:
- Review audit logs
- Check disk space
- Update dependencies (dev/staging first)

**Monthly**:
- Review user accounts
- Test backup restoration
- Security audit
- Performance review

**Quarterly**:
- Rotate JWT secrets
- Review and update SSL certificates
- Penetration testing
- Disaster recovery drill

---

## Support & Resources

- **Documentation**: `/docs` directory
- **API Reference**: `/docs/API_DOCUMENTATION.md`
- **User Manual**: `/docs/USER_MANUAL.md`
- **Developer Guide**: `/docs/DEVELOPER_GUIDE.md`

---

**Last Updated**: January 2024
**Version**: 1.0.0
