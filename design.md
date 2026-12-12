# Design: Remove fake users & services safely

## Architecture overview

### Modular purge system

**Entry point**: `backend/src/scripts/purge-seed-data.js`
- Parses CLI arguments (using minimist or manual parsing)
- Loads MongoDB connection
- Prints database info (host, database name) for confirmation
- Dispatches to modes: `--list`, dry-run, `--confirm`

**Plan builder** (pure function): `backend/src/scripts/lib/purgePlan.js`
- Accepts data as plain objects/arrays (no DB calls)
- Returns plan with userIds, serviceIds, requestIds, bookingIds, affectedRealUsers
- Testable in isolation without database

**Execution**: Back in main script
- Builds plan from database
- Prints plan (dry-run) or executes with transaction
- Runs cascade deletes in order
- Cleans references on affectedRealUsers
- Clears seeded adverts

### Built-in seed account list

Stored as constant in `purge-seed-data.js`:
```js
const KNOWN_SEED_ACCOUNTS = [
  'adebayo@bizbridge.com',
  'ngozi@bizbridge.com',
  'fatima@bizbridge.com',
  'chidi@bizbridge.com',
  'amaka@bizbridge.com',
  'chioma@example.com',
  'yusuf@example.com',
];
```

Case-insensitive matching.

### CLI flags parsing

Manual parsing or minimist for clarity. Supports:
- `--list` — print table, exit
- `--confirm` — execute (default is dry-run)
- `--email <addr>` — repeatable
- `--id <id>` — repeatable
- `--keep-adverts` — skip advert cleanup
- `--include-known-seeds=false` — only use `--email`/`--id`
- `--allow-admin` — permit admin deletion

### Safety constraints

1. **Print DB info before any action** so user confirms they're hitting the right database
2. **Never "everything except" logic** — only delete explicit ids in the plan
3. **Abort on empty target list** unless it's intentional
4. **Admin protection** — refuse to delete admin accounts without flag
5. **Transaction support** — use MongoDB session transactions when available; warn and proceed sequentially if not
6. **Exit codes** — non-zero on error

### Deletion cascade order

1. `Booking.deleteMany({ _id: { $in: bookingIds } })`
2. `ServiceRequest.deleteMany({ _id: { $in: requestIds } })`
3. `Service.deleteMany({ _id: { $in: serviceIds } })`
4. `User.deleteMany({ _id: { $in: userIds } })`
5. For each user in `affectedRealUsers`:
   - `$pull` from `services`, `savedArtisans`, `bookingHistory`

### Seeded advert cleanup

For remaining services where `richContent.seeded === true`:
```js
Service.updateMany(
  { _id: { $nin: serviceIds }, 'richContent.seeded': true },
  {
    $set: {
      'richContent.enabled': false,
      'richContent.blocks': [],
      'richContent.seeded': false,
      'richContent.updatedAt': new Date()
    }
  }
);
```

### Orphaned uploads reporting

Scan `backend/uploads/**` for files:
- Not in any user's `profileImage`
- Not in any service's `images[]` or `richContent` URLs

Report as list; don't delete.

### Code cleanup

**Delete**:
- `backend/src/routes/seedRoutes.js`
- `backend/src/scripts/seed.js`

**Modify**:
- `backend/server.js` — remove seedRoutes import and registration
- `backend/package.json` — remove `"seed"` script, add `"data:purge"` and `"test"`
- `backend/src/scripts/seed-adverts.js` — require `--service` argument(s)

**Update docs**:
- `README.md` — remove `/api/seed` references, add "Cleaning demo data" section

## Testing strategy

**Unit tests**: `backend/src/scripts/lib/purgePlan.test.js`
- Test `buildPurgePlan` with mock data
- Verify cascade relationships
- Test edge cases (empty list, unrelated data, etc.)

**Setup**: Vitest (no need for heavy test runner or database)

**Commands**:
- `npm test` — run all tests
- Tests run in isolation, no DB needed

## Data flow

```
CLI args
  ↓
Parse flags
  ↓
Connect to DB
  ↓
Print DB info (confirmation)
  ↓
Fetch target users (by email/id + built-in list)
  ↓
Fetch services, requests, bookings (full dataset)
  ↓
buildPurgePlan(data) → plan object
  ↓
Print plan (--list mode)
  ↓
If --confirm:
  ├─ Start transaction (or warn if unavailable)
  ├─ Execute deletes in order
  ├─ Clean affected users
  ├─ Clear seeded adverts
  ├─ Commit transaction
  └─ Print summary
  ↓
Exit
```
