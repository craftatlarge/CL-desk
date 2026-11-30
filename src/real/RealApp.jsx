import { useEffect, useState } from 'react';
import { supabase } from '../supabase.js';
import Shell from './Shell.jsx';
import TabBar, { realTabs } from '../components/TabBar.jsx';
import Today from './Today.jsx';
import Chat from './Chat.jsx';
import Notes from './Notes.jsx';
import Collective from './Collective.jsx';

export default function RealApp({ session }) {
  const [member, setMember] = useState(null); // null = checking, true/false
  const [tab, setTab] = useState('today');
  const [messages, setMessages] = useState([]);
  const [busy, setBusy] = useState(false);
  const [version, setVersion] = useState(0); // bump to make screens reload data
  const [open, setOpen] = useState(null); // { kind, id } to show in Collective

  const email = session.user.email;

  useEffect(() => {
    supabase.from('members').select('email').then(({ data }) => setMember(Boolean(data?.length)));
  }, [email]);

  async function send(text) {
    const clean = text.trim();
    if (!clean || busy) return;
    const next = [...messages, { role: 'user', content: clean }];
    setMessages(next);
    setBusy(true);
    try {
      const { data: s } = await supabase.auth.getSession();
      const res = await fetch('/api/chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${s.session?.access_token}` },
        body: JSON.stringify({ messages: next.filter((m) => m.role).map(({ role, content }) => ({ role, content })) })
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(data.error || 'Something went wrong.');
      setMessages((m) => [...m, { role: 'assistant', content: data.reply, actions: data.actions || [] }]);
      if (data.actions?.length) setVersion((v) => v + 1);
    } catch (err) {
      setMessages((m) => [...m, { type: 'error', content: err.message }]);
    } finally {
      setBusy(false);
    }
  }

  function ask(text) { setTab('chat'); send(text); }
  function show(kind, id) { setOpen({ kind, id }); setTab('collective'); }
  function signOut() { supabase.auth.signOut(); }

  if (member === null) return <Shell><main className="login"><p>Checking your access…</p></main></Shell>;
  if (!member) {
    return (
      <Shell>
        <main className="login">
          <h1>Not on the team list yet</h1>
          <p><strong>{email}</strong> is signed in, but isn't approved to see C@L data. Ask the CRAFT@Large organizer to add this email.</p>
          <button className="btn solo" onClick={signOut}>Sign out</button>
        </main>
      </Shell>
    );
  }

  return (
    <Shell>
      {tab === 'today' && <Today version={version} ask={ask} show={show} email={email} signOut={signOut} bump={() => setVersion((v) => v + 1)} />}
      {tab === 'chat' && <Chat messages={messages} send={send} busy={busy} clear={() => setMessages([])} />}
      {tab === 'notes' && <Notes version={version} bump={() => setVersion((v) => v + 1)} ask={ask} />}
      {tab === 'collective' && <Collective version={version} open={open} setOpen={setOpen} bump={() => setVersion((v) => v + 1)} ask={ask} />}
      <TabBar tab={tab} setTab={(t) => { setTab(t); if (t !== 'collective') setOpen(null); }} tabs={realTabs} />
    </Shell>
  );
}
