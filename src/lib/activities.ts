import { supabase } from './supabase';

export type ActivityType =
  | 'workpaper_created'
  | 'workpaper_updated'
  | 'workpaper_deleted'
  | 'engagement_created'
  | 'engagement_updated'
  | 'engagement_deleted'
  | 'client_created'
  | 'client_updated'
  | 'client_archived'
  | 'review_completed'
  | 'comment_added'
  | 'team_member_added'
  | 'time_entry_added'
  | 'document_uploaded';

export type EntityType = 'workpaper' | 'engagement' | 'client' | 'comment' | 'time_entry' | 'document';

interface LogActivityParams {
  firmId: string;
  profileId: string;
  actionType: ActivityType;
  entityType: EntityType;
  entityId: string;
  entityName: string;
  metadata?: Record<string, any>;
}

export async function logActivity({
  firmId,
  profileId,
  actionType,
  entityType,
  entityId,
  entityName,
  metadata = {},
}: LogActivityParams) {
  try {
    await supabase.from('activities').insert({
      firm_id: firmId,
      profile_id: profileId,
      action_type: actionType,
      entity_type: entityType,
      entity_id: entityId,
      entity_name: entityName,
      metadata,
    });
  } catch (error) {
    console.error('Error logging activity:', error);
  }
}
