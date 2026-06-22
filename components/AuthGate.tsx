import React, { useEffect, useState } from 'react';
import type { Session } from '@supabase/supabase-js';
import { supabase, isSupabaseConfigured } from '../lib/supabase';
import { Login } from './Login';

// Temporary login bypass: set VITE_DISABLE_AUTH=true in .env.local to skip the
// login screen and go straight into the CRM. MUST be removed (or set false)
// before deploying to production so access stays gated. See DEPLOY.md.
const authDisabled = import.meta.env.VITE_DISABLE_AUTH === 'true';

// Gates the whole app behind Supabase Auth. When Supabase isn't configured
// (local/mock dev) there's no auth backend, so we let the app through.
export const AuthGate: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [session, setSession] = useState<Session | null>(null);
  const [loading, setLoading] = useState(isSupabaseConfigured && !authDisabled);

  useEffect(() => {
    if (authDisabled || !isSupabaseConfigured || !supabase) return;
    supabase.auth.getSession().then(({ data }) => {
      setSession(data.session);
      setLoading(false);
    });
    const { data: sub } = supabase.auth.onAuthStateChange((_event, s) => setSession(s));
    return () => sub.subscription.unsubscribe();
  }, []);

  if (authDisabled || !isSupabaseConfigured) return <>{children}</>;

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-slate-50 text-slate-400 text-sm">
        טוען…
      </div>
    );
  }

  if (!session) return <Login />;

  return <>{children}</>;
};
