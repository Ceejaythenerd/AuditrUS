import { supabase } from './supabase';

export type NotificationType =
  | 'mention'
  | 'comment'
  | 'review_request'
  | 'review_completed'
  | 'assignment'
  | 'due_date'
  | 'general';

interface CreateNotificationParams {
  profileId: string;
  type: NotificationType;
  title: string;
  message: string;
  linkUrl?: string;
}

export async function createNotification({
  profileId,
  type,
  title,
  message,
  linkUrl,
}: CreateNotificationParams) {
  try {
    await supabase.from('notifications').insert({
      profile_id: profileId,
      type,
      title,
      message,
      link_url: linkUrl,
      is_read: false,
    });
  } catch (error) {
    console.error('Error creating notification:', error);
  }
}

export async function createBulkNotifications(notifications: CreateNotificationParams[]) {
  try {
    await supabase.from('notifications').insert(
      notifications.map((n) => ({
        profile_id: n.profileId,
        type: n.type,
        title: n.title,
        message: n.message,
        link_url: n.linkUrl,
        is_read: false,
      }))
    );
  } catch (error) {
    console.error('Error creating bulk notifications:', error);
  }
}
