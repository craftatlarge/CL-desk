// How each kind of item is stored and shown. Used by Collective, the detail view and the add/edit form.

export const KINDS = {
  program: {
    table: 'programs',
    label: 'Programs',
    one: 'program',
    order: { column: 'start_date', ascending: false, nullsFirst: false },
    sub: (r) => [r.season, r.mode].filter(Boolean).join(' · '),
    badge: (r) => r.status,
    fields: [
      { key: 'name', label: 'Name', required: true },
      { key: 'season', label: 'Season', placeholder: 'Fall 2026' },
      { key: 'mode', label: 'Mode', type: 'select', options: ['workshop', 'open studio', 'course', 'meetup', 'event', 'other'] },
      { key: 'status', label: 'Status', type: 'select', options: ['idea', 'planning', 'upcoming', 'active', 'past'] },
      { key: 'start_date', label: 'Starts', type: 'date' },
      { key: 'end_date', label: 'Ends', type: 'date' },
      { key: 'summary', label: 'Summary', type: 'textarea' },
      { key: 'url', label: 'Link', type: 'url' }
    ]
  },
  place: {
    table: 'places',
    label: 'Places',
    one: 'place',
    order: { column: 'name', ascending: true },
    sub: (r) => [r.kind, r.borough].filter(Boolean).join(' · '),
    badge: (r) => r.relationship,
    fields: [
      { key: 'name', label: 'Name', required: true },
      { key: 'kind', label: 'Type', placeholder: 'Community organization' },
      { key: 'relationship', label: 'Relationship', type: 'select', options: ['partner', 'venue', 'prospect', 'home base', 'other'] },
      { key: 'borough', label: 'Borough' },
      { key: 'address', label: 'Address' },
      { key: 'notes', label: 'Notes', type: 'textarea' }
    ]
  },
  person: {
    table: 'people',
    label: 'People',
    one: 'person',
    order: { column: 'name', ascending: true },
    sub: (r) => [r.role, r.organization].filter(Boolean).join(' · '),
    badge: (r) => (r.consent_to_contact ? 'ok to contact' : null),
    fields: [
      { key: 'name', label: 'Name', required: true },
      { key: 'role', label: 'Role', placeholder: 'Weaver, art therapist…' },
      { key: 'organization', label: 'Organization' },
      { key: 'skills', label: 'Skills', type: 'list', placeholder: 'weaving, laser cutting' },
      { key: 'how_met', label: 'How we met' },
      { key: 'email', label: 'Email', type: 'email' },
      { key: 'phone', label: 'Phone', type: 'tel' },
      { key: 'consent_to_contact', label: 'Agreed to be contacted by C@L', type: 'checkbox' },
      { key: 'notes', label: 'Notes', type: 'textarea' }
    ]
  },
  product: {
    table: 'products',
    label: 'Products',
    one: 'product',
    order: { column: 'year', ascending: false, nullsFirst: false },
    sub: (r) => [r.kind, r.year].filter(Boolean).join(' · '),
    badge: () => null,
    fields: [
      { key: 'name', label: 'Name', required: true },
      { key: 'kind', label: 'Type', type: 'select', options: ['artifact', 'paper', 'poster', 'exhibit', 'tool', 'media', 'proposal', 'other'] },
      { key: 'year', label: 'Year', type: 'number' },
      { key: 'summary', label: 'Summary', type: 'textarea' },
      { key: 'url', label: 'Link', type: 'url' }
    ]
  }
};

export const KIND_ORDER = ['person', 'place', 'product', 'program'];

export function fmtDate(d) {
  if (!d) return '';
  const date = new Date(`${String(d).slice(0, 10)}T12:00:00`);
  return date.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: date.getFullYear() === new Date().getFullYear() ? undefined : 'numeric' });
}
