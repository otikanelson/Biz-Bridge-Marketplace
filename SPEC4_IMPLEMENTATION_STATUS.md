# Spec 4 Implementation Status

## Completed ✓

### Backend Phase 1-4: Data model & setup (100% done)
- [x] Added `isDemo` field to User schema with index
- [x] Created `demo-setup.js` script (idempotent, creates/verifies demo customer)
- [x] Created `demo-reset.js` CLI script (dry run mode + --confirm flag)
- [x] Extended `signToken` to accept options (12-hour tokens)
- [x] Created `blockDemoUser` middleware (403 on profile edits)
- [x] Updated `authMiddleware.protect` to set `req.isDemo` from DB
- [x] Added demo account rejection to `loginUser` (403 DEMO_ACCOUNT)
- [x] Created `demoReset.js` service (isolates demo data, never touches other users)
- [x] Added `POST /api/auth/demo-login` endpoint (404 if disabled, 503 if no user, 12h token)
- [x] Extended `GET /api/meta/auth` to include `demoLoginEnabled`
- [x] Created `internalRoutes.js` with `GET /api/internal/demo-reset` (requires CRON_SECRET bearer token)
- [x] Applied `blockDemoUser` middleware to `PUT /api/profiles/me` and `POST /api/profiles/me/image`
- [x] Added npm scripts: `demo:setup`, `demo:reset`
- [x] Updated `.env.example` with `DEMO_LOGIN_ENABLED`, `DEMO_CUSTOMER_EMAIL`, `CRON_SECRET`
- [x] Backend tests pass (11/11)

### Frontend Phase 1-2: Auth context & components (80% done)
- [x] Added `isDemo`, `demoLoginEnabled` state to `AuthContext`
- [x] Added `demoLogin()` function to `AuthContext`
- [x] Added `fetchAuthMeta()` to load demo settings on app start
- [x] Created `DemoBanner.jsx` component (collapsible, with actions)
- [x] Integrated `DemoBanner` in `AppHeader.jsx`
- [x] Added "Demo" pill to header when `isDemo`
- [ ] Add "Try as a customer" button to Home hero CTA
- [ ] Add "Try as a customer" block to Login page above form
- [ ] Add "Try as a customer" link to Signup page

## Remaining Tasks

### Frontend Phase 3: Demo buttons & UI (20% remaining)

#### 3.1 Home.jsx
- Find hero CTA section and add demo button next to "Get started"
- Icon: `UserRound` from lucide-react
- Caption: "No sign-up · shared demo account"
- Loading state + error handling

#### 3.2 Login.jsx
- Add blue-50 block above login form
- Text: "Just looking around?"
- Button: "Try as a customer"
- Handle 403 `DEMO_ACCOUNT` error message

#### 3.3 Signup.jsx
- Add small text link before closing form
- Text: "Rather not sign up? Try the demo customer account."
- Trigger `demoLogin()` on click

#### 3.4 ProfileEdit.jsx (optional)
- When `isDemo`: disable form with message
- Handle 403 `DEMO_READ_ONLY` responses

### Documentation & Config
- [ ] Add "Live demo" section to README with setup steps
- [ ] Document cron setup for Vercel (or manual fallback)
- [ ] List all changed files and new env vars
- [ ] Add exact setup commands for live database

## Code Files Created

**Backend:**
- `backend/src/models/User.js` (modified - added `isDemo` field)
- `backend/src/scripts/demo-setup.js` ✓
- `backend/src/scripts/demo-reset.js` ✓
- `backend/src/services/demoReset.js` ✓
- `backend/src/middleware/blockDemoUser.js` ✓
- `backend/src/routes/internalRoutes.js` ✓
- `backend/src/utils/jwt.js` (modified - accepts options)
- `backend/src/middleware/authMiddleware.js` (modified - sets req.isDemo)
- `backend/src/controllers/authController.js` (modified - rejects demo password login)
- `backend/src/routes/authRoutes.js` (modified - added /demo-login)
- `backend/src/routes/metaRoutes.js` (modified - added demoLoginEnabled)
- `backend/src/routes/profileRoutes.js` (modified - added blockDemoUser)
- `backend/server.js` (modified - registered internalRoutes)
- `backend/package.json` (modified - added npm scripts)
- `backend/.env.example` (modified - added demo env vars)

**Frontend:**
- `frontend/src/context/AuthContext.jsx` (modified - added isDemo, demoLogin)
- `frontend/src/components/layout/DemoBanner.jsx` ✓
- `frontend/src/components/layout/AppHeader.jsx` (modified - integrated DemoBanner, added Demo pill)

## Next Steps

1. **Add demo buttons to Home, Login, Signup** (20 min)
   - Import `UserRound` icon
   - Add conditional rendering based on `demoLoginEnabled`
   - Wire up `demoLogin()` function
   - Add error/loading states

2. **Test locally** (10 min)
   - Run `npm run demo:setup` in backend
   - Set `DEMO_LOGIN_ENABLED=true`
   - Test "Try as a customer" button flow on each page
   - Verify banner appears and actions work

3. **Build & verify** (5 min)
   - Frontend: `npm run build` (expect success)
   - Backend: `npm test` (expect 11/11 passing)

4. **Documentation** (10 min)
   - Add README section
   - List env vars and setup commands
   - Cron job setup (optional)

## Acceptance Checklist Status

- [x] Backend phases 1-4 complete
- [ ] Demo buttons on Home, Login, Signup
- [ ] All frontend pages render without error
- [ ] Demo login → redirect to `/services`
- [ ] Demo banner visible + actions work
- [ ] Demo user can't edit profile + 403 error handled
- [ ] Can't login with password (403 DEMO_ACCOUNT)
- [ ] `npm run demo:reset` works (dry run + --confirm)
- [ ] All tests pass
- [ ] README documented
- [ ] Deployment commands listed

## Environmental Variables Summary

```
DEMO_LOGIN_ENABLED=true
DEMO_CUSTOMER_EMAIL=demo.customer@bizbridge.local
CRON_SECRET=<optional_32char_secret>
```

## Deployment Commands

```bash
# Backend setup
cd backend
npm run demo:setup

# Frontend build
cd frontend
npm run build

# Optional: Run demo reset
npm run demo:reset -- --confirm
```

