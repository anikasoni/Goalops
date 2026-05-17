# GoalOps — Goal Setting & Tracking Portal

An audit-ready, role-aware goal lifecycle portal built on Next.js 16 (App Router), Prisma, Neon Postgres, and Tailwind.

This is the **redesigned v0.2** with a dark-first glassmorphism UI, a light-mode toggle (persisted in `localStorage`), gradient accents, animated states, and several bug fixes carried over from v0.1.

---

## Quick start

```bash
# 1. install
npm install

# 2. set env (copy and edit)
cp .env.example .env

# 3. push schema + seed
npx prisma db push
npm run seed

# 4. dev
npm run dev
```

Open http://localhost:3000 and use:

| Role     | Email                  | Password  |
|----------|------------------------|-----------|
| Employee | employee@demo.com      | demo123   |
| Manager  | manager@demo.com       | demo123   |
| Admin    | admin@demo.com         | demo123   |

A second manager (`sneha.manager@demo.com`) and three more employees (`priya@`, `vikram@`, `meera@`) are seeded for richer demo data.

---

## What's new in v0.2

### UI / UX
- **Dark mode by default** with a one-click toggle to light mode. Preference is stored under `goalops_theme` in `localStorage`; first-paint script in `<head>` prevents flash.
- **Glassmorphism** — semi-transparent cards (`backdrop-filter: blur(14px) saturate(140%)`), soft gradient borders, aurora hero on login.
- **Theme tokens as CSS variables** (`--bg-card`, `--fg-primary`, `--accent`, etc.) so a single class swap on `<html>` re-skins the whole app.
- **Lucide icons** throughout the sidebar, topbar, and CTAs.
- **Animated unread dots**, gradient progress bars, hover micro-lifts on cards.
- **Sticky topbar** that shows active cycle, notification bell with unread pulse, theme toggle.
- **Active-route highlight** in the sidebar via a client `SidebarNav` component (server `Shell` does auth + data, client handles route awareness).

### Bug fixes
| File | Bug | Fix |
|------|-----|-----|
| `package.json` | `lucide-react: ^1.16.0` (no such version) | Pinned to `^0.469.0` |
| `src/app/admin/analytics/page.tsx` + `csv` route | Weighted avg computed as `Σ(score×weight)/count` (gives small wrong values) | Correct formula `Σ(score×weight)/Σ(weight)` |
| `src/app/employee/checkins/page.tsx` | `!sheet \|\| a && b` precedence trap (worked by luck, fragile) | Rewritten with explicit `canCheckin` boolean |
| `src/app/employee/dashboard/page.tsx`, `src/app/manager/team/page.tsx`, CSV route | `g.achievements.sort(...)` mutated Prisma arrays + missing `Number()` on Decimal weightage | `.slice().sort()` + `Number(g.weightage)` |
| `src/app/manager/dashboard/page.tsx` | `currentQ` could be `undefined` (no active cycle), making check-in matching match arbitrarily | Explicit `isQuarterPhase` guard before counting |
| `src/lib/scoring.ts` | `g.weightage < 10` failed when value arrived as a string from forms | `Number(g.weightage) < 10` |

### Security note
The original repo's `.env` contained committed Neon credentials and a JWT secret. **Rotate both** before any further use — assume they're compromised. `.env.example` ships with placeholders.

---

## Architecture

- **Next.js 16 App Router** — server components for read-heavy pages (`/admin/analytics`, `/admin/audit`, all dashboards), client components only where state is needed.
- **Prisma + Neon Postgres** — Decimal columns for `target`/`weightage`; always wrap with `Number()` at the boundary.
- **JWT in HttpOnly cookies** — `goalops_token`, 7-day expiry, signed with `JWT_SECRET`.
- **Audit by default** — every state-changing API writes an `AuditLog` row before responding.
- **Escalation engine** — `/api/admin/escalations/scan` (also responds to GET for Vercel Cron) is idempotent within 24h.

---

## Theming reference

To add a new themed style, prefer CSS variables over Tailwind dark-mode classes — that way `light-mode` overrides cascade automatically:

```tsx
// good
<div style={{ background: 'var(--bg-card)', color: 'var(--fg-primary)' }} />

// also fine — relies on the .card class which already uses the tokens
<div className="card" />

// avoid — hardcodes a color that won't follow theme
<div className="bg-slate-900 text-white" />
```

If you need Tailwind utility colors that flip with theme, use `text-fg`, `text-fg-secondary`, `text-fg-muted`, `text-fg-dim`, `bg-app`, `bg-card`, `border-card` (defined in `globals.css`).

---

## Acknowledgements
Built for the AtomQuest Hackathon 1.0. The dark/light pattern is adapted from the work portal's `lightMode` design.