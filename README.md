# Trash Bin — a Convex Component for recoverable delete

Instead of `db.delete` destroying data forever, this Convex Component snapshots
the deleted document into a trash area for a set time, lets you restore it
during that window, and permanently removes it automatically once the window
expires.

## Why this exists

Convex's own pitch centers on backend reliability for the AI-agent era —
preventing the kind of silent, hard-to-catch mistakes an agent can make. A
permanent, accidental delete is the most catastrophic version of that class of
mistake. This component extends that reliability story to deletion
specifically. It's a different problem from Convex's own
[Cascading Delete](https://www.convex.dev/components) component, which deletes
*related* records — this one makes a single delete *recoverable*.

## How it works

Convex Components are isolated: they can't reach into your app's own tables
directly. So `trash-bin` doesn't delete anything itself — your app deletes
normally from its own table and calls the component to store a snapshot.
Restoring hands the snapshot back so your app re-inserts it. A cron job purges
anything past its expiry.

```
app deletes doc ──► component.add(snapshot, ttlMs)  (stored in trashedItems)
                          │
                          ├─► component.restore(trashId) ──► app re-inserts snapshot
                          │
                          └─► (ttlMs elapses) ──► cron ──► component.purgeExpired()
```

- `add({ sourceTable, sourceId, snapshot, ttlMs })` — called right after your
  app's own `db.delete`. Stores the snapshot with `expiresAt = now + ttlMs`.
- `list({ sourceTable? })` — trashed items for a table, newest first.
- `restore({ trashId })` — returns the stored snapshot and removes the trash
  entry. Throws a clear error if the entry was already restored or has
  expired — never a silent no-op.
- `purgeExpired()` — deletes everything past its `expiresAt`. Runs on a
  schedule (`convex/crons.ts`), not called manually.

## Install into your own app

1. Copy `convex/components/trashBin/` into your project's `convex/components/`.
2. Install it in `convex/convex.config.ts`:
   ```ts
   import { defineApp } from "convex/server";
   import trashBin from "./components/trashBin/convex.config";

   const app = defineApp();
   app.use(trashBin);
   export default app;
   ```
3. Component functions aren't client-callable — write a thin wrapper in your
   own `convex/` functions, the same way `convex/notes.ts` and
   `convex/trash.ts` do here: call `ctx.runMutation`/`ctx.runQuery` against
   `components.trashBin.functions.*`, and expose your own `deleteX`/`listTrash`/
   `restoreX` from that.
4. Add a cron (`convex/crons.ts`) that calls your app's `purgeExpired` wrapper
   on an interval shorter than your shortest TTL.

## Two things worth knowing

- **Restored items get a new ID.** Since restore works by re-inserting a
  snapshot, the document gets a fresh Convex `_id` — it's not literally the
  same row that was deleted. Fine for this use case; would matter if other
  systems hold references to the old ID.
- **The demo's TTL is short on purpose.** `TRASH_TTL_MS` in `convex/notes.ts`
  is set to 45 seconds so you can actually watch an item expire and vanish
  without waiting. Set it to whatever window makes sense for real data.

## Demo app

A minimal notes list (Next.js + Tailwind + shadcn/ui, using `convex/react`
hooks): add a note, delete it, watch it sit in the Trash section with a live
countdown, restore it or let it expire.

```bash
npm install
npx convex dev   # runs a local Convex backend, no account needed
npm run dev      # in another terminal
```

Open [http://localhost:3000](http://localhost:3000).

## Tests

```bash
npm run test
```

`convex/components/trashBin/functions.test.ts` exercises the component
directly (via `convex-test`), independent of the demo app: `add`/`expiresAt`
math, `restore` returning the right snapshot, `restore` rejecting on an
already-restored or expired entry, and `purgeExpired` removing only what's
actually expired.
