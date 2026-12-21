import { createContext, use, useEffect, useMemo, useState } from 'react';
import { supabase } from './supabase.js';

const AuthContext = createContext(null);
export const useAuth = () => use(AuthContext);

export function AuthProvider({ children }) {
  const [session, setSession] = useState(undefined); // undefined while loading
  useEffect(() => {
    supabase.auth.getSession().then(({ data }) => setSession(data.session ?? null));
    const { data } = supabase.auth.onAuthStateChange((event, s) => {
      if (event === 'SIGNED_OUT') sessionStorage.clear(); // drafts hold personal data
      setSession(s);
    });
    return () => data.subscription.unsubscribe();
  }, []);
  // Keyed on the user, so token refreshes do not re-render the app.
  const user = session?.user ?? null;
  const value = useMemo(() => ({ user, loading: session === undefined }), [user?.id, session === undefined]);
  return <AuthContext value={value}>{children}</AuthContext>;
}
