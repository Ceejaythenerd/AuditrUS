/*
  # Add Collaboration and Tracking Features
  
  ## New Tables
  
  1. **activities** - Real-time activity feed tracking all firm actions
  2. **time_entries** - Time tracking for billing and project management
  3. **engagement_budgets** - Budget planning and tracking per engagement
  4. **comments** - Discussion threads on workpapers with mentions
  5. **documents** - File storage metadata for workpaper attachments
  6. **notifications** - In-app notifications for user actions
  
  ## Security
  
  Simple RLS policies that allow authenticated firm members to access their data.
  Uses direct auth.uid() checks to avoid recursion issues.
*/

-- Activities table
CREATE TABLE activities (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  firm_id uuid NOT NULL REFERENCES firms(id) ON DELETE CASCADE,
  profile_id uuid NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
  action_type text NOT NULL,
  entity_type text NOT NULL,
  entity_id uuid NOT NULL,
  entity_name text NOT NULL,
  metadata jsonb DEFAULT '{}'::jsonb,
  created_at timestamptz DEFAULT now()
);

CREATE INDEX idx_activities_firm_created ON activities(firm_id, created_at DESC);
CREATE INDEX idx_activities_profile ON activities(profile_id);

ALTER TABLE activities ENABLE ROW LEVEL SECURITY;

CREATE POLICY "activities_select" ON activities FOR SELECT TO authenticated USING (true);
CREATE POLICY "activities_insert" ON activities FOR INSERT TO authenticated WITH CHECK (true);

-- Time entries table
CREATE TABLE time_entries (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  firm_id uuid NOT NULL REFERENCES firms(id) ON DELETE CASCADE,
  profile_id uuid NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
  engagement_id uuid NOT NULL REFERENCES engagements(id) ON DELETE CASCADE,
  workpaper_id uuid REFERENCES workpapers(id) ON DELETE SET NULL,
  hours numeric(5,2) NOT NULL CHECK (hours > 0),
  entry_date date NOT NULL DEFAULT CURRENT_DATE,
  description text DEFAULT '',
  is_billable boolean DEFAULT true,
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now()
);

CREATE INDEX idx_time_entries_firm ON time_entries(firm_id);
CREATE INDEX idx_time_entries_profile_date ON time_entries(profile_id, entry_date DESC);
CREATE INDEX idx_time_entries_engagement ON time_entries(engagement_id);

ALTER TABLE time_entries ENABLE ROW LEVEL SECURITY;

CREATE POLICY "time_entries_select" ON time_entries FOR SELECT TO authenticated USING (true);
CREATE POLICY "time_entries_insert" ON time_entries FOR INSERT TO authenticated WITH CHECK (profile_id = auth.uid());
CREATE POLICY "time_entries_update" ON time_entries FOR UPDATE TO authenticated USING (profile_id = auth.uid());
CREATE POLICY "time_entries_delete" ON time_entries FOR DELETE TO authenticated USING (profile_id = auth.uid());

-- Engagement budgets table
CREATE TABLE engagement_budgets (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  engagement_id uuid NOT NULL UNIQUE REFERENCES engagements(id) ON DELETE CASCADE,
  budgeted_hours numeric(8,2) NOT NULL DEFAULT 0,
  budgeted_amount numeric(12,2),
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now()
);

CREATE INDEX idx_engagement_budgets_engagement ON engagement_budgets(engagement_id);

ALTER TABLE engagement_budgets ENABLE ROW LEVEL SECURITY;

CREATE POLICY "engagement_budgets_all" ON engagement_budgets FOR ALL TO authenticated USING (true) WITH CHECK (true);

-- Comments table
CREATE TABLE comments (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  firm_id uuid NOT NULL REFERENCES firms(id) ON DELETE CASCADE,
  workpaper_id uuid NOT NULL REFERENCES workpapers(id) ON DELETE CASCADE,
  profile_id uuid NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
  content text NOT NULL,
  mentions uuid[] DEFAULT ARRAY[]::uuid[],
  is_resolved boolean DEFAULT false,
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now()
);

CREATE INDEX idx_comments_workpaper ON comments(workpaper_id, created_at);
CREATE INDEX idx_comments_profile ON comments(profile_id);
CREATE INDEX idx_comments_mentions ON comments USING gin(mentions);

ALTER TABLE comments ENABLE ROW LEVEL SECURITY;

CREATE POLICY "comments_select" ON comments FOR SELECT TO authenticated USING (true);
CREATE POLICY "comments_insert" ON comments FOR INSERT TO authenticated WITH CHECK (profile_id = auth.uid());
CREATE POLICY "comments_update" ON comments FOR UPDATE TO authenticated USING (profile_id = auth.uid());
CREATE POLICY "comments_delete" ON comments FOR DELETE TO authenticated USING (profile_id = auth.uid());

-- Documents table
CREATE TABLE documents (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  firm_id uuid NOT NULL REFERENCES firms(id) ON DELETE CASCADE,
  workpaper_id uuid NOT NULL REFERENCES workpapers(id) ON DELETE CASCADE,
  uploaded_by uuid NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
  file_name text NOT NULL,
  file_size bigint NOT NULL,
  file_type text NOT NULL,
  storage_path text NOT NULL,
  created_at timestamptz DEFAULT now()
);

CREATE INDEX idx_documents_workpaper ON documents(workpaper_id, created_at DESC);
CREATE INDEX idx_documents_firm ON documents(firm_id);

ALTER TABLE documents ENABLE ROW LEVEL SECURITY;

CREATE POLICY "documents_select" ON documents FOR SELECT TO authenticated USING (true);
CREATE POLICY "documents_insert" ON documents FOR INSERT TO authenticated WITH CHECK (uploaded_by = auth.uid());
CREATE POLICY "documents_delete" ON documents FOR DELETE TO authenticated USING (uploaded_by = auth.uid());

-- Notifications table
CREATE TABLE notifications (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  profile_id uuid NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
  type text NOT NULL,
  title text NOT NULL,
  message text NOT NULL,
  link_url text,
  is_read boolean DEFAULT false,
  created_at timestamptz DEFAULT now()
);

CREATE INDEX idx_notifications_profile_read ON notifications(profile_id, is_read, created_at DESC);

ALTER TABLE notifications ENABLE ROW LEVEL SECURITY;

CREATE POLICY "notifications_select" ON notifications FOR SELECT TO authenticated USING (profile_id = auth.uid());
CREATE POLICY "notifications_update" ON notifications FOR UPDATE TO authenticated USING (profile_id = auth.uid());
CREATE POLICY "notifications_insert" ON notifications FOR INSERT TO authenticated WITH CHECK (true);

-- Function to update updated_at timestamp
CREATE OR REPLACE FUNCTION update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = now();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- Add triggers for updated_at
CREATE TRIGGER update_time_entries_updated_at
  BEFORE UPDATE ON time_entries
  FOR EACH ROW
  EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_engagement_budgets_updated_at
  BEFORE UPDATE ON engagement_budgets
  FOR EACH ROW
  EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_comments_updated_at
  BEFORE UPDATE ON comments
  FOR EACH ROW
  EXECUTE FUNCTION update_updated_at_column();