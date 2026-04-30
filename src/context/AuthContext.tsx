"use client";

import React, { createContext, useContext, useEffect, useState } from 'react';
import { supabase } from '@/lib/supabase';
import { User } from '@supabase/supabase-js';

interface AuthContextType {
  user: User | null;
  profile: any | null;
  loading: boolean;
  setProfile: (profile: any) => void;
}

const AuthContext = createContext<AuthContextType>({
  user: null,
  profile: null,
  loading: true,
  setProfile: () => {},
});

export const AuthProvider = ({ children }: { children: React.ReactNode }) => {
  const [user, setUser] = useState<User | null>(null);
  const [profile, setProfile] = useState<any | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let isMounted = true;

    const handleSession = async (session: any) => {
      if (!isMounted) return;
      
      if (session?.user) {
        setUser(session.user);
        
        // Optimistically set loading to false if we have a user
        // This allows the dashboard to start rendering while we fetch the profile
        setLoading(false);

        // Fetch profile in the background
        const { data: profileData, error: profileError } = await supabase
          .from('profiles')
          .select('*')
          .eq('id', session.user.id)
          .single();
        
        if (profileError && profileError.code === 'PGRST116') {
          // Create missing profile for OAuth users
          const { data: newProfile, error: createError } = await supabase
            .from('profiles')
            .insert([{
              id: session.user.id,
              full_name: session.user.user_metadata.full_name || session.user.email?.split('@')[0] || 'Scholar',
              class_level: '10',
              board: 'CBSE'
            }])
            .select()
            .single();
          
          if (isMounted && !createError) setProfile(newProfile);
        } else if (isMounted) {
          setProfile(profileData);
        }
      } else {
        if (isMounted) {
          setUser(null);
          setProfile(null);
          setLoading(false);
        }
      }
    };

    // Initial check
    supabase.auth.getSession().then(({ data: { session } }) => {
      handleSession(session);
    });

    // Listen for auth changes
    const { data: { subscription } } = supabase.auth.onAuthStateChange((_event, session) => {
      handleSession(session);
    });

    const handleCustomAuth = () => {
      supabase.auth.getSession().then(({ data: { session } }) => {
        handleSession(session);
      });
    };

    window.addEventListener('auth-change', handleCustomAuth);

    return () => {
      isMounted = false;
      subscription.unsubscribe();
      window.removeEventListener('auth-change', handleCustomAuth);
    };
  }, []);

  // Expose a helper to easily trigger re-eval
  const updateAuth = () => {
    window.dispatchEvent(new Event('auth-change'));
  };

  return (
    <AuthContext.Provider value={{ user, profile, loading, setProfile: (p) => { setProfile(p); updateAuth(); } }}>
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => useContext(AuthContext);
