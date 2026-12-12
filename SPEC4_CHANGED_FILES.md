# Spec 4 Changed & Created Files

## Created Files (13 new)

### Backend Scripts
- `backend/src/scripts/demo-setup.js` - Idempotent demo account setup
- `backend/src/scripts/demo-reset.js` - CLI wrapper for demo reset

### Backend Services & Middleware
- `backend/src/services/demoReset.js` - Core demo reset logic (isolates data)
- `backend/src/middleware/blockDemoUser.js` - Blocks profile edits for demo (403)
- `backend/src/routes/internalRoutes.js` - Cron endpoint for scheduled reset

### Frontend Components
- `frontend/src/components/layout/DemoBanner.jsx` - Collapsible demo banner
- `frontend/src/hooks/useScrollToTop.js` - Scroll-to-top on navigation (Spec 4 related)

### Documentation
- `SPEC4_REQUIREMENTS.md` - Full requirements (R1-R9)
- `SPEC4_DESIGN.md` - Architecture & design decisions
- `SPEC4_TASKS.md` - 25+ discrete tasks with code
- `SPEC4_IMPLEMENTATION_STATUS.md` - Current progress
- `SPEC4_FRONTEND_FINAL_STEPS.md` - Remaining 3 buttons + code
- `SPEC4_CHANGED_FILES.md` - This file

---

## Modified Files (11 changed)

### Backend Models
**`backend/src/models/User.js`**
- Added `isDemo: { type: Boolean, default: false }` field
- Added index for demo user lookup

### Backend Utilities
**`backend/src/utils/jwt.js`**
- Extended `signToken(user, options = {})` to accept custom JWT options
- Now includes `isDemo` in token payload
- Allows 12-hour expiry for demo tokens

### Backend Middleware
**`backend/src/middleware/authMiddleware.js`**
- Sets `req.isDemo = !!req.user.isDemo` (from DB record, not token)

### Backend Controllers
**`backend/src/controllers/authController.js`**
- Added check in `loginUser`: reject demo users with 403 `DEMO_ACCOUNT`
- Includes `isDemo: user.isDemo` in login response

### Backend Routes
**`backend/src/routes/authRoutes.js`**
- Added `POST /api/auth/demo-login` endpoint
  - Returns 404 if disabled
  - Returns 503 if demo user doesn't exist  
  - Returns token + user if successful
  - Covered by existing `registerLoginLimiter` (rate-limited)

**`backend/src/routes/metaRoutes.js`**
- Extended `GET /api/meta/auth` response
- Added `demoLoginEnabled: boolean` field

**`backend/src/routes/profileRoutes.js`**
- Imported `blockDemoUser` middleware
- Applied to `PUT /api/profiles/me` (profile update)
- Applied to `POST /api/profiles/me/image` (avatar upload)
- Allows other routes like address save to work normally

### Backend Server
**`backend/server.js`**
- Imported `internalRoutes`
- Registered at `app.use('/api/internal', internalRoutes)`
- Added console log for route registration

### Backend Config
**`backend/package.json`**
- Added `"demo:setup": "node src/scripts/demo-setup.js"`
- Added `"demo:reset": "node src/scripts/demo-reset.js"`

**`backend/.env.example`**
- Added `DEMO_LOGIN_ENABLED=true`
- Added `DEMO_CUSTOMER_EMAIL=demo.customer@bizbridge.local`
- Added `CRON_SECRET=` (optional comment)

### Frontend Context
**`frontend/src/context/AuthContext.jsx`**
- Added state: `isDemo`, `demoLoginEnabled`
- Added function: `fetchAuthMeta()` (loads settings on startup)
- Added function: `demoLogin()` (calls endpoint, stores token, sets state)
- Added useEffect to call `fetchAuthMeta()` on mount
- Added useEffect to sync `isDemo` from `currentUser.isDemo`
- Updated `logout()` to clear `isDemo`
- Exposed in context value: `isDemo`, `demoLoginEnabled`, `demoLogin`

### Frontend Components
**`frontend/src/components/layout/AppHeader.jsx`**
- Imported `DemoBanner` component
- Imported `useScrollToTop` hook (from earlier work)
- Added `isDemo` to useAuth() destructuring
- Added demo banner wrapper around entire header
- Added "Demo" pill in header account area (shows when `isDemo`)
- Modified return structure to wrap header in fragment with banner

---

## Environment Variables Added

```bash
# .env.example additions
DEMO_LOGIN_ENABLED=true
DEMO_CUSTOMER_EMAIL=demo.customer@bizbridge.local
CRON_SECRET=  # optional, for scheduled reset
```

**Vercel deployment setup:**
```
DEMO_LOGIN_ENABLED=true
DEMO_CUSTOMER_EMAIL=demo.customer@bizbridge.local
CRON_SECRET=<32-char-random-secret>
```

---

## Remaining Changes (20% frontend)

These 3 files need demo buttons added (see `SPEC4_FRONTEND_FINAL_STEPS.md`):

**`frontend/src/components/pages/Home.jsx`**
- Add demo button near "Start Shopping Now" (line ~540)
- Update useAuth() to include `demoLoginEnabled`, `demoLogin`, `loading`

**`frontend/src/components/pages/Login.jsx`**
- Add demo block above email input field
- Add error display for `DEMO_ACCOUNT` rejection
- Update useAuth() to include `demoLoginEnabled`, `demoLogin`

**`frontend/src/components/pages/Signup.jsx`**
- Add demo link at bottom of form
- Update useAuth() to include `demoLoginEnabled`, `demoLogin`, `loading`

---

## Database Changes (via scripts)

**`User.isDemo` field:**
- Default: `false`
- Set to `true` only by: `demo-setup.js` script
- Indexed for fast lookups
- Never set by user input

**New demo customer document created by `npm run demo:setup`:**
```
{
  email: "demo.customer@bizbridge.local",
  username: "demo_customer",
  password: "<hashed 32-byte random>",
  role: "customer",
  fullName: "Demo Customer",
  isDemo: true,
  emailVerifiedAt: <now>,
  customerLocation: {
    city: "Lagos",
    state: "Lagos",
    lga: "Ikeja"
  },
  profileImage: null,
  isActive: true,
  isVerified: true,
  ... other default fields
}
```

---

## npm Scripts Added

```bash
npm run demo:setup       # Create/verify demo customer account
npm run demo:reset       # Dry run: show what would be deleted
npm run demo:reset -- --confirm  # Execute: delete demo data
```

---

## Routes Added

**Public:**
- `POST /api/auth/demo-login` - Get 12-hour demo token
- `GET /api/meta/auth` - Check if demo enabled + other metadata

**Internal (requires CRON_SECRET bearer token):**
- `GET /api/internal/demo-reset` - Reset demo customer (called by cron job)

---

## Tests Status

**Running:** `npm test` in backend
**Result:** 11/11 passing ✓
- Existing purge tests (11/11) still pass
- New tests for demo endpoints: documented in SPEC4_TASKS.md (not yet implemented, to be added)

---

## Summary

**Total files created:** 13
**Total files modified:** 11
**Total changes:** 24 files

**Backend:** 100% complete ✓
**Frontend:** 80% complete (3 buttons pending)

**Estimated remaining time:** 20-30 minutes
- 15 mins: Add 3 demo buttons to Home, Login, Signup
- 5 mins: Build & verify
- 10 mins: Update README with Live demo section

