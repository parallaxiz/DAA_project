import React, { createContext, useContext, useEffect, useState } from 'react';
import { User, Session } from '@supabase/supabase-js';
import { supabase, isSupabaseConfigured } from '../lib/supabase.js';
import { Profile } from '@campusconnect/shared/types';

interface AuthContextType {
  user: User | null;
  session: Session | null;
  profile: Profile | null;
  loading: boolean;
  accessToken: string | null;
  getAuthHeaders: () => Promise<Record<string, string>>;
  updateDemoProfile: (patch: Partial<Profile>) => void;
  signInWithGoogle: () => Promise<void>;
  signInAsDemo: (role: 'admin' | 'driver' | 'rider') => void;
  signOut: () => Promise<void>;
  refreshProfile: () => Promise<void>;
  isDriver: boolean;
  isAdmin: boolean;
  isDemoUser: boolean;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

function getDemoTokenForProfile(profile?: Partial<Profile> | null): string {
  if (profile?.is_admin) return 'demo-admin-token';
  if (profile?.is_driver) return 'demo-driver-token';
  return 'demo-rider-token';
}

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [user, setUser] = useState<User | null>(null);
  const [session, setSession] = useState<Session | null>(null);
  const [profile, setProfile] = useState<Profile | null>(null);
  const [demoToken, setDemoToken] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [isDemoUser, setIsDemoUser] = useState(false);

  useEffect(() => {
    // 1. Check for stored demo session
    const storedDemo = localStorage.getItem('campusconnect_demo_session');
    if (storedDemo) {
      try {
        const parsed = JSON.parse(storedDemo);
        setUser(parsed.user);
        setProfile(parsed.profile);
        setDemoToken(parsed.accessToken || getDemoTokenForProfile(parsed.profile));
        setIsDemoUser(true);
        setLoading(false);
        return;
      } catch {
        localStorage.removeItem('campusconnect_demo_session');
      }
    }

    if (!isSupabaseConfigured) {
      setLoading(false);
      return;
    }

    // 2. Real Supabase Session Listener
    supabase.auth.getSession().then(({ data: { session } }) => {
      setSession(session);
      setUser(session?.user ?? null);
      if (session?.user) {
        fetchProfile(session.user.id);
      } else {
        setLoading(false);
      }
    });

    const { data: { subscription } } = supabase.auth.onAuthStateChange((_event, session) => {
      setSession(session);
      setUser(session?.user ?? null);
      if (session?.user) {
        fetchProfile(session.user.id);
      } else {
        setProfile(null);
        setLoading(false);
      }
    });

    return () => subscription.unsubscribe();
  }, []);

  const fetchProfile = async (userId: string) => {
    try {
      const { data, error } = await supabase
        .from('profiles')
        .select('*')
        .eq('id', userId)
        .maybeSingle();

      if (!error && data) {
        setProfile(data);
      }
    } catch (err) {
      console.warn('Profile fetch warning:', err);
    } finally {
      setLoading(false);
    }
  };

  const signInWithGoogle = async () => {
    if (!isSupabaseConfigured) {
      // Automatic seamless fallback to demo login if Supabase keys not set
      signInAsDemo('admin');
      return;
    }
    localStorage.removeItem('campusconnect_demo_session');
    setIsDemoUser(false);
    setDemoToken(null);
    const redirectUrl = `${window.location.origin}/auth/callback`;
    const { error } = await supabase.auth.signInWithOAuth({
      provider: 'google',
      options: {
        redirectTo: redirectUrl,
        queryParams: {
          access_type: 'offline',
          prompt: 'consent',
        },
      },
    });
    if (error) {
      throw error;
    }
  };

  const signInAsDemo = (role: 'admin' | 'driver' | 'rider') => {
    const isAdmin = role === 'admin';
    const isDriver = role === 'admin' || role === 'driver';
    const roleToken = isAdmin
      ? 'demo-admin-token'
      : isDriver
      ? 'demo-driver-token'
      : 'demo-rider-token';

    const demoUser: any = {
      id: isAdmin
        ? '00000000-0000-0000-0000-000000000001'
        : isDriver
        ? '00000000-0000-0000-0000-000000000008'
        : '00000000-0000-0000-0000-000000000009',
      email: isAdmin
        ? 'ved.m136@gmail.com'
        : isDriver
        ? 'kothrud.driver@campusconnect.vit.edu'
        : 'kondhwa.rider@campusconnect.vit.edu',
      user_metadata: {
        full_name: isAdmin ? 'Ved (Project Lead)' : isDriver ? 'Kothrud Driver' : 'Kondhwa Student',
      },
    };

    const demoProfile: Profile = {
      id: demoUser.id,
      email: demoUser.email,
      full_name: demoUser.user_metadata.full_name,
      department: 'Computer Engineering',
      is_driver: isDriver,
      is_admin: isAdmin,
      home_lat: isDriver ? 18.5074 : 18.4636,
      home_lng: isDriver ? 73.8077 : 73.8682,
      home_label: isDriver ? 'Paud Road, Kothrud' : 'Kondhwa Hill Road',
    };

    setUser(demoUser);
    setProfile(demoProfile);
    setDemoToken(roleToken);
    setIsDemoUser(true);
    localStorage.setItem(
      'campusconnect_demo_session',
      JSON.stringify({ user: demoUser, profile: demoProfile, accessToken: roleToken })
    );
  };

  const updateDemoProfile = (patch: Partial<Profile>) => {
    if (!user || !profile) return;
    const nextProfile: Profile = { ...profile, ...patch };
    const nextToken = getDemoTokenForProfile(nextProfile);
    setProfile(nextProfile);
    setDemoToken(nextToken);
    localStorage.setItem(
      'campusconnect_demo_session',
      JSON.stringify({ user, profile: nextProfile, accessToken: nextToken })
    );
  };

  const getAuthHeaders = async (): Promise<Record<string, string>> => {
    if (session?.access_token) {
      return { Authorization: `Bearer ${session.access_token}` };
    }
    if (!isDemoUser && isSupabaseConfigured) {
      const { data } = await supabase.auth.getSession();
      if (data.session?.access_token) {
        return { Authorization: `Bearer ${data.session.access_token}` };
      }
    }
    if (isDemoUser && demoToken) {
      return { Authorization: `Bearer ${demoToken}` };
    }
    return {};
  };

  const signOut = async () => {
    localStorage.removeItem('campusconnect_demo_session');
    setIsDemoUser(false);
    setDemoToken(null);
    setUser(null);
    setProfile(null);
    setSession(null);
    if (isSupabaseConfigured) {
      await supabase.auth.signOut();
    }
  };

  const refreshProfile = async () => {
    if (user && !isDemoUser) {
      await fetchProfile(user.id);
    }
  };

  const accessToken = session?.access_token || (isDemoUser ? demoToken : null);
  const isAdmin = profile?.is_admin === true || user?.email === 'ved.m136@gmail.com';
  const isDriver = profile?.is_driver === true || isAdmin;

  return (
    <AuthContext.Provider
      value={{
        user,
        session,
        profile,
        loading,
        accessToken,
        getAuthHeaders,
        updateDemoProfile,
        signInWithGoogle,
        signInAsDemo,
        signOut,
        refreshProfile,
        isDriver,
        isAdmin,
        isDemoUser,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = (): AuthContextType => {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
};

