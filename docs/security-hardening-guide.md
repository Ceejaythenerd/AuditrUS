# AuditrUs Security Hardening Guide

## Table of Contents

1. [Overview](#overview)
2. [Authentication Security](#authentication-security)
3. [Database Security](#database-security)
4. [API Security](#api-security)
5. [Frontend Security](#frontend-security)
6. [Infrastructure Security](#infrastructure-security)
7. [Compliance & Auditing](#compliance--auditing)
8. [Incident Response](#incident-response)

## Overview

This guide provides comprehensive security measures for hardening the AuditrUs application across all layers of the stack.

### Security Principles

1. Defense in Depth
2. Principle of Least Privilege
3. Zero Trust Architecture
4. Secure by Default
5. Regular Security Audits

## Authentication Security

### 1. Password Policies

```typescript
// auth-config.ts
export const passwordPolicy = {
  minLength: 12,
  requireUppercase: true,
  requireLowercase: true,
  requireNumbers: true,
  requireSpecialChars: true,
  preventCommonPasswords: true,
  maxAge: 90 // days
};
```

### 2. Multi-Factor Authentication (MFA)

```typescript
// auth-context.tsx
const enableMFA = async (userId: string) => {
  // Generate TOTP secret
  const { data: { secret, qrCode } } = await supabase
    .rpc('generate_totp_secret', { user_id: userId });
    
  // Store and display to user
  return { secret, qrCode };
};
```

### 3. Session Management

```typescript
// session-config.ts
export const sessionConfig = {
  maxAge: 3600, // 1 hour
  renewalWindow: 300, // 5 minutes
  maxConcurrentSessions: 3,
  enforceDeviceTracking: true
};
```

## Database Security

### 1. Row Level Security (RLS)

```sql
-- Comprehensive RLS Policies

-- Clients Table
CREATE POLICY "client_access_policy" ON clients
USING (
  auth.uid() IN (
    SELECT user_id FROM firm_members
    WHERE firm_id = clients.firm_id
    AND (role = 'admin' OR role = 'manager')
  )
);

-- Audit Log Policy
CREATE POLICY "audit_log_insert_policy" ON audit_log
WITH CHECK (
  auth.uid() IS NOT NULL
  AND firm_id IN (
    SELECT firm_id FROM firm_members
    WHERE user_id = auth.uid()
  )
);
```

### 2. Data Encryption

```sql
-- Enable pgcrypto
CREATE EXTENSION IF NOT EXISTS pgcrypto;

-- Function to encrypt sensitive data
CREATE OR REPLACE FUNCTION encrypt_sensitive_data(
  data text,
  key_id text
) RETURNS text AS $$
BEGIN
  RETURN encode(
    encrypt(
      data::bytea,
      (SELECT key_value FROM encryption_keys WHERE id = key_id)::bytea,
      'aes-gcm'
    ),
    'base64'
  );
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;
```

### 3. Audit Logging

```sql
-- Comprehensive audit logging
CREATE OR REPLACE FUNCTION audit_log_changes()
RETURNS trigger AS $$
BEGIN
  INSERT INTO audit_log (
    table_name,
    record_id,
    action,
    old_data,
    new_data,
    user_id,
    ip_address
  ) VALUES (
    TG_TABLE_NAME,
    NEW.id,
    TG_OP,
    CASE WHEN TG_OP = 'DELETE' THEN row_to_json(OLD) ELSE NULL END,
    CASE WHEN TG_OP != 'DELETE' THEN row_to_json(NEW) ELSE NULL END,
    auth.uid(),
    current_setting('request.headers')::json->>'x-real-ip'
  );
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;
```

## API Security

### 1. Rate Limiting

```typescript
// rate-limit-config.ts
export const rateLimits = {
  // General API limits
  general: {
    windowMs: 15 * 60 * 1000, // 15 minutes
    max: 100 // requests per window
  },
  
  // Authentication endpoints
  auth: {
    windowMs: 60 * 60 * 1000, // 1 hour
    max: 5 // attempts per window
  },
  
  // File upload limits
  upload: {
    windowMs: 60 * 60 * 1000, // 1 hour
    max: 50, // uploads per window
    maxFileSize: 10 * 1024 * 1024 // 10MB
  }
};
```

### 2. Input Validation

```typescript
// validation-schemas.ts
import { z } from 'zod';

export const clientSchema = z.object({
  name: z.string().min(1).max(255),
  industry: z.string().min(1).max(100),
  fiscal_year_end: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
  tax_id: z.string().regex(/^\d{2}-\d{7}$/),
  email: z.string().email(),
  phone: z.string().regex(/^\+?[\d\s-]{10,}$/)
});

export const sanitizeInput = (input: unknown, schema: z.ZodSchema) => {
  return schema.parse(input);
};
```

### 3. JWT Security

```typescript
// jwt-config.ts
export const jwtConfig = {
  algorithm: 'RS256',
  expiresIn: '1h',
  audience: 'https://api.auditrus.com',
  issuer: 'https://auth.auditrus.com',
  jwtid: true, // Enable JWT ID for replay protection
  notBefore: 0
};
```

## Frontend Security

### 1. Content Security Policy (CSP)

```typescript
// security-headers.ts
export const securityHeaders = {
  'Content-Security-Policy': `
    default-src 'self';
    script-src 'self' 'wasm-unsafe-eval';
    style-src 'self' 'unsafe-inline';
    img-src 'self' data: https:;
    connect-src 'self' ${process.env.VITE_SUPABASE_URL};
    frame-ancestors 'none';
    base-uri 'self';
    form-action 'self';
  `,
  'X-Frame-Options': 'DENY',
  'X-Content-Type-Options': 'nosniff',
  'Referrer-Policy': 'strict-origin-when-cross-origin',
  'Permissions-Policy': 'camera=(), microphone=(), geolocation=()'
};
```

### 2. XSS Prevention

```typescript
// xss-prevention.ts
import DOMPurify from 'dompurify';

export const sanitizeHTML = (dirty: string): string => {
  return DOMPurify.sanitize(dirty, {
    ALLOWED_TAGS: ['p', 'b', 'i', 'em', 'strong', 'a'],
    ALLOWED_ATTR: ['href', 'target', 'rel'],
    ALLOW_DATA_ATTR: false,
    ADD_ATTR: ['target="_blank"', 'rel="noopener noreferrer"']
  });
};
```

### 3. Secure Storage

```typescript
// secure-storage.ts
import { encrypt, decrypt } from 'crypto-js/aes';
import { enc } from 'crypto-js';

export const secureStorage = {
  setItem(key: string, value: unknown): void {
    const encrypted = encrypt(
      JSON.stringify(value),
      process.env.VITE_STORAGE_KEY
    );
    sessionStorage.setItem(key, encrypted.toString());
  },

  getItem<T>(key: string): T | null {
    const encrypted = sessionStorage.getItem(key);
    if (!encrypted) return null;
    
    const decrypted = decrypt(
      encrypted,
      process.env.VITE_STORAGE_KEY
    );
    return JSON.parse(decrypted.toString(enc.Utf8));
  }
};
```

## Infrastructure Security

### 1. Network Security

```typescript
// network-security.ts
export const networkConfig = {
  // CORS configuration
  cors: {
    origin: ['https://app.auditrus.com'],
    methods: ['GET', 'POST', 'PUT', 'DELETE'],
    allowedHeaders: ['Content-Type', 'Authorization'],
    exposedHeaders: ['Content-Range', 'X-Content-Range'],
    credentials: true,
    maxAge: 86400
  },
  
  // IP filtering
  ipFilter: {
    allowedIPs: process.env.ALLOWED_IPS?.split(',') || [],
    blockedIPs: process.env.BLOCKED_IPS?.split(',') || [],
    trustProxy: true
  }
};
```

### 2. Dependency Security

```json
// package.json
{
  "scripts": {
    "audit": "npm audit",
    "audit:fix": "npm audit fix",
    "outdated": "npm outdated",
    "deps:check": "npx depcheck",
    "security:check": "snyk test"
  },
  "dependencies": {
    // ... dependencies
  },
  "engineStrict": true,
  "engines": {
    "node": ">=18.0.0"
  }
}
```

### 3. Container Security

```dockerfile
# Dockerfile
FROM node:18-alpine AS builder

# Use non-root user
USER node

# Set secure filesystem permissions
RUN chmod -R 755 /app

# Use multi-stage build
FROM node:18-alpine AS runtime
COPY --from=builder --chown=node:node /app /app

# Security headers
EXPOSE 3000
ENV NODE_ENV=production
```

## Compliance & Auditing

### 1. Audit Trail

```typescript
// audit-service.ts
interface AuditEvent {
  userId: string;
  action: string;
  resource: string;
  details: Record<string, unknown>;
  timestamp: Date;
  ip: string;
  userAgent: string;
}

export class AuditService {
  async logEvent(event: AuditEvent): Promise<void> {
    await supabase.from('audit_log').insert([{
      ...event,
      metadata: {
        headers: getRequestHeaders(),
        geoLocation: await getGeoLocation(event.ip)
      }
    }]);
  }
  
  async getAuditTrail(filters: AuditFilters): Promise<AuditEvent[]> {
    // Retrieve filtered audit logs
  }
}
```

### 2. Compliance Reports

```typescript
// compliance-reports.ts
export class ComplianceReporter {
  async generateAccessReport(
    startDate: Date,
    endDate: Date
  ): Promise<AccessReport> {
    // Generate access patterns report
  }
  
  async generateSecurityReport(): Promise<SecurityReport> {
    // Generate security metrics report
  }
  
  async generateComplianceReport(
    standard: 'SOC2' | 'HIPAA' | 'GDPR'
  ): Promise<ComplianceReport> {
    // Generate compliance status report
  }
}
```

## Incident Response

### 1. Incident Detection

```typescript
// incident-detection.ts
export class SecurityMonitor {
  async detectAnomalies(): Promise<SecurityAlert[]> {
    // Monitor for security anomalies
    const alerts = await Promise.all([
      this.checkFailedLogins(),
      this.checkSuspiciousActivities(),
      this.checkUnauthorizedAccess()
    ]);
    
    return alerts.flat();
  }
}
```

### 2. Incident Response Plan

```typescript
// incident-response.ts
export class IncidentResponder {
  async handleSecurityIncident(
    incident: SecurityIncident
  ): Promise<void> {
    // 1. Containment
    await this.containThreat(incident);
    
    // 2. Investigation
    const analysis = await this.investigateIncident(incident);
    
    // 3. Recovery
    await this.recoverFromIncident(incident, analysis);
    
    // 4. Documentation
    await this.documentIncident(incident, analysis);
    
    // 5. Notification
    await this.notifyStakeholders(incident);
  }
}
```

### 3. Recovery Procedures

```typescript
// recovery-procedures.ts
export class DisasterRecovery {
  async initiateRecovery(
    incident: SecurityIncident
  ): Promise<RecoveryStatus> {
    // 1. Assess damage
    const assessment = await this.assessDamage(incident);
    
    // 2. Restore from backup
    await this.restoreFromBackup(assessment.lastCleanBackup);
    
    // 3. Verify integrity
    await this.verifySystemIntegrity();
    
    // 4. Resume operations
    return this.resumeOperations();
  }
}
```

## Security Monitoring

### 1. Real-time Monitoring

```typescript
// security-monitor.ts
export class SecurityMonitor {
  constructor() {
    this.setupMonitoring();
  }

  private setupMonitoring(): void {
    // Monitor authentication attempts
    this.monitorAuth();
    
    // Monitor API usage
    this.monitorAPI();
    
    // Monitor database access
    this.monitorDatabase();
  }
}
```

### 2. Alerting System

```typescript
// alert-system.ts
export class AlertSystem {
  async sendAlert(
    alert: SecurityAlert,
    severity: 'low' | 'medium' | 'high' | 'critical'
  ): Promise<void> {
    // Send notifications based on severity
    switch (severity) {
      case 'critical':
        await this.sendEmergencyNotification(alert);
        break;
      case 'high':
        await this.sendUrgentNotification(alert);
        break;
      // ... handle other cases
    }
  }
}
```

## Regular Security Reviews

1. Daily Tasks:
   - Monitor security logs
   - Review authentication attempts
   - Check for anomalies

2. Weekly Tasks:
   - Review audit trails
   - Update security patches
   - Check dependency vulnerabilities

3. Monthly Tasks:
   - Full security audit
   - Penetration testing
   - Update security documentation

4. Quarterly Tasks:
   - Compliance review
   - Security training
   - Policy updates