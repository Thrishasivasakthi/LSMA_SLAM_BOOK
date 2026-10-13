# The Great Office Migration — Y2K Slam Book

## Why Y2K?
Y2K is a visual style inspired by late-1990s / early-2000s internet pages: bright gradients, playful buttons, retro window chrome, glittery colours and personal profile pages. It is an aesthetic choice, not a requirement.

## What is included
- Responsive single-page slam book with the 20 original questions, bonus questions, address question and funny final message.
- Office superlative voting demo and quick-fire questions.
- Memory Wall and export to a `.txt` file.
- No build step; just `index.html`.

## How submissions work (now with shared DB ✅)
`server.js` (Node, zero dependencies) serves `index.html` and stores every
friend's entry in `db.json` on your machine:
- `POST /api/entries` — saves one slam-book entry (name `a0` required).
- `GET /api/entries` — public Memory Wall. **Email, phone and home address
  (`a2`, `a4`, `a24`) are stripped out** — friends never see each other's
  private contacts.
- `GET /api/entries?key=ADMIN_KEY` — organiser view **with** private contacts.
- `GET /api/export` / `?key=ADMIN_KEY` — download all entries as text.
- `GET+POST /api/votes` — shared superlative nominations.

Run it: `node server.js` (env: `PORT`, `SLAM_ADMIN_KEY`, default key `lsma2026`).
Open `http://localhost:3000` and share your public tunnel link instead.

## Your live link (Cloudflare quick tunnel)
The public link looks like `https://<words>.trycloudflare.com` and works as
long as this PC + `server.js` + `cloudflared` stay running. If the link dies
(reboot/sleep), just re-run `cloudflared tunnel --url http://localhost:3000`
to get a fresh one and share it again on WhatsApp.

## Publish on GitHub Pages
1. Create a new GitHub repository (for example `office-slam-book`).
2. Upload `index.html` and `README.md` to the repository root.
3. Open **Settings → Pages**.
4. Under Build and deployment, choose **Deploy from a branch**, select `main` and `/ (root)`, then Save.
5. Wait for the Pages URL shown there and share it in WhatsApp.

## Permanent link on Vercel + Supabase (free, ~10 min, stays up forever)
Vercel's servers can't keep a `db.json` file (it gets wiped), so the
permanent setup uses Supabase (free Postgres) as the database. The `api/`
folder is already coded for it — you only click and paste.

1. **Supabase (database):** sign up at supabase.com → New project (free) →
   open **SQL Editor** → paste the whole `supabase.sql` file from this folder
   → Run. Then open **Project Settings → API** and copy:
   `Project URL` (= SUPABASE_URL) and the `service_role` key
   (= SUPABASE_SERVICE_KEY, keep it secret).
2. **Push this folder to GitHub:** create a repo (e.g. `lsma-slam-book`),
   upload everything (`index.html`, `server.js`, `api/`, `supabase.sql`…).
   (`db.json` is git-ignored on purpose — friends' phone numbers and home
   addresses must never go to GitHub.)
3. **Vercel:** sign up at vercel.com → Add New → Project → Import the repo →
   **Environment Variables** → add `SUPABASE_URL`, `SUPABASE_SERVICE_KEY`,
   and `SLAM_ADMIN_KEY` (pick your own organiser key, e.g. `lsma2026`) →
   Deploy.
4. Share the `https://your-project.vercel.app` link on WhatsApp. Done —
   it works even when your PC is off, and the Memory Wall is shared for all.

## Add real submissions
The next step is to connect the form submit handler to a form endpoint or serverless backend and decide which fields are public. The address, phone, and email should be private organiser-only fields; the shared Memory Wall should omit them. A front-end-only hidden field is not access control.
