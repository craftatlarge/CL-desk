import { useState } from 'react';
import { supabase } from '../supabase.js';
import Shell from './Shell.jsx';

export default function Login({ onCancel }) {
  const [email, setEmail] = useState('');
  const [state, setState] = useState('idle'); // idle | sending | sent | error
  const [error, setError] = useState('');

  async function submit(e) {
    e.preventDefault();
    setState('sending');
    const { error: err } = await supabase.auth.signInWithOtp({
      email: email.trim().toLowerCase(),
      options: { emailRedirectTo: window.location.origin, shouldCreateUser: true }
    });
    if (err) { setError(err.message); setState('error'); } else setState('sent');
  }

  return (
    <Shell>
      <main className="login">
        <span style={{ fontSize: 13, fontWeight: 600, letterSpacing: '0.08em', color: 'var(--accent)' }}>CRAFT@LARGE TEAM</span>
        <h1>Sign in to C@L Desk</h1>
        {state === 'sent' ? (
          <p>Check <strong>{email}</strong> for a sign-in link from Supabase. Open it on this device. You can close this tab.</p>
        ) : (
          <form onSubmit={submit} style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
            <p>We'll email you a one-time link. No password needed. Only approved team emails can see C@L data.</p>
            <div className="field">
              <label htmlFor="email">Email</label>
              <input id="email" type="email" required autoComplete="email" value={email} onChange={(e) => setEmail(e.target.value)} placeholder="you@example.com" />
            </div>
            <button className="btn primary" style={{ flex: 'none' }} type="submit" disabled={state === 'sending'}>
              {state === 'sending' ? 'Sending…' : 'Email me a link'}
            </button>
            {state === 'error' && <span className="error-text">{error}</span>}
          </form>
        )}
        <button className="ghost-btn" style={{ alignSelf: 'flex-start' }} onClick={onCancel}>Back to the demo</button>
      </main>
    </Shell>
  );
}
