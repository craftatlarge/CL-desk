import { useEffect, useState } from 'react';
import { supabase } from '../supabase.js';
import { fmtDate } from './kinds.js';
import { MicIcon, SendIcon, SparkIcon } from '../components/Icons.jsx';

const todayISO = () => new Date().toLocaleDateString('en-CA'); // YYYY-MM-DD in local time

function greeting() {
  const h = new Date().getHours();
  return h < 12 ? 'Good morning' : h < 18 ? 'Good afternoon' : 'Good evening';
}

export default function Today({ version, ask, show, email, signOut, bump }) {
  const [events, setEvents] = useState([]);
  const [tasks, setTasks] = useState([]);
  const [notes, setNotes] = useState([]);
  const [newTask, setNewTask] = useState('');
  const [text, setText] = useState('');

  useEffect(() => {
    const today = todayISO();
    supabase.from('programs').select('id,name,start_date,end_date,status,mode')
      .or(`end_date.gte.${today},start_date.gte.${today},status.in.(upcoming,active,planning)`)
      .order('start_date', { ascending: true, nullsFirst: false }).limit(6)
      .then(({ data }) => setEvents(data || []));
    supabase.from('tasks').select('*').eq('done', false)
      .order('due', { ascending: true, nullsFirst: false }).limit(12)
      .then(({ data }) => setTasks(data || []));
    supabase.from('notes').select('id,body,kind,created_at').order('created_at', { ascending: false }).limit(3)
      .then(({ data }) => setNotes(data || []));
  }, [version]);

  async function toggle(task) {
    setTasks((ts) => ts.filter((t) => t.id !== task.id));
    await supabase.from('tasks').update({ done: true }).eq('id', task.id);
  }

  async function addTask(e) {
    e.preventDefault();
    if (!newTask.trim()) return;
    await supabase.from('tasks').insert({ title: newTask.trim() });
    setNewTask('');
    bump();
  }

  const day = new Date().toLocaleDateString('en-US', { weekday: 'long', month: 'short', day: 'numeric' });

  return (
    <>
      <main className="screen">
        <header className="screen-head">
          <div>
            <span className="eyebrow">{day}</span>
            <h1 className="title">{greeting()}.</h1>
          </div>
          <button className="avatar" aria-label="Sign out" title={`Signed in as ${email}. Click to sign out.`} onClick={signOut}>
            {email[0].toUpperCase()}
          </button>
        </header>

        <button className="card outline" style={{ flexDirection: 'row', alignItems: 'center', gap: 12, textAlign: 'left', color: 'inherit' }}
          onClick={() => ask('Give me my brief: what is coming up, what is overdue, and what should I focus on this week?')}>
          <span style={{ color: 'var(--accent)' }}><SparkIcon /></span>
          <span style={{ fontSize: 15, fontWeight: 600 }}>Brief me on this week</span>
        </button>

        <section aria-label="Coming up">
          <h2 className="section-label" style={{ marginBottom: 8 }}>Coming up</h2>
          {events.length === 0 && <p className="empty">Nothing scheduled. Add a program with a date in Collective, or tell Chat about it.</p>}
          <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
            {events.map((ev) => {
              const d = ev.start_date ? new Date(`${String(ev.start_date).slice(0, 10)}T12:00:00`) : null;
              return (
                <button key={ev.id} className="list-item event" onClick={() => show('program', ev.id)}>
                  <div className="date-chip">
                    <small>{d ? d.toLocaleDateString('en-US', { month: 'short' }).toUpperCase() : '—'}</small>
                    <strong>{d ? d.getDate() : '?'}</strong>
                  </div>
                  <div style={{ display: 'flex', flexDirection: 'column', gap: 4, minWidth: 0 }}>
                    <h3>{ev.name}</h3>
                    <span className="sub">{[ev.mode, ev.status, ev.end_date && ev.end_date !== ev.start_date ? `until ${fmtDate(ev.end_date)}` : ''].filter(Boolean).join(' · ')}</span>
                  </div>
                </button>
              );
            })}
          </div>
        </section>

        <section aria-label="To do">
          <h2 className="section-label" style={{ marginBottom: 4 }}>To do</h2>
          {tasks.map((t) => (
            <label key={t.id} className="task">
              <input type="checkbox" onChange={() => toggle(t)} />
              <span>{t.title}{t.due && <small>Due {fmtDate(t.due)}{String(t.due).slice(0, 10) < todayISO() ? ' · overdue' : ''}</small>}</span>
            </label>
          ))}
          <form onSubmit={addTask} style={{ display: 'flex', gap: 8, marginTop: 8 }}>
            <label htmlFor="newtask" className="sr-only">New task</label>
            <input id="newtask" className="search" style={{ flex: 1, height: 44, padding: '0 14px', color: 'var(--text)', border: 0 }} value={newTask} onChange={(e) => setNewTask(e.target.value)} placeholder="Add a task…" />
            <button className="small-btn" style={{ height: 44 }} type="submit">Add</button>
          </form>
        </section>

        {notes.length > 0 && (
          <section aria-label="Recent field notes">
            <h2 className="section-label" style={{ marginBottom: 8 }}>Recent field notes</h2>
            {notes.map((n) => (
              <p key={n.id} style={{ margin: '0 4px 10px', fontSize: 14, lineHeight: 1.45, color: 'var(--text-2)' }}>{n.body}</p>
            ))}
          </section>
        )}
      </main>

      <form className="composer" onSubmit={(e) => { e.preventDefault(); if (text.trim()) { ask(text); setText(''); } }}>
        <label htmlFor="capture" className="sr-only">Tell C@L Desk anything</label>
        <input id="capture" value={text} onChange={(e) => setText(e.target.value)} placeholder="Tell C@L Desk anything…" autoComplete="off" />
        <button className="round-btn" type="submit" aria-label="Send">{text.trim() ? <SendIcon /> : <MicIcon />}</button>
      </form>
    </>
  );
}
