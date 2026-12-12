# Spec 4 Requirements — "Try as a customer" demo account

## Overview
Recruiters and casual visitors need one-click demo access without signing up. A shared, pre-verified demo customer account enables this, with read-only profile protection and scheduled reset.

## R1. Data model
- Add `isDemo: { type: Boolean, default: false, index: true }` to User schema
- Never expose as user-editable; keep out of Spec 3 profile allowlist

## R2. Demo account setup script
- `backend/src/scripts/demo-setup.js` with npm script `"demo:setup"`
- **Idempotent:** touches only one account
  - Email from `DEMO_CUSTOMER_EMAIL` env var, defaults to `demo.customer@bizbridge.local`
  - Create if doesn't exist: `role: 'customer'`, `fullName: 'Demo Customer'`, `username: 'demo_customer'`, `isDemo: true`, `emailVerifiedAt: now()`
  - `customerLocation: { city: 'Lagos', state: 'Lagos', lga: 'Ikeja' }`, no profile image
  - Random 32-byte password never printed or stored elsewhere
  - If exists: verify `isDemo`, `role: 'customer'`, email verified; change nothing else
- Output: database host and account id
- Never delete or modify other users

## R3. `POST /api/auth/demo-login`
- Registered only when `DEMO_LOGIN_ENABLED === 'true'`; returns 404 if disabled
- No request body
- Look up user where `isDemo: true` and `role: 'customer'`
- Return 503 if none exists: "Demo account not set up. Run `npm run demo:setup`."
- Return same response as `/login` with **12-hour token**: `signToken(user, { expiresIn: '12h' })`
- Covered by existing auth rate limiter
- Extend `GET /api/meta/auth` to return `demoLoginEnabled: boolean`

## R4. Protect the demo account
- **Password login:** reject demo users with 403 `{ code: 'DEMO_ACCOUNT', message: 'Use "Try as a customer" to open the demo account.' }`
- **Read-only identity:** middleware `blockDemoUser` returns 403 `{ code: 'DEMO_READ_ONLY', message: 'The demo account can't change its profile. Create your own account to do this.' }` on:
  - `PUT /api/users/me/profile`
  - `POST /api/users/me/profile/image`
  - Any profile-modifying routes in `profileRoutes.js`
  - Any future email/password change routes
- **Allowed:** full booking flow (saved addresses, service requests, agreements, reviews, favourites)
- `authMiddleware.protect` sets `req.isDemo = !!req.user.isDemo` from database, not token

## R5. Demo reset
- Module `backend/src/services/demoReset.js` exporting `resetDemoCustomer()`
- For demo user only:
  - Delete `ServiceRequest`s and `Booking`s (match on `customer`)
  - Remove booking ids from artisan references
  - Delete `EmailMessage`s
  - Clear `savedAddresses`, `savedArtisans`, `bookingHistory`, `preferences`
  - Reset `fullName` to "Demo Customer" and `profileImage` to null
  - Return counts of deletions
- **Never touch other users' data**; gather ids first, delete by explicit lists
- npm script `"demo:reset"`, CLI `src/scripts/demo-reset.js`
- Dry run by default, `--confirm` to execute
- **Optional scheduled:** `GET /api/internal/demo-reset`
  - Only when `CRON_SECRET` set
  - Requires `Authorization: Bearer ${CRON_SECRET}`, else 401
  - Daily cron entry in `backend/vercel.json` (check Vercel docs for format and limits)
  - Document manual fallback in README

## R6. Frontend: entry points
- `AuthContext`: add `demoLogin()` function; cache `/api/meta/auth` once at startup; expose `isDemo`
- Show demo buttons only when `demoLoginEnabled`
- **"Try as a customer" button:**
  - **Home hero:** primary/secondary button next to CTAs, caption "No sign-up · shared demo account"
  - **Login page:** separate block above form: "Just looking around? **Try as a customer**"
  - **Signup page:** small text link: "Rather not sign up? Try the demo customer account."
  - Icon: lucide `UserRound` or `MousePointerClick` (no emoji)
  - On success: redirect to `location.state.from || '/services'`
  - Loading state and error messages (404, 503 shown clearly)

## R7. Frontend: demo mode UI
- **Demo banner:** slim bar under header
  - Text: "You're using the shared demo customer account. Activity resets daily and other visitors may see it."
  - Actions: "Create my own account" (→ `/signup`, logs out first) and "Exit demo" (logout → home)
  - Collapsible but not permanently dismissable
- **Header:** show "Demo Customer" with "Demo" pill
- **Profile edit & avatar:**
  - Disabled form with note: "Profile editing is turned off for the demo account"
  - Handle 403 `DEMO_READ_ONLY` responses as inline messages (not `alert()`)
- **Login page:** show 403 `DEMO_ACCOUNT` message under form

## R8. Config & docs
- `.env.example`: `DEMO_LOGIN_ENABLED=true`, `DEMO_CUSTOMER_EMAIL=demo.customer@bizbridge.local`, `CRON_SECRET=` (optional)
- **README "Live demo" section:**
  - Brief intro: shared account, one-click access, read-only profile, daily reset
  - Setup steps: `npm run demo:setup`, set env vars on Vercel
  - Design note: shared vs per-visitor, account sprawl trade-off, next steps
  - Link cron setup and manual reset command

## R9. Backend tests
- ✓ `demo-login` returns 404 when disabled
- ✓ `demo-login` returns 503 when no demo user exists
- ✓ `demo-login` returns token + `isDemo: true` + `isEmailVerified: true` when set up
- ✓ Token from `demo-login` passes `requireVerifiedEmail`
- ✓ Password login for demo user returns 403 `DEMO_ACCOUNT`
- ✓ Demo user gets 403 `DEMO_READ_ONLY` on profile update and image upload
- ✓ Demo user can still POST `/api/users/me/addresses`
- ✓ `resetDemoCustomer` deletes only demo user's data; other customer's data survives
- ✓ `demo:setup` run twice creates exactly one demo user
- ✓ `/api/internal/demo-reset` returns 401 without correct bearer token

## Out of scope
- Artisan demo
- Demo content or seed services
- Booking list/cart
- Browse redesign
- Request-flow backend fixes
- Dashboard redesigns

## Acceptance checklist
- [ ] With `DEMO_LOGIN_ENABLED=true` and `npm run demo:setup`, "Try as a customer" signs in and lands on `/services`
- [ ] Demo banner and "Demo" pill visible; "Create my own account" and "Exit demo" work
- [ ] Demo account can't be opened with password; can't change name or photo
- [ ] `npm run demo:reset` (dry run, then `--confirm`) clears only demo activity
- [ ] With demo login disabled, buttons hidden and endpoint returns 404
- [ ] Tests pass; frontend builds
- [ ] Changed files, env vars, and setup commands documented

