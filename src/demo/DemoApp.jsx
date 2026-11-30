import { useEffect, useState } from 'react';
import Today from './screens/Today.jsx';
import Chat from './screens/Chat.jsx';
import FieldNotes from './screens/FieldNotes.jsx';
import Pipeline from './screens/Pipeline.jsx';
import TabBar from '../components/TabBar.jsx';
import { starterChat } from './data.js';

const PASS_KEY = 'cal-desk-passcode';
const readPass = () => { try { return localStorage.getItem(PASS_KEY) || ''; } catch { return ''; } };
const savePass = (v) => { try { localStorage.setItem(PASS_KEY, v); } catch { /* storage unavailable */ } };

export default function DemoApp({ onSignIn }) {
  const [tab, setTab] = useState('today');
  const [messages, setMessages] = useState(starterChat);
  const [busy, setBusy] = useState(false);
  const [mode, setMode] = useState('demo'); // 'demo' | 'live'
  const [locked, setLocked] = useState(false);
  const [pending, setPending] = useState(null); // message waiting for the passcode
  const [passcode, setPasscode] = useState(readPass);

  useEffect(() => {
    fetch('/api/chat')
      .then((r) => r.json())
      .then((s) => setMode(s.live ? 'live' : 'demo'))
      .catch(() => setMode('demo'));
  }, []);

  async function send(text, code = passcode, history = messages) {
    const clean = text.trim();
    if (!clean || busy) return;
    const next = history[history.length - 1]?.content === clean && history[history.length - 1]?.role === 'user'
      ? history
      : [...history, { role: 'user', content: clean }];
    setMessages(next);
    setBusy(true);
    try {
      const turns = next.filter((m) => m.role && typeof m.content === 'string').map(({ role, content }) => ({ role, content }));
      const res = await fetch('/api/chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ messages: turns, passcode: code })
      });
      const data = await res.json().catch(() => ({}));
      if (res.status === 401) {
        setLocked(true);
        setPending(clean);
        return;
      }
      if (!res.ok) throw new Error(data.error || 'Something went wrong.');
      setLocked(false);
      setPending(null);
      setMode(data.mode === 'live' ? 'live' : 'demo');
      setMessages((m) => [...m, { role: 'assistant', content: data.reply }]);
    } catch (err) {
      setMessages((m) => [...m, { type: 'error', content: err.message || 'Could not reach C@L Desk.' }]);
    } finally {
      setBusy(false);
    }
  }

  function unlock(code) {
    setPasscode(code);
    savePass(code);
    if (pending) send(pending, code);
  }

  function ask(text) {
    setTab('chat');
    send(text);
  }

  return (
    <div className="page">
      <aside className="pitch">
        <span className="by">From CRAFT@Large</span>
        <h1>C@L Desk</h1>
        <p>An assistant for the organizing work around creative practice: partners, workshops, teaching, papers, grants and press. So makers can stay in the work.</p>
        <p className="fine">Prototype with sample data. Partner names are fictional.</p>
        {onSignIn && <button className="btn" style={{ flex: 'none', alignSelf: 'flex-start', padding: '0 20px' }} onClick={onSignIn}>Team sign in</button>}
      </aside>

      <div className="phone">
        {tab === 'today' && <Today ask={ask} onSignIn={onSignIn} />}
        {tab === 'chat' && (
          <Chat
            messages={messages}
            setMessages={setMessages}
            send={send}
            busy={busy}
            mode={mode}
            locked={locked}
            unlock={unlock}
          />
        )}
        {tab === 'notes' && <FieldNotes ask={ask} />}
        {tab === 'pipeline' && <Pipeline ask={ask} />}
        <TabBar tab={tab} setTab={setTab} />
      </div>
    </div>
  );
}
