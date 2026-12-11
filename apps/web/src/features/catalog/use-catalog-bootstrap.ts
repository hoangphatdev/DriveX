import { useEffect, useState } from 'react';
import type { CatalogBootstrapDto } from '@drivex/shared';
import { apiGet } from '../../lib/api-client';

export function useCatalogBootstrap(): {
  catalog: CatalogBootstrapDto | null;
  loading: boolean;
  error: string | null;
} {
  const [catalog, setCatalog] = useState<CatalogBootstrapDto | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let active = true;

    apiGet<CatalogBootstrapDto>('/catalog/bootstrap')
      .then((data) => {
        if (active) {
          setCatalog(data);
          setError(null);
        }
      })
      .catch((cause: unknown) => {
        if (active) {
          setError(cause instanceof Error ? cause.message : 'Không thể tải danh mục.');
        }
      })
      .finally(() => {
        if (active) {
          setLoading(false);
        }
      });

    return () => {
      active = false;
    };
  }, []);

  return { catalog, loading, error };
}
