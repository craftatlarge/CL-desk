import { useState } from 'react';
import { notes as sampleNotes, pattern } from '../data.js';
import { PlusIcon, PlayIcon, SparkIcon } from '../../components/Icons.jsx';

const filters = [
  { id: 'all', label: 'All' },
  { id: 'voice', label: 'Voice' },
  { id: 'photo', label: 'Photos' },
  { id: 'quote', label: 'Quotes' },
  { id: 'note', label: 'Notes' }
];

function Note({ n }) {
  return (
    <article className="note">
      {n.kind === 'photo' && (
        <div className="swatch" style={{ background: n.color }} aria-hidden="true"><i style={{ background: n.dot }} /></div>
      )}
      {n.kind === 'voice' && (
        <div className="kind"><span className="play"><PlayIcon /></span>{n.meta}</div>
      )}
      {(n.kind === 'quote' || n.kind === 'note') && <div className="kind">{n.meta}</div>}
      <p className={n.kind === 'quote' ? 'quote' : undefined}>{n.text}</p>
      <div className="tags">{n.tags.map((t) => <span key={t}>{t}</span>)}</div>
    </article>
  );
}

export default function FieldNotes({ ask }) {
  const [filter, setFilter] = useState('all');
  const [notes, setNotes] = useState(sampleNotes);
  const [capturing, setCapturing] = useState(false);
  const [draft, setDraft] = useState('');

  const shown = notes.filter((n) => filter === 'all' || n.kind === filter);

  function save(e) {
    e.preventDefault();
    const text = draft.trim();
    if (!text) return;
    const tags = text.match(/#[\w-]+/g) || ['#inbox'];
    setNotes([{ kind: 'note', meta: 'Note · just now', text: text.replace(/#[\w-]+/g, '').trim() || text, tags }, ...notes]);
    setDraft('');
    setCapturing(false);
    setFilter('all');
  }

  return (
    <>
      <main className="screen">
        <header className="screen-head">
          <div>
            <span className="eyebrow">{notes.length} notes from the field</span>
            <h1 className="title">Field notes</h1>
          </div>
        </header>

        {capturing && (
          <form className="card capture" onSubmit={save}>
            <label htmlFor="newnote" style={{ fontSize: 13, fontWeight: 600, color: 'var(--muted)' }}>New note (add #tags like #workshop)</label>
            <textarea id="newnote" autoFocus value={draft} onChange={(e) => setDraft(e.target.value)} placeholder="What did you notice?" />
            <div className="btn-row">
              <button className="btn primary" type="submit">Save</button>
              <button className="btn" type="button" onClick={() => setCapturing(false)}>Cancel</button>
            </div>
          </form>
        )}

        <section className="card outline" aria-label="Pattern C@L Desk noticed" style={{ flexDirection: 'row', gap: 12 }}>
          <span style={{ color: 'var(--accent)', flexShrink: 0 }}><SparkIcon /></span>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
            <p style={{ margin: 0, fontSize: 14, lineHeight: 1.45 }}>{pattern}</p>
            <button className="link-btn" style={{ alignSelf: 'flex-start', fontSize: 14 }} onClick={() => ask('Turn my notes about intergenerational making and job skills into a grant paragraph and a magazine pitch angle.')}>
              Draft both
            </button>
          </div>
        </section>

        <div className="chips" role="group" aria-label="Filter notes">
          {filters.map((f) => (
            <button key={f.id} className="chip" aria-pressed={filter === f.id} onClick={() => setFilter(f.id)}>{f.label}</button>
          ))}
        </div>

        <div className="notes-grid">
          {shown.map((n, i) => <Note key={n.text + i} n={n} />)}
        </div>
        <div style={{ height: 60 }} />
      </main>

      <button className="fab" aria-label="Add a field note" onClick={() => setCapturing(true)}><PlusIcon /></button>
    </>
  );
}
