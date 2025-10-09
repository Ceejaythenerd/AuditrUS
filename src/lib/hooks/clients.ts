import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { supabase } from '../supabase';
import { Database } from '../database.types';
import { logActivity } from '../activities';

export type Client = Database['public']['Tables']['clients']['Row'];

export const clientKeys = {
  all: ['clients'] as const,
  list: (firmId: string) => [...clientKeys.all, firmId] as const,
};

async function fetchClients(firmId: string): Promise<Client[]> {
  const { data, error } = await supabase
    .from('clients')
    .select('*')
    .eq('firm_id', firmId)
    .eq('is_archived', false)
    .order('created_at', { ascending: false });

  if (error) {
    throw error;
  }

  return (data as Client[]) ?? [];
}

export function useClients(firmId?: string) {
  return useQuery<Client[]>({
    queryKey: firmId ? clientKeys.list(firmId) : clientKeys.all,
    queryFn: () => fetchClients(firmId!),
    enabled: Boolean(firmId),
  });
}

interface CreateClientVariables {
  firmId: string;
  userId: string;
  name: string;
  industry?: string;
  fiscalYearEnd?: string;
}

export function useCreateClient() {
  const queryClient = useQueryClient();

  return useMutation<Client, Error, CreateClientVariables>({
    mutationFn: async ({ firmId, userId, name, industry, fiscalYearEnd }: CreateClientVariables) => {
      const { data, error } = await supabase
        .from('clients')
        .insert({
          firm_id: firmId,
          name,
          industry: industry || null,
          fiscal_year_end: fiscalYearEnd || null,
          created_by: userId,
        })
        .select()
        .single<Client>();

      if (error || !data) {
        throw error ?? new Error('Failed to create client');
      }

      await logActivity({
        firmId,
        profileId: userId,
        actionType: 'client_created',
        entityType: 'client',
        entityId: data.id,
        entityName: name,
      });

      return data;
    },
    onSuccess: (_createdClient: Client, variables: CreateClientVariables) => {
      queryClient.invalidateQueries({ queryKey: clientKeys.list(variables.firmId) });
    },
  });
}

interface UpdateClientVariables {
  firmId: string;
  userId: string;
  clientId: string;
  name: string;
  industry?: string;
  fiscalYearEnd?: string;
}

export function useUpdateClient() {
  const queryClient = useQueryClient();

  return useMutation<Client, Error, UpdateClientVariables>({
    mutationFn: async ({ firmId, userId, clientId, name, industry, fiscalYearEnd }: UpdateClientVariables) => {
      const { data, error } = await supabase
        .from('clients')
        .update({
          name,
          industry: industry || null,
          fiscal_year_end: fiscalYearEnd || null,
        })
        .eq('id', clientId)
        .eq('firm_id', firmId)
        .select('*')
        .single<Client>();

      if (error || !data) {
        throw error ?? new Error('Failed to update client');
      }

      await logActivity({
        firmId,
        profileId: userId,
        actionType: 'client_updated',
        entityType: 'client',
        entityId: clientId,
        entityName: name,
      });

      return data;
    },
    onSuccess: (_updatedClient, variables) => {
      queryClient.invalidateQueries({ queryKey: clientKeys.list(variables.firmId) });
    },
  });
}

interface DeleteClientVariables {
  firmId: string;
  userId: string;
  clientId: string;
  clientName: string;
}

export function useDeleteClient() {
  const queryClient = useQueryClient();

  return useMutation<void, Error, DeleteClientVariables>({
    mutationFn: async ({ firmId, userId, clientId, clientName }: DeleteClientVariables) => {
      const { error } = await supabase
        .from('clients')
        .update({ is_archived: true })
        .eq('id', clientId)
        .eq('firm_id', firmId);

      if (error) {
        throw error;
      }

      await logActivity({
        firmId,
        profileId: userId,
        actionType: 'client_archived',
        entityType: 'client',
        entityId: clientId,
        entityName: clientName,
      });
    },
    onSuccess: (_data, variables) => {
      queryClient.invalidateQueries({ queryKey: clientKeys.list(variables.firmId) });
    },
  });
}
