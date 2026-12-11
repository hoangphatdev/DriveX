import { createContext, useContext } from 'react';
import type { CurrentUserDto } from '@drivex/shared';

export interface LoginInput {
  email: string;
  password: string;
}

export interface RegisterInput {
  fullName: string;
  email: string;
  phone: string;
  password: string;
  role: 'BUYER' | 'INDIVIDUAL_SELLER' | 'DEALER';
  provinceId?: string;
  seller?: {
    sellerType?: 'INDIVIDUAL' | 'DEALERSHIP';
    showroomName?: string;
    showroomAddress?: string;
    bio?: string;
  };
}

export interface AuthContextValue {
  user: CurrentUserDto | null;
  loading: boolean;
  login: (input: LoginInput) => Promise<void>;
  register: (input: RegisterInput) => Promise<void>;
  logout: () => Promise<void>;
  refreshUser: () => Promise<void>;
}

export const AuthContext = createContext<AuthContextValue | null>(null);

export function useAuth(): AuthContextValue {
  const context = useContext(AuthContext);

  if (!context) {
    throw new Error('useAuth must be used inside AuthProvider.');
  }

  return context;
}
