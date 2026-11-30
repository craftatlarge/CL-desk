import { useEffect, useState } from 'react';
import { supabase } from '../supabase.js';
import { PlusIcon } from '../components/Icons.jsx';

const kinds = ['note', 'quote', 'idea', 'photo', 'voice'];
const filters = ['all', ...kinds];

export default function Notes({ version, bump, ask }) {
  const [notes, setNotes] = useState([]);
  const [programs, setPrograms] = useState([]);
  const [filter, setFilter] = useState('all');
  const [adding, setAdding] = useState(false);
  const [form, setForm] = useState({ body: '', kind: 'note', tags: '', consent_to_share: false, related_id: '' });

  useEffect(() => {
    supabase.from('notes').select('*').order('created_at', { ascending: false }).limit(200)
      .then(({ data }) => setNotes(data || []));
    supabase.from('programs').select('id,name,season').order('start_date', { ascending: false, nullsFirst: false })
      .then(({ data }) => setPrograms(data || []));
  }, [version]);

  async function save(e) {
    e.preventDefault();
    if (!form.body.trim()) return;
    const tags = form.tags.split(',').map((t) => t.trim().replace(/^#/, '')).filter(Boolean);
    await supabase.from('notes').insert({
      body: form.body.trim(),
      kind: form.kind,
      tags,
      consent_to_share: form.consent_to_share,
      related_kind: form.related_id ? 'program' : null,
      related_id: form.related_id || null
    });
    setForm({ body: '', kind: 'note', tags: '', consent_to_share: false, related_id: '' });
    setAdding(false);
    bump();
  }

  async function remove(id) {
    setNotes((ns) => ns.filter((n) => n.id !== id));
    await supabase.from('notes').delete().eq('id', id);
  }

  const shown = notes.filter((n) => filter === 'all' || n.kind === filter);
  const programName = (id) => programs.find((p) => p.id === id)?.name;

  return (
    <>
      <main className="screen">
        <header className="screen-head">
          <div>
            <span className="eyebrow">{notes.length} notes</span>
            <h1 className="title">Field notes</h1>
          </div>
          {notes.length > 2 && <button className="small-btn" onClick={() => ask('Look through my field notes and tell me what themes you see, and which notes could support a paper, a grant or a press pitch.')}>Find themes</button>}
        </header>

        {adding && (
          <form className="card" onSubmit={save} style={{ gap: 12 }}>
            <div className="field">
              <label htmlFor="nbody">What did you notice?</label>
              <textarea id="nbody" autoFocus value={form.body} onChange={(e) => setForm({ ...form, body: e.target.value })} />
            </div>
            <div className="field">
              <label htmlFor="nkind">Type</label>
              <select id="nkind" value={form.kind} onChange={(e) => setForm({ ...form, kind: e.target.value })}>
                {kinds.map((k) => <option key={k} value={k}>{k}</option>)}
              </select>
            </div>
            <div className="field">
              <label htmlFor="ntags">Tags (comma separated)</label>
              <input id="ntags" value={form.tags} onChange={(e) => setForm({ ...form, tags: e.target.value })} placeholder="workshop, paper, grant" />
            </div>
            <div className="field">
              <label htmlFor="nprog">Program (optional)</label>
              <select id="nprog" value={form.related_id} onChange={(e) => setForm({ ...form, related_id: e.target.value })}>
                <option value="">None</option>
                {programs.map((p) => <option key={p.id} value={p.id}>{p.name}{p.season ? ` (${p.season})` : ''}</option>)}
              </select>
            </div>
            <label className="toggle">
              <input type="checkbox" checked={form.consent_to_share} onChange={(e) => setForm({ ...form, consent_to_share: e.target.checked })} />
              The people in this note agreed it can be shared
            </label>
            <div className="btn-row">
              <button className="btn primary" type="submit">Save</button>
              <button className="btn" type="button" onClick={() => setAdding(false)}>Cancel</button>
            </div>
          </form>
        )}

        <div className="chips" role="group" aria-label="Filter notes">
          {filters.map((f) => <button key={f} className="chip" aria-pressed={filter === f} onClick={() => setFilter(f)}>{f === 'all' ? 'All' : f[0].toUpperCase() + f.slice(1)}</button>)}
        </div>

        {shown.length === 0 && <p className="empty">No notes yet. Tap + to capture an observation, a quote (with consent) or an idea from a workshop or meetup.</p>}
        {shown.map((n) => (
          <article key={n.id} className="card" style={{ gap: 8 }}>
            <div className="row">
              <span className="sub" style={{ fontSize: 12, color: 'var(--muted)' }}>
                {n.kind} · {new Date(n.created_at).toLocaleDateString('en-US', { month: 'short', day: 'numeric' })}
                {n.consent_to_share ? ' · consent ✓' : ''}
              </span>
              <button className="ghost-btn" style={{ padding: 0 }} onClick={() => remove(n.id)} aria-label="Delete note">Delete</button>
            </div>
            <p style={{ margin: 0, fontSize: 15, lineHeight: 1.45, whiteSpace: 'pre-wrap' }}>{n.body}</p>
            <div className="tags" style={{ display: 'flex', gap: 6, flexWrap: 'wrap', fontSize: 12, fontWeight: 600, color: 'var(--accent)' }}>
              {n.tags?.map((t) => <span key={t}>#{t}</span>)}
              {n.related_id && programName(n.related_id) && <span style={{ color: 'var(--muted)' }}>{programName(n.related_id)}</span>}
            </div>
          </article>
        ))}
        <div style={{ height: 60 }} />
      </main>
      {!adding && <button className="fab" aria-label="Add a field note" onClick={() => setAdding(true)}><PlusIcon /></button>}
    </>
  );
}
