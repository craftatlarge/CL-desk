import { defineConfig, loadEnv } from 'vite';
import react from '@vitejs/plugin-react';
import { handleChat, status } from './lib/assistant.js';
import { handleLiveChat } from './lib/live.js';

// Runs /api/chat inside the dev server, so `npm run dev` is all you need locally.
// On Vercel, api/chat.js does the same job.
function localApi(env) {
  return {
    name: 'cal-desk-local-api',
    configureServer(server) {
      server.middlewares.use('/api/chat', async (req, res) => {
        const send = (code, data) => {
          res.statusCode = code;
          res.setHeader('Content-Type', 'application/json');
          res.end(JSON.stringify(data));
        };
        if (req.method === 'GET') return send(200, status(env));
        if (req.method !== 'POST') return send(405, { error: 'Use POST.' });
        let raw = '';
        for await (const chunk of req) raw += chunk;
        let body = {};
        try { body = JSON.parse(raw || '{}'); } catch { return send(400, { error: 'Bad JSON.' }); }
        const auth = req.headers.authorization || '';
        const token = auth.startsWith('Bearer ') ? auth.slice(7).trim() : '';
        const result = token && token !== 'undefined'
          ? await handleLiveChat({ messages: body.messages, token }, env)
          : await handleChat(body, env);
        send(result.status, result.body);
      });
    }
  };
}

export default defineConfig(({ mode }) => {
  const env = { ...process.env, ...loadEnv(mode, process.cwd(), '') };
  return {
    plugins: [react(), localApi(env)],
    server: { port: 5173, open: true }
  };
});
