import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { supabase } from '../supabase';
import { Database } from '../database.types';
import { logActivity } from '../activities';

export type Workpaper = Database['public']['Tables']['workpapers']['Row'];

export const workpaperKeys = {
  all: ['workpapers'] as const,
  list: (firmId: string, engagementId: string) => [...workpaperKeys.all, firmId, engagementId] as const,
  detail: (workpaperId: string) => [...workpaperKeys.all, workpaperId] as const,
};

async function fetchWorkpapers(firmId: string, engagementId: string) {
  const { data, error } = await supabase
    .from('workpapers')
    .select('*')
    .eq('firm_id', firmId)
    .eq('engagement_id', engagementId)
    .order('reference');

  if (error) {
    throw error;
  }

  return data ?? [];
}

export function useWorkpapers(firmId?: string, engagementId?: string) {
  return useQuery({
    queryKey: firmId && engagementId ? workpaperKeys.list(firmId, engagementId) : workpaperKeys.all,
    queryFn: () => fetchWorkpapers(firmId!, engagementId!),
    enabled: Boolean(firmId && engagementId),
  });
}

interface CreateWorkpaperVariables {
  firmId: string;
  engagementId: string;
  reference: string;
  title: string;
  preparedBy: string;
}

export function useCreateWorkpaper() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async ({ firmId, engagementId, reference, title, preparedBy }: CreateWorkpaperVariables) => {
      const { data, error } = await supabase
        .from('workpapers')
        .insert({
          firm_id: firmId,
          engagement_id: engagementId,
          reference,
          title,
          prepared_by: preparedBy,
          content: { text: '' },
        })
        .select()
        .single();

      if (error) {
        throw error;
      }

      return data;
    },
    onSuccess: (_data, variables) => {
      queryClient.invalidateQueries({ queryKey: workpaperKeys.list(variables.firmId, variables.engagementId) });
    },
  });
}

interface UpdateWorkpaperVariables {
  workpaperId: string;
  content: any;
  status: Workpaper['status'];
}

export function useUpdateWorkpaper() {
  return useMutation({
    mutationFn: async ({ workpaperId, content, status }: UpdateWorkpaperVariables) => {
      const { error } = await supabase
        .from('workpapers')
        .update({
          content,
          status,
          updated_at: new Date().toISOString(),
        })
        .eq('id', workpaperId);

      if (error) {
        throw error;
      }
    },
  });
}

interface UpdateWorkpaperMetaVariables {
  firmId: string;
  engagementId: string;
  workpaperId: string;
  profileId: string;
  reference: string;
  title: string;
}

export function useUpdateWorkpaperMeta() {
  const queryClient = useQueryClient();

  return useMutation<Workpaper, Error, UpdateWorkpaperMetaVariables>({
    mutationFn: async ({ firmId, engagementId, workpaperId, profileId, reference, title }) => {
      const { data, error } = await supabase
        .from('workpapers')
        .update({ reference, title, updated_at: new Date().toISOString() })
        .eq('id', workpaperId)
        .eq('firm_id', firmId)
        .eq('engagement_id', engagementId)
        .select('*')
        .single<Workpaper>();

      if (error || !data) {
        throw error ?? new Error('Failed to update workpaper');
      }

      await logActivity({
        firmId,
        profileId,
        actionType: 'workpaper_updated',
        entityType: 'workpaper',
        entityId: workpaperId,
        entityName: title,
      });

      return data;
    },
    onSuccess: (_data, variables) => {
      queryClient.invalidateQueries({ queryKey: workpaperKeys.list(variables.firmId, variables.engagementId) });
    },
  });
}

interface DeleteWorkpaperVariables {
  firmId: string;
  engagementId: string;
  workpaperId: string;
  profileId: string;
  workpaperTitle: string;
}

export function useDeleteWorkpaper() {
  const queryClient = useQueryClient();

  return useMutation<void, Error, DeleteWorkpaperVariables>({
    mutationFn: async ({ firmId, engagementId, workpaperId, profileId, workpaperTitle }) => {
      const { error } = await supabase
        .from('workpapers')
        .delete()
        .eq('id', workpaperId)
        .eq('firm_id', firmId)
        .eq('engagement_id', engagementId);

      if (error) {
        throw error;
      }

      await logActivity({
        firmId,
        profileId,
        actionType: 'workpaper_deleted',
        entityType: 'workpaper',
        entityId: workpaperId,
        entityName: workpaperTitle,
      });
    },
    onSuccess: (_data, variables) => {
      queryClient.invalidateQueries({ queryKey: workpaperKeys.list(variables.firmId, variables.engagementId) });
    },
  });
}
