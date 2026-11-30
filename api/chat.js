// Vercel serverless function: POST /api/chat  (GET returns whether the demo chat is live/locked)
// Signed-in team members send their login token and get the live C@L Desk with database tools.
// Everyone else gets the public demo chat.
import { handleChat, status } from '../lib/assistant.js';
import { handleLiveChat } from '../lib/live.js';

export default async function handler(req, res) {
  if (req.method === 'GET') return res.status(200).json(status());
  if (req.method !== 'POST') return res.status(405).json({ error: 'Use POST.' });
  const body = typeof req.body === 'string' ? JSON.parse(req.body || '{}') : req.body || {};
  const auth = req.headers.authorization || '';
  const token = auth.startsWith('Bearer ') ? auth.slice(7).trim() : '';
  const result = token && token !== 'undefined'
    ? await handleLiveChat({ messages: body.messages, token })
    : await handleChat(body);
  res.status(result.status).json(result.body);
}
