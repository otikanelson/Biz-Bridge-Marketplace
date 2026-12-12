# Spec 4 Tasks — "Try as a customer" demo account

## Backend Phase 1: Data model & setup

### Task B1.1 — Add `isDemo` to User schema
**File:** `backend/src/models/User.js`

- Add field: `isDemo: { type: Boolean, default: false, index: true }`
- Ensure it's not in any profile update allowlist
- Test: `npm test -- User.test.js`

### Task B1.2 — Create `demo-setup.js` script
**File:** `backend/src/scripts/demo-setup.js`

```javascript
// 1. Load env: DEMO_CUSTOMER_EMAIL (default demo.customer@bizbridge.local)
// 2. Connect to DB
// 3. Query for user by email
// 4. If not found:
//    - Generate crypto.randomBytes(32).toString('hex') password
//    - Create user: email, role: 'customer', username: 'demo_customer', fullName: 'Demo Customer', isDemo: true, emailVerifiedAt: Date.now(), customerLocation: { city: 'Lagos', state: 'Lagos', lga: 'Ikeja' }
//    - Save (pre-hook hashes password)
// 5. If found:
//    - Assert isDemo, role, emailVerifiedAt
//    - Leave unchanged
// 6. Print: "✓ Demo customer set up. ID: {id}, Email: {email}\nDatabase: {host}"
// 7. Disconnect
```

- Add to `package.json`: `"demo:setup": "node src/scripts/demo-setup.js"`
- Test: `npm run demo:setup` (dry), verify user created, run again (verify no duplicate)

## Backend Phase 2: Auth protection

### Task B2.1 — Extend `signToken` to accept options
**File:** `backend/src/utils/jwt.js`

```javascript
export const signToken = (user, options = {}) => {
  const defaultOptions = { expiresIn: '7d' };
  return jwt.sign(
    { _id: user._id, email: user.email, role: user.role, isDemo: user.isDemo },
    process.env.JWT_SECRET,
    { ...defaultOptions, ...options }
  );
};
```

- Test: `npm test -- jwt.test.js`

### Task B2.2 — Create `blockDemoUser` middleware
**File:** `backend/src/middleware/blockDemoUser.js`

```javascript
export const blockDemoUser = (req, res, next) => {
  if (req.user && req.user.isDemo) {
    return res.status(403).json({
      code: 'DEMO_READ_ONLY',
      message: 'The demo account can't change its profile. Create your own account to do this.',
    });
  }
  next();
};
```

- Test file created for integration

### Task B2.3 — Protect password login for demo account
**File:** `backend/src/controllers/authController.js`

In `loginController` (or `login` function):
```javascript
// After password verification, before issuing token
if (user.isDemo) {
  return res.status(403).json({
    code: 'DEMO_ACCOUNT',
    message: 'Use "Try as a customer" to open the demo account.',
  });
}
```

- Test: `npm test -- auth.test.js` (password login for demo user returns 403)

### Task B2.4 — Extend `authMiddleware.protect` to set `req.isDemo`
**File:** `backend/src/middleware/authMiddleware.js`

```javascript
export const protect = async (req, res, next) => {
  // ... existing token verification ...
  const user = await User.findById(decodedToken._id);
  req.user = user;
  req.isDemo = !!user?.isDemo;  // ← NEW: always from DB
  next();
};
```

- Test: existing tests cover

### Task B2.5 — Apply `blockDemoUser` to profile routes
**File:** `backend/src/routes/profileRoutes.js`

```javascript
import { blockDemoUser } from '../middleware/blockDemoUser.js';

// Protect these:
router.put('/me/profile', protect, blockDemoUser, updateProfileController);
router.post('/me/profile/image', protect, blockDemoUser, uploadProfileImageController);

// Keep open:
router.post('/me/addresses', protect, addSavedAddressController);  // ← demo can use this
```

- Test: `npm test -- profile.test.js`

## Backend Phase 3: Demo reset service

### Task B3.1 — Create `demoReset.js` service
**File:** `backend/src/services/demoReset.js`

```javascript
export const resetDemoCustomer = async (demoUserId) => {
  // 1. Find demo user
  const demoUser = await User.findById(demoUserId);
  if (!demoUser) throw new Error('Demo user not found');

  // 2. Gather IDs of data to delete (gather first, delete by list)
  const serviceRequests = await ServiceRequest.find({ customer: demoUserId });
  const requestIds = serviceRequests.map(r => r._id);

  const bookings = await Booking.find({ customer: demoUserId });
  const bookingIds = bookings.map(b => b._id);

  const emailMessages = await EmailMessage.find({ recipient: demoUserId });
  const emailIds = emailMessages.map(e => e._id);

  // 3. Delete service requests
  await ServiceRequest.deleteMany({ _id: { $in: requestIds } });

  // 4. Delete bookings and remove from artisan refs
  for (const bookingId of bookingIds) {
    const booking = await Booking.findById(bookingId);
    if (booking && booking.artisan) {
      await User.updateOne(
        { _id: booking.artisan },
        { $pull: { bookingHistory: bookingId } }
      );
    }
  }
  await Booking.deleteMany({ _id: { $in: bookingIds } });

  // 5. Delete email messages
  await EmailMessage.deleteMany({ _id: { $in: emailIds } });

  // 6. Clear user fields
  demoUser.savedAddresses = [];
  demoUser.savedArtisans = [];
  demoUser.bookingHistory = [];
  demoUser.preferences = {};
  demoUser.fullName = 'Demo Customer';
  demoUser.profileImage = null;
  await demoUser.save();

  // 7. Return counts
  return {
    requestsDeleted: requestIds.length,
    bookingsDeleted: bookingIds.length,
    emailsDeleted: emailIds.length,
  };
};
```

- Test: `npm test -- demoReset.test.js` (isolate demo data, preserve other users)

### Task B3.2 — Create `demo-reset.js` CLI script
**File:** `backend/src/scripts/demo-reset.js`

```javascript
// 1. Connect to DB
// 2. Find demo user (isDemo: true, role: 'customer')
// 3. If not found, error and exit
// 4. Call resetDemoCustomer(demoUser._id)
// 5. If args doesn't include --confirm:
//    - Print dry-run summary: "Would delete X requests, Y bookings, Z emails"
//    - Exit
// 6. If --confirm:
//    - Execute reset
//    - Print results
// 7. Disconnect
```

- Add to `package.json`: `"demo:reset": "node src/scripts/demo-reset.js"`
- Test: `npm run demo:reset` (dry run), `npm run demo:reset -- --confirm` (with test data)

## Backend Phase 4: Endpoints

### Task B4.1 — Add `POST /api/auth/demo-login`
**File:** `backend/src/routes/authRoutes.js`

```javascript
router.post('/demo-login', authLimiter, async (req, res) => {
  // 1. Check DEMO_LOGIN_ENABLED
  if (process.env.DEMO_LOGIN_ENABLED !== 'true') {
    return res.status(404).json({ error: 'Not found' });
  }

  // 2. Find demo user
  const demoUser = await User.findOne({ isDemo: true, role: 'customer' });
  if (!demoUser) {
    return res.status(503).json({
      error: 'Demo account not set up. Run `npm run demo:setup`.',
    });
  }

  // 3. Issue 12-hour token
  const token = signToken(demoUser, { expiresIn: '12h' });

  // 4. Return login response
  res.status(200).json({
    token,
    user: {
      _id: demoUser._id,
      email: demoUser.email,
      username: demoUser.username,
      role: demoUser.role,
      fullName: demoUser.fullName,
      isEmailVerified: demoUser.isEmailVerified,
      isDemo: true,
    },
  });
});
```

- Test: `npm test -- demo-login.test.js`

### Task B4.2 — Extend `GET /api/meta/auth`
**File:** `backend/src/routes/metaRoutes.js`

```javascript
router.get('/auth', async (req, res) => {
  res.json({
    isAuthenticated: !!req.user,
    user: req.user || null,
    demoLoginEnabled: process.env.DEMO_LOGIN_ENABLED === 'true',  // ← NEW
  });
});
```

- Test: existing tests + verify `demoLoginEnabled` in response

### Task B4.3 — Add `GET /api/internal/demo-reset` (optional cron endpoint)
**File:** `backend/src/routes/internalRoutes.js`

```javascript
router.get('/demo-reset', async (req, res) => {
  // 1. Check CRON_SECRET set
  if (!process.env.CRON_SECRET) {
    return res.status(404).json({ error: 'Not found' });
  }

  // 2. Verify bearer token
  const authHeader = req.headers.authorization || '';
  const token = authHeader.replace(/^Bearer\s+/, '');
  if (token !== process.env.CRON_SECRET) {
    return res.status(401).json({ error: 'Unauthorized' });
  }

  // 3. Find and reset demo user
  const demoUser = await User.findOne({ isDemo: true, role: 'customer' });
  if (!demoUser) {
    return res.status(503).json({ error: 'Demo account not set up.' });
  }

  const result = await resetDemoCustomer(demoUser._id);

  res.json({
    message: 'Demo customer reset.',
    counts: result,
  });
});
```

- Test: `npm test -- demo-reset-endpoint.test.js`

### Task B4.4 — Add cron config to `backend/vercel.json` (optional)
```json
{
  "crons": [
    {
      "path": "/api/internal/demo-reset",
      "schedule": "0 2 * * *"
    }
  ]
}
```

Document in README: check Vercel docs for plan limits; Free plan use manual reset.

## Backend Phase 5: Tests

### Task B5.1 — `demo-login.test.js`
- ✓ Returns 404 when `DEMO_LOGIN_ENABLED` is false
- ✓ Returns 503 when no demo user exists
- ✓ Returns token + user with `isDemo: true` + `isEmailVerified: true` when set up
- ✓ Token from `demo-login` passes `requireVerifiedEmail` middleware
- ✓ Token expires in 12 hours

### Task B5.2 — `blockDemoUser.test.js`
- ✓ Returns 403 `DEMO_READ_ONLY` on `PUT /api/users/me/profile`
- ✓ Returns 403 `DEMO_READ_ONLY` on `POST /api/users/me/profile/image`
- ✓ Passes through on `POST /api/users/me/addresses`

### Task B5.3 — `auth.test.js` (extend)
- ✓ Password login for demo user returns 403 `DEMO_ACCOUNT`

### Task B5.4 — `demoReset.test.js`
- ✓ Deletes only demo user's ServiceRequests, Bookings, EmailMessages
- ✓ Clears demo user's savedAddresses, savedArtisans, bookingHistory, preferences
- ✓ Resets fullName, profileImage
- ✓ Create another customer with request + booking; run reset; verify their data survives

### Task B5.5 — `demo-setup.test.js`
- ✓ Run twice with same email; verify exactly one user created (idempotent)

### Task B5.6 — `meta.test.js` (extend)
- ✓ `GET /api/meta/auth` returns `demoLoginEnabled: true/false`

## Backend: environment & docs

### Task B5.7 — Update `.env.example`
```
DEMO_LOGIN_ENABLED=true
DEMO_CUSTOMER_EMAIL=demo.customer@bizbridge.local
CRON_SECRET=
```

### Task B5.8 — Update README
- Add "Live demo" section near top
- Brief description: shared account, one-click, read-only profile, daily reset
- Setup:
  ```bash
  cd backend
  npm run demo:setup
  # Set DEMO_LOGIN_ENABLED=true on Vercel
  # (Optional) Set CRON_SECRET and add cron to vercel.json
  ```
- Design note: shared vs per-visitor, account sprawl trade-off, next steps

---

## Frontend Phase 1: Auth context

### Task F1.1 — Extend `AuthContext.jsx`
**File:** `frontend/src/context/AuthContext.jsx`

Add state:
```javascript
const [isDemo, setIsDemo] = useState(false);
const [demoLoginEnabled, setDemoLoginEnabled] = useState(false);
```

On app load (useEffect, once):
```javascript
useEffect(() => {
  const fetchAuthMeta = async () => {
    try {
      const res = await fetch(`${API_URL}/api/meta/auth`);
      const data = await res.json();
      setDemoLoginEnabled(data.demoLoginEnabled);
      if (data.user) {
        setIsAuthenticated(true);
        setCurrentUser(data.user);
        setIsDemo(data.user.isDemo ?? false);
      }
    } catch (err) {
      console.error('Failed to fetch auth meta:', err);
    }
  };
  fetchAuthMeta();
}, []);
```

Add function:
```javascript
const demoLogin = async () => {
  try {
    setLoading(true);
    const res = await fetch(`${API_URL}/api/auth/demo-login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
    });

    if (res.status === 404 || res.status === 503) {
      const data = await res.json();
      throw new Error(data.error || 'Demo login failed');
    }

    if (!res.ok) throw new Error('Demo login failed');

    const data = await res.json();
    localStorage.setItem('token', data.token);
    setIsAuthenticated(true);
    setCurrentUser(data.user);
    setIsDemo(data.user.isDemo);
    setAuthError(null);
  } catch (err) {
    setAuthError(err.message);
  } finally {
    setLoading(false);
  }
};
```

Expose in context value: `{ ..., isDemo, demoLoginEnabled, demoLogin }`

- Test: auth context renders, demo login called, state updates

## Frontend Phase 2: Demo buttons

### Task F2.1 — Add button to Home.jsx
Near hero CTA section:
```jsx
{demoLoginEnabled && (
  <button
    onClick={demoLogin}
    disabled={loading}
    className="btn-secondary flex items-center gap-2"
  >
    <UserRound className="w-4 h-4" />
    Try as a customer
    <span className="text-xs text-gray-500 block">No sign-up · shared demo</span>
  </button>
)}
```

### Task F2.2 — Add block to Login.jsx
Above login form:
```jsx
{demoLoginEnabled && (
  <div className="bg-blue-50 border border-blue-200 p-4 rounded-lg mb-6">
    <p className="text-sm text-gray-700 mb-3">Just looking around?</p>
    <button
      onClick={demoLogin}
      disabled={loading}
      className="btn-secondary w-full flex items-center justify-center gap-2"
    >
      <UserRound className="w-4 h-4" />
      Try as a customer
    </button>
  </div>
)}

{/* Error handling for DEMO_ACCOUNT code */}
{authError && authError.includes('DEMO_ACCOUNT') && (
  <div className="bg-red-50 border border-red-200 p-3 rounded-lg mb-4 text-sm text-red-900">
    {authError}
  </div>
)}
```

### Task F2.3 — Add link to Signup.jsx
Near bottom of form:
```jsx
<p className="text-sm text-gray-600 mt-4">
  Rather not sign up?{' '}
  {demoLoginEnabled && (
    <button
      onClick={demoLogin}
      disabled={loading}
      className="text-red-500 hover:text-red-600 font-semibold"
    >
      Try the demo customer account
    </button>
  )}
</p>
```

## Frontend Phase 3: Demo UI

### Task F3.1 — Create `DemoBanner.jsx`
**File:** `frontend/src/components/layout/DemoBanner.jsx`

```javascript
import React, { useState } from 'react';
import { ChevronDown, ChevronUp } from 'lucide-react';

const DemoBanner = ({ onCreateAccount, onExit }) => {
  const [collapsed, setCollapsed] = useState(false);

  if (collapsed) {
    return (
      <button
        onClick={() => setCollapsed(false)}
        className="text-xs text-gray-500 hover:text-gray-700 ml-auto mr-4 py-2"
      >
        Demo ▶
      </button>
    );
  }

  return (
    <div className="bg-blue-100 border-b border-blue-300 p-3">
      <div className="container mx-auto flex items-center justify-between gap-4">
        <div className="flex-1">
          <p className="text-sm text-blue-900">
            You're using the shared demo customer account. Activity resets daily and other visitors may see it.
          </p>
        </div>
        <div className="flex gap-2 items-center">
          <button
            onClick={onCreateAccount}
            className="text-xs font-semibold text-blue-600 hover:text-blue-800 px-3 py-1 rounded hover:bg-blue-200"
          >
            Create my own account
          </button>
          <button
            onClick={onExit}
            className="text-xs font-semibold text-blue-600 hover:text-blue-800 px-3 py-1 rounded hover:bg-blue-200"
          >
            Exit demo
          </button>
          <button
            onClick={() => setCollapsed(true)}
            className="text-blue-600 hover:text-blue-800 p-1"
            title="Collapse"
          >
            <ChevronUp className="w-4 h-4" />
          </button>
        </div>
      </div>
    </div>
  );
};

export default DemoBanner;
```

### Task F3.2 — Integrate `DemoBanner` in `AppHeader.jsx`
Below the header:
```jsx
import DemoBanner from './DemoBanner';

// In component
{isDemo && (
  <DemoBanner
    onCreateAccount={() => {
      logout();
      navigate('/signup');
    }}
    onExit={() => {
      logout();
      navigate('/');
    }}
  />
)}
```

### Task F3.3 — Add "Demo" pill to header account area
**File:** `frontend/src/components/layout/AppHeader.jsx`

In account display section:
```jsx
{isDemo && (
  <span className="ml-2 px-2 py-1 bg-blue-100 text-blue-900 text-xs font-semibold rounded">
    Demo
  </span>
)}
```

### Task F3.4 — Disable profile edit for demo user
**File:** `frontend/src/components/pages/ProfileEdit.jsx`

Add to component:
```jsx
{isDemo && (
  <div className="bg-yellow-50 border border-yellow-200 p-4 rounded-lg mb-6">
    <p className="text-sm text-yellow-900">
      Profile editing is turned off for the demo account. Create your own account to do this.
    </p>
  </div>
)}

<form
  disabled={isDemo}
  className={isDemo ? 'opacity-50 pointer-events-none' : ''}
  onSubmit={handleSubmit}
>
  {/* form fields */}
</form>
```

Handle 403 `DEMO_READ_ONLY` error:
```javascript
catch (error) {
  if (error.response?.data?.code === 'DEMO_READ_ONLY') {
    setError(error.response.data.message);
  } else {
    setError('Profile update failed');
  }
}
```

### Task F3.5 — Redirect on demo login
**File:** `frontend/src/context/AuthContext.jsx` (or in components)

After `demoLogin()` succeeds:
```javascript
const navigate = useNavigate();
const location = useLocation();

// In demoLogin after setIsDemo
const redirectTo = location.state?.from || '/services';
navigate(redirectTo);
```

## Frontend Phase 4: Tests

### Task F4.1 — Auth context test
- ✓ `demoLogin()` calls endpoint, stores token, updates state
- ✓ `demoLoginEnabled` read from `/api/meta/auth`
- ✓ Error on 404/503 handled

### Task F4.2 — Home/Login/Signup button tests
- ✓ Buttons visible when `demoLoginEnabled` is true
- ✓ Buttons hidden when false
- ✓ Button triggers `demoLogin()`

### Task F4.3 — DemoBanner test
- ✓ Renders when `isDemo`
- ✓ "Create my own account" logs out and goes to `/signup`
- ✓ "Exit demo" logs out and goes to `/`
- ✓ Collapse/expand works

### Task F4.4 — ProfileEdit test
- ✓ Form disabled when `isDemo`
- ✓ Message shown
- ✓ 403 `DEMO_READ_ONLY` handled

## Verification

### Task V1 — Build & test
```bash
cd backend && npm test
cd ../frontend && npm run build
```

### Task V2 — Live demo walkthrough
1. Set `DEMO_LOGIN_ENABLED=true` in backend/.env
2. Run `npm run demo:setup`
3. Open Home → click "Try as a customer" → land on `/services`
4. Demo banner visible; click "Create my own account" → logout + signup page
5. Try to edit profile on Profile page → disabled + message
6. Logout and login with demo email + password → 403 message
7. Run `npm run demo:reset` (dry), then `npm run demo:reset -- --confirm`

### Task V3 — Verify endpoints
- `POST /api/auth/demo-login` returns token + user
- `GET /api/meta/auth` returns `demoLoginEnabled`
- `GET /api/internal/demo-reset` requires bearer token

### Task V4 — Document
- List changed files
- List new env vars
- List npm scripts added
- Setup commands for live database

