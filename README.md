# C@L Desk

**From CRAFT@Large.** An assistant for the organizing work around creative practice:
community partners, workshops, teaching, papers, grants and press. So makers can stay in the work.

This is a prototype. Every screen uses sample data, and the partner organizations are fictional.
The **Chat** tab gives real AI answers once you add a Claude API key. Without one, it uses demo replies.

| Tab | What it shows |
|---|---|
| **Today** | What C@L Desk handled, your protected focus time, the rest of the day |
| **Chat** | Drafts announcements, emails, grant text and pitches. Nothing goes out without your approval |
| **Field notes** | Voice notes, photos, participant quotes and notes from workshops and meetups, tagged by project |
| **Pipeline** | Partners, grants, papers and press pitches, each with a status and next step |

---

## 1. Run it on your computer (about 10 minutes)

**You need:** [VS Code](https://code.visualstudio.com) and [Node.js](https://nodejs.org) (the "LTS" version).

1. In VS Code: **File → Open Folder…** and choose the `cal-desk` folder.
2. Open the terminal: **Terminal → New Terminal**.
3. Install everything (first time only):
   ```
   npm install
   ```
4. Start the app:
   ```
   npm run dev
   ```
   Your browser opens at http://localhost:5173. To stop the app, click the terminal and press `Ctrl + C`.

### Turn on the real AI chat

1. Get an API key at [console.anthropic.com](https://console.anthropic.com). You add a few dollars of credit; a demo like this uses very little.
2. In VS Code, make a copy of `.env.example` and name it `.env`.
3. Paste your key after `ANTHROPIC_API_KEY=`, and choose a passcode after `DEMO_PASSCODE=`.
4. Stop the app (`Ctrl + C`) and run `npm run dev` again. The Chat tab now says **Live AI**.

The `.env` file never gets uploaded to GitHub, so your key stays private.

---

## 2. Put it online for friends and family (about 10 minutes)

1. Go to [vercel.com](https://vercel.com) and **sign up with GitHub**.
2. Click **Add New… → Project**, and import `craftatlarge/cal-desk`.
   If you don't see it, click **Adjust GitHub App Permissions** and give Vercel access to the `craftatlarge` organization.
3. Before clicking Deploy, open **Environment Variables** and add:
   - `ANTHROPIC_API_KEY`: your key
   - `DEMO_PASSCODE`: the word you'll tell family (for example, `quilt`)
4. Click **Deploy**. After a minute you get a link like `cal-desk.vercel.app` to share.

Anyone with the link can look around. Only people with the passcode can use the live AI chat,
so strangers can't spend your API credit.

Every time new code is pushed to GitHub, Vercel updates the site automatically.

---

## 3. Make it yours

- **Change the sample content:** edit `src/data.js` (names, meetups, partners, grants, notes).
- **Change how the assistant talks and what it knows:** edit `systemPrompt()` in `lib/assistant.js`.
- **Change colors and fonts:** the variables at the top of `src/styles.css` (`--accent` is the pink).

## How it's built

```
src/            the app you see (React)
  data.js       all sample content
  screens/      Today, Chat, Field notes, Pipeline
lib/assistant.js  the assistant's instructions and the call to Claude
api/chat.js     the online version of the chat (runs on Vercel)
vite.config.js  runs the same chat locally during `npm run dev`
```

## Privacy and next steps

- Keep this separate from university systems: connect only CRAFT@Large accounts
  (for example bronxcraftatlarge@gmail.com), never a work email or calendar.
- Photos and quotes from participants need their consent before they're shared.
- Ideas for later: connect the CRAFT@Large Gmail and Google Calendar, save field notes
  to a database, and add voice-note transcription.
