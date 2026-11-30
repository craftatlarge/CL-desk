# C@L Desk

**From CRAFT@Large.** An assistant for the organizing work around co-making, built on the C@L frame of
**People · Places · Products**, plus the **Programs** that connect them.

> It takes time for place making. It takes people to make a place.
> Access to a place with the right people can build good products.

The app has two faces:

| Who | What they see |
|---|---|
| **Anyone with the link** | A demo with fictional sample data. The demo chat answers with sample replies, or with live AI once they enter the demo passcode. |
| **Signed-in team members** | The real C@L Desk: **Today** (what's coming up, to-dos), **Chat** (reads and updates the records), **Field notes**, and **Collective** (People, Places, Products, Programs, and how they're linked). |

Only emails listed in the database's `members` table can see real data. Everyone else gets nothing back,
even if they sign in.

---

## Setup

### 1. The database (Supabase)

1. In your Supabase project, open **SQL Editor → New query**.
2. Paste all of `supabase/schema.sql` and click **Run**. This creates the tables and privacy rules.
3. Add team members (the history file you were given already adds the CRAFT@Large Gmail):
   ```sql
   insert into members (email) values ('someone@example.com');
   ```
4. **Authentication → URL Configuration**:
   - **Site URL:** your Vercel address, e.g. `https://cl-desk-topaz.vercel.app`
   - **Redirect URLs:** add the same address, plus `http://localhost:5173` for local testing.
5. **Project Settings → API**: copy the **Project URL** and the **anon / publishable key**.
   Never use the `service_role` / secret key in this app.

### 2. The website (Vercel)

In your Vercel project: **Settings → Environment Variables**, add:

| Name | Value |
|---|---|
| `ANTHROPIC_API_KEY` | your Claude API key |
| `DEMO_PASSCODE` | the word for the public demo chat |
| `VITE_SUPABASE_URL` | Supabase Project URL |
| `VITE_SUPABASE_ANON_KEY` | Supabase anon / publishable key |

Then **Deployments → ⋯ → Redeploy**.

### 3. Sign in

Open the site, click **Team sign in** (or the round initial button on the demo's Today screen), enter your
team email, and open the link Supabase emails you.

### Running on a computer (optional)

```
npm install
npm run dev
```
Put the same variables in a `.env` file (copy `.env.example`).

---

## Privacy rules built in

- Real data lives only in Supabase, never in this code repository.
- People's contact details are stored only when you add them, with a "consented to contact" flag.
- Field notes have a "consented to share" flag for quotes and photos.
- Research data collected under an IRB protocol belongs in the systems that protocol names, not here.

## How it's built

```
src/demo/         the public demo (sample data in src/demo/data.js)
src/real/         the signed-in app: Today, Chat, Notes, Collective
src/real/kinds.js which fields People, Places, Products and Programs have
lib/assistant.js  demo chat
lib/live.js       team chat: Claude with tools to search, add, link and update records
api/chat.js       the chat endpoint on Vercel
supabase/         database setup
```
