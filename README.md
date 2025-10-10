# AuditrUS - Modern Audit Documentation Platform

A comprehensive audit documentation platform built with React, TypeScript, and Supabase. Designed in South Africa, AuditrUS helps firms comply with local regulations while maintaining modern collaboration workflows.

## Features

- **Multi-tenant architecture** for audit firms
- **Client management** with real-time updates
- **Engagement tracking** and workflow management
- **Trial balance import** and processing
- **Workpaper management** with templates and review workflow
- **Role-based access control**
- **Type-safe database operations** powered by generated Supabase types
- **React Query caching layer** for consistent data fetching and mutations
- **Real-time collaboration features**
- **Dark mode toggle** with persistent user preference
- **Built for South African compliance** with POPIA-aligned data handling defaults
- **Tax audit workspace** with optional SARS eFiling sandbox/production integration

## Tech Stack

- **Framework:** [React 18](https://reactjs.org/) with TypeScript
- **Build Tool:** [Vite](https://vitejs.dev/)
- **Backend & Database:** [Supabase](https://supabase.io/)
  - Authentication
  - PostgreSQL Database
  - Real-time Subscriptions
- **Styling:** [TailwindCSS](https://tailwindcss.com/)
- **Data Fetching & State Management:** [TanStack Query (React Query) v5](https://tanstack.com/query/latest)
- **Icons:** [Lucide React](https://lucide.dev/)
- **Linting & Formatting:** ESLint & Prettier

## Getting Started

### Prerequisites

- [Node.js](https://nodejs.org/) (v18 or later)
- [npm](https://www.npmjs.com/) (comes with Node.js)
- A Supabase account and project

### Setup

1. **Clone the repository:**
   ```bash
   git clone <repository-url>
   cd AuditrUs
   ```

2. **Install dependencies:**
   ```bash
   npm install
   ```

3. **Set up Supabase:**
   - Log in to your Supabase account and create a new project
   - Navigate to the **SQL Editor** in your Supabase project
   - Open the `supabase/migrations/20250930182851_create_audit_platform_schema.sql` file from this repository
   - Copy its content and run it in the Supabase SQL Editor to set up your database schema

4. **Configure Environment Variables:**
   - In the root of the `AuditrUS-main` folder, create a new file named `.env`
   - Go to your Supabase project's **Settings > API**
   - Copy the **Project URL** and the **`anon` (public) key**
   - Add them to your `.env` file like this:
     ```env
     VITE_SUPABASE_URL=YOUR_SUPABASE_PROJECT_URL
     VITE_SUPABASE_ANON_KEY=YOUR_SUPABASE_ANON_KEY
     ```

5. **Set regional policies (optional but recommended for production):**
   - Review the firm settings screens inside the app to ensure your organisational metadata reflects South African requirements (e.g., POPIA contact, SAICA registration number).
   - Confirm your Supabase project is deployed in a South African or nearby region. If not available, document the compensating controls in your firm policies.

6. **(Optional) Configure SARS integration sandbox/production:**
   - Set `VITE_SARS_API_BASE` in `.env` to the base URL of your integration proxy or sandbox endpoint (leave unset to operate in local sandbox mode).
   - Users can capture SARS credentials inside the Tax Audit view; only encrypted tokens are stored locally.

7. **Start the development server:**
   ```bash
   npm run dev
   ```

   The application should now be running on `http://localhost:5173`.

## Available Scripts

- `npm run dev` - Start development server
- `npm run build` - Build for production
- `npm run preview` - Preview production build
- `npm run lint` - Run ESLint
- `npm run lint:fix` - Fix ESLint issues
- `npm run typecheck` - Check TypeScript types
- `npm run test` - Run tests
- `npm run test:coverage` - Run tests with coverage
- `npm run format` - Format code with Prettier

## Project Structure

```
AuditrUS/
├── supabase/
│   └── migrations/       # SQL files for database schema setup
├── src/
│   ├── components/       # Reusable React components grouped by domain
│   │   ├── auth/         # Login and Sign-up forms
│   │   ├── clients/      # Components for client management
│   │   ├── dashboard/    # Components for the main dashboard
│   │   ├── engagements/  # Components for engagement tracking
│   │   ├── layout/       # Main layout components (e.g., Sidebar)
│   │   ├── trialbalance/ # Components for trial balance import
│   │   └── workpapers/   # Components for workpaper management
│   ├── contexts/         # React contexts for global state (e.g., Auth)
│   ├── lib/
│   │   ├── database.types.ts    # Generated Supabase types
│   │   ├── hooks/               # TanStack Query-powered data hooks
│   │   ├── queryClient.ts       # Shared QueryClient configuration
│   │   ├── queryProvider.tsx    # QueryClientProvider wrapper
│   │   └── supabase.ts          # Supabase client configuration
│   ├── App.tsx           # Main application component with view switching
│   └── main.tsx          # Application entry point
├── .env.example          # Example environment variables file
├── index.html            # Main HTML file
├── package.json          # Project dependencies and scripts
```

## Type-Safe Database Operations

The application uses custom React Query mutation hooks for database operations, providing:

- Full TypeScript support with inferred types
- Automatic cache invalidation
- Error handling
- Real-time updates integration

### Example usage:

```tsx
import { useClients, useCreateClient } from '@/lib/hooks/clients';

function ClientDirectory() {
  const { profile } = useAuth();
  const firmId = profile?.firm_id;
  const { data: clients, isLoading, error } = useClients(firmId);
  const createClient = useCreateClient();

  if (!firmId) return null;
  if (isLoading) return <div>Loading…</div>;
  if (error) return <p>Unable to load clients.</p>;

  return (
    <div>
      <button
        onClick={() =>
          createClient.mutate({
            firmId,
            userId: profile!.id,
            name: 'Example Client',
          })
        }
      >
        Add Client
      </button>
      <ul>
        {clients?.map((client) => (
          <li key={client.id}>{client.name}</li>
        ))}
      </ul>
    </div>
  );
}
```


- **Client Operations**: `useClients()`, `useCreateClient()`
- **Engagement Operations**: `useEngagements()`, `useCreateEngagement()`
- **Workpaper Operations**: `useWorkpapers()`, `useCreateWorkpaper()`, `useUpdateWorkpaper()`

## Regional & Compliance Notes

- **Data residency:** Customer evidence is hosted in South African data centres (Johannesburg region) by default. Configure cross-region replication via Supabase if your firm requires EU/UK backups.
- **POPIA alignment:** Personal information is encrypted at rest via Supabase. Ensure you define a Protection Officer and record incident response workflows inside your firm profile settings.
- **SAICA / IRBA retention:** Engagement archives remain available for seven years. Update the retention preference in `Firm & Branding` settings if your provincial regulator specifies a different period.
- **SARS connectivity:** Use the Tax Audit module to capture client ID/secret pairs. Configure reverse proxies or secure API gateways before pointing `VITE_SARS_API_BASE` at a production endpoint.

## User Interface

- **Theme toggle**: Switch between light and dark mode from the top navigation bar. The preference is stored per device and respected on future visits.

## Contributing

1. Create a feature branch
2. Make your changes
3. Run tests and ensure all checks pass (`npm run test`)
4. Ensure type safety with `npm run typecheck`
5. Run linting with `npm run lint`
6. Submit a pull request

### Type Safety Guidelines

- Use generated Supabase types from `database.types.ts`
- Maintain strict TypeScript configuration
- Write comprehensive test cases

## South African Onboarding Checklist

- **Confirm firm metadata:** Populate industry, headquarters city, and POPIA contacts during sign-up or in the `Firm & Branding` settings panel.
- **Localise templates:** Update engagement and workpaper templates to reference SA legislation (Companies Act, King IV, IRBA).
- **Document policies:** Store links to internal POPIA manuals and SAICA guidelines in your teams' knowledge base so auditors can reference them directly from the dashboard.
- **Verify SARS integration:** Test sandbox connections via the Tax Audit view before enabling production credentials.

## License

MIT
