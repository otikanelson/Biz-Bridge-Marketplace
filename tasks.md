# Tasks — Remove fake users & services safely

## Task 1: Create purgePlan module (pure function)
**File**: `backend/src/scripts/lib/purgePlan.js`

Implement `buildPurgePlan({ users, services, requests, bookings })`

Returns object:
- `userIds`: target user ids
- `serviceIds`: services where artisan in userIds
- `requestIds`: requests where customer/artisan in userIds or service in serviceIds
- `bookingIds`: bookings where customer/artisan in userIds or service in serviceIds or serviceRequest in requestIds
- `affectedRealUsers`: users NOT in userIds but with references to any above

Also export helper:
- `printPlan(plan, users, services, requests)` — returns readable string for dry-run output

## Task 2: Create purge script with CLI
**File**: `backend/src/scripts/purge-seed-data.js`

Implement modes:
- Parse CLI args (--list, --confirm, --email, --id, --keep-adverts, --include-known-seeds, --allow-admin)
- Connect to MongoDB
- Print database host and name
- Load all users, services, requests, bookings
- Build target list (built-in KNOWN_SEED_ACCOUNTS + CLI args)
- Call buildPurgePlan
- Output:
  - `--list` mode: print user table with [seed] markers, exit
  - Dry-run (default): print plan and warnings, exit
  - `--confirm`: execute with transaction, print summary

**Safety checks**:
- Abort if target list empty (unless --confirm)
- Abort if any target is admin (unless --allow-admin)
- Use transaction if available; warn if not
- Exit code 1 on error

**Execution order** (on --confirm):
1. Delete bookings
2. Delete requests
3. Delete services
4. Delete users
5. Clean affectedRealUsers with $pull
6. Clear seeded adverts (unless --keep-adverts)

## Task 3: Add npm script
**File**: `backend/package.json`

Add script:
```json
"data:purge": "node src/scripts/purge-seed-data.js"
```

Also add test script:
```json
"test": "vitest run"
```

## Task 4: Delete dangerous seed code
**Files to delete**:
- `backend/src/routes/seedRoutes.js`
- `backend/src/scripts/seed.js`

**File to modify**: `backend/server.js`
- Remove import of seedRoutes
- Remove route registration: `app.use('/api/seed', seedRoutes);`
- Remove console log about seed routes

## Task 5: Disarm seed-adverts.js
**File**: `backend/src/scripts/seed-adverts.js`

Change behavior:
- Require at least one `--service <id>` argument
- Without any --service: print usage and exit with code 1
- Remove logic that processes "all services"
- Remove `--force` flag support
- Keep single-service and multiple-service modes

## Task 6: Update server.js
**File**: `backend/server.js`

Remove these lines:
- seedRoutes dynamic import
- seedRoutes route registration
- Seed routes console log
- Keep everything else unchanged

## Task 7: Set up tests
**File**: `backend/package.json`

Add devDependencies:
```json
"devDependencies": {
  "vitest": "^latest"
}
```

(May already exist; check first)

## Task 8: Create tests
**File**: `backend/src/scripts/lib/purgePlan.test.js`

Test `buildPurgePlan`:
1. **Fake artisan cascade**: Create fake artisan, their services, requests, bookings. Plan should include all in delete ids.
2. **Real customer with fake artisan**: Real customer has booking with fake artisan. Booking in `bookingIds`, customer in `affectedRealUsers` (not deleted).
3. **Unrelated data untouched**: Real users with real services should not appear in plan.
4. **Empty target list**: Empty userIds → empty plan.
5. **Multiple targets**: Multiple fake accounts deleted with their cascades.

Use plain objects/arrays for test data (no DB).

## Task 9: Update README
**File**: `README.md`

Add section "Cleaning demo data":

```markdown
## Cleaning demo data

The database may contain demo accounts and services from seed scripts. To view and remove them:

```bash
# List every user, with [seed] markers
npm run data:purge -- --list

# Dry run: show what would be deleted
npm run data:purge

# Add extra targets
npm run data:purge -- --email test@example.com

# Actually delete (with confirmation prompt)
npm run data:purge -- --confirm
```

Do not delete seed accounts if you plan to demonstrate the app. See `.kiro/steering/content-honesty.md` for how demo data should be labeled.
```

Also update "Available Scripts" section:
- Change `npm run seed` → remove it
- Add `npm run data:purge`
- Add `npm test`

## Task 10: Verify server.js starts
**Check**: After deleting seedRoutes, ensure server starts:
```bash
NODE_ENV=development npm run dev
```

Should start without errors about missing seedRoutes.

## Task 11: Create orphaned uploads scanner (bonus)
**File**: `backend/src/scripts/lib/uploadScanner.js` (optional)

Export function `findOrphanedUploads(uploadDir, users, services)`

Returns list of files in uploadDir not referenced by:
- user.profileImage
- service.images[]
- service.richContent image URLs

Called by purge-seed-data.js with `--report-uploads` flag (optional).

## Acceptance Tests

Run these to verify:

1. `npm run data:purge -- --list` → prints user table with [seed] markers
2. `npm run data:purge` → dry-run output with plan and no deletes
3. `npm run data:purge -- --confirm` → deletes only planned ids (requires manual verification)
4. `npm test` → all tests pass
5. `NODE_ENV=development npm run dev` → starts without seed route errors
