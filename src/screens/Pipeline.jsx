import { useState } from 'react';
import { pipeline } from '../data.js';

const groups = Object.keys(pipeline);

function dueSoonCount() {
  // Items with a specific date (like "Dec 12") or "Today" count as coming up.
  return Object.values(pipeline).flat().filter((i) => /\d|today/i.test(i.due) && i.progress < 100).length;
}

export default function Pipeline({ ask }) {
  const [group, setGroup] = useState(groups[0]);
  const all = Object.values(pipeline).flat();
  const active = all.filter((i) => i.progress < 100).length;

  return (
    <main className="screen">
      <header className="screen-head">
        <div>
          <span className="eyebrow">Everything CRAFT@Large is moving forward</span>
          <h1 className="title">Pipeline</h1>
        </div>
      </header>

      <div className="stats">
        <section className="card stat">
          <span className="label">Active</span>
          <strong>{active}</strong>
          <span>partners, grants, papers, pitches</span>
        </section>
        <section className="card stat">
          <span className="label">Coming up</span>
          <strong style={{ color: 'var(--accent)' }}>{dueSoonCount()}</strong>
          <span>with a date set</span>
        </section>
      </div>

      <div className="segments" role="group" aria-label="Pipeline section">
        {groups.map((g) => (
          <button key={g} aria-pressed={group === g} onClick={() => setGroup(g)}>{g}</button>
        ))}
      </div>

      {pipeline[group].map((item) => (
        <article className="card item" key={item.name}>
          <div className="row" style={{ alignItems: 'baseline' }}>
            <h3>{item.name}</h3>
            <span className="due">{item.due}</span>
          </div>
          <div className="bar" aria-hidden="true"><div style={{ width: `${item.progress}%` }} /></div>
          <span className="status">{item.status}</span>
          <button className="next" onClick={() => ask(`${item.next} for "${item.name}".`)}>Next: {item.next} →</button>
        </article>
      ))}
    </main>
  );
}
