# Kiro Spec 2 of N — Remove fake users & services safely

## Requirements

### R1. Purge data script with CLI modes
**File**: `backend/src/scripts/purge-seed-data.js`
**Script**: `npm run data:purge`

**CLI Modes:**
- `--list`: Print every user in table format with mark `[seed]` for known seed accounts. No deletion.
- (default): Dry run mode. Print the deletion plan without deleting.
- `--confirm`: Execute the plan.
- `--email <address>`: Add extra email to target list (repeatable).
- `--id <userId>`: Add extra user by id (repeatable).
- `--keep-adverts`: Skip seeded advert cleanup.
- `--include-known-seeds=false`: Target only `--email`/`--id`, ignore built-in list.
- `--allow-admin`: Permit deletion of admin accounts (default: abort).

**Built-in target list:**
```
adebayo@bizbridge.com, ngozi@bizbridge.com, fatima@bizbridge.com,
chidi@bizbridge.com, amaka@bizbridge.com,
chioma@example.com, yusuf@example.com
```
Case-insensitive email matching.

**Safety rules:**
- Print database host and name before any action
- Refuse `--confirm` if target list is empty
- Delete by explicit id list only (never "everything except")
- Abort if any target is `admin` without `--allow-admin`
- Use MongoDB transactions when available; fall back with warning
- Exit with non-zero code on error

### R2. Deletion plan function (pure, testable)
**File**: `backend/src/scripts/lib/purgePlan.js`

**Function**: `buildPurgePlan({ users, services, requests, bookings })`
- Accepts data collections as plain objects/arrays
- Returns deletion plan object:
  - `userIds`: target users
  - `serviceIds`: services owned by target users
  - `requestIds`: requests involving target users or their services
  - `bookingIds`: bookings involving target users or their services or requests
  - `affectedRealUsers`: non-target users with references to any above

**Dry run output:**
- Counts for each group
- Short readable list (email, titles, etc.)
- Warning section for impacts on real users

**Confirm execution order:**
1. Delete bookings
2. Delete service requests
3. Delete services
4. Delete users
5. Run `$pull` cleanup on `affectedRealUsers`
6. Print final summary

### R3. Seeded advert cleanup
Unless `--keep-adverts` is set:
- Find all remaining services with `richContent.seeded === true`
- Reset to `{ enabled: false, blocks: [], updatedAt: now, seeded: false }`
- Show in dry run as "N real services have auto-generated adverts that will be cleared"

### R4. Orphaned uploads (report only)
- Scan `backend/uploads/**`
- Find files not referenced by remaining users/services
- Print as "orphaned uploads you can delete manually"
- **Do not delete files**

### R5. Disarm dangerous seed code
- Delete `backend/src/routes/seedRoutes.js`
- Delete `backend/src/scripts/seed.js`
- Remove seed import and routes from `server.js`
- Remove `"seed"` npm script
- **`seed-adverts.js`**: Require at least one `--service <id>` argument
  - Without it: print usage and exit
  - Remove "all services" mode
  - Remove `--force` mode
- Update README and docs to remove `npm run seed` references

### R6. Tests
- Add Vitest setup to backend (if missing)
- Unit tests for `buildPurgePlan`:
  - Fake artisan deletion cascades to services, requests, bookings
  - Real customer with fake artisan booking: in `bookingIds`, customer in `affectedRealUsers`
  - Unrelated real users/services/requests/bookings untouched
  - Empty target list produces empty plan
- Add `"test": "vitest run"` to `backend/package.json`

### R7. Documentation
Add "Cleaning demo data" section to README with commands:
```bash
npm run data:purge -- --list
npm run data:purge
npm run data:purge -- --email someone@x.com
npm run data:purge -- --confirm
```

## Out of scope
- Creating new demo or real accounts
- Auth changes
- UI changes
- Request-flow fixes
