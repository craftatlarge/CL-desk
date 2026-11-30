import { useEffect, useRef, useState } from 'react';
import { SendIcon } from '../components/Icons.jsx';

const starters = [
  'Brief me on this week',
  'Which partners have we worked with most?',
  'Draft the Dec 4 meetup announcement',
  'Add a task: send showcase invites by Dec 2',
  'Summarize C@L for a grant application'
];

export default function Chat({ messages, send, busy, clear }) {
  const [text, setText] = useState('');
  const endRef = useRef(null);
  useEffect(() => { endRef.current?.scrollIntoView({ behavior: 'smooth' }); }, [messages, busy]);

  return (
    <>
      <header className="chat-head">
        <span className="logo" aria-hidden="true">@</span>
        <div>
          <h1>C@L Desk</h1>
          <span style={{ fontSize: 12, color: 'var(--muted)' }}>Reads and updates your C@L records</span>
        </div>
        {messages.length > 0 && <button className="small-btn" style={{ marginLeft: 'auto' }} onClick={clear}>New chat</button>}
      </header>

      <div className="messages" aria-live="polite">
        {messages.length === 0 && (
          <p className="empty">Ask about your programs, partners and products, or tell me something to save: "Met a ceramicist at the meetup who wants to teach," "Add the Dec 8 showcase to-dos."</p>
        )}
        {messages.map((m, i) => {
          if (m.type === 'error') return <div key={i} className="bubble-bot error">{m.content}</div>;
          if (m.role === 'user') return <div key={i} className="bubble-me">{m.content}</div>;
          return (
            <div key={i} style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
              {m.actions?.map((a, j) => <span key={j} className="action-note">✓ {a}</span>)}
              <div className="bubble-bot">{m.content}</div>
            </div>
          );
        })}
        {busy && <div className="typing" aria-label="C@L Desk is working"><span /><span /><span /></div>}
        <div ref={endRef} />
      </div>

      {messages.length === 0 && (
        <div className="suggestions">
          {starters.map((s) => <button key={s} onClick={() => send(s)} disabled={busy}>{s}</button>)}
        </div>
      )}
      <form className="composer" onSubmit={(e) => { e.preventDefault(); if (text.trim()) { send(text); setText(''); } }}>
        <label htmlFor="reply" className="sr-only">Message C@L Desk</label>
        <input id="reply" value={text} onChange={(e) => setText(e.target.value)} placeholder="Message C@L Desk…" autoComplete="off" />
        <button className="round-btn" type="submit" aria-label="Send" disabled={busy || !text.trim()}><SendIcon /></button>
      </form>
    </>
  );
}
