import type { User } from '../types';

// Minimal session persistence: only the logged-in user, NOT the data.
// All data is loaded fresh from Supabase on every login/app start.
const KEY = 'jj-fresh-session';

interface Session {
  currentUser: User | null;
  isAuthenticated: boolean;
}

export const loadSession = (): Session => {
  try {
    const raw = localStorage.getItem(KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (parsed && typeof parsed === 'object' && 'isAuthenticated' in parsed) {
        return parsed as Session;
      }
    }
  } catch {
    // ignore corrupt session
  }
  return { currentUser: null, isAuthenticated: false };
};

export const saveSession = (currentUser: User | null) => {
  try {
    localStorage.setItem(KEY, JSON.stringify({ currentUser, isAuthenticated: !!currentUser }));
  } catch {
    // storage unavailable
  }
};

export const clearSession = () => {
  try {
    localStorage.removeItem(KEY);
  } catch {
    // storage unavailable
  }
};