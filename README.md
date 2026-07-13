# Village Bar Open — 2026 (availability poll)

A shared availability poll for the Village Bar Open. Friends open one link, mark each
weekend from late September through mid-November as Yes / Maybe / No, and everyone's picks
roll up into a live leaderboard that awards the best-fit weekend a "Green Jacket."

Masters-styled (Augusta green + gold). The booking-photo graphic is an original SVG
caricature of a generic golfer — not a real person.

## How it's built

- `index.html` — the whole front end (vanilla JS, no build step)
- `api/responses.js` — a Vercel serverless function that reads/writes responses
- Data lives in **Upstash Redis** (Vercel's KV store), one hash keyed by name so
  simultaneous submissions can't overwrite each other
- `vercel.json` — sets `no-store` on the API so the board is always fresh

> This is a **separate** project from the fantasy-league poll: its own GitHub repo, its own
> Vercel project, and its own Upstash database (distinct storage key `vbo-2026:responses`),
> so the two events never share data.

## Deploy (one-time, ~10 minutes)

### 1. Push to GitHub
```bash
cd "village-bar-open-2026"
git init
git add .
git commit -m "Village Bar Open 2026 availability poll"
git branch -M main
git remote add origin git@github.com:<your-username>/village-bar-open-2026.git
git push -u origin main
```

### 2. Import into Vercel
- vercel.com → **Add New… → Project** → import the repo.
- Framework preset: **Other** (no build step). Leave build/output settings empty.
- Click **Deploy**.

### 3. Add the database (makes responses shared)
- Vercel project → **Storage** tab → **Create Database** → **Upstash → Redis**.
- Accept defaults, pick a region near your friends, **Free** plan → **Create**.
- **Connect** it to this project (this injects the credentials as env vars).
- **Redeploy** (Deployments → ⋯ → Redeploy) so the function picks them up.

Then share the deployment URL.

## Committee (admin) controls

The **Remove** buttons and **Clear all responses** only appear when you open the site with
an `admin` query param, e.g. `https://your-app.vercel.app/?admin=1`. To enforce it (not just
hide it), set an **`ADMIN_KEY`** env var in Vercel and open the site as `?admin=YOUR_SECRET`.

## Changing the dates

Edit the `DATES` array near the top of the `<script>` block in `index.html`, commit, push —
Vercel redeploys automatically.

## Notes

- The dates cover: last two September weekends (Sep 19–20, 26–27), all of October
  (Oct 3–4, 10–11, 17–18, 24–25, and 31–Nov 1), and the first two November weekends
  (Nov 7–8, 14–15).
- The golfer graphic is an original inline SVG caricature — not a photo — so nothing to
  license or host, and it always loads.
