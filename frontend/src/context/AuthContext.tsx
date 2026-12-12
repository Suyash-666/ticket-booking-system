import { createContext, useContext, useMemo, useState, type ReactNode } from 'react';
import { api } from '../lib/api';
import type { User } from '../types';
type AuthValue = { user: User | null; loading: boolean; login: (email: string, password: string) => Promise<void>; register: (name: string, email: string, password: string) => Promise<void>; logout: () => void };
const Context = createContext<AuthValue | null>(null);
export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(() => { const raw = localStorage.getItem('gather_user'); return raw ? JSON.parse(raw) : null; });
  async function accept(path: string, data: unknown) { const result = await api<{ accessToken: string; user: User }>(path, { method: 'POST', body: JSON.stringify(data) }); localStorage.setItem('gather_token', result.accessToken); localStorage.setItem('gather_user', JSON.stringify(result.user)); setUser(result.user); }
  const value = useMemo<AuthValue>(() => ({ user, loading: false, login: (email, password) => accept('/auth/login', { email, password }), register: (name, email, password) => accept('/auth/register', { name, email, password }), logout: () => { localStorage.removeItem('gather_token'); localStorage.removeItem('gather_user'); setUser(null); } }), [user]);
  return <Context.Provider value={value}>{children}</Context.Provider>;
}
export function useAuth() { const value = useContext(Context); if (!value) throw new Error('useAuth must be used within AuthProvider'); return value; }
