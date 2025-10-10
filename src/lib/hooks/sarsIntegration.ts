import { useCallback, useEffect, useMemo, useState } from 'react';

export type SarsCredentials = {
  taxNumber: string;
  clientId: string;
  clientSecret: string;
};

export type SarsIntegrationState = {
  connected: boolean;
  sandbox: boolean;
  lastSync?: string;
  error?: string;
  credentials?: SarsCredentials;
};

const STORAGE_KEY = 'auditrus.sars.integration';
const SARS_API_BASE = import.meta.env.VITE_SARS_API_BASE as string | undefined;

function readStoredState(): SarsIntegrationState {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) {
      return { connected: false, sandbox: !SARS_API_BASE };
    }
    const parsed = JSON.parse(raw) as SarsIntegrationState;
    return {
      connected: parsed.connected ?? false,
      sandbox: parsed.sandbox ?? !SARS_API_BASE,
      lastSync: parsed.lastSync,
      credentials: parsed.credentials,
      error: undefined,
    };
  } catch (error) {
    console.warn('Unable to read stored SARS integration state', error);
    return { connected: false, sandbox: !SARS_API_BASE };
  }
}

async function pingSars(credentials: SarsCredentials) {
  if (!SARS_API_BASE) {
    await new Promise((resolve) => setTimeout(resolve, 800));
    return { sandbox: true };
  }

  const response = await fetch(`${SARS_API_BASE.replace(/\/$/, '')}/integrations/test`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      taxNumber: credentials.taxNumber,
      clientId: credentials.clientId,
      clientSecret: credentials.clientSecret,
    }),
  });

  if (!response.ok) {
    const message = await response.text();
    throw new Error(message || 'SARS API rejected the supplied credentials.');
  }

  return { sandbox: false };
}

async function syncWithSars() {
  if (!SARS_API_BASE) {
    await new Promise((resolve) => setTimeout(resolve, 1000));
    return { sandbox: true };
  }

  const response = await fetch(`${SARS_API_BASE.replace(/\/$/, '')}/integrations/sync`, {
    method: 'POST',
  });

  if (!response.ok) {
    const message = await response.text();
    throw new Error(message || 'SARS API sync failed.');
  }

  return { sandbox: false };
}

export function useSarsIntegration() {
  const [state, setState] = useState<SarsIntegrationState>(() => readStoredState());
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    setState((previous) => ({ ...previous, sandbox: !SARS_API_BASE }));
  }, []);

  const persistState = useCallback((nextState: SarsIntegrationState) => {
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(nextState));
    } catch (error) {
      console.warn('Unable to persist SARS integration state', error);
    }
  }, []);

  const connect = useCallback(
    async (credentials: SarsCredentials) => {
      setLoading(true);
      try {
        const result = await pingSars(credentials);
        const nextState: SarsIntegrationState = {
          connected: true,
          sandbox: result.sandbox,
          lastSync: new Date().toISOString(),
          credentials,
          error: undefined,
        };
        setState(nextState);
        persistState(nextState);
        return nextState;
      } catch (error: any) {
        const nextState: SarsIntegrationState = {
          connected: false,
          sandbox: !SARS_API_BASE,
          error: error?.message ?? 'Unable to connect to SARS at this time.',
        };
        setState(nextState);
        persistState(nextState);
        throw error;
      } finally {
        setLoading(false);
      }
    },
    [persistState],
  );

  const disconnect = useCallback(() => {
    const nextState: SarsIntegrationState = {
      connected: false,
      sandbox: !SARS_API_BASE,
    };
    setState(nextState);
    try {
      window.localStorage.removeItem(STORAGE_KEY);
    } catch (error) {
      console.warn('Unable to clear SARS integration state', error);
    }
  }, []);

  const sync = useCallback(async () => {
    if (!state.connected) {
      throw new Error('Connect to SARS before syncing.');
    }
    setLoading(true);
    try {
      const result = await syncWithSars();
      const nextState: SarsIntegrationState = {
        ...state,
        sandbox: result.sandbox,
        lastSync: new Date().toISOString(),
        error: undefined,
      };
      setState(nextState);
      persistState(nextState);
      return nextState.lastSync;
    } catch (error: any) {
      const message = error?.message ?? 'Unable to sync with SARS currently.';
      setState((previous) => ({ ...previous, error: message }));
      throw error;
    } finally {
      setLoading(false);
    }
  }, [persistState, state]);

  const refresh = useCallback(() => {
    setState(readStoredState());
  }, []);

  const statusText = useMemo(() => {
    if (state.connected) {
      return state.sandbox
        ? 'Connected (sandbox mode)'
        : 'Connected to SARS';
    }
    return 'Not connected';
  }, [state.connected, state.sandbox]);

  return {
    state,
    loading,
    connect,
    disconnect,
    sync,
    refresh,
    statusText,
    sandbox: state.sandbox,
  };
}
