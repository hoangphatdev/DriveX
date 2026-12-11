import { useCallback, useEffect, useMemo, useState, type ReactElement, type ReactNode } from 'react';
import type { AuthSessionDto, CurrentUserDto } from '@drivex/shared';
import { apiGet, apiPost } from '../../lib/api-client';
import {
  AuthContext,
  type LoginInput,
  type RegisterInput,
} from './auth-context';

export function AuthProvider({ children }: { children: ReactNode }): ReactElement {
  const [user, setUser] = useState<CurrentUserDto | null>(null);
  const [loading, setLoading] = useState(true);

  const refreshUser = useCallback(async () => {
    try {
      setUser(await apiGet<CurrentUserDto>('/me'));
    } catch {
      setUser(null);
    }
  }, []);

  useEffect(() => {
    let active = true;

    apiGet<CurrentUserDto>('/me')
      .then((current) => {
        if (active) {
          setUser(current);
        }
      })
      .catch(() => {
        if (active) {
          setUser(null);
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

  const login = useCallback(async (input: LoginInput) => {
    await apiPost<AuthSessionDto>('/auth/login', input);
    setUser(await apiGet<CurrentUserDto>('/me'));
  }, []);

  const register = useCallback(async (input: RegisterInput) => {
    await apiPost<AuthSessionDto>('/auth/register', input);
    setUser(await apiGet<CurrentUserDto>('/me'));
  }, []);

  const logout = useCallback(async () => {
    try {
      await apiPost('/auth/logout');
    } finally {
      setUser(null);
    }
  }, []);

  const value = useMemo(
    () => ({ user, loading, login, register, logout, refreshUser }),
    [user, loading, login, register, logout, refreshUser],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}
