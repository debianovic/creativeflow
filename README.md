# CreativeFlow

Production management for design, motion and video studios — task flow, a client portal, timestamped / pin-point review, CRM, fixed-price packages and time tracking.

**Live:** https://debianovic.github.io/creativeflow/

UI: soft cards, pastel stat tiles, pill controls, indigo accent. Fully responsive:
- **Phone** — greeting header, floating bottom tab bar with a central **+**, bottom-sheet dialogs, swipeable boards and chip filters, compact calendar with agenda.
- **Tablet** — icon rail navigation, two-column grids.
- **Laptop / desktop** — full sidebar (collapsible with `[`), side-panel task details, multi-column dashboard.
- **Installable (PWA)** — "Add to Home Screen" on iOS/Android or "Install" in Chrome/Edge; works offline after the first visit.

```
npm install
npm run dev        # http://localhost:5173 — runs instantly in Mock Mode
npm run build      # typecheck + production build to /dist
```

## Data & backups

In local mode data lives in the browser. **Settings → Export backup** downloads a JSON file; **Import backup** restores it on another device. For shared, multi-user data connect Supabase (below) and add `VITE_SUPABASE_URL` / `VITE_SUPABASE_ANON_KEY` as GitHub repository secrets — the Pages workflow picks them up on the next push.

## Modes

| | Mock Mode (default) | Supabase Mode |
|---|---|---|
| Trigger | `VITE_SUPABASE_*` empty | both env vars set |
| Storage | `localStorage` (`cf.db.v2`) | Postgres |
| Realtime | `BroadcastChannel` across tabs | `postgres_changes` |
| Auth | none | email + password (first sign-up = studio owner) |
| Access control | portal filters in UI | Row Level Security |

### Going live on Supabase

1. Create a project, then run `supabase/migrations/0001_init.sql` in the SQL editor.
2. `cp .env.example .env.local` and fill `VITE_SUPABASE_URL` / `VITE_SUPABASE_ANON_KEY`.
3. `npm run dev`, create an account (you become owner), then **Settings → Seed demo data** if you want the sample studio.
4. To give a client portal access: have them sign up, then
   `insert into client_users (user_id, client_id) values ('<auth uid>', 'c-nordic');`
   They are routed straight to their portal and RLS limits them to their own projects, non-internal comments, and the right to post feedback.

## Modules

| Route | Module |
|---|---|
| `/` | **Overview** — active projects, pending approvals, monthly run-rate, studio load, revenue chart, workload per member, pipeline distribution |
| `/work` | **Task engine** — Kanban (drag & drop with ordering + undo), Calendar (month with drag-to-reschedule, Timeline/Gantt), dense sortable List. Filters are URL-synced (`?project=&view=&service=&priority=&mine=1`) |
| `/review/:id` | **Feedback loop** — video player with comment markers on the scrubber, J/K/L + space, timecode-anchored notes; image canvas with numbered pins, zoom; version switcher; approve → moves the linked task to *Approved & Exported* |
| `/deliverables` | **Handover hub** — versions (`v1.0`, `v1.1`, `Final`) per deliverable, Drive / Dropbox / direct links, change notes, copy portal link |
| `/portal/:clientId` | **Client portal** — no studio chrome, client-friendly stage names, awaiting-review queue, final downloads, payment schedule. Internal notes, hours and rates never render |
| `/clients` | **CRM** — contact cards, active project counts, revenue billed, outstanding, communication log, archive |
| `/packages` | **Packages** — fixed-price bundles, deliverable counters, milestones (Pending → Invoice → Paid) |
| `/time` | **Time** — global stopwatch (survives reloads), manual logger, weekly timesheet, quoted-vs-actual |

Pipeline stages: `01 Briefing & Assets → 02 Storyboard / Rough Cut → 03 Design / Animation → 04 Sound Design & Grading → 05 Client Review → 06 Approved & Exported`.

## Architecture

```
src/
  types/          domain model — 1:1 with Postgres tables
  lib/
    repository.ts Repository interface + Mock & Supabase implementations
    supabase.ts   client (null when env missing)
    seed.ts       demo dataset, dates relative to today
    case.ts       camelCase ⇄ snake_case row mapping
    artwork.ts    procedural SVG artboards (art:// previews) + preview resolver
    constants.ts  stages, services, priorities, labels
    utils.ts      dates, durations, timecodes, money
  store/
    studio.tsx    collections, optimistic mutations, realtime, timer
    ui.tsx        theme, sidebar, palette, drawer, composer
    toast.tsx     toasts with undo actions
  hooks/          derived selectors (finance, revenue, lookups), hotkeys, ticking clock
  components/
    ui/           primitives — Button, Segmented, tags, Drawer, Modal, Skeleton…
    layout/       Sidebar, Topbar, CommandPalette (⌘K), Toaster, AuthGate
    tasks/        KanbanBoard, CalendarView, ListView, TaskCard, TaskDrawer, TaskComposer
    feedback/     FeedbackWorkspace, VideoReview, ImageReview
    time/         TimerWidget, TaskTimerButton
    charts/       ColumnChart, LoadBar, CompareBar
  pages/          one file per route
supabase/migrations/0001_init.sql   schema, RLS, realtime publication
public/demo-cut.mp4                 24s demo cut used by the review player
```

Every mutation goes `optimistic dispatch → repository.upsert → realtime echo (idempotent by id)`, so the UI never waits on the network. Kanban ordering uses fractional `position` values, so a move writes one row.

## Keyboard

`⌘/Ctrl K` palette · `C` new task · `[` collapse sidebar · in review: `Space` play/pause, `J`/`L` ±1s (`⇧` = 5s), `⌘↵` post.

## Next steps worth doing

- Swap the URL-based version upload for Supabase Storage (signed URLs) when you want files hosted in-app.
- Add an `invoices` table if you need numbered invoices rather than milestone status.
- Per-project portal tokens (magic links) for clients who shouldn't need an account.
