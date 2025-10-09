# AuditrUs Deployment Guide

## Table of Contents

1. [Prerequisites](#prerequisites)
2. [Environment Setup](#environment-setup)
3. [Database Setup](#database-setup)
4. [Application Deployment](#application-deployment)
5. [Monitoring & Maintenance](#monitoring--maintenance)
6. [Security Checklist](#security-checklist)
7. [Troubleshooting](#troubleshooting)

## Prerequisites

### System Requirements

- Node.js 18.0 or later
- npm 9.0 or later
- Git
- PostgreSQL 15.0 or later (via Supabase)
- Modern web browser for administration

### Required Accounts

1. **Supabase Account**
   - Create at supabase.com
   - Set up a new project
   - Note down credentials

2. **Hosting Platform Account** (e.g., Vercel, Netlify)
   - Create account
   - Connect to GitHub
   - Set up team access

3. **Domain Name** (optional)
   - Purchase domain
   - Configure DNS settings

## Environment Setup

### 1. Local Development Environment

```bash
# Clone repository
git clone https://github.com/your-org/auditrus.git
cd auditrus

# Install dependencies
npm install

# Set up environment variables
cp .env.example .env.local
```

### 2. Environment Variables

Create the following files:

**.env.local** (Development)
```env
VITE_SUPABASE_URL=your_supabase_project_url
VITE_SUPABASE_ANON_KEY=your_supabase_anon_key
VITE_API_URL=http://localhost:3000
```

**.env.production** (Production)
```env
VITE_SUPABASE_URL=your_supabase_project_url
VITE_SUPABASE_ANON_KEY=your_supabase_anon_key
VITE_API_URL=https://api.your-domain.com
```

## Database Setup

### 1. Supabase Configuration

1. **Create New Project**
   - Log in to Supabase
   - Create new project
   - Select region closest to users
   - Note connection details

2. **Run Migrations**
   ```bash
   # Install Supabase CLI
   npm install -g supabase-cli

   # Link project
   supabase link --project-ref your-project-ref

   # Run migrations
   supabase db push
   ```

3. **Configure Auth**
   - Enable email auth
   - Set up email templates
   - Configure OAuth providers (if needed)

### 2. Database Policies

Apply security policies:

```sql
-- Enable RLS
ALTER TABLE clients ENABLE ROW LEVEL SECURITY;
ALTER TABLE engagements ENABLE ROW LEVEL SECURITY;
ALTER TABLE workpapers ENABLE ROW LEVEL SECURITY;

-- Apply policies
\i sql/policies/client_policies.sql
\i sql/policies/engagement_policies.sql
\i sql/policies/workpaper_policies.sql
```

## Application Deployment

### 1. Build Process

```bash
# Install dependencies
npm install

# Build application
npm run build

# Test build locally
npm run preview
```

### 2. Deployment Platforms

#### Vercel Deployment

1. Connect GitHub repository
2. Configure build settings:
   ```
   Build Command: npm run build
   Output Directory: dist
   Install Command: npm install
   ```
3. Add environment variables
4. Deploy

#### Netlify Deployment

1. Connect GitHub repository
2. Configure build settings:
   ```toml
   [build]
     command = "npm run build"
     publish = "dist"
   ```
3. Add environment variables
4. Deploy

### 3. Domain Configuration

1. **DNS Setup**
   ```
   Type  Name     Value
   A     @        [platform-ip]
   CNAME www      [platform-domain]
   ```

2. **SSL Configuration**
   - Enable SSL
   - Force HTTPS
   - Configure HSTS

## Monitoring & Maintenance

### 1. Performance Monitoring

Set up monitoring tools:

1. **Sentry**
   ```typescript
   import * as Sentry from "@sentry/react";

   Sentry.init({
     dsn: "your-sentry-dsn",
     environment: process.env.NODE_ENV,
     tracesSampleRate: 1.0,
   });
   ```

2. **Application Insights**
   - Set up in Azure portal
   - Add instrumentation key
   - Configure logging levels

### 2. Database Monitoring

1. **Supabase Dashboard**
   - Monitor database size
   - Check query performance
   - Review error logs

2. **Custom Metrics**
   ```sql
   CREATE VIEW performance_metrics AS
   SELECT
     date_trunc('hour', created_at) as time_bucket,
     count(*) as request_count,
     avg(response_time) as avg_response_time
   FROM audit_log
   GROUP BY 1;
   ```

### 3. Backup Strategy

1. **Database Backups**
   - Daily automated backups
   - Weekly full backups
   - Monthly archival backups

2. **Backup Verification**
   ```bash
   # Verify backup
   supabase db verify-backup latest

   # Test restore
   supabase db restore-backup latest --target-db test
   ```

## Security Checklist

### 1. Application Security

- [ ] Enable HTTPS only
- [ ] Configure CSP headers
- [ ] Set up CORS policies
- [ ] Enable rate limiting
- [ ] Implement audit logging

### 2. Authentication Security

- [ ] Force strong passwords
- [ ] Enable MFA
- [ ] Set session timeouts
- [ ] Implement login monitoring

### 3. Database Security

- [ ] Enable RLS policies
- [ ] Audit database access
- [ ] Regular security scans
- [ ] Encrypt sensitive data

## Troubleshooting

### Common Issues

1. **Build Failures**
   ```bash
   # Clear cache
   npm clean-install

   # Check TypeScript
   npm run typecheck
   ```

2. **Database Connection Issues**
   ```bash
   # Test connection
   supabase db ping

   # Check logs
   supabase logs
   ```

3. **Performance Issues**
   ```sql
   -- Check slow queries
   SELECT * FROM pg_stat_statements
   ORDER BY mean_time DESC
   LIMIT 10;
   ```

### Logging

1. **Application Logs**
   ```typescript
   const logger = {
     error: (err: Error) => {
       console.error(err);
       Sentry.captureException(err);
     },
     info: (message: string) => {
       console.log(message);
     }
   };
   ```

2. **Database Logs**
   ```sql
   -- Enable query logging
   ALTER DATABASE your_db SET log_statement = 'all';
   ```

### Recovery Procedures

1. **Database Recovery**
   ```bash
   # Restore from backup
   supabase db restore [backup-id]

   # Verify integrity
   supabase db verify
   ```

2. **Application Recovery**
   ```bash
   # Rollback deployment
   vercel rollback
   # or
   netlify rollback
   ```

## Maintenance Schedule

### Daily Tasks
- Monitor error logs
- Check performance metrics
- Verify backups

### Weekly Tasks
- Review security logs
- Update dependencies
- Clean up temporary data

### Monthly Tasks
- Full security audit
- Performance optimization
- Update documentation

## Contact Information

- Technical Support: tech-support@auditrus.com
- Emergency Contact: emergency@auditrus.com
- Status Page: status.auditrus.com