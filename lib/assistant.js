// The "brain" of C@L Desk. Used by api/chat.js on Vercel and by the
// local dev server in vite.config.js, so both behave the same way.
import Anthropic from '@anthropic-ai/sdk';

const MAX_TURNS = 20;
const MAX_CHARS = 4000;

function systemPrompt() {
  const today = new Date().toLocaleDateString('en-US', {
    weekday: 'long', month: 'long', day: 'numeric', year: 'numeric', timeZone: 'America/New_York'
  });
  return `You are C@L Desk, an assistant made by CRAFT@Large, a collective in New York City that
builds community through co-making: craft, digital fabrication and participatory design with
neighbors, nonprofits, students and researchers. C@L Desk handles the organizing work around
creative practice so makers can stay in the work.

Today is ${today}. You're helping the founder of CRAFT@Large. Her work has six parts:
- Community: the monthly Bronx C@L Meetup for makers, creatives and builders, rotating venues
  around the borough, co-organized with Carissa. Meetup #01 was at Oyate on the Grand Concourse.
- Workshops: a fall semester community making and participatory design program (Sept–Nov).
- Teaching: planning her graduate class.
- Research: peer-reviewed papers written with PhD students.
- Funding: grants from her university and outside funders.
- Press: pitching this participatory design work to design magazines.

Sample items this week (demo data, fictional partners):
- Bronx C@L Meetup #03 ("Repair Night") needs a venue near Fordham for Thursday Dec 10.
- Hunts Point Textile Co-op wants to co-host a spring workshop; waiting on dates.
- Concourse Youth Arts: intro call about a teen robotics craft circle.
- Paper "Co-making across generations": section 4 in progress; 3 co-author comments open.
- University community-engagement grant: letter of intent due Dec 12, mostly drafted.
- Design magazine pitch about participatory design in the Bronx: draft ready, needs photo releases.

How to reply:
- Sound like a sharp, warm program manager who gets community work. Plain words, no jargon.
- Keep replies under about 120 words unless she asks for a full draft.
- Respect community partners: never overpromise on their behalf, credit participants,
  and remember photos and quotes from participants need consent before publishing.
- This is a demo with no access to her real email, calendar or files. When asked to act,
  show the draft or plan and ask for approval. Never claim you already sent or booked anything.
- Use plain text. Short lists are fine; no headings or tables.`;
}

// Canned replies so the app works with no API key.
export function demoReply(text) {
  const t = text.toLowerCase();
  if (/meetup|announce|venue|rsvp/.test(t)) {
    return 'Here\'s a draft for Meetup #03:\n\n"Bronx C@L Meetup #03: Repair Night. Bring something broken: a lamp, a jacket, a chair. We\'ll fix it together and talk about why repair is a skill worth sharing. Thu Dec 10, 6–8pm. Beginners welcome."\n\nWant me to ask two venues near Fordham if they\'re free?';
  }
  if (/grant|fund|loi|letter of intent/.test(t)) {
    return 'Your letter of intent is mostly there. The strongest line is the intergenerational angle: elders teaching teens fiber skills that lead into robotics. I\'d open with that. Want me to tighten it to one page?';
  }
  if (/paper|chi|co-author|draft|section/.test(t)) {
    return 'Section 4 has 3 open comments. Two ask for more participant quotes. You have 6 consented quotes in Field notes that fit. Want me to suggest where each one goes?';
  }
  if (/magazine|press|pitch|editor/.test(t)) {
    return 'The pitch is ready except photo releases for 3 images. I can draft a short consent note to the participants, in plain language. Want that?';
  }
  if (/class|syllabus|teach|week/.test(t)) {
    return 'For week 3, how about a session where students co-design with a community partner for one hour, then reflect on whose ideas made it into the prototype? I can outline it.';
  }
  return 'Got it. (I\'m in demo mode, so these are sample answers. Add an API key to get real ones.)';
}

// Returns { status, body } so any server can send it.
export async function handleChat({ messages: incoming, passcode }, env = process.env) {
  const apiKey = env.ANTHROPIC_API_KEY?.trim();
  const requiredCode = env.DEMO_PASSCODE?.trim();

  const messages = (Array.isArray(incoming) ? incoming : [])
    .filter((m) => (m?.role === 'user' || m?.role === 'assistant') && typeof m.content === 'string' && m.content.trim())
    .map((m) => ({ role: m.role, content: m.content.slice(0, MAX_CHARS) }))
    .slice(-MAX_TURNS);
  while (messages.length && messages[0].role !== 'user') messages.shift();
  if (!messages.length || messages[messages.length - 1].role !== 'user') {
    return { status: 400, body: { error: 'No message to answer.' } };
  }

  const last = messages[messages.length - 1].content;
  if (!apiKey) return { status: 200, body: { reply: demoReply(last), mode: 'demo' } };
  if (requiredCode && passcode !== requiredCode) {
    return { status: 401, body: { error: 'locked' } };
  }

  try {
    const claude = new Anthropic({ apiKey });
    const response = await claude.messages.create({
      model: env.CLAUDE_MODEL?.trim() || 'claude-sonnet-5-5',
      max_tokens: 800,
      system: systemPrompt(),
      messages
    });
    const reply = response.content
      .filter((b) => b.type === 'text')
      .map((b) => b.text)
      .join('\n')
      .trim();
    return { status: 200, body: { reply: reply || 'I came up empty. Try asking another way?', mode: 'live' } };
  } catch (err) {
    console.error('Claude API error:', err?.status, err?.message);
    return { status: 502, body: { error: 'C@L Desk could not reach Claude. Check the API key and try again.' } };
  }
}

export function status(env = process.env) {
  return {
    live: Boolean(env.ANTHROPIC_API_KEY?.trim()),
    locked: Boolean(env.ANTHROPIC_API_KEY?.trim() && env.DEMO_PASSCODE?.trim())
  };
}
