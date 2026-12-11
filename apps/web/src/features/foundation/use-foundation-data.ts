import { useCallback, useEffect, useState } from 'react';
import type { CatalogBootstrapDto } from '@drivex/shared';
import { apiGet, ApiError } from '../../lib/api-client';

interface HealthPayload {
  status: 'ok';
  database: 'up';
  timestamp: string;
}

export interface FoundationData {
  catalog: CatalogBootstrapDto;
  health: HealthPayload;
  loadedAt: Date;
}

interface FoundationState {
  data: FoundationData | null;
  loading: boolean;
  error: string | null;
  reload: () => void;
}

export function useFoundationData(): FoundationState {
  const [data, setData] = useState<FoundationData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [nonce, setNonce] = useState(0);

  const reload = useCallback(() => {
    setNonce((value) => value + 1);
  }, []);

  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    setError(null);

    Promise.all([apiGet<CatalogBootstrapDto>('/catalog/bootstrap'), apiGet<HealthPayload>('/health')])
      .then(([catalog, health]) => {
        if (cancelled) return;
        setData({ catalog, health, loadedAt: new Date() });
      })
      .catch((cause: unknown) => {
        if (cancelled) return;
        setError(
          cause instanceof ApiError
            ? `${cause.message} (${cause.code})`
            : 'Không thể kết nối tới DriveX API.',
        );
      })
      .finally(() => {
        if (cancelled) return;
        setLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, [nonce]);

  return { data, loading, error, reload };
}
