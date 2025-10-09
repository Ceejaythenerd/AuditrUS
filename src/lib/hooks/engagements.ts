import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { supabase } from '../supabase';
import { Database } from '../database.types';
import { logActivity } from '../activities';

export type Engagement = Database['public']['Tables']['engagements']['Row'] & {
  clients?: { name: string } | null;
  profiles?: { full_name: string } | null;
};

export const engagementKeys = {
  all: ['engagements'] as const,
  list: (firmId: string, clientId?: string) =>
    clientId ? ([...engagementKeys.all, firmId, clientId] as const) : ([...engagementKeys.all, firmId] as const),
};

async function fetchEngagements(firmId: string, clientId?: string): Promise<Engagement[]> {
  let query = supabase
    .from('engagements')
    .select(
      `*,
      clients:client_id (name),
      profiles:engagement_partner_id (full_name)
      `
    )
    .eq('firm_id', firmId)
    .order('created_at', { ascending: false });

  if (clientId) {
    query = query.eq('client_id', clientId);
  }

  const { data, error } = await query;

  if (error) {
    throw error;
  }

  return (data as Engagement[]) ?? [];
}

interface UpdateEngagementVariables {
  firmId: string;
  engagementId: string;
  name: string;
  periodStart: string;
  periodEnd: string;
  status: Database['public']['Tables']['engagements']['Row']['status'];
  partnerId?: string;
  clientId?: string;
  profileId: string;
}

export function useUpdateEngagement() {
  const queryClient = useQueryClient();

  return useMutation<Engagement, Error, UpdateEngagementVariables>({
    mutationFn: async ({ firmId, engagementId, name, periodStart, periodEnd, status, partnerId, clientId, profileId }) => {
      let query = supabase
        .from('engagements')
        .update({
          name,
          period_start: periodStart,
          period_end: periodEnd,
          status,
          engagement_partner_id: partnerId || null,
          updated_at: new Date().toISOString(),
        })
        .eq('id', engagementId)
        .eq('firm_id', firmId);

      if (clientId) {
        query = query.eq('client_id', clientId);
      }

      const { data, error } = await query
        .select(
          `*,
          clients:client_id (name),
          profiles:engagement_partner_id (full_name)
        `
        )
        .single<Engagement>();

      if (error || !data) {
        throw error ?? new Error('Failed to update engagement');
      }

      await logActivity({
        firmId,
        profileId,
        actionType: 'engagement_updated',
        entityType: 'engagement',
        entityId: engagementId,
        entityName: name,
      });

      return data;
    },
    onSuccess: (_data, variables) => {
      queryClient.invalidateQueries({ queryKey: engagementKeys.list(variables.firmId, variables.clientId) });
      queryClient.invalidateQueries({ queryKey: engagementKeys.list(variables.firmId, undefined) });
    },
  });
}

interface DeleteEngagementVariables {
  firmId: string;
  engagementId: string;
  clientId?: string;
  profileId: string;
  engagementName: string;
}

export function useDeleteEngagement() {
  const queryClient = useQueryClient();

  return useMutation<void, Error, DeleteEngagementVariables>({
    mutationFn: async ({ firmId, engagementId, clientId, profileId, engagementName }) => {
      let query = supabase
        .from('engagements')
        .delete()
        .eq('id', engagementId)
        .eq('firm_id', firmId);

      if (clientId) {
        query = query.eq('client_id', clientId);
      }

      const { error } = await query;

      if (error) {
        throw error;
      }

      await logActivity({
        firmId,
        profileId,
        actionType: 'engagement_deleted',
        entityType: 'engagement',
        entityId: engagementId,
        entityName: engagementName,
      });
    },
    onSuccess: (_data, variables) => {
      queryClient.invalidateQueries({ queryKey: engagementKeys.list(variables.firmId, variables.clientId) });
    },
  });
}
export function useEngagements(firmId?: string, clientId?: string) {
  return useQuery<Engagement[]>({
    queryKey: firmId ? engagementKeys.list(firmId, clientId) : engagementKeys.all,
    queryFn: () => fetchEngagements(firmId!, clientId),
    enabled: Boolean(firmId),
  });
}

interface CreateEngagementVariables {
  firmId: string;
  clientId: string;
  name: string;
  periodStart: string;
  periodEnd: string;
  partnerId?: string;
  createdBy: string;
}

export function useCreateEngagement() {
  const queryClient = useQueryClient();

  return useMutation<Engagement, Error, CreateEngagementVariables>({
    mutationFn: async ({ firmId, clientId, name, periodStart, periodEnd, partnerId, createdBy }: CreateEngagementVariables) => {
      const { data, error } = await supabase
        .from('engagements')
        .insert({
          firm_id: firmId,
          client_id: clientId,
          name,
          period_start: periodStart,
          period_end: periodEnd,
          engagement_partner_id: partnerId || null,
          status: 'planning',
        })
        .select(
          `*,
          clients:client_id (name),
          profiles:engagement_partner_id (full_name)
        `
        )
        .single<Engagement>();

      if (error || !data) {
        throw error ?? new Error('Failed to create engagement');
      }

      await logActivity({
        firmId,
        profileId: createdBy,
        actionType: 'engagement_created',
        entityType: 'engagement',
        entityId: data.id,
        entityName: name,
      });

      return data;
    },
    onSuccess: (_createdEngagement: Engagement, variables: CreateEngagementVariables) => {
      queryClient.invalidateQueries({ queryKey: engagementKeys.list(variables.firmId, variables.clientId) });
    },
  });
}
