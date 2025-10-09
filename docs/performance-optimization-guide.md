# AuditrUs Performance Optimization Guide

## Table of Contents

1. [Overview](#overview)
2. [Frontend Performance](#frontend-performance)
3. [Backend Performance](#backend-performance)
4. [Database Optimization](#database-optimization)
5. [Network Optimization](#network-optimization)
6. [Caching Strategy](#caching-strategy)
7. [Monitoring & Profiling](#monitoring--profiling)
8. [Load Testing](#load-testing)

## Overview

This guide provides comprehensive strategies and best practices for optimizing the performance of the AuditrUs application across all layers of the stack.

### Performance Goals

1. Page Load Time: < 2 seconds
2. Time to First Byte (TTFB): < 200ms
3. First Contentful Paint (FCP): < 1.5 seconds
4. Time to Interactive (TTI): < 3 seconds
5. Database Query Response: < 100ms

## Frontend Performance

### 1. Code Splitting

```typescript
// Dynamic imports for route-based code splitting
const WorkpaperEditor = lazy(() => import('./components/workpapers/WorkpaperEditor'));
const TrialBalanceImport = lazy(() => import('./components/trialbalance/TrialBalanceImport'));

// Router configuration with Suspense
export const AppRouter = () => (
  <Suspense fallback={<LoadingSpinner />}>
    <Routes>
      <Route path="/workpapers/:id" element={<WorkpaperEditor />} />
      <Route path="/trial-balance/import" element={<TrialBalanceImport />} />
    </Routes>
  </Suspense>
);
```

### 2. Bundle Size Optimization

```typescript
// vite.config.ts
import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import { visualizer } from 'rollup-plugin-visualizer';

export default defineConfig({
  plugins: [
    react(),
    visualizer({
      filename: './dist/stats.html',
      open: true,
      gzipSize: true
    })
  ],
  build: {
    rollupOptions: {
      output: {
        manualChunks: {
          'react-vendor': ['react', 'react-dom'],
          'chart-vendor': ['chart.js'],
          'date-vendor': ['date-fns']
        }
      }
    },
    chunkSizeWarningLimit: 1000
  }
});
```

### 3. Virtual List Rendering

```typescript
// components/VirtualList.tsx
import { FixedSizeList } from 'react-window';

interface RowProps {
  index: number;
  style: React.CSSProperties;
  data: any[];
}

const Row = ({ index, style, data }: RowProps) => (
  <div style={style}>
    {/* Render row content */}
    {data[index].content}
  </div>
);

export const VirtualList = ({ items }: { items: any[] }) => (
  <FixedSizeList
    height={400}
    itemCount={items.length}
    itemSize={50}
    width="100%"
    itemData={items}
  >
    {Row}
  </FixedSizeList>
);
```

### 4. Image Optimization

```typescript
// components/OptimizedImage.tsx
interface ImageProps {
  src: string;
  alt: string;
  width: number;
  height: number;
}

export const OptimizedImage = ({
  src,
  alt,
  width,
  height
}: ImageProps) => (
  <img
    src={src}
    alt={alt}
    width={width}
    height={height}
    loading="lazy"
    decoding="async"
    srcSet={`
      ${src}?w=400 400w,
      ${src}?w=800 800w,
      ${src}?w=1200 1200w
    `}
    sizes="(max-width: 400px) 400px,
           (max-width: 800px) 800px,
           1200px"
  />
);
```

## Backend Performance

### 1. Query Optimization

```typescript
// lib/optimized-queries.ts
export const getClientWithEngagements = async (
  clientId: string
) => {
  const { data, error } = await supabase
    .from('clients')
    .select(`
      id,
      name,
      engagements:engagements(
        id,
        status,
        year
      )
    `)
    .eq('id', clientId)
    .single();

  if (error) throw error;
  return data;
};
```

### 2. Batch Processing

```typescript
// services/batch-processor.ts
export class BatchProcessor {
  private batchSize: number;
  private queue: any[];
  
  constructor(batchSize = 100) {
    this.batchSize = batchSize;
    this.queue = [];
  }
  
  async add(item: any): Promise<void> {
    this.queue.push(item);
    
    if (this.queue.length >= this.batchSize) {
      await this.processBatch();
    }
  }
  
  private async processBatch(): Promise<void> {
    const batch = this.queue.splice(0, this.batchSize);
    
    await supabase
      .from('items')
      .insert(batch);
  }
}
```

### 3. Background Jobs

```typescript
// services/background-jobs.ts
import { Worker, Job } from 'bullmq';

export const setupBackgroundJobs = () => {
  const worker = new Worker('reports', async (job: Job) => {
    const { reportType, parameters } = job.data;
    
    switch (reportType) {
      case 'trial-balance':
        return generateTrialBalanceReport(parameters);
      case 'workpaper':
        return generateWorkpaperReport(parameters);
      default:
        throw new Error(`Unknown report type: ${reportType}`);
    }
  });
  
  worker.on('completed', (job: Job) => {
    // Notify user of completion
    notifyUser(job.data.userId, {
      type: 'REPORT_READY',
      reportId: job.id
    });
  });
};
```

## Database Optimization

### 1. Indexing Strategy

```sql
-- Optimized indexes for common queries
CREATE INDEX idx_engagements_client_year 
ON engagements (client_id, year DESC);

CREATE INDEX idx_workpapers_engagement 
ON workpapers (engagement_id, updated_at DESC);

CREATE INDEX idx_audit_log_user_date 
ON audit_log (user_id, created_at DESC);

-- Partial index for active items
CREATE INDEX idx_active_clients 
ON clients (id) 
WHERE status = 'active';
```

### 2. Materialized Views

```sql
-- Materialized view for engagement statistics
CREATE MATERIALIZED VIEW engagement_stats AS
SELECT 
  e.client_id,
  c.name as client_name,
  COUNT(w.id) as workpaper_count,
  SUM(CASE WHEN w.status = 'completed' THEN 1 ELSE 0 END) as completed_workpapers,
  MAX(w.updated_at) as last_activity
FROM engagements e
JOIN clients c ON e.client_id = c.id
LEFT JOIN workpapers w ON e.id = w.engagement_id
GROUP BY e.client_id, c.name
WITH NO DATA;

-- Refresh strategy
CREATE OR REPLACE FUNCTION refresh_engagement_stats()
RETURNS trigger AS $$
BEGIN
  REFRESH MATERIALIZED VIEW CONCURRENTLY engagement_stats;
  RETURN NULL;
END;
$$ LANGUAGE plpgsql;
```

### 3. Connection Pooling

```typescript
// lib/db-pool.ts
import { createPool, Pool } from 'generic-pool';
import { SupabaseClient } from '@supabase/supabase-js';

export class DatabasePool {
  private pool: Pool<SupabaseClient>;
  
  constructor() {
    this.pool = createPool({
      create: async () => {
        return new SupabaseClient(/* config */);
      },
      destroy: async (client) => {
        await client.end();
      }
    }, {
      max: 10, // maximum size
      min: 2,  // minimum size
      idleTimeoutMillis: 30000,
      acquireTimeoutMillis: 5000
    });
  }
  
  async withConnection<T>(
    fn: (client: SupabaseClient) => Promise<T>
  ): Promise<T> {
    const client = await this.pool.acquire();
    try {
      return await fn(client);
    } finally {
      await this.pool.release(client);
    }
  }
}
```

## Network Optimization

### 1. API Response Compression

```typescript
// api/compression.ts
import compression from 'compression';

export const setupCompression = (app: Express) => {
  app.use(compression({
    filter: (req, res) => {
      if (req.headers['x-no-compression']) {
        return false;
      }
      return compression.filter(req, res);
    },
    level: 6, // compression level
    threshold: 1024 // min size to compress
  }));
};
```

### 2. HTTP/2 Support

```typescript
// server/http2.ts
import spdy from 'spdy';
import fs from 'fs';

const options = {
  key: fs.readFileSync('server.key'),
  cert: fs.readFileSync('server.crt'),
  spdy: {
    protocols: ['h2', 'spdy/3.1', 'http/1.1'],
    plain: false,
    ssl: true
  }
};

const server = spdy.createServer(options, app);
```

### 3. API Request Batching

```typescript
// services/request-batcher.ts
export class RequestBatcher {
  private batchTimeout: number;
  private batchSize: number;
  private requests: Map<string, Request[]>;
  
  constructor(timeout = 50, size = 10) {
    this.batchTimeout = timeout;
    this.batchSize = size;
    this.requests = new Map();
  }
  
  async add(key: string, request: Request): Promise<Response> {
    if (!this.requests.has(key)) {
      this.requests.set(key, []);
      setTimeout(() => this.flush(key), this.batchTimeout);
    }
    
    const batch = this.requests.get(key)!;
    batch.push(request);
    
    if (batch.length >= this.batchSize) {
      return this.flush(key);
    }
    
    return new Promise((resolve) => {
      request.resolve = resolve;
    });
  }
  
  private async flush(key: string): Promise<Response> {
    const batch = this.requests.get(key)!;
    this.requests.delete(key);
    
    const response = await this.processBatch(batch);
    
    batch.forEach(request => {
      request.resolve(response);
    });
    
    return response;
  }
}
```

## Caching Strategy

### 1. Client-side Caching

```typescript
// services/cache-service.ts
export class CacheService {
  private cache: Map<string, CacheEntry>;
  
  constructor() {
    this.cache = new Map();
  }
  
  async get<T>(
    key: string,
    fetcher: () => Promise<T>,
    ttl: number = 300000 // 5 minutes
  ): Promise<T> {
    const entry = this.cache.get(key);
    
    if (entry && !this.isExpired(entry)) {
      return entry.data as T;
    }
    
    const data = await fetcher();
    this.set(key, data, ttl);
    return data;
  }
  
  private set(key: string, data: any, ttl: number): void {
    this.cache.set(key, {
      data,
      expires: Date.now() + ttl
    });
  }
  
  private isExpired(entry: CacheEntry): boolean {
    return Date.now() > entry.expires;
  }
}
```

### 2. Server-side Caching

```typescript
// services/redis-cache.ts
import { Redis } from 'ioredis';

export class RedisCache {
  private redis: Redis;
  
  constructor() {
    this.redis = new Redis(/* config */);
  }
  
  async get<T>(
    key: string,
    fetcher: () => Promise<T>,
    ttl: number = 300 // 5 minutes
  ): Promise<T> {
    const cached = await this.redis.get(key);
    
    if (cached) {
      return JSON.parse(cached);
    }
    
    const data = await fetcher();
    await this.redis.setex(key, ttl, JSON.stringify(data));
    return data;
  }
  
  async invalidate(pattern: string): Promise<void> {
    const keys = await this.redis.keys(pattern);
    if (keys.length > 0) {
      await this.redis.del(...keys);
    }
  }
}
```

### 3. Cache Invalidation

```typescript
// services/cache-invalidator.ts
export class CacheInvalidator {
  private patterns: Map<string, string[]>;
  
  constructor() {
    this.patterns = new Map();
    this.setupInvalidationRules();
  }
  
  private setupInvalidationRules(): void {
    this.patterns.set('clients', [
      'client:*',
      'engagement:*',
      'dashboard:*'
    ]);
    
    this.patterns.set('engagements', [
      'engagement:*',
      'workpaper:*',
      'dashboard:*'
    ]);
  }
  
  async invalidate(entity: string, id: string): Promise<void> {
    const patterns = this.patterns.get(entity) || [];
    
    await Promise.all(
      patterns.map(pattern => 
        redisCache.invalidate(
          pattern.replace('*', id)
        )
      )
    );
  }
}
```

## Monitoring & Profiling

### 1. Performance Monitoring

```typescript
// services/performance-monitor.ts
export class PerformanceMonitor {
  private metrics: Map<string, Metric[]>;
  
  trackMetric(
    name: string,
    value: number,
    tags: Record<string, string> = {}
  ): void {
    if (!this.metrics.has(name)) {
      this.metrics.set(name, []);
    }
    
    this.metrics.get(name)!.push({
      value,
      timestamp: Date.now(),
      tags
    });
  }
  
  async reportMetrics(): Promise<void> {
    const metrics = Array.from(this.metrics.entries())
      .map(([name, values]) => ({
        name,
        values,
        average: this.calculateAverage(values),
        p95: this.calculatePercentile(values, 95),
        p99: this.calculatePercentile(values, 99)
      }));
    
    await this.sendToMonitoringService(metrics);
  }
}
```

### 2. Error Tracking

```typescript
// services/error-tracker.ts
export class ErrorTracker {
  async trackError(
    error: Error,
    context: Record<string, unknown> = {}
  ): Promise<void> {
    await supabase.from('error_logs').insert([{
      message: error.message,
      stack: error.stack,
      context,
      user_id: auth.user()?.id,
      timestamp: new Date()
    }]);
  }
  
  async analyzeErrors(): Promise<ErrorReport> {
    const { data: errors } = await supabase
      .from('error_logs')
      .select('*')
      .gte('timestamp', subtractDays(new Date(), 7));
    
    return {
      totalErrors: errors.length,
      uniqueErrors: this.countUniqueErrors(errors),
      topErrors: this.getTopErrors(errors),
      errorsByUser: this.groupErrorsByUser(errors)
    };
  }
}
```

## Load Testing

### 1. Load Test Scripts

```typescript
// tests/load/workpaper-load.ts
import { check } from 'k6';
import http from 'k6/http';

export const options = {
  stages: [
    { duration: '2m', target: 100 }, // ramp up
    { duration: '5m', target: 100 }, // stay at 100 users
    { duration: '2m', target: 200 }, // ramp up to 200
    { duration: '5m', target: 200 }, // stay at 200
    { duration: '2m', target: 0 }    // ramp down
  ],
  thresholds: {
    http_req_duration: ['p(95)<500'], // 95% of requests must complete within 500ms
    http_req_failed: ['rate<0.01']    // less than 1% of requests should fail
  }
};

export default function() {
  const response = http.get('https://api.auditrus.com/workpapers');
  
  check(response, {
    'status is 200': (r) => r.status === 200,
    'response time OK': (r) => r.timings.duration < 500
  });
}
```

### 2. Performance Benchmarks

```typescript
// tests/benchmarks/database-bench.ts
import { benchmark } from 'benchmark';

const suite = new benchmark.Suite;

suite
  .add('getClient', async () => {
    await getClient('test-client-id');
  })
  .add('getClientWithEngagements', async () => {
    await getClientWithEngagements('test-client-id');
  })
  .add('getClientFull', async () => {
    await getClientFull('test-client-id');
  })
  .on('cycle', (event: any) => {
    console.log(String(event.target));
  })
  .on('complete', function(this: any) {
    console.log('Fastest is ' + this.filter('fastest').map('name'));
  })
  .run({ async: true });
```

### 3. Stress Testing

```typescript
// tests/stress/api-stress.ts
import autocannon from 'autocannon';

const instance = autocannon({
  url: 'https://api.auditrus.com',
  connections: 100,
  duration: 30,
  pipelining: 1,
  headers: {
    'Authorization': 'Bearer ${TOKEN}'
  },
  requests: [
    {
      method: 'GET',
      path: '/clients'
    },
    {
      method: 'GET',
      path: '/engagements'
    },
    {
      method: 'POST',
      path: '/workpapers',
      body: JSON.stringify({
        title: 'Test Workpaper',
        content: 'Test Content'
      }),
      headers: {
        'Content-Type': 'application/json'
      }
    }
  ]
});

process.once('SIGINT', () => {
  instance.stop();
});

autocannon.track(instance, { renderProgressBar: true });
```

## Regular Performance Reviews

1. Daily Monitoring:
   - API response times
   - Error rates
   - Cache hit rates
   - Database performance

2. Weekly Reviews:
   - Load test results
   - Performance metrics analysis
   - Resource utilization
   - Optimization opportunities

3. Monthly Assessments:
   - Comprehensive performance audit
   - Scalability testing
   - Capacity planning
   - Infrastructure optimization

4. Quarterly Planning:
   - Performance roadmap
   - Infrastructure scaling
   - Technology updates
   - Performance budgets