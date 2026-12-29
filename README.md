# KFK Growth Dashboard

The home page is the **KFK Growth Dashboard**: all-time revenue, last 12 months, best week,
average per cook, meals sold, record day, milestones, and monthly and cumulative revenue charts.
Every number is read **live from the KFK Production ARCHIVE in Notion** each time the page loads
(cached up to 10 minutes), so a new cook shows up as soon as its production page has
Revenue ($), Orders, Meals Sold and Meals Made filled in. Nothing to rebuild or redeploy.

### Going live on Vercel

1. In Notion, create an internal integration at [notion.so/my-integrations](https://www.notion.so/my-integrations) (read content only) and copy its secret.
2. Open the **KFK Production ARCHIVE** database → `⋯` → **Connections** → add that integration.
3. In Vercel → the dashboard project → **Settings → Environment Variables**, add:

| Variable | Value |
|----------|-------|
| `NOTION_TOKEN` | the integration secret |
| `NOTION_DATABASE_ID` | `253ba4508c0e80cfa731cc2ab91c60b5` (or set `NOTION_DATA_SOURCE_ID` instead) |
| `KFK_PRE_NOTION_REVENUE` | optional: revenue earned outside Notion (payments before Aug 2025, events, cooks never logged), added to all-time totals |
| `KFK_PRE_NOTION_LABEL` | optional: label for that amount |
| `KFK_EXCLUDE` | optional regex of page names to skip; default `\(old\)|CLOSED|TEMPLATE` |
| `KFK_GOALS` | optional JSON of goal targets, e.g. `{"monthly":10000,"monthlyStretch":15000,"weekly":2500,"mealsFloor":250,"mealsStretch":400,"marginFloor":30,"marginStretch":40}` (example values). Shows a Goals section with progress worked out from Notion. Kept in Vercel so the targets stay out of this public repo. |

4. Connect the Vercel project to this repo (Settings → Git) and deploy.

The data comes from `api/growth.ts`, a Vercel serverless function, so the Notion secret never
reaches the browser. Revenue numbers are not stored in this repo. Locally, `npm run dev` serves the
same route through the Vite plugin using `.env`.

If the site is public, `/api/growth` is public too. Keep Vercel Deployment Protection on if the
numbers should stay private.

---

## Founder scorecard (`?view=founder`)

The older weekly Monday-review scorecard is still available at `/?view=founder`.

Log revenue, meals, food cost, customers, leads, cash, training, and content. See KPIs vs playbook targets, trend charts, and a Council Read with rule-based flags. Data stays in your browser (`localStorage`).

## Quick start

```bash
cd projects/kfk-dashboard
npm install
npm run dev
```

Open the URL Vite prints (usually `http://localhost:5173`).

## Monday ritual (15 min)

1. Fill **Log This Week** with last week’s numbers  
2. Hit **Save Week**  
3. Scan KPI colors (green / amber / red)  
4. Read **The Council Read** flags  
5. Adjust next week’s focus  

Re-saving the same week-ending date updates that row.

## Data

- Stored under key `kfk_dashboard_weeks_v1` (compatible with the older single-file HTML artifact)  
- **Export CSV** / **Import CSV** to backup or move between machines  
- **Sync from Notion** pulls weekly rows into local storage (Notion → dashboard, upsert by week date)  
- **Load Sample Weeks** seeds demo data when empty  

## Notion sync setup

1. Create an integration at [notion.so/my-integrations](https://www.notion.so/my-integrations) → copy the secret  
2. Open your weekly metrics **database** in Notion → `⋯` → **Connections** → connect that integration  
3. Copy `.env.example` → `.env` and fill in:

```bash
cp .env.example .env
```

```env
NOTION_TOKEN=secret_...
NOTION_DATABASE_ID=253ba4508c0e80cfa731cc2ab91c60b5
```

4. Restart `npm run dev`, then click **Sync from Notion**

Recommended Notion columns (names can vary; aliases are fuzzy-matched):

| Notion property | Type | Dashboard field |
|-----------------|------|-----------------|
| Week Ending | Date | date |
| Revenue | Number | revenue |
| Meals | Number | meals |
| New Customers | Number | newcust |
| Repeat Customers | Number | repeatcust |
| Leads | Number | leads |
| Food Cost | Number | foodcost |
| Marketing | Number | marketing |
| Cash | Number | cash |
| Email | Number | email |
| B2B | Number | b2b |
| Hours | Number | hours |
| Training | Number | training |
| Substack | Checkbox | substack |
| YouTube | Checkbox | youtube |
| Note | Text | note |

Debug helpers (with the app running):

- `GET /api/notion/status` — is `.env` loaded?
- `GET /api/notion/schema` — which Notion columns map to which fields?

## Stack

Vite · React · TypeScript · Chart.js · Notion API (dev proxy)

## Scripts

| Command        | Purpose              |
|----------------|----------------------|
| `npm run dev`  | Local dev server     |
| `npm run build`| Production build     |
| `npm run preview` | Preview production |

## Brand

Black + ochre, Lexend / Work Sans / Space Grotesk — aligned with KFK’s “Disciplined Kinetic” system.
