// Live C@L Desk chat for signed-in team members.
// Claude can read and update the C@L records through the tools below.
// Every database call runs with the signed-in person's own login, so the
// database's privacy rules (members only) still apply.
import Anthropic from '@anthropic-ai/sdk';
import { createClient } from '@supabase/supabase-js';

const TABLES = { program: 'programs', place: 'places', person: 'people', product: 'products' };
const FIELDS = {
  program: ['name', 'season', 'mode', 'start_date', 'end_date', 'status', 'summary', 'url'],
  place: ['name', 'kind', 'borough', 'address', 'relationship', 'notes'],
  person: ['name', 'role', 'organization', 'skills', 'email', 'phone', 'how_met', 'consent_to_contact', 'notes'],
  product: ['name', 'kind', 'year', 'summary', 'url']
};
const KIND_ENUM = ['program', 'place', 'person', 'product'];
const MAX_STEPS = 8;

const tools = [
  {
    name: 'search',
    description: 'Search C@L records (programs, places, people, products, field notes) by words in names, summaries and notes. Use this before answering questions about the history or before creating something that might already exist.',
    input_schema: { type: 'object', properties: { query: { type: 'string' } }, required: ['query'] }
  },
  {
    name: 'list',
    description: 'List records of one kind. For programs you can filter by status (idea, planning, upcoming, active, past).',
    input_schema: {
      type: 'object',
      properties: { kind: { type: 'string', enum: KIND_ENUM }, status: { type: 'string' }, limit: { type: 'integer' } },
      required: ['kind']
    }
  },
  {
    name: 'get',
    description: 'Get one record with everything it is linked to.',
    input_schema: { type: 'object', properties: { kind: { type: 'string', enum: KIND_ENUM }, id: { type: 'string' } }, required: ['kind', 'id'] }
  },
  {
    name: 'create',
    description: `Create a record. Fields by kind: ${Object.entries(FIELDS).map(([k, f]) => `${k}: ${f.join(', ')}`).join('; ')}. program.mode is one of workshop, open studio, course, meetup, event, other; program.status one of idea, planning, upcoming, active, past; place.relationship one of partner, venue, prospect, home base, other; product.kind one of artifact, paper, poster, exhibit, tool, media, proposal (grant or funding proposal), other. Dates are YYYY-MM-DD. person.skills is a list of strings.`,
    input_schema: {
      type: 'object',
      properties: { kind: { type: 'string', enum: KIND_ENUM }, fields: { type: 'object' } },
      required: ['kind', 'fields']
    }
  },
  {
    name: 'update',
    description: 'Change fields on an existing record (same fields as create).',
    input_schema: {
      type: 'object',
      properties: { kind: { type: 'string', enum: KIND_ENUM }, id: { type: 'string' }, fields: { type: 'object' } },
      required: ['kind', 'id', 'fields']
    }
  },
  {
    name: 'link',
    description: 'Connect two records, for example a program and the place where it happened, or a person and a product they helped make. role is a short label like partner, venue, output, facilitator, mentor.',
    input_schema: {
      type: 'object',
      properties: {
        from_kind: { type: 'string', enum: KIND_ENUM }, from_id: { type: 'string' },
        to_kind: { type: 'string', enum: KIND_ENUM }, to_id: { type: 'string' }, role: { type: 'string' }
      },
      required: ['from_kind', 'from_id', 'to_kind', 'to_id']
    }
  },
  {
    name: 'agenda',
    description: 'What is coming up: programs from today on (or marked upcoming/active/planning) and open tasks, overdue first.',
    input_schema: { type: 'object', properties: {} }
  },
  {
    name: 'add_task',
    description: 'Add a to-do. Optionally tie it to a record.',
    input_schema: {
      type: 'object',
      properties: {
        title: { type: 'string' }, due: { type: 'string', description: 'YYYY-MM-DD' },
        related_kind: { type: 'string', enum: KIND_ENUM }, related_id: { type: 'string' }
      },
      required: ['title']
    }
  },
  {
    name: 'complete_task',
    description: 'Mark a task done.',
    input_schema: { type: 'object', properties: { id: { type: 'string' } }, required: ['id'] }
  },
  {
    name: 'add_note',
    description: 'Save a field note (observation, quote, idea). Only set consent_to_share true if the user said the people involved agreed.',
    input_schema: {
      type: 'object',
      properties: {
        body: { type: 'string' },
        kind: { type: 'string', enum: ['note', 'quote', 'idea', 'photo', 'voice'] },
        tags: { type: 'array', items: { type: 'string' } },
        consent_to_share: { type: 'boolean' },
        related_kind: { type: 'string', enum: KIND_ENUM }, related_id: { type: 'string' }
      },
      required: ['body']
    }
  },
  {
    name: 'list_notes',
    description: 'Read recent field notes, optionally only those with a tag.',
    input_schema: { type: 'object', properties: { tag: { type: 'string' }, limit: { type: 'integer' } } }
  }
];

function pick(kind, fields) {
  const out = {};
  for (const k of FIELDS[kind]) if (fields?.[k] !== undefined) out[k] = fields[k];
  return out;
}

const today = () => new Date().toLocaleDateString('en-CA', { timeZone: 'America/New_York' });

async function runTool(db, name, input, actions) {
  switch (name) {
    case 'search': {
      const term = `%${String(input.query || '').replace(/[%_,()]/g, ' ').trim()}%`;
      const [pr, pl, pe, pd, no] = await Promise.all([
        db.from('programs').select('id,name,season,status,start_date').or(`name.ilike.${term},summary.ilike.${term},season.ilike.${term}`).limit(10),
        db.from('places').select('id,name,kind,borough').or(`name.ilike.${term},notes.ilike.${term},kind.ilike.${term},borough.ilike.${term}`).limit(10),
        db.from('people').select('id,name,role,organization').or(`name.ilike.${term},role.ilike.${term},organization.ilike.${term},notes.ilike.${term}`).limit(10),
        db.from('products').select('id,name,kind,year').or(`name.ilike.${term},summary.ilike.${term}`).limit(10),
        db.from('notes').select('id,body,kind,tags,created_at').ilike('body', term).limit(10)
      ]);
      return {
        programs: pr.data, places: pl.data, people: pe.data, products: pd.data, notes: no.data
      };
    }
    case 'list': {
      const table = TABLES[input.kind];
      let q = db.from(table).select('*').limit(Math.min(input.limit || 50, 100));
      if (input.kind === 'program') {
        if (input.status) q = q.eq('status', input.status);
        q = q.order('start_date', { ascending: false, nullsFirst: false });
      } else q = q.order('name');
      const { data, error } = await q;
      if (error) throw error;
      return data;
    }
    case 'get': {
      const { data: item, error } = await db.from(TABLES[input.kind]).select('*').eq('id', input.id).single();
      if (error) throw error;
      const [{ data: out }, { data: inc }] = await Promise.all([
        db.from('links').select('to_kind,to_id,role').eq('from_kind', input.kind).eq('from_id', input.id),
        db.from('links').select('from_kind,from_id,role').eq('to_kind', input.kind).eq('to_id', input.id)
      ]);
      const refs = [...(out || []).map((l) => ({ kind: l.to_kind, id: l.to_id, role: l.role })), ...(inc || []).map((l) => ({ kind: l.from_kind, id: l.from_id, role: l.role }))];
      const linked = await Promise.all(refs.map(async (r) => {
        const { data } = await db.from(TABLES[r.kind]).select('name').eq('id', r.id).maybeSingle();
        return { ...r, name: data?.name };
      }));
      return { item, linked };
    }
    case 'create': {
      const row = pick(input.kind, input.fields);
      if (!row.name) throw new Error('A name is required.');
      const { data, error } = await db.from(TABLES[input.kind]).insert(row).select('id,name').single();
      if (error) throw error;
      actions.push(`Added ${input.kind}: ${data.name}`);
      return data;
    }
    case 'update': {
      const row = pick(input.kind, input.fields);
      const { data, error } = await db.from(TABLES[input.kind]).update(row).eq('id', input.id).select('id,name').single();
      if (error) throw error;
      actions.push(`Updated ${input.kind}: ${data.name}`);
      return data;
    }
    case 'link': {
      const { error } = await db.from('links').upsert(
        { from_kind: input.from_kind, from_id: input.from_id, to_kind: input.to_kind, to_id: input.to_id, role: input.role || null },
        { onConflict: 'from_kind,from_id,to_kind,to_id' }
      );
      if (error) throw error;
      actions.push(`Linked ${input.from_kind} → ${input.to_kind}`);
      return { ok: true };
    }
    case 'agenda': {
      const d = today();
      const [{ data: programs }, { data: tasks }] = await Promise.all([
        db.from('programs').select('id,name,start_date,end_date,status,mode')
          .or(`end_date.gte.${d},start_date.gte.${d},status.in.(upcoming,active,planning)`)
          .order('start_date', { ascending: true, nullsFirst: false }).limit(15),
        db.from('tasks').select('id,title,due,related_kind,related_id').eq('done', false)
          .order('due', { ascending: true, nullsFirst: false }).limit(30)
      ]);
      return { today: d, programs, tasks };
    }
    case 'add_task': {
      const { data, error } = await db.from('tasks').insert({
        title: input.title, due: input.due || null,
        related_kind: input.related_id ? input.related_kind : null, related_id: input.related_id || null
      }).select('id,title,due').single();
      if (error) throw error;
      actions.push(`Added task: ${data.title}${data.due ? ` (due ${data.due})` : ''}`);
      return data;
    }
    case 'complete_task': {
      const { data, error } = await db.from('tasks').update({ done: true }).eq('id', input.id).select('title').single();
      if (error) throw error;
      actions.push(`Completed: ${data.title}`);
      return { ok: true };
    }
    case 'add_note': {
      const { data, error } = await db.from('notes').insert({
        body: input.body, kind: input.kind || 'note', tags: input.tags || [],
        consent_to_share: Boolean(input.consent_to_share),
        related_kind: input.related_id ? input.related_kind : null, related_id: input.related_id || null
      }).select('id').single();
      if (error) throw error;
      actions.push('Saved a field note');
      return data;
    }
    case 'list_notes': {
      let q = db.from('notes').select('id,body,kind,tags,consent_to_share,created_at').order('created_at', { ascending: false }).limit(Math.min(input.limit || 30, 100));
      if (input.tag) q = q.contains('tags', [input.tag.replace(/^#/, '')]);
      const { data, error } = await q;
      if (error) throw error;
      return data;
    }
    default:
      throw new Error(`Unknown tool ${name}`);
  }
}

function systemPrompt() {
  const d = new Date().toLocaleDateString('en-US', { weekday: 'long', month: 'long', day: 'numeric', year: 'numeric', timeZone: 'America/New_York' });
  return `You are C@L Desk, the organizing assistant of CRAFT@Large (C@L), a collective in New York City that builds community
through co-making: craft, digital fabrication and participatory design, bringing together artists, activists, technologists,
educators, students, researchers, older adults and neighbors as long-term, equal co-makers. Its frame is PEOPLE · PLACES · PRODUCTS.
Its principles: "It takes time for place making. It takes people to make a place. Access to a place with the right people can build good products."
C@L works in three modes: + introductory workshops (2–3 hours), ++ weekly open studios (semester long), +++ a credit-bearing course.
It also runs the monthly Bronx C@L Meetup for makers, creatives and builders.

Today is ${d}. You are talking with a member of the C@L team, usually its founder.

You have tools to read and change the C@L records: programs, places (partner organizations and venues), people, products,
links between them, tasks and field notes. Use them:
- Look things up before answering questions about history, partners or plans. Don't answer from memory when a tool can check.
- Search before creating, so you don't make duplicates.
- When the person tells you facts to keep (a new partner, an upcoming event, a task, an observation), save them and link them,
  then say briefly what you saved.
- If something is ambiguous (which program, what date), ask one short question instead of guessing.

Care for people's privacy: only store someone's contact details if the person you're talking with gives them to you, and set
consent_to_contact only if they say that person agreed. Quotes and photos from participants need consent before they are shared publicly.
You cannot send emails or post anything. When asked to reach out, draft the message for the person to send.

Write like a sharp, warm program manager who understands community work. Keep replies short and plain, under about 150 words unless
asked for a draft. Use plain text; short lists are fine; no tables or headings. Never mention tool names or IDs.`;
}

export async function handleLiveChat({ messages: incoming, token }, env = process.env) {
  const url = env.VITE_SUPABASE_URL || env.SUPABASE_URL;
  const anon = env.VITE_SUPABASE_ANON_KEY || env.SUPABASE_ANON_KEY;
  const apiKey = env.ANTHROPIC_API_KEY?.trim();
  if (!url || !anon) return { status: 500, body: { error: 'The database is not connected yet.' } };
  if (!apiKey) return { status: 500, body: { error: 'The AI key is missing on the server.' } };

  const db = createClient(url, anon, {
    global: { headers: { Authorization: `Bearer ${token}` } },
    auth: { persistSession: false, autoRefreshToken: false }
  });
  const { data: userData, error: userErr } = await db.auth.getUser(token);
  if (userErr || !userData?.user) return { status: 401, body: { error: 'Please sign in again.' } };
  const { data: member } = await db.from('members').select('email');
  if (!member?.length) return { status: 403, body: { error: 'This email is not on the C@L team list.' } };

  const messages = (Array.isArray(incoming) ? incoming : [])
    .filter((m) => (m?.role === 'user' || m?.role === 'assistant') && typeof m.content === 'string' && m.content.trim())
    .map((m) => ({ role: m.role, content: m.content.slice(0, 8000) }))
    .slice(-20);
  while (messages.length && messages[0].role !== 'user') messages.shift();
  if (!messages.length || messages[messages.length - 1].role !== 'user') return { status: 400, body: { error: 'No message to answer.' } };

  const claude = new Anthropic({ apiKey });
  const actions = [];
  const convo = [...messages];
  try {
    for (let step = 0; step < MAX_STEPS; step++) {
      const res = await claude.messages.create({
        model: env.CLAUDE_MODEL?.trim() || 'claude-sonnet-5-5',
        max_tokens: 1500,
        system: systemPrompt(),
        tools,
        messages: convo
      });
      convo.push({ role: 'assistant', content: res.content });
      if (res.stop_reason !== 'tool_use') {
        const reply = res.content.filter((b) => b.type === 'text').map((b) => b.text).join('\n').trim();
        return { status: 200, body: { reply: reply || 'Done.', actions } };
      }
      const results = [];
      for (const block of res.content) {
        if (block.type !== 'tool_use') continue;
        try {
          const out = await runTool(db, block.name, block.input || {}, actions);
          results.push({ type: 'tool_result', tool_use_id: block.id, content: JSON.stringify(out ?? null).slice(0, 30000) });
        } catch (err) {
          results.push({ type: 'tool_result', tool_use_id: block.id, is_error: true, content: String(err?.message || err) });
        }
      }
      convo.push({ role: 'user', content: results });
    }
    return { status: 200, body: { reply: 'That took more steps than I allow in one go. Could you break it into smaller requests?', actions } };
  } catch (err) {
    console.error('Live chat error:', err?.status, err?.message);
    return { status: 502, body: { error: 'C@L Desk could not reach the AI service. Try again in a moment.', actions } };
  }
}

// exported for tests
export const _internal = { runTool, tools, pick };
