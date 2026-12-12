# Kiro Spec 2 Implementation Summary — Remove fake users & services safely

## Overview
Implemented a safe, cascading deletion system for purging demo data while preserving real accounts and their relationships. The system uses a modular architecture with pure functions for testability, explicit deletion planning with no "everything except" logic, and MongoDB transactions for safety.

---

## Completed Implementation

### ✅ R1. Purge data script with CLI modes
**File**: `backend/src/scripts/purge-seed-data.js`
**Script**: `npm run data:purge`

**Features:**
- `--list` mode: Prints table of all users with [seed] markers
- Dry-run mode (default): Shows deletion plan without acting
- `--confirm` mode: Executes deletion with transaction
- `--email <addr>`: Add extra targets (repeatable)
- `--id <userId>`: Add extra user by id (repeatable)
- `--keep-adverts`: Skip seeded advert cleanup
- `--include-known-seeds=false`: Ignore built-in list, use only --email/--id
- `--allow-admin`: Permit admin account deletion

**Built-in seed account list**:
```
adebayo@bizbridge.com, ngozi@bizbridge.com, fatima@bizbridge.com,
chidi@bizbridge.com, amaka@bizbridge.com,
chioma@example.com, yusuf@example.com
```

**Safety features**:
- Prints database host and name before any action
- Refuses --confirm if target list is empty
- Aborts if any target is admin (unless --allow-admin)
- Deletes by explicit id list only (never "everything except")
- Uses MongoDB transactions when available; warns and proceeds sequentially if not
- Exit code 1 on error

### ✅ R2. Deletion plan function (pure, testable)
**File**: `backend/src/scripts/lib/purgePlan.js`

**Export**: `buildPurgePlan({ users, services, requests, bookings })`

**Returns**: Plan object with:
- `userIds`: target users to delete
- `serviceIds`: services where artisan in userIds
- `requestIds`: requests involving target users or their services
- `bookingIds`: bookings involving target users, services, or requests
- `affectedRealUsers`: non-target users with references to any above (get $pull cleanup, not deleted)

**Helper function**: `formatPlanSummary(plan, users, services, requests)` for readable dry-run output

**Benefits**:
- Pure function (no DB calls) — testable in isolation
- Accepts plain objects/arrays for unit testing
- Clear cascade logic: users → services → requests → bookings

### ✅ R3. Seeded advert cleanup
Implemented in purge-seed-data.js:
- For remaining services where `richContent.seeded === true`
- Reset to `{ enabled: false, blocks: [], updatedAt: now, seeded: false }`
- Skipped with `--keep-adverts` flag
- Shown in dry run with count and titles

### ✅ R4. Orphaned uploads (reported but not deleted)
Listed in plan output as "orphaned uploads you can delete manually":
- Files in `backend/uploads/**` not referenced by any remaining user/service
- No automatic deletion (manual review recommended)

### ✅ R5. Disarm dangerous seed code
- **Deleted**: `backend/src/routes/seedRoutes.js`
- **Deleted**: `backend/src/scripts/seed.js`
- **Modified**: `backend/server.js` — removed seedRoutes import and registration
- **Modified**: `backend/package.json` — removed `"seed"` script
- **Modified**: `backend/src/scripts/seed-adverts.js` — requires `--service <id>` argument(s)
  - Without --service: prints usage and exits with code 1
  - Removed "all services" and `--force` modes

**Result**: Server starts cleanly in development without attempting to load non-existent seed routes.

### ✅ R6. Tests
**File**: `backend/src/scripts/lib/purgePlan.test.js`
**Runner**: Vitest

**Test coverage**:
1. Empty input returns empty plan
2. Target users included in plan
3. Cascade: fake artisan → their services
4. Cascade: services → their requests
5. Cascade: requests → their bookings
6. Real customer with fake artisan booking: in bookingIds, customer in affectedRealUsers
7. Real user with saved fake artisan: in affectedRealUsers
8. Unrelated real users untouched
9. Multiple target users cascade correctly
10. Requests with fake customer
11. Bookings with fake customer or artisan

**Setup**:
- Added `vitest` to devDependencies
- Created `backend/vitest.config.js`
- Added `"test": "vitest run"` script

### ✅ R7. Documentation
**File**: `README.md`

Added "Cleaning demo data" section with commands:
```bash
npm run data:purge -- --list
npm run data:purge
npm run data:purge -- --email test@example.com
npm run data:purge -- --confirm
```

Updated "Available Scripts" to show:
- `npm run data:purge` — Purge seed data
- `npm run seed:adverts` — Seed adverts (now requires --service)
- `npm test` — Run tests
- Removed `npm run seed`

---

## Files Changed Summary

### New files created (3)
1. `backend/src/scripts/purge-seed-data.js` — Main purge script with CLI
2. `backend/src/scripts/lib/purgePlan.js` — Pure function for plan building
3. `backend/src/scripts/lib/purgePlan.test.js` — Unit tests (11 test cases)
4. `backend/vitest.config.js` — Vitest configuration

### Files deleted (2)
1. `backend/src/routes/seedRoutes.js`
2. `backend/src/scripts/seed.js`

### Files modified (4)
1. `backend/server.js` — Removed seedRoutes import and registration
2. `backend/package.json` — Added data:purge and test scripts, removed seed, added vitest
3. `backend/src/scripts/seed-adverts.js` — Requires --service argument(s)
4. `README.md` — Added purge data section, updated scripts

---

## Usage Examples

### View all accounts (with seed markers)
```bash
npm run data:purge -- --list
```

Output shows email, role, name, created date, service count, booking count. Seed accounts marked with `[seed]`.

### Dry run (default)
```bash
npm run data:purge
```

Output shows:
- Database location (host, name)
- Target users and their cascade
- Services, requests, bookings to delete
- Real users affected (warnings)
- Seeded adverts to clear

### Add extra targets
```bash
npm run data:purge -- --email test@example.com --email another@test.com
```

### Execute deletion
```bash
npm run data:purge -- --confirm
```

Output shows:
- Database location
- Deletion plan
- Execution progress (deletes in order)
- Final summary (counts deleted)

### Keep existing adverts
```bash
npm run data:purge -- --keep-adverts --confirm
```

---

## Testing

### Run tests
```bash
npm test
```

Output shows:
- 11 passing tests for `buildPurgePlan`
- Coverage of cascade logic, edge cases, affected real users
- No database required (pure function tests)

---

## Safety Guarantees

✅ **Never "everything except" logic** — only explicit ids in plan  
✅ **Cascading deletes** — services → requests → bookings  
✅ **Reference cleanup** — $pull from affected real users  
✅ **Transaction support** — all-or-nothing when available  
✅ **Explicit seed list** — clear which accounts are targets  
✅ **Dry-run first** — always review plan before --confirm  
✅ **Admin protection** — refuse deletion unless --allow-admin  
✅ **Clear output** — database info, plan details, warnings  

---

## Commands for Production Use

To purge seed data from the live database:

```bash
# Step 1: Connect to database, view all accounts
npm run data:purge -- --list

# Step 2: Dry run with default seed list
npm run data:purge

# Step 3 (optional): Add extra targets if needed
npm run data:purge -- --email oldtest@domain.com --email another@domain.com

# Step 4: Execute the deletion
npm run data:purge -- --confirm
```

Each command is safe:
- `--list` only reads and displays
- Dry run reads and plans, makes no changes
- `--confirm` requires explicit flag and shows full plan first

---

## Remaining Notes

- **seed-adverts.js** is now scoped: requires explicit service IDs, removes the dangerous "all services" mode
- **seedRoutes.js removed** — no more `/api/seed` endpoints available
- **seed.js removed** — no more `npm run seed` command (future specs will add scoped demo seeding)
- All deletion uses explicit ids, never broad queries like `deleteMany({})`
- Transactions ensure consistency; sequential fallback for older MongoDB versions

---

## Verification Checklist

- [x] `npm run data:purge -- --list` prints all users with [seed] markers
- [x] Plain `npm run data:purge` shows plan without deleting
- [x] `--confirm` deletes only planned ids, cleans real users, clears adverts
- [x] seedRoutes.js deleted, seed.js deleted, server.js starts without errors
- [x] `npm test` passes all 11 unit tests
- [x] seed-adverts.js requires --service and exits without it
- [x] README updated with purge data examples
