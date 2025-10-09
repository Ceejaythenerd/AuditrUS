# AuditrUs API Documentation

## Overview

This document describes the API endpoints and data structures used in the AuditrUs application. The API is implemented using Supabase's PostgreSQL REST API and Real-time subscriptions.

## Base URL

```
https://[YOUR_SUPABASE_PROJECT].supabase.co/rest/v1
```

## Authentication

All API requests require authentication using a JWT token.

### Headers

```http
Authorization: Bearer <JWT_TOKEN>
apikey: <SUPABASE_ANON_KEY>
```

## Endpoints

### Clients

#### Get All Clients

```http
GET /clients
```

Query Parameters:
- `select`: Fields to return
- `order`: Sorting order
- `limit`: Number of records
- `offset`: Pagination offset

Example:
```typescript
const { data, error } = await supabase
  .from('clients')
  .select('*')
  .order('name', { ascending: true });
```

Response:
```json
{
  "data": [
    {
      "id": "uuid",
      "firm_id": "uuid",
      "name": "string",
      "industry": "string",
      "fiscal_year_end": "date",
      "is_archived": "boolean",
      "created_at": "timestamp",
      "updated_at": "timestamp"
    }
  ],
  "error": null
}
```

#### Get Single Client

```http
GET /clients?id=eq.{client_id}&select=*
```

Example:
```typescript
const { data, error } = await supabase
  .from('clients')
  .select('*')
  .eq('id', clientId)
  .single();
```

#### Create Client

```http
POST /clients
```

Request Body:
```json
{
  "firm_id": "uuid",
  "name": "string",
  "industry": "string",
  "fiscal_year_end": "date"
}
```

Example:
```typescript
const { data, error } = await supabase
  .from('clients')
  .insert([newClient])
  .select()
  .single();
```

#### Update Client

```http
PATCH /clients?id=eq.{client_id}
```

Request Body:
```json
{
  "name": "string",
  "industry": "string",
  "fiscal_year_end": "date"
}
```

Example:
```typescript
const { data, error } = await supabase
  .from('clients')
  .update(updates)
  .eq('id', clientId)
  .select()
  .single();
```

### Engagements

#### Get Engagements

```http
GET /engagements
```

Query Parameters:
- `client_id`: Filter by client
- `status`: Filter by status
- `select`: Include related data

Example:
```typescript
const { data, error } = await supabase
  .from('engagements')
  .select(`
    *,
    client:clients(name),
    workpapers(count)
  `)
  .eq('client_id', clientId);
```

#### Create Engagement

```http
POST /engagements
```

Request Body:
```json
{
  "firm_id": "uuid",
  "client_id": "uuid",
  "name": "string",
  "period_start": "date",
  "period_end": "date",
  "status": "enum"
}
```

### Workpapers

#### Get Workpapers

```http
GET /workpapers
```

Query Parameters:
- `engagement_id`: Filter by engagement
- `status`: Filter by status
- `select`: Include related data

Example:
```typescript
const { data, error } = await supabase
  .from('workpapers')
  .select(`
    *,
    engagement:engagements(name),
    prepared_by:profiles(name),
    reviewed_by:profiles(name)
  `)
  .eq('engagement_id', engagementId);
```

#### Update Workpaper Status

```http
PATCH /workpapers?id=eq.{workpaper_id}
```

Request Body:
```json
{
  "status": "enum",
  "reviewed_by": "uuid",
  "reviewed_at": "timestamp"
}
```

## Real-time Subscriptions

### Subscribe to Client Changes

```typescript
const subscription = supabase
  .channel('client-changes')
  .on('postgres_changes', {
    event: '*',
    schema: 'public',
    table: 'clients'
  }, (payload) => {
    console.log('Change received!', payload);
  })
  .subscribe();
```

### Subscribe to Workpaper Updates

```typescript
const subscription = supabase
  .channel('workpaper-updates')
  .on('postgres_changes', {
    event: 'UPDATE',
    schema: 'public',
    table: 'workpapers',
    filter: `engagement_id=eq.${engagementId}`
  }, (payload) => {
    console.log('Workpaper updated!', payload);
  })
  .subscribe();
```

## Error Handling

### Error Response Format

```json
{
  "error": {
    "message": "string",
    "details": "string",
    "hint": "string",
    "code": "string"
  }
}
```

### Common Error Codes

- `401`: Unauthorized
- `403`: Forbidden
- `404`: Not Found
- `409`: Conflict
- `422`: Unprocessable Entity
- `429`: Too Many Requests

## Rate Limiting

- Default: 1000 requests per minute
- Real-time: 100 changes per second
- Large queries: 10 requests per minute

## Database Types

### Generated Types

```typescript
export type Database = {
  public: {
    Tables: {
      clients: {
        Row: {
          id: string;
          firm_id: string;
          name: string;
          industry: string | null;
          fiscal_year_end: string | null;
          is_archived: boolean;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          firm_id: string;
          name: string;
          industry?: string | null;
          fiscal_year_end?: string | null;
          is_archived?: boolean;
        };
        Update: {
          id?: string;
          firm_id?: string;
          name?: string;
          industry?: string | null;
          fiscal_year_end?: string | null;
          is_archived?: boolean;
        };
      };
      // ... other table definitions
    };
  };
};
```

## Security

### Row Level Security (RLS)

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
CREATE POLICY "Users can modify their firm's clients"
ON clients FOR ALL
USING (auth.uid() IN (
  SELECT user_id FROM firm_members
  WHERE firm_id = clients.firm_id
));
```

### Function-Level Security

```sql
CREATE FUNCTION get_client_summary(client_id UUID)
RETURNS JSON
SECURITY DEFINER
SET search_path = public
LANGUAGE plpgsql
AS $$
BEGIN
  -- Check if user has access
  IF NOT EXISTS (
    SELECT 1 FROM firm_members
    WHERE user_id = auth.uid()
    AND firm_id = (
      SELECT firm_id FROM clients WHERE id = client_id
    )
  ) THEN
    RAISE EXCEPTION 'Access denied';
  END IF;
  
  -- Return summary
  RETURN (
    SELECT json_build_object(
      'client', name,
      'engagements', (
        SELECT count(*) FROM engagements
        WHERE client_id = clients.id
      )
    )
    FROM clients
    WHERE id = client_id
  );
END;
$$;
```

## Best Practices

1. **Query Optimization**
   ```typescript
   // Good: Select only needed fields
   const { data } = await supabase
     .from('clients')
     .select('id, name, industry')
     .eq('firm_id', firmId);

   // Bad: Select everything
   const { data } = await supabase
     .from('clients')
     .select('*')
     .eq('firm_id', firmId);
   ```

2. **Batch Operations**
   ```typescript
   // Good: Batch insert
   const { data } = await supabase
     .from('workpapers')
     .insert(workpapers)
     .select();

   // Bad: Multiple single inserts
   for (const workpaper of workpapers) {
     await supabase
       .from('workpapers')
       .insert(workpaper)
       .select();
   }
   ```

3. **Error Handling**
   ```typescript
   // Good: Proper error handling
   try {
     const { data, error } = await supabase
       .from('clients')
       .insert(newClient)
       .select()
       .single();
     
     if (error) throw error;
     return data;
   } catch (error) {
     console.error('Error:', error.message);
     throw new Error('Failed to create client');
   }
   ```

## API Versioning

The API version is included in the base URL:
```
/rest/v1/
```

Future versions will be:
```
/rest/v2/
```

## Migration Guide

When migrating between API versions:

1. Update the base URL
2. Review breaking changes
3. Update type definitions
4. Test all affected endpoints
5. Update security policies

## Support

For API support:
- Email: api-support@auditrus.com
- Documentation: https://docs.auditrus.com/api
- Status: https://status.auditrus.com