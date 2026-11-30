import { useEffect, useRef, useState } from 'react';
import { suggestions } from '../data.js';
import { SendIcon, CheckIcon } from '../../components/Icons.jsx';

function DraftCard({ item, onApprove, onEdit }) {
  return (
    <article className="card draft" aria-label="Draft">
      <div className="meta"><span>{item.label}</span><span>{item.approved ? 'Approved' : 'Draft'}</span></div>
      <h2>{item.title}</h2>
      <p>{item.body}</p>
      {item.approved ? (
        <div className="done"><CheckIcon />{item.doneText}</div>
      ) : (
        <div className="btn-row">
          <button className="btn primary" onClick={onApprove}>Approve</button>
          <button className="btn" onClick={onEdit}>Edit</button>
        </div>
      )}
    </article>
  );
}

function CalendarCard({ item, onYes }) {
  return (
    <article className="card draft" style={{ flexDirection: 'row', alignItems: 'center', gap: 14 }} aria-label="Calendar suggestion">
      <div className="date-chip"><small>{item.day}</small><strong>{item.date}</strong></div>
      <div style={{ flex: 1, display: 'flex', flexDirection: 'column', gap: 6 }}>
        <span style={{ fontSize: 15, fontWeight: 600 }}>{item.title}</span>
        <span style={{ fontSize: 13, lineHeight: 1.4, color: 'var(--muted)' }}>{item.body}</span>
        <button className="link-btn" style={{ alignSelf: 'flex-start' }} onClick={onYes}>Yes, draft the emails</button>
      </div>
    </article>
  );
}

function Unlock({ onUnlock }) {
  const [code, setCode] = useState('');
  return (
    <form className="card draft unlock" onSubmit={(e) => { e.preventDefault(); if (code.trim()) onUnlock(code.trim()); }}>
      <h2 style={{ margin: 0, fontSize: 15 }}>Enter the demo passcode</h2>
      <p style={{ margin: 0, fontSize: 13, color: 'var(--muted)' }}>Live AI chat is limited to friends of CRAFT@Large.</p>
      <label htmlFor="pass" className="sr-only">Passcode</label>
      <input id="pass" type="password" value={code} onChange={(e) => setCode(e.target.value)} placeholder="Passcode" />
      <button className="btn primary" type="submit">Unlock</button>
    </form>
  );
}

export default function Chat({ messages, setMessages, send, busy, mode, locked, unlock }) {
  const [text, setText] = useState('');
  const endRef = useRef(null);
  const inputRef = useRef(null);

  useEffect(() => { endRef.current?.scrollIntoView({ behavior: 'smooth' }); }, [messages, busy, locked]);

  function submit(e) {
    e.preventDefault();
    if (text.trim()) { send(text); setText(''); }
  }

  function approve(index) {
    setMessages((m) => m.map((it, i) => (i === index ? { ...it, approved: true } : it)));
  }

  function edit(item) {
    setText(`Change the "${item.title}" draft: `);
    inputRef.current?.focus();
  }

  return (
    <>
      <header className="chat-head">
        <span className="logo" aria-hidden="true">@</span>
        <div>
          <h1>C@L Desk</h1>
          <span style={{ fontSize: 12, color: 'var(--muted)' }}>Partners, workshops, papers, grants</span>
        </div>
        <span className={`mode ${mode === 'live' ? 'live' : ''}`}>{mode === 'live' ? 'Live AI' : 'Demo'}</span>
      </header>

      <div className="messages" aria-live="polite">
        {messages.map((m, i) => {
          if (m.type === 'draft') return <DraftCard key={i} item={m} onApprove={() => approve(i)} onEdit={() => edit(m)} />;
          if (m.type === 'calendar') return <CalendarCard key={i} item={m} onYes={() => send('Yes, draft emails to both venues asking about Thursday Dec 10.')} />;
          if (m.type === 'error') return <div key={i} className="bubble-bot error">{m.content}</div>;
          return <div key={i} className={m.role === 'user' ? 'bubble-me' : 'bubble-bot'}>{m.content}</div>;
        })}
        {busy && <div className="typing" aria-label="C@L Desk is typing"><span /><span /><span /></div>}
        {locked && <Unlock onUnlock={unlock} />}
        <div ref={endRef} />
      </div>

      <div className="suggestions">
        {suggestions.map((s) => (
          <button key={s} onClick={() => send(s)} disabled={busy}>{s}</button>
        ))}
      </div>
      <form className="composer" onSubmit={submit}>
        <label htmlFor="reply" className="sr-only">Message C@L Desk</label>
        <input id="reply" ref={inputRef} value={text} onChange={(e) => setText(e.target.value)} placeholder="Message C@L Desk…" autoComplete="off" />
        <button className="round-btn" type="submit" aria-label="Send" disabled={busy || !text.trim()}><SendIcon /></button>
      </form>
    </>
  );
}
