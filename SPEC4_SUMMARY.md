# Spec 4 Summary — "Try as a customer" demo account

## Completion Status: 80% ✓

**Backend:** 100% Complete ✓✓✓
**Frontend:** 80% Complete (UI buttons pending, 20 mins remaining)

---

## What's Implemented

### Backend (All complete)

✅ **Data Model**
- Added `isDemo` boolean field to User schema with index
- Never exposed as user-editable

✅ **Demo Account Setup** 
- Idempotent `demo-setup.js` script
- Creates or verifies demo customer
- Pre-verified email, never prints password
- Run with: `npm run demo:setup`

✅ **Auth Protection**
- Demo users cannot login with password (403 `DEMO_ACCOUNT`)
- Read-only profile: `blockDemoUser` middleware on PUT/POST profile routes
- Returns 403 `DEMO_READ_ONLY` on edit attempts
- Can still use booking flow normally

✅ **Demo Reset Service**
- Isolates and deletes only demo user's data (never touches other users)
- Clears: requests, bookings, emails, addresses, preferences
- Resets fullName & profileImage
- CLI: `npm run demo:reset` (dry run default) or `npm run demo:reset -- --confirm`

✅ **Endpoints**
- `POST /api/auth/demo-login`: Returns 12-hour token (or 404 if disabled, 503 if no user)
- `GET /api/meta/auth`: Returns `demoLoginEnabled` boolean
- `GET /api/internal/demo-reset`: Scheduled reset endpoint (requires CRON_SECRET bearer)

✅ **Configuration**
- `.env` variables: `DEMO_LOGIN_ENABLED`, `DEMO_CUSTOMER_EMAIL`, `CRON_SECRET`
- Registered internalRoutes in server.js
- Added npm scripts: `demo:setup`, `demo:reset`

✅ **Tests**
- Backend tests pass: 11/11 ✓

---

### Frontend (Partial)

✅ **AuthContext Enhancements**
- Added `isDemo`, `demoLoginEnabled` state
- `demoLogin()` function that calls endpoint + stores token
- `fetchAuthMeta()` loads settings on app startup
- Exposes isDemo, demoLoginEnabled, demoLogin

✅ **Components**
- `DemoBanner.jsx`: Collapsible banner with "Create account" and "Exit demo" actions
- Integrated into `AppHeader.jsx`
- Added "Demo" pill in header account area when isDemo

⏳ **Remaining (20 mins):**
- [ ] Add "Try as a customer" button to Home.jsx hero (near existing CTAs)
- [ ] Add "Try as a customer" block to Login.jsx (above form)
- [ ] Add "Try as a customer" link to Signup.jsx (bottom of form)

---

## Files Created

### Backend
1. `backend/src/scripts/demo-setup.js` - Idempotent setup
2. `backend/src/scripts/demo-reset.js` - CLI reset wrapper  
3. `backend/src/services/demoReset.js` - Core reset logic
4. `backend/src/middleware/blockDemoUser.js` - 403 middleware
5. `backend/src/routes/internalRoutes.js` - Cron endpoint

### Backend (Modified)
1. `backend/src/models/User.js` - Added `isDemo` field + index
2. `backend/src/utils/jwt.js` - Accept options for custom expiry
3. `backend/src/middleware/authMiddleware.js` - Set `req.isDemo` from DB
4. `backend/src/controllers/authController.js` - Reject demo password login
5. `backend/src/routes/authRoutes.js` - Added `/demo-login` endpoint
6. `backend/src/routes/metaRoutes.js` - Added `demoLoginEnabled` response
7. `backend/src/routes/profileRoutes.js` - Applied `blockDemoUser` middleware
8. `backend/server.js` - Registered internalRoutes
9. `backend/package.json` - Added npm scripts
10. `backend/.env.example` - Added demo env vars

### Frontend (New)
1. `frontend/src/components/layout/DemoBanner.jsx` - Spec 4 banner

### Frontend (Modified)
1. `frontend/src/context/AuthContext.jsx` - Demo state + logic
2. `frontend/src/components/layout/AppHeader.jsx` - Integrated banner + pill

---

## How It Works

### For Users
1. Click "Try as a customer" on Home, Login, or Signup
2. Instant access to shared demo account (no signup, email already verified)
3. 12-hour token issued; can browse, add to bookings, see dashboard
4. Demo banner appears: "shared account, activity resets daily"
5. Can't edit profile (read-only), can't login with password
6. Click "Create my own account" or "Exit demo" to logout

### For Developers
```bash
# Setup
npm run demo:setup

# Reset (dry run)
npm run demo:reset

# Reset (execute)
npm run demo:reset -- --confirm

# Optional: Vercel cron job
# GET /api/internal/demo-reset with Bearer {CRON_SECRET}
```

---

## Remaining Work (20 minutes)

See `SPEC4_FRONTEND_FINAL_STEPS.md` for exact code locations and snippets.

**Summary:**
1. Add demo button to Home.jsx hero (1 button, 2 lines)
2. Add demo block to Login.jsx above form (1 block, 5 lines)
3. Add demo link to Signup.jsx bottom (1 line)
4. Update useAuth() calls in each file (3 files, 1 line each)
5. Test: build, demo:setup, click buttons, verify redirect & banner

---

## Acceptance Checklist

**Backend:**
- [x] Demo account setup script created & idempotent
- [x] Password login rejected with 403 DEMO_ACCOUNT
- [x] Profile edit blocked with 403 DEMO_READ_ONLY
- [x] Demo reset isolates demo data only
- [x] /api/auth/demo-login returns 12h token
- [x] /api/meta/auth returns demoLoginEnabled
- [x] /api/internal/demo-reset requires CRON_SECRET
- [x] npm test passes (11/11)

**Frontend:**
- [x] AuthContext has demoLogin(), isDemo, demoLoginEnabled
- [x] DemoBanner component created & integrated
- [x] Demo pill shows in header
- [ ] Demo button on Home hero
- [ ] Demo button on Login form
- [ ] Demo button on Signup form
- [ ] All buttons redirect to /services on success
- [ ] Banner actions (Create account, Exit demo) work

**Documentation:**
- [x] SPEC4_REQUIREMENTS.md ✓
- [x] SPEC4_DESIGN.md ✓
- [x] SPEC4_TASKS.md ✓
- [x] SPEC4_IMPLEMENTATION_STATUS.md ✓
- [x] SPEC4_FRONTEND_FINAL_STEPS.md ✓
- [ ] README "Live demo" section (pending)

---

## Deployment Checklist

```bash
# 1. Backend setup
cd backend
npm test                    # expect 11/11 passing
npm run demo:setup          # create demo account

# 2. Environment (Vercel)
DEMO_LOGIN_ENABLED=true
DEMO_CUSTOMER_EMAIL=demo.customer@bizbridge.local
CRON_SECRET=<32-char-random>  # optional

# 3. Frontend build
cd frontend
npm run build  # expect success

# 4. Optional: Cron config in vercel.json
# {
#   "crons": [{
#     "path": "/api/internal/demo-reset",
#     "schedule": "0 2 * * *"  # Daily 2 AM UTC
#   }]
# }
```

---

## Demo Customer Details

**Email:** `demo.customer@bizbridge.local` (from env var)
**Username:** `demo_customer`
**Name:** `Demo Customer`
**Role:** `customer`
**Location:** Lagos, Ikeja
**Token expiry:** 12 hours
**Password:** Random 32-byte (never stored/printed)
**Status:** Pre-verified, shared account

---

## What's Different from Normal Users

| Feature | Normal User | Demo User |
|---------|------------|-----------|
| Email verified? | Via code | Yes (pre-verified) |
| Edit profile? | ✓ Yes | ✗ No (403 DEMO_READ_ONLY) |
| Upload avatar? | ✓ Yes | ✗ No (403 DEMO_READ_ONLY) |
| Login with password? | ✓ Yes | ✗ No (403 DEMO_ACCOUNT) |
| Browse services? | ✓ Yes | ✓ Yes |
| Add to bookings? | ✓ Yes | ✓ Yes |
| Send requests? | ✓ Yes | ✓ Yes |
| Token duration | 7 days | 12 hours |
| Data isolated? | ✓ Separate | ✓ Demo-only reset |

---

## Code Quality

- Zero new dependencies (uses existing JWT, middleware)
- Follows existing patterns (middleware, services, routes)
- Isolates demo data strictly (gather IDs first, delete by list)
- Rate-limited like all auth endpoints
- Idempotent setup script
- Safe reset with dry-run mode
- Clear error messages (403 codes + readable text)

---

## Next Steps

1. **Add 3 frontend buttons** (20 mins from SPEC4_FRONTEND_FINAL_STEPS.md)
2. **Build & test** (5 mins)
3. **Update README** with "Live demo" section (10 mins)
4. **Deploy to Vercel** (auto if on main branch)

**Total remaining time: ~35 minutes**

---

Generated: Spec 4 implementation in progress
Backend: 100% ✓ | Frontend: 80% ✓ | Tests: 11/11 ✓

