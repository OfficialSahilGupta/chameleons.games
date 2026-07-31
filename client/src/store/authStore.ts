import { create } from 'zustand';
import { persist } from 'zustand/middleware';

interface User {
  id: string;
  username: string;
  isGuest: boolean;
  isAdmin?: boolean;
  avatarUrl?: string;
  stats?: {
    gamesPlayed: number;
    gamesWon: number;
    timesCaughtAsChameleon: number;
    timesVotedCorrectly: number;
  };
}

interface AuthState {
  token: string | null;
  user: User | null;
  setAuth: (token: string, user: User) => void;
  updateUser: (user: Partial<User>) => void;
  logout: () => void;
}

export const useAuthStore = create<AuthState>()(
  persist(
    (set) => ({
      token: null,
      user: null,
      setAuth: (token, user) => set({ token, user }),
      updateUser: (updates) => set((state) => ({ user: state.user ? { ...state.user, ...updates } : null })),
      logout: () => {
        fetch((import.meta.env.PROD ? '' : `http://${window.location.hostname}:4001`) + '/api/auth/logout', { 
          method: 'POST', 
          credentials: 'include' 
        }).catch(() => {});
        set({ token: null, user: null });
      },
    }),
    {
      name: 'auth-storage',
    }
  )
);
