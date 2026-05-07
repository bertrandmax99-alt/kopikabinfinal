import React, { createContext, useContext, useEffect, useState, useCallback, useMemo } from 'react';
import { useUser, useClerk } from '@clerk/clerk-react';
import { supabase, AuthRecord } from '../supabase';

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
  const { user: clerkUser, isLoaded } = useUser();
  const { signOut: clerkSignOut } = useClerk();
  const [profile, setProfile] = useState<AuthRecord | null>(null);
  const [profileLoading, setProfileLoading] = useState(true);

  useEffect(() => {
    if (!isLoaded) return;

    if (!clerkUser) {
      setProfile(null);
      setProfileLoading(false);
      return;
    }

    const email = clerkUser.primaryEmailAddress?.emailAddress ?? '';

    const fetchProfile = async () => {
      setProfileLoading(true);

      // Try by Clerk user ID first (new users), then fall back to email (migrated users)
      let { data } = await supabase
        .from('profiles')
        .select('name, role, status')
        .eq('id', clerkUser.id)
        .maybeSingle();

      if (!data) {
        const { data: byEmail } = await supabase
          .from('profiles')
          .select('name, role, status')
          .eq('email', email)
          .maybeSingle();
        data = byEmail;
      }

      setProfile(
        data
          ? { id: clerkUser.id, email, name: data.name, role: data.role, status: data.status }
          : null,
      );
      setProfileLoading(false);
    };

    fetchProfile();
  }, [clerkUser, isLoaded]);

  const loading = !isLoaded || profileLoading;

  const userData: UserRole | null = useMemo(
    () =>
      profile
        ? { role: profile.role, name: profile.name, status: profile.status, email: profile.email }
        : null,
    [profile],
  );

  const signOut = useCallback(() => { clerkSignOut(); }, [clerkSignOut]);

  return (
    <AuthContext.Provider value={{ user: profile, userData, loading, signOut }}>
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => useContext(AuthContext);
