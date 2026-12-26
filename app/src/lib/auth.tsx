import React, { createContext, useContext, useEffect, useState } from 'react';
import type { Session } from '@supabase/supabase-js';
import { supabase } from './supabase';
import type { Settings } from './types';
import { applyBrandColors } from '../components/Brand';

type Ctx = {
  session: Session | null;
  loading: boolean;
  settings: Settings | null;
  profile: { full_name: string | null } | null;
  refreshSettings: () => Promise<void>;
  signOut: () => Promise<void>;
};

const AuthCtx = createContext<Ctx>({
  session: null, loading: true, settings: null, profile: null,
  refreshSettings: async () => {}, signOut: async () => {},
});

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [session, setSession] = useState<Session | null>(null);
  const [loading, setLoading] = useState(true);
  const [settings, setSettings] = useState<Settings | null>(null);
  const [profile, setProfile] = useState<{ full_name: string | null } | null>(null);

  async function loadSettings() {
    const { data } = await supabase.from('settings').select('*').eq('id', 1).maybeSingle();
    if (data) {
      setSettings(data as Settings);
      applyBrandColors((data as any).brand_color, (data as any).accent_color);
    }
  }
  async function loadProfile() {
    const { data } = await supabase.from('profiles').select('full_name').maybeSingle();
    if (data) setProfile(data as any);
  }

  useEffect(() => {
    supabase.auth.getSession().then(({ data }) => {
      setSession(data.session);
      setLoading(false);
    });
    const { data: sub } = supabase.auth.onAuthStateChange((_e, s) => setSession(s));
    return () => sub.subscription.unsubscribe();
  }, []);

  useEffect(() => {
    if (session) { loadSettings(); loadProfile(); }
  }, [session]);

  return (
    <AuthCtx.Provider
      value={{
        session, loading, settings, profile,
        refreshSettings: loadSettings,
        signOut: async () => { await supabase.auth.signOut(); },
      }}
    >
      {children}
    </AuthCtx.Provider>
  );
}

export function useAuth() { return useContext(AuthCtx); }
