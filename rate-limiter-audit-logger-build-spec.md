# Build Spec: Trash Bin / Soft-Delete (Convex Component)

## Goal
One Convex Component: a **recoverable delete** tool, installable into any
Convex app. One sentence answers "what does it do": *instead of deleting
something forever, it moves it to a trash area for a set time, lets you
restore it during that window, and permanently removes it automatically
once the window expires.*

Target: a working demo in 1-2 days. Keep scope tight — this stays a
single, clearly-explainable tool.

Why this one (context for the README, not just for you): Convex's current
pitch centers on backend reliability for the AI-agent era — preventing the
kind of silent, hard-to-catch mistakes an agent can make. A permanent,
accidental delete is the most catastrophic version of that class of
mistake. This component extends their own reliability story to deletion
specifically, and it's not already covered by an existing Convex
component (their "Cascading Delete" component solves a different problem
— deleting related records — not recoverable delete).

---

## Component: `trash-bin`

**Files:** `convex.config.ts` (uses `defineComponent`), `schema.ts`, `functions.ts`

**Design note:** Convex Components are isolated and can't reach into the
app's own tables directly. So this component doesn't delete anything
itself — the app deletes normally from its own table, and calls this
component to store a snapshot. Restoring returns the snapshot so the app
re-inserts it. This keeps the component cleanly self-contained, matching
Convex's own isolation model rather than fighting it.

**Schema — table `trashedItems`:**
- `sourceTable: string` — which app table this came from
- `sourceId: string` — the original document's id
- `snapshot: any` — a full copy of the deleted document's data
- `deletedAt: number` — timestamp
- `expiresAt: number` — timestamp when it becomes permanently unrecoverable

**Functions:**
- `mutation add({ sourceTable, sourceId, snapshot, ttlMs })` → trash entry id
  Called by the app right after (or instead of) its own `db.delete`.
  Stores the snapshot with `expiresAt = now + ttlMs`.
- `query list({ sourceTable? })` → trashed items, with time remaining —
  drives the demo's trash view.
- `mutation restore({ trashId })` → returns the stored `snapshot` and
  removes the trash entry. The app is responsible for re-inserting the
  snapshot into its own table — the component only hands back the data.
- `internal mutation purgeExpired()` → deletes all trash entries past
  their `expiresAt`. Runs on a schedule (Convex cron), not called
  manually — this is what makes deletion "for real" eventually, which
  also matters for privacy-law-style permanent deletion requirements.

---

## Demo app

**Stack:** Next.js + TypeScript + Tailwind CSS + shadcn/ui, using Convex's
official Next.js integration (`convex/react` hooks) — matches Convex's own
quickstart docs and what real Convex-focused job listings ask for.

A small notes/todo list app, since it makes the flow obvious:
- Delete a note → it disappears from the main list, appears in a "Trash"
  view with a live countdown until permanent deletion (reactive, no
  manual refresh).
- Restore button in the trash view → note reappears in the main list.
- Use a short TTL for the demo (e.g. 30-60 seconds) so a reviewer can
  actually watch an item expire and vanish for good without waiting.

---

## Tests (`convex-test`)

- `add` creates a trash entry with the correct `expiresAt`.
- `restore` returns the correct snapshot and removes the trash entry.
- `restore` on an already-restored or already-expired entry fails
  gracefully (clear error, not a silent no-op).
- `purgeExpired` removes only entries past their `expiresAt`, leaves
  others untouched.

---

## Suggested build order

1. Scaffold a Next.js + Convex app (Convex's Next.js quickstart), add
   Tailwind CSS + shadcn/ui, confirm `npx convex dev` runs cleanly.
2. Build the `trash-bin` component: schema, `add`, `list`, `restore`.
3. Add the scheduled `purgeExpired` (Convex cron).
4. Build the small notes/todo demo app and wire delete → `add`,
   restore → `restore` + re-insert.
5. Write tests.
6. Build the trash view UI (list + countdown + restore button).
7. Write a short README: what it does (one sentence), why recoverable
   delete matters for an AI-agent-written-code world, how to install it.
8. Optional: package and publish to npm so there's a real, linkable
   artifact for outreach.

---

## After it's built

Bring the code back for review if anything's unclear — especially the
`add`/`restore` handoff between the component and the app's own table,
since that boundary is the part worth getting exactly right. I can also
help with the README's framing and the outreach email once this is
working.
