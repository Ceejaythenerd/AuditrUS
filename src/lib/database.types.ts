export type Json =
  | string
  | number
  | boolean
  | null
  | { [key: string]: Json | undefined }
  | Json[]

export type Database = {
  public: {
    Tables: {
      audit_log: {
        Row: {
          id: string
          firm_id: string
          user_id: string | null
          entity_type: string
          entity_id: string
          action: string
          changes: Json
          created_at: string
        }
        Insert: {
          id?: string
          firm_id: string
          user_id?: string | null
          entity_type: string
          entity_id: string
          action: string
          changes?: Json
          created_at?: string
        }
        Update: {
          id?: string
          firm_id?: string
          user_id?: string | null
          entity_type?: string
          entity_id?: string
          action?: string
          changes?: Json
          created_at?: string
        }
      }
      clients: {
        Row: {
          id: string
          firm_id: string
          name: string
          industry: string | null
          fiscal_year_end: string | null
          is_archived: boolean
          created_by: string | null
          created_at: string
          updated_at: string
        }
        Insert: {
          id?: string
          firm_id: string
          name: string
          industry?: string | null
          fiscal_year_end?: string | null
          is_archived?: boolean
          created_by?: string | null
          created_at?: string
          updated_at?: string
        }
        Update: {
          id?: string
          firm_id?: string
          name?: string
          industry?: string | null
          fiscal_year_end?: string | null
          is_archived?: boolean
          created_by?: string | null
          created_at?: string
          updated_at?: string
        }
      }
      comments: {
        Row: {
          id: string
          firm_id: string
          workpaper_id: string
          parent_id: string | null
          author_id: string
          content: string
          is_resolved: boolean
          created_at: string
          updated_at: string
        }
        Insert: {
          id?: string
          firm_id: string
          workpaper_id: string
          parent_id?: string | null
          author_id: string
          content: string
          is_resolved?: boolean
          created_at?: string
          updated_at?: string
        }
        Update: {
          id?: string
          firm_id?: string
          workpaper_id?: string
          parent_id?: string | null
          author_id?: string
          content?: string
          is_resolved?: boolean
          created_at?: string
          updated_at?: string
        }
      }
      engagements: {
        Row: {
          id: string
          firm_id: string
          client_id: string
          name: string
          period_start: string
          period_end: string
          status: 'planning' | 'fieldwork' | 'review' | 'complete'
          engagement_partner_id: string | null
          manager_id: string | null
          settings: Json
          created_at: string
          updated_at: string
        }
        Insert: {
          id?: string
          firm_id: string
          client_id: string
          name: string
          period_start: string
          period_end: string
          status?: 'planning' | 'fieldwork' | 'review' | 'complete'
          engagement_partner_id?: string | null
          manager_id?: string | null
          settings?: Json
          created_at?: string
          updated_at?: string
        }
        Update: {
          id?: string
          firm_id?: string
          client_id?: string
          name?: string
          period_start?: string
          period_end?: string
          status?: 'planning' | 'fieldwork' | 'review' | 'complete'
          engagement_partner_id?: string | null
          manager_id?: string | null
          settings?: Json
          created_at?: string
          updated_at?: string
        }
      }
      firms: {
        Row: {
          id: string
          name: string
          slug: string
          logo_url: string | null
          settings: Json
          created_at: string
          updated_at: string
        }
        Insert: {
          id?: string
          name: string
          slug: string
          logo_url?: string | null
          settings?: Json
          created_at?: string
          updated_at?: string
        }
        Update: {
          id?: string
          name?: string
          slug?: string
          logo_url?: string | null
          settings?: Json
          created_at?: string
          updated_at?: string
        }
      }
      profiles: {
        Row: {
          id: string
          firm_id: string | null
          email: string
          full_name: string
          role: 'admin' | 'partner' | 'manager' | 'senior' | 'staff'
          avatar_url: string | null
          signature_url: string | null
          is_active: boolean
          created_at: string
          updated_at: string
        }
        Insert: {
          id: string
          firm_id?: string | null
          email: string
          full_name: string
          role?: 'admin' | 'partner' | 'manager' | 'senior' | 'staff'
          avatar_url?: string | null
          signature_url?: string | null
          is_active?: boolean
          created_at?: string
          updated_at?: string
        }
        Update: {
          id?: string
          firm_id?: string | null
          email?: string
          full_name?: string
          role?: 'admin' | 'partner' | 'manager' | 'senior' | 'staff'
          avatar_url?: string | null
          signature_url?: string | null
          is_active?: boolean
          created_at?: string
          updated_at?: string
        }
      }
      sign_offs: {
        Row: {
          id: string
          firm_id: string
          workpaper_id: string
          reviewer_id: string
          status: 'pending' | 'approved' | 'rejected'
          notes: string | null
          signed_at: string | null
        }
        Insert: {
          id?: string
          firm_id: string
          workpaper_id: string
          reviewer_id: string
          status?: 'pending' | 'approved' | 'rejected'
          notes?: string | null
          signed_at?: string | null
        }
        Update: {
          id?: string
          firm_id?: string
          workpaper_id?: string
          reviewer_id?: string
          status?: 'pending' | 'approved' | 'rejected'
          notes?: string | null
          signed_at?: string | null
        }
      }
      trial_balances: {
        Row: {
          id: string
          firm_id: string
          engagement_id: string
          account_code: string
          account_name: string
          account_category: string | null
          debit_balance: number
          credit_balance: number
          mapped_to: string | null
          imported_at: string
        }
        Insert: {
          id?: string
          firm_id: string
          engagement_id: string
          account_code: string
          account_name: string
          account_category?: string | null
          debit_balance?: number
          credit_balance?: number
          mapped_to?: string | null
          imported_at?: string
        }
        Update: {
          id?: string
          firm_id?: string
          engagement_id?: string
          account_code?: string
          account_name?: string
          account_category?: string | null
          debit_balance?: number
          credit_balance?: number
          mapped_to?: string | null
          imported_at?: string
        }
      }
      workpaper_templates: {
        Row: {
          id: string
          firm_id: string | null
          name: string
          category: string
          content: Json
          instructions: string | null
          is_system: boolean
          created_by: string | null
          created_at: string
          updated_at: string
        }
        Insert: {
          id?: string
          firm_id?: string | null
          name: string
          category: string
          content?: Json
          instructions?: string | null
          is_system?: boolean
          created_by?: string | null
          created_at?: string
          updated_at?: string
        }
        Update: {
          id?: string
          firm_id?: string | null
          name?: string
          category?: string
          content?: Json
          instructions?: string | null
          is_system?: boolean
          created_by?: string | null
          created_at?: string
          updated_at?: string
        }
      }
      workpapers: {
        Row: {
          id: string
          firm_id: string
          engagement_id: string
          template_id: string | null
          reference: string
          title: string
          content: Json
          status: 'draft' | 'prepared' | 'in_review' | 'changes_requested' | 'approved'
          prepared_by: string | null
          reviewed_by: string | null
          hours_spent: number
          version: number
          created_at: string
          updated_at: string
        }
        Insert: {
          id?: string
          firm_id: string
          engagement_id: string
          template_id?: string | null
          reference: string
          title: string
          content?: Json
          status?: 'draft' | 'prepared' | 'in_review' | 'changes_requested' | 'approved'
          prepared_by?: string | null
          reviewed_by?: string | null
          hours_spent?: number
          version?: number
          created_at?: string
          updated_at?: string
        }
        Update: {
          id?: string
          firm_id?: string
          engagement_id?: string
          template_id?: string | null
          reference?: string
          title?: string
          content?: Json
          status?: 'draft' | 'prepared' | 'in_review' | 'changes_requested' | 'approved'
          prepared_by?: string | null
          reviewed_by?: string | null
          hours_spent?: number
          version?: number
          created_at?: string
          updated_at?: string
        }
      }
    }
    Views: {
      [_ in never]: never
    }
    Functions: {
      [_ in never]: never
    }
    Enums: {
      user_role: 'admin' | 'partner' | 'manager' | 'senior' | 'staff'
      engagement_status: 'planning' | 'fieldwork' | 'review' | 'complete'
      workpaper_status: 'draft' | 'prepared' | 'in_review' | 'changes_requested' | 'approved'
      sign_off_status: 'pending' | 'approved' | 'rejected'
    }
  }
}
