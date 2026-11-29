// Vercel serverless function: POST /api/chat  (GET returns whether chat is live/locked)
import { handleChat, status } from '../lib/assistant.js';

export default async function handler(req, res) {
  if (req.method === 'GET') return res.status(200).json(status());
  if (req.method !== 'POST') return res.status(405).json({ error: 'Use POST.' });
  const body = typeof req.body === 'string' ? JSON.parse(req.body || '{}') : req.body || {};
  const result = await handleChat(body);
  res.status(result.status).json(result.body);
}
