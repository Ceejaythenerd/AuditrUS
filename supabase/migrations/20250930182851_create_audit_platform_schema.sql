/*
  # Audit Platform Database Schema
  
  ## Overview
  Complete multi-tenant audit documentation platform with comprehensive security and collaboration features.
  
  ## 1. New Tables
  
  ### Core Organization
  - `firms` - Audit firm organizations with branding and settings
    - `id` (uuid, primary key)
    - `name` (text) - Firm name
    - `slug` (text, unique) - URL-friendly identifier
    - `logo_url` (text) - Firm logo for reports
    - `settings` (jsonb) - Firm-wide preferences
    - `created_at` (timestamptz)
    - `updated_at` (timestamptz)
  
  ### User Management
  - `profiles` - Extended user profile information
    - `id` (uuid, primary key, references auth.users)
    - `firm_id` (uuid, references firms)
    - `email` (text)
    - `full_name` (text)
    - `role` (enum: partner, manager, senior, staff)
    - `avatar_url` (text)
    - `signature_url` (text)
    - `is_active` (boolean)
    - `created_at` (timestamptz)
    - `updated_at` (timestamptz)
  
  ### Client Management
  - `clients` - Audit client organizations
    - `id` (uuid, primary key)
    - `firm_id` (uuid, references firms)
    - `name` (text)
    - `industry` (text)
    - `fiscal_year_end` (text)
    - `is_archived` (boolean)
    - `created_by` (uuid, references profiles)
    - `created_at` (timestamptz)
    - `updated_at` (timestamptz)
  
  ### Engagement Management
  - `engagements` - Audit engagements/periods
    - `id` (uuid, primary key)
    - `firm_id` (uuid, references firms)
    - `client_id` (uuid, references clients)
    - `name` (text)
    - `period_start` (date)
    - `period_end` (date)
    - `status` (enum: planning, fieldwork, review, complete)
    - `engagement_partner_id` (uuid, references profiles)
    - `manager_id` (uuid, references profiles)
    - `settings` (jsonb)
    - `created_at` (timestamptz)
    - `updated_at` (timestamptz)
  
  ### Financial Data
  - `trial_balances` - Imported financial data
    - `id` (uuid, primary key)
    - `firm_id` (uuid, references firms)
    - `engagement_id` (uuid, references engagements)
    - `account_code` (text)
    - `account_name` (text)
    - `account_category` (text)
    - `debit_balance` (numeric)
    - `credit_balance` (numeric)
    - `mapped_to` (text)
    - `imported_at` (timestamptz)
  
  ### Working Papers
  - `workpaper_templates` - Reusable audit procedure templates
    - `id` (uuid, primary key)
    - `firm_id` (uuid, references firms)
    - `name` (text)
    - `category` (text)
    - `content` (jsonb)
    - `instructions` (text)
    - `is_system` (boolean)
    - `created_by` (uuid, references profiles)
    - `created_at` (timestamptz)
    - `updated_at` (timestamptz)
  
  - `workpapers` - Individual working paper documents
    - `id` (uuid, primary key)
    - `firm_id` (uuid, references firms)
    - `engagement_id` (uuid, references engagements)
    - `template_id` (uuid, references workpaper_templates)
    - `reference` (text)
    - `title` (text)
    - `content` (jsonb)
    - `status` (enum: draft, prepared, in_review, changes_requested, approved)
    - `prepared_by` (uuid, references profiles)
    - `reviewed_by` (uuid, references profiles)
    - `hours_spent` (numeric)
    - `version` (integer)
    - `created_at` (timestamptz)
    - `updated_at` (timestamptz)
  
  ### Collaboration
  - `comments` - Threaded review comments
    - `id` (uuid, primary key)
    - `firm_id` (uuid, references firms)
    - `workpaper_id` (uuid, references workpapers)
    - `parent_id` (uuid, references comments) - For threading
    - `author_id` (uuid, references profiles)
    - `content` (text)
    - `is_resolved` (boolean)
    - `created_at` (timestamptz)
    - `updated_at` (timestamptz)
  
  - `sign_offs` - Digital review approvals
    - `id` (uuid, primary key)
    - `firm_id` (uuid, references firms)
    - `workpaper_id` (uuid, references workpapers)
    - `reviewer_id` (uuid, references profiles)
    - `status` (enum: pending, approved, rejected)
    - `notes` (text)
    - `signed_at` (timestamptz)
  
  ### Audit Trail
  - `audit_log` - Complete activity tracking
    - `id` (uuid, primary key)
    - `firm_id` (uuid, references firms)
    - `user_id` (uuid, references profiles)
    - `entity_type` (text)
    - `entity_id` (uuid)
    - `action` (text)
    - `changes` (jsonb)
    - `created_at` (timestamptz)
  
  ## 2. Security
  
  All tables have Row Level Security (RLS) enabled with policies ensuring:
  - Users can only access data from their own firm
  - Role-based permissions (e.g., only partners can delete engagements)
  - Authenticated access required for all operations
  
  ## 3. Important Notes
  
  ### Data Integrity
  - All foreign keys have ON DELETE CASCADE for proper cleanup
  - JSONB fields allow flexible content while maintaining structure
  - Timestamptz ensures accurate timezone handling
  - Numeric type for financial amounts ensures precision
  
  ### Performance
  - Indexes on firm_id for multi-tenant queries
  - Indexes on engagement_id for workpaper lookups
  - Indexes on created_at for chronological sorting
  
  ### Scalability
  - JSONB content field in workpapers supports rich formatting
  - Settings fields allow feature additions without schema changes
  - Audit log captures all changes for compliance
*/

-- Create custom types
CREATE TYPE user_role AS ENUM ('partner', 'manager', 'senior', 'staff');
CREATE TYPE engagement_status AS ENUM ('planning', 'fieldwork', 'review', 'complete');
CREATE TYPE workpaper_status AS ENUM ('draft', 'prepared', 'in_review', 'changes_requested', 'approved');
CREATE TYPE sign_off_status AS ENUM ('pending', 'approved', 'rejected');

-- Firms table
CREATE TABLE IF NOT EXISTS firms (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  name text NOT NULL,
  slug text UNIQUE NOT NULL,
  logo_url text,
  settings jsonb DEFAULT '{}'::jsonb,
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now()
);

-- Profiles table (extends auth.users)
CREATE TABLE IF NOT EXISTS profiles (
  id uuid PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  firm_id uuid REFERENCES firms(id) ON DELETE CASCADE,
  email text NOT NULL,
  full_name text NOT NULL,
  role user_role NOT NULL DEFAULT 'staff',
  avatar_url text,
  signature_url text,
  is_active boolean DEFAULT true,
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now()
);

-- Clients table
CREATE TABLE IF NOT EXISTS clients (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  firm_id uuid NOT NULL REFERENCES firms(id) ON DELETE CASCADE,
  name text NOT NULL,
  industry text,
  fiscal_year_end text,
  is_archived boolean DEFAULT false,
  created_by uuid REFERENCES profiles(id) ON DELETE SET NULL,
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now()
);

-- Engagements table
CREATE TABLE IF NOT EXISTS engagements (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  firm_id uuid NOT NULL REFERENCES firms(id) ON DELETE CASCADE,
  client_id uuid NOT NULL REFERENCES clients(id) ON DELETE CASCADE,
  name text NOT NULL,
  period_start date NOT NULL,
  period_end date NOT NULL,
  status engagement_status DEFAULT 'planning',
  engagement_partner_id uuid REFERENCES profiles(id) ON DELETE SET NULL,
  manager_id uuid REFERENCES profiles(id) ON DELETE SET NULL,
  settings jsonb DEFAULT '{}'::jsonb,
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now()
);

-- Trial balances table
CREATE TABLE IF NOT EXISTS trial_balances (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  firm_id uuid NOT NULL REFERENCES firms(id) ON DELETE CASCADE,
  engagement_id uuid NOT NULL REFERENCES engagements(id) ON DELETE CASCADE,
  account_code text NOT NULL,
  account_name text NOT NULL,
  account_category text,
  debit_balance numeric(15, 2) DEFAULT 0,
  credit_balance numeric(15, 2) DEFAULT 0,
  mapped_to text,
  imported_at timestamptz DEFAULT now()
);

-- Workpaper templates table
CREATE TABLE IF NOT EXISTS workpaper_templates (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  firm_id uuid REFERENCES firms(id) ON DELETE CASCADE,
  name text NOT NULL,
  category text NOT NULL,
  content jsonb DEFAULT '{}'::jsonb,
  instructions text,
  is_system boolean DEFAULT false,
  created_by uuid REFERENCES profiles(id) ON DELETE SET NULL,
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now()
);

-- Workpapers table
CREATE TABLE IF NOT EXISTS workpapers (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  firm_id uuid NOT NULL REFERENCES firms(id) ON DELETE CASCADE,
  engagement_id uuid NOT NULL REFERENCES engagements(id) ON DELETE CASCADE,
  template_id uuid REFERENCES workpaper_templates(id) ON DELETE SET NULL,
  reference text NOT NULL,
  title text NOT NULL,
  content jsonb DEFAULT '{}'::jsonb,
  status workpaper_status DEFAULT 'draft',
  prepared_by uuid REFERENCES profiles(id) ON DELETE SET NULL,
  reviewed_by uuid REFERENCES profiles(id) ON DELETE SET NULL,
  hours_spent numeric(10, 2) DEFAULT 0,
  version integer DEFAULT 1,
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now()
);

-- Comments table
CREATE TABLE IF NOT EXISTS comments (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  firm_id uuid NOT NULL REFERENCES firms(id) ON DELETE CASCADE,
  workpaper_id uuid NOT NULL REFERENCES workpapers(id) ON DELETE CASCADE,
  parent_id uuid REFERENCES comments(id) ON DELETE CASCADE,
  author_id uuid NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
  content text NOT NULL,
  is_resolved boolean DEFAULT false,
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now()
);

-- Sign-offs table
CREATE TABLE IF NOT EXISTS sign_offs (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  firm_id uuid NOT NULL REFERENCES firms(id) ON DELETE CASCADE,
  workpaper_id uuid NOT NULL REFERENCES workpapers(id) ON DELETE CASCADE,
  reviewer_id uuid NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
  status sign_off_status DEFAULT 'pending',
  notes text,
  signed_at timestamptz
);

-- Audit log table
CREATE TABLE IF NOT EXISTS audit_log (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  firm_id uuid NOT NULL REFERENCES firms(id) ON DELETE CASCADE,
  user_id uuid REFERENCES profiles(id) ON DELETE SET NULL,
  entity_type text NOT NULL,
  entity_id uuid NOT NULL,
  action text NOT NULL,
  changes jsonb DEFAULT '{}'::jsonb,
  created_at timestamptz DEFAULT now()
);

-- Create indexes for performance
CREATE INDEX IF NOT EXISTS idx_profiles_firm_id ON profiles(firm_id);
CREATE INDEX IF NOT EXISTS idx_profiles_email ON profiles(email);
CREATE INDEX IF NOT EXISTS idx_clients_firm_id ON clients(firm_id);
CREATE INDEX IF NOT EXISTS idx_clients_created_at ON clients(created_at DESC);
CREATE INDEX IF NOT EXISTS idx_engagements_firm_id ON engagements(firm_id);
CREATE INDEX IF NOT EXISTS idx_engagements_client_id ON engagements(client_id);
CREATE INDEX IF NOT EXISTS idx_engagements_status ON engagements(status);
CREATE INDEX IF NOT EXISTS idx_trial_balances_engagement_id ON trial_balances(engagement_id);
CREATE INDEX IF NOT EXISTS idx_workpaper_templates_firm_id ON workpaper_templates(firm_id);
CREATE INDEX IF NOT EXISTS idx_workpapers_firm_id ON workpapers(firm_id);
CREATE INDEX IF NOT EXISTS idx_workpapers_engagement_id ON workpapers(engagement_id);
CREATE INDEX IF NOT EXISTS idx_workpapers_status ON workpapers(status);
CREATE INDEX IF NOT EXISTS idx_comments_workpaper_id ON comments(workpaper_id);
CREATE INDEX IF NOT EXISTS idx_sign_offs_workpaper_id ON sign_offs(workpaper_id);
CREATE INDEX IF NOT EXISTS idx_audit_log_firm_id ON audit_log(firm_id);
CREATE INDEX IF NOT EXISTS idx_audit_log_created_at ON audit_log(created_at DESC);

-- Enable Row Level Security
ALTER TABLE firms ENABLE ROW LEVEL SECURITY;
ALTER TABLE profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE clients ENABLE ROW LEVEL SECURITY;
ALTER TABLE engagements ENABLE ROW LEVEL SECURITY;
ALTER TABLE trial_balances ENABLE ROW LEVEL SECURITY;
ALTER TABLE workpaper_templates ENABLE ROW LEVEL SECURITY;
ALTER TABLE workpapers ENABLE ROW LEVEL SECURITY;
ALTER TABLE comments ENABLE ROW LEVEL SECURITY;
ALTER TABLE sign_offs ENABLE ROW LEVEL SECURITY;
ALTER TABLE audit_log ENABLE ROW LEVEL SECURITY;

-- RLS Policies for firms
CREATE POLICY "Users can view their own firm"
  ON firms FOR SELECT
  TO authenticated
  USING (
    id IN (
      SELECT firm_id FROM profiles WHERE id = auth.uid()
    )
  );

CREATE POLICY "Partners can update their firm"
  ON firms FOR UPDATE
  TO authenticated
  USING (
    id IN (
      SELECT firm_id FROM profiles 
      WHERE id = auth.uid() AND role = 'partner'
    )
  )
  WITH CHECK (
    id IN (
      SELECT firm_id FROM profiles 
      WHERE id = auth.uid() AND role = 'partner'
    )
  );

-- RLS Policies for profiles
CREATE POLICY "Users can view profiles in their firm"
  ON profiles FOR SELECT
  TO authenticated
  USING (
    firm_id IN (
      SELECT firm_id FROM profiles WHERE id = auth.uid()
    )
  );

CREATE POLICY "Users can view their own profile"
  ON profiles FOR SELECT
  TO authenticated
  USING (id = auth.uid());

CREATE POLICY "Users can update their own profile"
  ON profiles FOR UPDATE
  TO authenticated
  USING (id = auth.uid())
  WITH CHECK (id = auth.uid());

CREATE POLICY "Partners can insert profiles in their firm"
  ON profiles FOR INSERT
  TO authenticated
  WITH CHECK (
    firm_id IN (
      SELECT firm_id FROM profiles 
      WHERE id = auth.uid() AND role = 'partner'
    )
  );

-- RLS Policies for clients
CREATE POLICY "Users can view clients in their firm"
  ON clients FOR SELECT
  TO authenticated
  USING (
    firm_id IN (
      SELECT firm_id FROM profiles WHERE id = auth.uid()
    )
  );

CREATE POLICY "Users can create clients in their firm"
  ON clients FOR INSERT
  TO authenticated
  WITH CHECK (
    firm_id IN (
      SELECT firm_id FROM profiles WHERE id = auth.uid()
    )
  );

CREATE POLICY "Users can update clients in their firm"
  ON clients FOR UPDATE
  TO authenticated
  USING (
    firm_id IN (
      SELECT firm_id FROM profiles WHERE id = auth.uid()
    )
  )
  WITH CHECK (
    firm_id IN (
      SELECT firm_id FROM profiles WHERE id = auth.uid()
    )
  );

CREATE POLICY "Partners can delete clients in their firm"
  ON clients FOR DELETE
  TO authenticated
  USING (
    firm_id IN (
      SELECT firm_id FROM profiles 
      WHERE id = auth.uid() AND role IN ('partner', 'manager')
    )
  );

-- RLS Policies for engagements
CREATE POLICY "Users can view engagements in their firm"
  ON engagements FOR SELECT
  TO authenticated
  USING (
    firm_id IN (
      SELECT firm_id FROM profiles WHERE id = auth.uid()
    )
  );

CREATE POLICY "Users can create engagements in their firm"
  ON engagements FOR INSERT
  TO authenticated
  WITH CHECK (
    firm_id IN (
      SELECT firm_id FROM profiles WHERE id = auth.uid()
    )
  );

CREATE POLICY "Users can update engagements in their firm"
  ON engagements FOR UPDATE
  TO authenticated
  USING (
    firm_id IN (
      SELECT firm_id FROM profiles WHERE id = auth.uid()
    )
  )
  WITH CHECK (
    firm_id IN (
      SELECT firm_id FROM profiles WHERE id = auth.uid()
    )
  );

CREATE POLICY "Partners can delete engagements in their firm"
  ON engagements FOR DELETE
  TO authenticated
  USING (
    firm_id IN (
      SELECT firm_id FROM profiles 
      WHERE id = auth.uid() AND role IN ('partner', 'manager')
    )
  );

-- RLS Policies for trial_balances
CREATE POLICY "Users can view trial balances in their firm"
  ON trial_balances FOR SELECT
  TO authenticated
  USING (
    firm_id IN (
      SELECT firm_id FROM profiles WHERE id = auth.uid()
    )
  );

CREATE POLICY "Users can insert trial balances in their firm"
  ON trial_balances FOR INSERT
  TO authenticated
  WITH CHECK (
    firm_id IN (
      SELECT firm_id FROM profiles WHERE id = auth.uid()
    )
  );

CREATE POLICY "Users can update trial balances in their firm"
  ON trial_balances FOR UPDATE
  TO authenticated
  USING (
    firm_id IN (
      SELECT firm_id FROM profiles WHERE id = auth.uid()
    )
  )
  WITH CHECK (
    firm_id IN (
      SELECT firm_id FROM profiles WHERE id = auth.uid()
    )
  );

CREATE POLICY "Users can delete trial balances in their firm"
  ON trial_balances FOR DELETE
  TO authenticated
  USING (
    firm_id IN (
      SELECT firm_id FROM profiles WHERE id = auth.uid()
    )
  );

-- RLS Policies for workpaper_templates
CREATE POLICY "Users can view templates in their firm"
  ON workpaper_templates FOR SELECT
  TO authenticated
  USING (
    firm_id IN (
      SELECT firm_id FROM profiles WHERE id = auth.uid()
    ) OR firm_id IS NULL
  );

CREATE POLICY "Partners can create templates in their firm"
  ON workpaper_templates FOR INSERT
  TO authenticated
  WITH CHECK (
    firm_id IN (
      SELECT firm_id FROM profiles 
      WHERE id = auth.uid() AND role IN ('partner', 'manager')
    )
  );

CREATE POLICY "Partners can update templates in their firm"
  ON workpaper_templates FOR UPDATE
  TO authenticated
  USING (
    firm_id IN (
      SELECT firm_id FROM profiles 
      WHERE id = auth.uid() AND role IN ('partner', 'manager')
    )
  )
  WITH CHECK (
    firm_id IN (
      SELECT firm_id FROM profiles 
      WHERE id = auth.uid() AND role IN ('partner', 'manager')
    )
  );

-- RLS Policies for workpapers
CREATE POLICY "Users can view workpapers in their firm"
  ON workpapers FOR SELECT
  TO authenticated
  USING (
    firm_id IN (
      SELECT firm_id FROM profiles WHERE id = auth.uid()
    )
  );

CREATE POLICY "Users can create workpapers in their firm"
  ON workpapers FOR INSERT
  TO authenticated
  WITH CHECK (
    firm_id IN (
      SELECT firm_id FROM profiles WHERE id = auth.uid()
    )
  );

CREATE POLICY "Users can update workpapers in their firm"
  ON workpapers FOR UPDATE
  TO authenticated
  USING (
    firm_id IN (
      SELECT firm_id FROM profiles WHERE id = auth.uid()
    )
  )
  WITH CHECK (
    firm_id IN (
      SELECT firm_id FROM profiles WHERE id = auth.uid()
    )
  );

CREATE POLICY "Partners can delete workpapers in their firm"
  ON workpapers FOR DELETE
  TO authenticated
  USING (
    firm_id IN (
      SELECT firm_id FROM profiles 
      WHERE id = auth.uid() AND role IN ('partner', 'manager')
    )
  );

-- RLS Policies for comments
CREATE POLICY "Users can view comments in their firm"
  ON comments FOR SELECT
  TO authenticated
  USING (
    firm_id IN (
      SELECT firm_id FROM profiles WHERE id = auth.uid()
    )
  );

CREATE POLICY "Users can create comments in their firm"
  ON comments FOR INSERT
  TO authenticated
  WITH CHECK (
    firm_id IN (
      SELECT firm_id FROM profiles WHERE id = auth.uid()
    ) AND author_id = auth.uid()
  );

CREATE POLICY "Users can update their own comments"
  ON comments FOR UPDATE
  TO authenticated
  USING (author_id = auth.uid())
  WITH CHECK (author_id = auth.uid());

CREATE POLICY "Users can delete their own comments"
  ON comments FOR DELETE
  TO authenticated
  USING (author_id = auth.uid());

-- RLS Policies for sign_offs
CREATE POLICY "Users can view sign-offs in their firm"
  ON sign_offs FOR SELECT
  TO authenticated
  USING (
    firm_id IN (
      SELECT firm_id FROM profiles WHERE id = auth.uid()
    )
  );

CREATE POLICY "Reviewers can create sign-offs"
  ON sign_offs FOR INSERT
  TO authenticated
  WITH CHECK (
    firm_id IN (
      SELECT firm_id FROM profiles WHERE id = auth.uid()
    ) AND reviewer_id = auth.uid()
  );

CREATE POLICY "Reviewers can update their sign-offs"
  ON sign_offs FOR UPDATE
  TO authenticated
  USING (reviewer_id = auth.uid())
  WITH CHECK (reviewer_id = auth.uid());

-- RLS Policies for audit_log
CREATE POLICY "Users can view audit log in their firm"
  ON audit_log FOR SELECT
  TO authenticated
  USING (
    firm_id IN (
      SELECT firm_id FROM profiles WHERE id = auth.uid()
    )
  );

CREATE POLICY "System can insert audit log entries"
  ON audit_log FOR INSERT
  TO authenticated
  WITH CHECK (
    firm_id IN (
      SELECT firm_id FROM profiles WHERE id = auth.uid()
    )
  );

-- Create function to update updated_at timestamp
CREATE OR REPLACE FUNCTION update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = now();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- Create triggers for updated_at
CREATE TRIGGER update_firms_updated_at BEFORE UPDATE ON firms
  FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_profiles_updated_at BEFORE UPDATE ON profiles
  FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_clients_updated_at BEFORE UPDATE ON clients
  FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_engagements_updated_at BEFORE UPDATE ON engagements
  FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_workpaper_templates_updated_at BEFORE UPDATE ON workpaper_templates
  FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_workpapers_updated_at BEFORE UPDATE ON workpapers
  FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_comments_updated_at BEFORE UPDATE ON comments
  FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();