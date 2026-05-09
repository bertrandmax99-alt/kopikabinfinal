import React, { createContext, useContext, useEffect, useState, useCallback, useMemo } from 'react';
import { authClient } from '../lib/auth-client';
import { AuthRecord } from '../supabase';
import { apiRequest } from '../services/api';

export interface UserRole {
  role: 'admin' | 'kurir' | null;
  name: string;
  status: string;
  email: string;
}

interface AuthContextType {
  user: AuthRecord | null;
  userData: UserRole | null;
  loading: boolean;
  signOut: () => void;
}

const AuthContext = createContext<AuthContextType>({
  user: null,
  userData: null,
  loading: true,
  signOut: () => {},
});

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const { data: session, isPending } = authClient.useSession();
  const [profile, setProfile] = useState<AuthRecord | null>(null);
  const [profileLoading, setProfileLoading] = useState(true);

  useEffect(() => {
    if (isPending) return;

    if (!session?.user) {
      setProfile(null);
      setProfileLoading(false);
      return;
    }

    const fetchProfile = async () => {
      setProfileLoading(true);
      try {
        const data = await apiRequest<AuthRecord>('/api/me');
        setProfile(data);
      } catch {
        setProfile(null);
      } finally {
        setProfileLoading(false);
      }
    };

    fetchProfile();
  }, [session?.user?.id, isPending]);

  const loading = isPending || profileLoading;

  const userData: UserRole | null = useMemo(
    () =>
      profile
        ? { role: profile.role, name: profile.name, status: profile.status, email: profile.email }
        : null,
    [profile],
  );

  const signOut = useCallback(async () => {
    await authClient.signOut();
  }, []);

  return (
    <AuthContext.Provider value={{ user: profile, userData, loading, signOut }}>
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => useContext(AuthContext);
