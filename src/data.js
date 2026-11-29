// Sample data for the demo. Partner organizations below are fictional.
// Edit anything here to change what the app shows.

export const user = { name: 'Niti', initial: 'N' };

export const overnight = [
  { text: 'Drafted the Meetup #03 announcement', action: 'Review', ask: 'Show me the Meetup #03 announcement draft.' },
  { text: 'Hunts Point Textile Co-op replied about spring', action: 'Reply', ask: 'Help me reply to Hunts Point Textile Co-op about spring workshop dates.' },
  { text: 'Grant letter of intent due Dec 12', action: 'Finish', ask: 'What is left on the grant letter of intent?' }
];

export const focus = {
  when: 'Writing time · 9:00 – 11:00',
  title: 'Paper: Co-making across generations, section 4',
  note: 'Holding messages, except Carissa and your co-authors.'
};

export const agenda = [
  { time: '1:00', text: 'Spring syllabus, week 3: participatory prototyping', tag: 'Teaching' },
  { time: '4:00', text: 'Intro call: Concourse Youth Arts', tag: 'Community' },
  { time: 'Spark', text: "Ask last fall's participants what they'd make next.", tag: 'Workshops', muted: true }
];

export const starterChat = [
  { role: 'user', content: 'Draft the Meetup #03 announcement and find a venue near Fordham.' },
  { role: 'assistant', content: 'Here\'s a draft for the Meetup page. Change anything before it goes up.' },
  {
    type: 'draft',
    label: 'Meetup post · Bronx C@L Meetup',
    title: 'Bronx C@L Meetup #03: Repair Night',
    body: 'Bring something broken: a lamp, a jacket, a chair. We\'ll fix it together and talk about why repair is a skill worth sharing. Thu Dec 10, 6–8pm. Beginners and experts welcome.',
    doneText: 'Approved. I\'ll post it once the venue confirms.'
  },
  {
    type: 'calendar',
    day: 'THU',
    date: '10',
    title: 'Two venues near Fordham look free',
    body: 'A branch library community room and a church hall on 188th St. Want me to email both?'
  }
];

export const suggestions = [
  'Tighten my grant letter of intent',
  'Pitch our work to a design magazine',
  'Plan week 3 of my class',
  'Thank-you note to Oyate for hosting'
];

export const notes = [
  { kind: 'voice', meta: 'Voice · 0:51', text: 'Elders taught teens to splice yarn before the robots ever moved.', tags: ['#workshop', '#paper'] },
  { kind: 'photo', color: '#3b2a4a', dot: '#c9a3e6', text: 'Quilting circle, week 6', tags: ['#workshop'] },
  { kind: 'quote', meta: 'Participant, 60s · consent ✓', text: '"I didn\'t know I was an engineer until today."', tags: ['#paper', '#press'] },
  { kind: 'note', meta: 'Note', text: 'Grant angle: intergenerational making as a path into hardware jobs.', tags: ['#grant'] },
  { kind: 'photo', color: '#5a2e23', dot: '#e8a07f', text: 'Meetup #01 at Oyate', tags: ['#meetup'] },
  { kind: 'voice', meta: 'Voice · 1:24', text: 'Repair night idea: everyone brings one broken thing.', tags: ['#meetup'] }
];

export const pattern =
  '4 notes this fall link intergenerational making to job skills. That\'s your grant story, and a magazine pitch.';

export const pipeline = {
  Partners: [
    { name: 'Hunts Point Textile Co-op', due: 'Spring', status: 'Co-hosting a workshop · waiting on dates', progress: 30, next: 'Propose 3 dates' },
    { name: 'Concourse Youth Arts', due: 'Today 4:00', status: 'Intro call: teen robotics craft circle', progress: 10, next: 'Prep 3 questions' },
    { name: 'Oyate', due: 'Done', status: 'Hosted Meetup #01 · 16 attended', progress: 100, next: 'Send thank-you + photos' }
  ],
  Grants: [
    { name: 'University engagement grant', due: 'Dec 12', status: 'Letter of intent · mostly drafted', progress: 70, next: 'Tighten to one page' },
    { name: 'Community arts foundation', due: 'Feb', status: 'Checking fit with program goals', progress: 15, next: 'Summarize eligibility' },
    { name: 'Research grant with PhD co-authors', due: 'Spring', status: 'Concept note', progress: 20, next: 'Outline aims' }
  ],
  Papers: [
    { name: 'Co-making across generations', due: 'Jan', status: 'Section 4 · 3 co-author comments open', progress: 60, next: 'Match quotes to comments' },
    { name: 'Robots in craft circles', due: 'Spring', status: 'Analyzing fall workshop data', progress: 35, next: 'Draft findings outline' }
  ],
  Press: [
    { name: 'Design magazine pitch', due: 'Dec', status: 'Draft ready · 3 photo releases needed', progress: 80, next: 'Draft consent note' },
    { name: 'Workshop photo essay', due: 'Spring', status: 'Selecting images', progress: 25, next: 'Shortlist 12 photos' }
  ]
};
