import { useEffect, useState } from 'react';
import { supabase } from './supabase.js';
import DemoApp from './demo/DemoApp.jsx';
import RealApp from './real/RealApp.jsx';
import Login from './real/Login.jsx';

// Logged out: the public demo with sample data.
// Logged in (members only): the real C@L Desk on the private database.
export default function App() {
  const [session, setSession] = useState(null);
  const [ready, setReady] = useState(!supabase);
  const [showLogin, setShowLogin] = useState(false);

  useEffect(() => {
    if (!supabase) return;
    supabase.auth.getSession().then(({ data }) => { setSession(data.session); setReady(true); });
    const { data } = supabase.auth.onAuthStateChange((_event, s) => setSession(s));
    return () => data.subscription.unsubscribe();
  }, []);

  if (!ready) return null;
  if (session) return <RealApp session={session} />;
  if (showLogin) return <Login onCancel={() => setShowLogin(false)} />;
  return <DemoApp onSignIn={supabase ? () => setShowLogin(true) : undefined} />;
}
