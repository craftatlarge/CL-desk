import { useState } from 'react';
import { user, overnight, focus, agenda } from '../data.js';
import { MicIcon, SendIcon } from '../../components/Icons.jsx';

function greeting() {
  const h = new Date().getHours();
  if (h < 12) return 'Morning';
  if (h < 18) return 'Afternoon';
  return 'Evening';
}

export default function Today({ ask, onSignIn }) {
  const [text, setText] = useState('');
  const today = new Date().toLocaleDateString('en-US', { weekday: 'long', month: 'short', day: 'numeric' });

  function submit(e) {
    e.preventDefault();
    if (text.trim()) { ask(text); setText(''); }
  }

  return (
    <>
      <main className="screen">
        <header className="screen-head">
          <div>
            <span className="eyebrow">{today}</span>
            <h1 className="title">{greeting()}, {user.name}.</h1>
          </div>
          <button className="avatar" aria-label="Team sign in" title="Team sign in" onClick={onSignIn}>{user.initial}</button>
        </header>

        <section className="card" aria-label="While you were away">
          <div className="row" style={{ justifyContent: 'flex-start', gap: 8 }}>
            <span className="dot" aria-hidden="true" />
            <span style={{ fontSize: 13, fontWeight: 600, color: 'var(--muted)' }}>While you were away, C@L Desk…</span>
          </div>
          <div className="summary-list">
            {overnight.map((o) => (
              <div className="row" key={o.text}>
                <span>{o.text}</span>
                <button className="link-btn" onClick={() => ask(o.ask)}>{o.action}</button>
              </div>
            ))}
          </div>
        </section>

        <section className="card accent" aria-label="Focus time">
          <div className="row">
            <span style={{ fontSize: 13, fontWeight: 600 }}>{focus.when}</span>
            <span className="pill">Holding messages</span>
          </div>
          <h2 style={{ margin: 0, fontFamily: 'var(--display)', fontSize: 23, lineHeight: 1.1 }}>{focus.title}</h2>
          <p style={{ margin: 0, fontSize: 14, lineHeight: 1.4 }}>{focus.note}</p>
        </section>

        <section aria-label="Later today">
          <h2 className="section-label" style={{ marginBottom: 4 }}>Later today</h2>
          {agenda.map((a) => (
            <div className="agenda-item" key={a.text}>
              <span className="time">{a.time}</span>
              <span style={{ color: a.muted ? 'var(--text-2)' : undefined }}>
                {a.text}<span className="tag">{a.tag}</span>
              </span>
            </div>
          ))}
        </section>
      </main>

      <form className="composer" onSubmit={submit}>
        <label htmlFor="capture" className="sr-only">Tell C@L Desk anything</label>
        <input id="capture" value={text} onChange={(e) => setText(e.target.value)} placeholder="Tell C@L Desk anything…" autoComplete="off" />
        <button className="round-btn" type="submit" aria-label={text.trim() ? 'Send' : 'Voice note'}>
          {text.trim() ? <SendIcon /> : <MicIcon />}
        </button>
      </form>
    </>
  );
}
