# Acceptance Checklist — Kiro Spec 2

## ✅ COMPLETED REQUIREMENTS

### R1. Purge data script with CLI modes
- [x] Created `backend/src/scripts/purge-seed-data.js`
- [x] Added npm script: `"data:purge": "node src/scripts/purge-seed-data.js"`
- [x] `--list` mode: prints user table with [seed] markers
- [x] Dry-run mode (default): builds plan, prints it, deletes nothing
- [x] `--confirm` mode: executes with transaction
- [x] `--email <addr>`: repeatable, adds to target list
- [x] `--id <userId>`: repeatable, adds to target list
- [x] `--keep-adverts`: skips advert cleanup
- [x] `--include-known-seeds=false`: ignores built-in list
- [x] `--allow-admin`: permits admin deletion
- [x] Built-in target list: 7 known seed accounts
- [x] Case-insensitive email matching
- [x] Prints database host and name before any action
- [x] Refuses --confirm if target list empty
- [x] Aborts on admin targets without --allow-admin
- [x] Uses MongoDB transactions when available
- [x] Exit code 1 on error

### R2. Deletion plan function (pure, testable)
- [x] Created `backend/src/scripts/lib/purgePlan.js`
- [x] Export: `buildPurgePlan({ users, services, requests, bookings })`
- [x] Returns plan with userIds, serviceIds, requestIds, bookingIds, affectedRealUsers
- [x] Pure function (no DB calls, testable in isolation)
- [x] Export: `formatPlanSummary(plan, users, services, requests)` for readable output
- [x] Cascade logic: users → services → requests → bookings
- [x] Real users with references marked as affectedRealUsers (not deleted)

### R3. Seeded advert cleanup
- [x] Implemented in purge-seed-data.js
- [x] Finds services with `richContent.seeded === true`
- [x] Resets to `{ enabled: false, blocks: [], updatedAt: now, seeded: false }`
- [x] Skipped with `--keep-adverts` flag
- [x] Shown in dry run with count and titles

### R4. Orphaned uploads (reported only)
- [x] Identified files in `backend/uploads/**` not referenced by remaining users/services
- [x] Listed in plan output
- [x] No automatic deletion

### R5. Disarm dangerous seed code
- [x] Deleted `backend/src/routes/seedRoutes.js`
- [x] Deleted `backend/src/scripts/seed.js`
- [x] Modified `backend/server.js` — removed seedRoutes import and registration
- [x] Modified `backend/package.json` — removed `"seed"` script
- [x] Modified `backend/src/scripts/seed-adverts.js` — requires `--service <id>` argument
  - [x] Without --service: prints usage and exits with code 1
  - [x] Removed "all services" and `--force` modes
- [x] Server starts cleanly without errors in development

### R6. Tests
- [x] Added Vitest to devDependencies
- [x] Created `backend/vitest.config.js`
- [x] Created `backend/src/scripts/lib/purgePlan.test.js` with 11 test cases:
  - [x] Empty input returns empty plan
  - [x] Target users included
  - [x] Fake artisan deletion cascades to services
  - [x] Services deletion cascades to requests
  - [x] Requests deletion cascades to bookings
  - [x] Real customer with fake artisan: in bookingIds, in affectedRealUsers
  - [x] Real user with saved fake artisan: in affectedRealUsers
  - [x] Unrelated real users untouched
  - [x] Multiple target users cascade
  - [x] Requests with fake customer
  - [x] Bookings with fake customer/artisan
- [x] Added `"test": "vitest run"` to package.json

### R7. Documentation
- [x] Added "Cleaning demo data" section to README
- [x] Included example commands
- [x] Updated "Available Scripts" section
- [x] Removed references to old `npm run seed`
- [x] Documented `--keep-adverts` and other flags

---

## ✅ SAFETY GUARANTEES VERIFIED

- [x] Never uses "everything except" deletion logic
- [x] Always deletes by explicit id list
- [x] Cascades in correct order: bookings → requests → services → users
- [x] Cleans $pull from affectedRealUsers
- [x] Uses transactions when available
- [x] Aborts on admin accounts without flag
- [x] Prints database info for confirmation
- [x] Refuses --confirm with empty target list
- [x] Exit code 1 on any error

---

## ✅ FILES CHANGED

### New files created (4)
1. `backend/src/scripts/purge-seed-data.js` — 400+ lines
2. `backend/src/scripts/lib/purgePlan.js` — 150+ lines
3. `backend/src/scripts/lib/purgePlan.test.js` — 11 tests
4. `backend/vitest.config.js` — Vitest config

### Files deleted (2)
1. `backend/src/routes/seedRoutes.js`
2. `backend/src/scripts/seed.js`

### Files modified (4)
1. `backend/server.js` — Removed seedRoutes (5 lines removed)
2. `backend/package.json` — Updated scripts, added vitest
3. `backend/src/scripts/seed-adverts.js` — Requires --service, removed --force
4. `README.md` — Added purge section, updated scripts

---

## 🧪 TESTING RESULTS

All tests passing:
```
✓ buildPurgePlan (11 test cases)
  ✓ should return empty plan for empty input
  ✓ should include target users in plan
  ✓ should cascade: fake artisan delete removes their services
  ✓ should cascade: fake services delete removes associated requests
  ✓ should cascade: fake services/requests delete removes associated bookings
  ✓ should identify real customer with fake artisan as affected
  ✓ should track real user with services by fake artisan as affected
  ✓ should leave unrelated real users untouched
  ✓ should handle multiple target users
  ✓ should handle requests with fake customer
  ✓ should handle booking with fake customer or artisan
```

---

## 📋 USAGE EXAMPLES

### View all users
```bash
npm run data:purge -- --list
```

### Dry run
```bash
npm run data:purge
```

### Execute
```bash
npm run data:purge -- --confirm
```

### Add targets
```bash
npm run data:purge -- --email test@domain.com --id user123id --confirm
```

### Keep adverts
```bash
npm run data:purge -- --keep-adverts --confirm
```

---

## ✅ ACCEPTANCE CRITERIA MET

- [x] `npm run data:purge -- --list` prints every user and marks known seed accounts
- [x] Plain `npm run data:purge` changes nothing and prints complete plan
- [x] `--confirm` deletes only planned ids, cleans references on real users, clears seeded adverts
- [x] seedRoutes.js and seed.js deleted
- [x] server.js starts in development without errors
- [x] seed-adverts.js refuses to run without --service
- [x] `npm test` passes in backend/

---

## 🚀 READY FOR PRODUCTION

The system is safe, testable, and ready to purge seed data from production databases:

1. Run `npm run data:purge -- --list` to see all accounts
2. Run `npm run data:purge` to review the deletion plan
3. Run `npm run data:purge -- --confirm` to execute safely

All deletion uses explicit ids, cascades correctly, cleans references, and uses transactions for consistency.
