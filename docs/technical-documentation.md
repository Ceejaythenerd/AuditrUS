# AuditrUs Technical Documentation

## Table of Contents

1. [Architecture Overview](#architecture-overview)
2. [Data Model](#data-model)
3. [Authentication & Authorization](#authentication--authorization)
4. [Component Architecture](#component-architecture)
5. [State Management](#state-management)
6. [Database Operations](#database-operations)
7. [API Integration](#api-integration)
8. [Testing Strategy](#testing-strategy)

## Architecture Overview

AuditrUs is built as a modern single-page application (SPA) using the following architecture:

### Frontend Architecture
- **React + TypeScript**: Core application framework with strict type checking
- **Vite**: Build tool and development server
- **TailwindCSS**: Utility-first CSS framework for styling

### Backend Architecture
- **Supabase**: Backend-as-a-Service providing:
  - PostgreSQL database
  - Real-time subscriptions
  - Row Level Security (RLS)
  - Authentication
  - Storage

### State Management
- **TanStack Query**: Data fetching and cache management
- **React Context**: Global application state
- **Local State**: Component-level state using hooks

## Data Model

### Core Tables

#### `clients`
```sql
- id: uuid (PK)
- firm_id: uuid (FK)
- name: text
- industry: text
- fiscal_year_end: date
- is_archived: boolean
- created_by: uuid (FK)
- updated_by: uuid (FK)
- created_at: timestamp
- updated_at: timestamp
```

#### `engagements`
```sql
- id: uuid (PK)
- firm_id: uuid (FK)
- client_id: uuid (FK)
- name: text
- period_start: date
- period_end: date
- status: enum ('planning', 'fieldwork', 'review', 'complete')
- created_by: uuid (FK)
- updated_by: uuid (FK)
- created_at: timestamp
- updated_at: timestamp
```

#### `workpapers`
```sql
- id: uuid (PK)
- firm_id: uuid (FK)
- engagement_id: uuid (FK)
- template_id: uuid (FK)
- reference: text
- title: text
- content: jsonb
- status: enum ('draft', 'prepared', 'in_review', 'changes_requested', 'approved')
- created_by: uuid (FK)
- reviewed_by: uuid (FK)
- approved_by: uuid (FK)
- created_at: timestamp
- updated_at: timestamp
```

## Authentication & Authorization

### Authentication Flow
1. User signs in through Supabase Auth
2. JWT token is stored securely
3. Token is included in all API requests
4. Real-time subscriptions use the same token

### Row Level Security (RLS) Policies

#### Clients Table
```sql
-- Read access
CREATE POLICY "Users can view their firm's clients"
ON clients FOR SELECT
USING (auth.uid() IN (
  SELECT user_id FROM firm_members
  WHERE firm_id = clients.firm_id
));

-- Write access
CREATE POLICY "Users can create clients in their firm"
ON clients FOR INSERT
WITH CHECK (auth.uid() IN (
  SELECT user_id FROM firm_members
  WHERE firm_id = clients.firm_id
));
```

## Component Architecture

### Directory Structure
```
src/
├── components/
│   ├── auth/
│   │   ├── LoginForm.tsx
│   │   └── SignUpForm.tsx
│   ├── clients/
│   │   └── ClientsView.tsx
│   ├── engagements/
│   │   ├── EngagementDetail.tsx
│   │   └── EngagementsView.tsx
│   └── workpapers/
│       ├── WorkpaperEditor.tsx
│       └── WorkpapersView.tsx
└── lib/
    ├── database.types.ts
    ├── mutation-hooks.ts
    └── supabase.ts
```

### Component Hierarchy
```
App
├── AuthContext Provider
├── QueryClient Provider
└── Router
    ├── Layout
    │   ├── Sidebar
    │   └── Main Content
    ├── Dashboard View
    ├── Clients View
    ├── Engagements View
    └── Workpapers View
```

## State Management

### Data Flow
1. **Server State**: Managed by TanStack Query
   ```typescript
   const { data: clients } = useQuery({
     queryKey: ['clients'],
     queryFn: () => supabase.from('clients').select('*')
   });
   ```

2. **Mutations**: Type-safe mutation hooks
   ```typescript
   const createClient = useCreateClient();
   await createClient.mutateAsync(newClient);
   ```

3. **Real-time Updates**: Supabase subscriptions
   ```typescript
   supabase
     .channel('table-changes')
     .on('postgres_changes', {
       event: '*',
       schema: 'public',
       table: 'clients'
     }, (payload) => {
       // Handle real-time update
     })
     .subscribe();
   ```

## Database Operations

### Type-Safe Mutations

#### Client Operations
```typescript
// Create Client
const { mutateAsync } = useCreateClient();
const newClient = await mutateAsync({
  name: 'ACME Corp',
  industry: 'Technology',
  fiscal_year_end: '2025-12-31'
});

// Update Client
const { mutateAsync } = useUpdateClient();
await mutateAsync({
  id: clientId,
  updates: {
    name: 'ACME Corporation'
  }
});
```

#### Workpaper Operations
```typescript
// Create Workpaper
const { mutateAsync } = useCreateWorkpaper();
const newWorkpaper = await mutateAsync({
  engagement_id: engagementId,
  title: 'Cash and Cash Equivalents',
  reference: 'A-1'
});

// Update Status
const { mutateAsync } = useUpdateWorkpaperStatus();
await mutateAsync({
  id: workpaperId,
  status: 'in_review'
});
```

## API Integration

### Supabase Client Setup
```typescript
import { createClient } from '@supabase/supabase-js';
import type { Database } from './database.types';

export const supabase = createClient<Database>(
  import.meta.env.VITE_SUPABASE_URL,
  import.meta.env.VITE_SUPABASE_ANON_KEY
);
```

### Type-Safe Queries
```typescript
type ClientRow = Database['public']['Tables']['clients']['Row'];
type ClientInsert = Database['public']['Tables']['clients']['Insert'];

async function getClient(id: string): Promise<ClientRow> {
  const { data, error } = await supabase
    .from('clients')
    .select()
    .eq('id', id)
    .single();

  if (error) throw error;
  if (!data) throw new Error('Client not found');
  
  return data;
}
```

## Testing Strategy

### Unit Testing
```typescript
import { renderHook } from '@testing-library/react';
import { useCreateClient } from './mutation-hooks';

describe('useCreateClient', () => {
  it('creates a client successfully', async () => {
    const { result } = renderHook(() => useCreateClient());
    const newClient = {
      name: 'Test Client',
      firm_id: 'test-firm'
    };
    
    const client = await result.current.mutateAsync(newClient);
    expect(client.name).toBe('Test Client');
  });
});
```

### Integration Testing
```typescript
import { render, screen } from '@testing-library/react';
import { ClientsView } from './ClientsView';

describe('ClientsView', () => {
  it('displays client list', async () => {
    render(<ClientsView />);
    expect(await screen.findByText('Client List')).toBeInTheDocument();
  });
});
```

### E2E Testing
- Uses Playwright for end-to-end testing
- Tests critical user flows
- Runs against a test database

## Performance Considerations

1. **Query Optimization**
   - Use of select() to limit returned fields
   - Proper indexing on frequently queried columns
   - Pagination for large datasets

2. **Caching Strategy**
   - TanStack Query stale time configuration
   - Optimistic updates for better UX
   - Proper cache invalidation

3. **Bundle Size**
   - Code splitting by route
   - Lazy loading of components
   - Tree shaking of unused code

## Deployment

### Production Build
```bash
# Build the application
npm run build

# Preview the build
npm run preview

# Run type checking
npm run typecheck
```

### Environment Variables
```env
VITE_SUPABASE_URL=your_supabase_url
VITE_SUPABASE_ANON_KEY=your_anon_key
VITE_API_URL=your_api_url
```

## Security Considerations

1. **Authentication**
   - JWT token management
   - Secure session handling
   - Password policies

2. **Authorization**
   - Row Level Security (RLS)
   - Role-based access control
   - Audit logging

3. **Data Protection**
   - Input validation
   - SQL injection prevention
   - XSS protection

## Maintenance and Support

### Monitoring
- Error tracking with Sentry
- Performance monitoring
- User analytics

### Backup Strategy
- Regular database backups
- Disaster recovery plan
- Data retention policies

### Updates and Patches
- Regular dependency updates
- Security patches
- Feature updates