import { Fragment, useEffect, useMemo, useState } from 'react';
import { supabase } from '../supabase.js';
import { KINDS, KIND_ORDER, fmtDate } from './kinds.js';
import { BackIcon, PlusIcon, SearchIcon } from '../components/Icons.jsx';

// ---------- Add / edit form ----------
function ItemForm({ kind, item, onDone, onCancel }) {
  const cfg = KINDS[kind];
  const [values, setValues] = useState(() => {
    const v = {};
    cfg.fields.forEach((f) => {
      const raw = item?.[f.key];
      v[f.key] = f.type === 'list' ? (raw || []).join(', ') : f.type === 'checkbox' ? Boolean(raw) : raw ?? (f.type === 'select' ? f.options[0] : '');
    });
    return v;
  });
  const [error, setError] = useState('');

  async function save(e) {
    e.preventDefault();
    const row = {};
    cfg.fields.forEach((f) => {
      let val = values[f.key];
      if (f.type === 'list') val = String(val).split(',').map((s) => s.trim()).filter(Boolean);
      else if (f.type === 'number') val = val === '' ? null : Number(val);
      else if (f.type === 'checkbox') val = Boolean(val);
      else if (typeof val === 'string') val = val.trim() || null;
      row[f.key] = val;
    });
    const q = item ? supabase.from(cfg.table).update(row).eq('id', item.id).select().single()
                   : supabase.from(cfg.table).insert(row).select().single();
    const { data, error: err } = await q;
    if (err) setError(err.message); else onDone(data);
  }

  return (
    <form className="card" onSubmit={save} style={{ gap: 12 }}>
      <h2 style={{ margin: 0, fontSize: 17 }}>{item ? `Edit ${cfg.one}` : `New ${cfg.one}`}</h2>
      {cfg.fields.map((f) => (
        f.type === 'checkbox' ? (
          <label key={f.key} className="toggle">
            <input type="checkbox" checked={values[f.key]} onChange={(e) => setValues({ ...values, [f.key]: e.target.checked })} />
            {f.label}
          </label>
        ) : (
          <div key={f.key} className="field">
            <label htmlFor={`f-${f.key}`}>{f.label}{f.required ? ' *' : ''}</label>
            {f.type === 'textarea' ? (
              <textarea id={`f-${f.key}`} value={values[f.key]} onChange={(e) => setValues({ ...values, [f.key]: e.target.value })} />
            ) : f.type === 'select' ? (
              <select id={`f-${f.key}`} value={values[f.key]} onChange={(e) => setValues({ ...values, [f.key]: e.target.value })}>
                {f.options.map((o) => <option key={o} value={o}>{o}</option>)}
              </select>
            ) : (
              <input id={`f-${f.key}`} type={f.type === 'list' ? 'text' : f.type || 'text'} required={f.required} placeholder={f.placeholder}
                value={values[f.key]} onChange={(e) => setValues({ ...values, [f.key]: e.target.value })} />
            )}
          </div>
        )
      ))}
      {error && <span className="error-text">{error}</span>}
      <div className="btn-row">
        <button className="btn primary" type="submit">Save</button>
        <button className="btn" type="button" onClick={onCancel}>Cancel</button>
      </div>
    </form>
  );
}

// ---------- Detail view ----------
function ItemDetail({ kind, id, onBack, onOpen, bump, ask }) {
  const cfg = KINDS[kind];
  const [item, setItem] = useState(null);
  const [links, setLinks] = useState([]);
  const [editing, setEditing] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [linkKind, setLinkKind] = useState('');
  const [linkOptions, setLinkOptions] = useState([]);
  const [reload, setReload] = useState(0);

  useEffect(() => {
    supabase.from(cfg.table).select('*').eq('id', id).single().then(({ data }) => setItem(data));
    (async () => {
      const [{ data: out }, { data: inc }] = await Promise.all([
        supabase.from('links').select('*').eq('from_kind', kind).eq('from_id', id),
        supabase.from('links').select('*').eq('to_kind', kind).eq('to_id', id)
      ]);
      const rows = [
        ...(out || []).map((l) => ({ link: l.id, kind: l.to_kind, id: l.to_id, role: l.role })),
        ...(inc || []).map((l) => ({ link: l.id, kind: l.from_kind, id: l.from_id, role: l.role }))
      ];
      const named = await Promise.all(KIND_ORDER.map(async (k) => {
        const ids = rows.filter((r) => r.kind === k).map((r) => r.id);
        if (!ids.length) return [];
        const { data } = await supabase.from(KINDS[k].table).select('id,name').in('id', ids);
        return rows.filter((r) => r.kind === k).map((r) => ({ ...r, name: data?.find((d) => d.id === r.id)?.name || '(removed)' }));
      }));
      setLinks(named.flat());
    })();
  }, [kind, id, reload]);

  useEffect(() => {
    if (!linkKind) return;
    supabase.from(KINDS[linkKind].table).select('id,name').order('name').then(({ data }) => setLinkOptions(data || []));
  }, [linkKind]);

  async function addLink(targetId) {
    if (!targetId) return;
    await supabase.from('links').insert({ from_kind: kind, from_id: id, to_kind: linkKind, to_id: targetId });
    setLinkKind('');
    setReload((r) => r + 1);
  }

  async function removeLink(linkId) {
    await supabase.from('links').delete().eq('id', linkId);
    setReload((r) => r + 1);
  }

  async function remove() {
    if (!confirmDelete) { setConfirmDelete(true); return; }
    await supabase.from('links').delete().or(`and(from_kind.eq.${kind},from_id.eq.${id}),and(to_kind.eq.${kind},to_id.eq.${id})`);
    await supabase.from(cfg.table).delete().eq('id', id);
    bump();
    onBack();
  }

  if (!item) return <main className="screen"><p className="empty">Loading…</p></main>;

  if (editing) {
    return (
      <main className="screen">
        <ItemForm kind={kind} item={item} onCancel={() => setEditing(false)} onDone={(d) => { setItem(d); setEditing(false); bump(); }} />
      </main>
    );
  }

  const show = (f) => {
    const v = item[f.key];
    if (v === null || v === undefined || v === '' || (Array.isArray(v) && !v.length)) return null;
    if (f.type === 'date') return fmtDate(v);
    if (f.type === 'list') return v.join(', ');
    if (f.type === 'checkbox') return v ? 'Yes' : 'No';
    if (f.type === 'url') return <a href={v} target="_blank" rel="noreferrer">{v.replace(/^https?:\/\//, '').slice(0, 48)}</a>;
    return String(v);
  };

  return (
    <main className="screen detail">
      <div className="backbar"><button onClick={onBack}><BackIcon /> {cfg.label}</button></div>
      <header style={{ padding: '0 4px', display: 'flex', flexDirection: 'column', gap: 6 }}>
        <span className="eyebrow">{cfg.sub(item)}</span>
        <h1 className="title" style={{ fontSize: 26 }}>{item.name}</h1>
      </header>
      <div className="top-actions">
        <button className="small-btn" onClick={() => setEditing(true)}>Edit</button>
        <button className="small-btn" onClick={() => ask(`Tell me about the ${cfg.one} "${item.name}" and everything it's connected to. Suggest one useful next step.`)}>Ask about this</button>
        <button className="small-btn" style={{ marginLeft: 'auto', color: confirmDelete ? '#ffb4a8' : undefined }} onClick={remove}>{confirmDelete ? 'Tap again to delete' : 'Delete'}</button>
      </div>
      <section className="card">
        <dl>
          {cfg.fields.filter((f) => f.key !== 'name').map((f) => {
            const v = show(f);
            return v ? (<Fragment key={f.key}><dt>{f.label}</dt><dd>{v}</dd></Fragment>) : null;
          })}
        </dl>
      </section>

      <section style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
        <h2 className="section-label">Connected to</h2>
        {links.length === 0 && <p className="empty">Nothing linked yet.</p>}
        {links.map((l) => (
          <div key={l.link} className="row" style={{ background: 'var(--surface)', borderRadius: 12, padding: '4px 4px 4px 14px' }}>
            <button className="link-btn" style={{ color: 'var(--text)', fontWeight: 500, textAlign: 'left', whiteSpace: 'normal' }} onClick={() => onOpen(l.kind, l.id)}>
              {l.name} <span className="badge" style={{ marginLeft: 6 }}>{KINDS[l.kind].one}{l.role ? ` · ${l.role}` : ''}</span>
            </button>
            <button className="ghost-btn" aria-label={`Unlink ${l.name}`} onClick={() => removeLink(l.link)} style={{ padding: '8px 10px' }}>×</button>
          </div>
        ))}
        <div className="row" style={{ gap: 8 }}>
          <label htmlFor="linkkind" className="sr-only">Link to a</label>
          <select id="linkkind" className="small-btn" value={linkKind} onChange={(e) => setLinkKind(e.target.value)}>
            <option value="">+ Link to…</option>
            {KIND_ORDER.map((k) => <option key={k} value={k}>{KINDS[k].one}</option>)}
          </select>
          {linkKind && (
            <>
              <label htmlFor="linktarget" className="sr-only">Choose item</label>
              <select id="linktarget" className="small-btn" style={{ flex: 1, minWidth: 0 }} defaultValue="" onChange={(e) => addLink(e.target.value)}>
                <option value="">Choose…</option>
                {linkOptions.filter((o) => o.id !== id).map((o) => <option key={o.id} value={o.id}>{o.name}</option>)}
              </select>
            </>
          )}
        </div>
      </section>
    </main>
  );
}

// ---------- List ----------
export default function Collective({ version, open, setOpen, bump, ask }) {
  const [kind, setKind] = useState('program');
  const [rows, setRows] = useState([]);
  const [q, setQ] = useState('');
  const [adding, setAdding] = useState(false);
  const cfg = KINDS[kind];

  useEffect(() => {
    if (open) setKind(open.kind);
  }, [open]);

  useEffect(() => {
    const o = cfg.order;
    supabase.from(cfg.table).select('*').order(o.column, { ascending: o.ascending, nullsFirst: o.nullsFirst ?? false }).order('name')
      .then(({ data }) => setRows(data || []));
  }, [kind, version, open]);

  const shown = useMemo(() => {
    const term = q.trim().toLowerCase();
    if (!term) return rows;
    return rows.filter((r) => JSON.stringify(r).toLowerCase().includes(term));
  }, [rows, q]);

  if (open) {
    return <ItemDetail key={`${open.kind}-${open.id}`} kind={open.kind} id={open.id} onBack={() => setOpen(null)} onOpen={(k, i) => setOpen({ kind: k, id: i })} bump={bump} ask={ask} />;
  }

  return (
    <>
      <main className="screen">
        <header className="screen-head">
          <div>
            <span className="eyebrow">People · Places · Products · Programs</span>
            <h1 className="title">Collective</h1>
          </div>
        </header>

        <div className="segments" role="group" aria-label="Section">
          {KIND_ORDER.map((k) => (
            <button key={k} aria-pressed={kind === k} onClick={() => { setKind(k); setQ(''); setAdding(false); }}>{KINDS[k].label}</button>
          ))}
        </div>

        <div className="search">
          <SearchIcon />
          <label htmlFor="q" className="sr-only">Search {cfg.label}</label>
          <input id="q" value={q} onChange={(e) => setQ(e.target.value)} placeholder={`Search ${rows.length} ${cfg.label.toLowerCase()}…`} />
        </div>

        {adding && <ItemForm kind={kind} onCancel={() => setAdding(false)} onDone={(d) => { setAdding(false); bump(); setOpen({ kind, id: d.id }); }} />}

        {shown.length === 0 && !adding && (
          <p className="empty">{rows.length ? 'No matches.' : kind === 'person'
            ? 'No people yet. Add collaborators here, privately, only with their agreement to be in your contacts.'
            : `No ${cfg.label.toLowerCase()} yet. Tap + to add one.`}</p>
        )}
        {shown.map((r) => {
          const badge = cfg.badge(r);
          return (
            <button key={r.id} className="list-item" onClick={() => setOpen({ kind, id: r.id })}>
              <div className="row" style={{ alignItems: 'flex-start' }}>
                <h3>{r.name}</h3>
                {badge && <span className={`badge ${badge === 'upcoming' || badge === 'active' ? 'accent' : ''}`}>{badge}</span>}
              </div>
              {cfg.sub(r) && <span className="sub">{cfg.sub(r)}</span>}
              {(r.summary || r.notes) && <span className="sum">{r.summary || r.notes}</span>}
            </button>
          );
        })}
        <div style={{ height: 60 }} />
      </main>
      {!adding && <button className="fab" aria-label={`Add a ${cfg.one}`} onClick={() => setAdding(true)}><PlusIcon /></button>}
    </>
  );
}
