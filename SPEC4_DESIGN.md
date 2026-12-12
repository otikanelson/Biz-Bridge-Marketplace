# Spec 4 Design — "Try as a customer" demo account

## Architecture overview

### Why a shared demo account?
- **Low friction:** one-click entry, no email verification, no password
- **No account sprawl:** single account per environment vs. temporary accounts per visitor
- **Easy reset:** single cron job clears shared state; no orphaned temp accounts
- **Social proof:** recruiters see real customer activity, booking flow in action
- **Trade-off:** brief visibility of others' actions (disclosed in banner)

Future: per-visitor temporary accounts or ephemeral browser-only state.

## Data model changes

### User schema addition
```javascript
{
  isDemo: {
    type: Boolean,
    default: false,
    index: true,  // fast lookup on /demo-login
  },
  // ... other fields
}
```

- Never set by user input (not in profile update allowlist)
- Only set by admin script or migration
- Indexed for fast demo user lookup on each login

## Backend service architecture

### Module: `demoReset.js`
Reusable service to reset demo customer state:
```
resetDemoCustomer(demoUserId)
  → gather IDs of all demo's ServiceRequests, Bookings, EmailMessages
  → delete ServiceRequests by explicit ID list
  → delete Bookings by explicit ID list
  → remove those booking IDs from artisan.bookingHistory
  → delete EmailMessages by explicit ID list
  → clear user fields: savedAddresses, savedArtisans, bookingHistory, preferences
  → reset user fullName, profileImage
  → return { requestsDeleted, bookingsDeleted, articlesDeleted, ... }
```

**Safety principle:** gather all IDs first, then delete by explicit lists only. No `model.deleteMany({...})` with computed filters.

### Script: `demo-setup.js`
Idempotent setup script:
```
1. Load DEMO_CUSTOMER_EMAIL (default: demo.customer@bizbridge.local)
2. Find user by email
3. If not exists:
   - Generate random 32-byte password (crypto.randomBytes)
   - Create user: { email, role: 'customer', username: 'demo_customer', fullName: 'Demo Customer', isDemo: true, emailVerifiedAt: now, customerLocation: {...} }
   - Save (password hashed by schema pre-hook)
4. If exists:
   - Assert isDemo === true, role === 'customer', emailVerifiedAt exists
   - Leave everything else unchanged
5. Print: "✓ Demo customer set up. ID: {id}, Email: {email}"
6. Print: "Database: {host}"
```

**Never print the password.**

### Script: `demo-reset.js` (CLI wrapper)
```
1. Find user where isDemo === true, role === 'customer'
2. If not found, error
3. Call resetDemoCustomer(user._id)
4. If not --confirm flag: print dry-run results, exit
5. If --confirm: apply changes, print results
```

### Endpoint: `POST /api/auth/demo-login`
Route in `authRoutes.js`:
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
      isDemo: true,  // Always true for this endpoint
    },
  });
});
```

**Rate limiter:** reuses existing `authLimiter` (20 reqs/15min per IP).

### Endpoint: `GET /api/meta/auth`
Extend existing route:
```javascript
// In metaRoutes.js
router.get('/auth', async (req, res) => {
  res.json({
    isAuthenticated: !!req.user,
    user: req.user || null,
    demoLoginEnabled: process.env.DEMO_LOGIN_ENABLED === 'true',  // ← NEW
  });
});
```

### Middleware: `blockDemoUser.js`
New middleware to block demo user profile changes:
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

Apply to:
- `PUT /api/users/me/profile` in `profileRoutes.js`
- `POST /api/users/me/profile/image` in `profileRoutes.js`
- Any future password/email change routes

### Middleware: extend `authMiddleware.protect`
```javascript
// In protect middleware
req.isDemo = !!req.user?.isDemo;  // Always from DB, never from token

// In /login endpoint, before issuing token
if (candidateUser.isDemo) {
  return res.status(403).json({
    code: 'DEMO_ACCOUNT',
    message: 'Use "Try as a customer" to open the demo account.',
  });
}
```

### Scheduled reset: `GET /api/internal/demo-reset`
Route in `internalRoutes.js`:
```javascript
router.get('/demo-reset', async (req, res) => {
  // 1. Check if cron enabled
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

## Frontend changes

### AuthContext additions
```javascript
// New state
const [isDemo, setIsDemo] = useState(false);
const [demoLoginEnabled, setDemoLoginEnabled] = useState(false);

// On app load (once)
useEffect(() => {
  const fetchAuthMeta = async () => {
    try {
      const res = await fetch(`${API_URL}/api/meta/auth`);
      const data = await res.json();
      setDemoLoginEnabled(data.demoLoginEnabled);
      setIsAuthenticated(!!data.user);
      setCurrentUser(data.user);
      setIsDemo(data.user?.isDemo ?? false);
    } catch (err) {
      console.error('Failed to fetch auth meta:', err);
    }
  };
  fetchAuthMeta();
}, []);

// New function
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

### "Try as a customer" button placement

#### Home.jsx (hero)
```jsx
<div className="flex gap-4">
  <button onClick={() => navigate('/signup')} className="btn-primary">
    Get started as artisan
  </button>
  {demoLoginEnabled && (
    <button onClick={demoLogin} disabled={loading} className="btn-secondary">
      <UserRound className="w-4 h-4" />
      Try as a customer
      <span className="text-xs text-gray-500">No sign-up · shared demo</span>
    </button>
  )}
</div>
```

#### Login.jsx (above form)
```jsx
{demoLoginEnabled && (
  <div className="bg-blue-50 border border-blue-200 p-4 rounded-lg mb-6">
    <p className="text-sm text-gray-700 mb-3">
      Just looking around?
    </p>
    <button
      onClick={demoLogin}
      disabled={loading}
      className="btn-secondary w-full"
    >
      <UserRound className="w-4 h-4" />
      Try as a customer
    </button>
  </div>
)}

{/* Rest of login form */}
```

#### Signup.jsx (small link)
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

### Demo banner
New component `DemoBanner.jsx`:
```jsx
const DemoBanner = ({ onCreateAccount, onExit }) => {
  const [collapsed, setCollapsed] = useState(false);

  if (collapsed) {
    return (
      <button
        onClick={() => setCollapsed(false)}
        className="text-xs text-gray-500 hover:text-gray-700 ml-auto mr-4"
      >
        Demo ▶
      </button>
    );
  }

  return (
    <div className="bg-blue-100 border-b border-blue-300 p-3">
      <div className="container mx-auto flex items-center justify-between">
        <div className="flex-1">
          <p className="text-sm text-blue-900">
            You're using the shared demo customer account. Activity resets daily and other visitors may see it.
          </p>
        </div>
        <div className="flex gap-2 ml-4">
          <button
            onClick={onCreateAccount}
            className="text-xs font-semibold text-blue-600 hover:text-blue-800"
          >
            Create my own account
          </button>
          <button
            onClick={onExit}
            className="text-xs font-semibold text-blue-600 hover:text-blue-800"
          >
            Exit demo
          </button>
          <button
            onClick={() => setCollapsed(true)}
            className="text-xs text-blue-600 hover:text-blue-800"
          >
            ▼
          </button>
        </div>
      </div>
    </div>
  );
};
```

Show below header when `isDemo`:
```jsx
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

### Header: show demo pill
```jsx
{isDemo && (
  <span className="ml-2 px-2 py-1 bg-blue-100 text-blue-900 text-xs font-semibold rounded">
    Demo
  </span>
)}
```

### Profile edit page
When `isDemo`:
```jsx
{isDemo && (
  <div className="bg-yellow-50 border border-yellow-200 p-4 rounded-lg mb-6">
    <p className="text-sm text-yellow-900">
      Profile editing is turned off for the demo account. Create your own account to do this.
    </p>
  </div>
)}

<form disabled={isDemo} className={isDemo ? 'opacity-50 pointer-events-none' : ''}>
  {/* form fields */}
</form>
```

Also handle 403 `DEMO_READ_ONLY` responses:
```javascript
catch (error) {
  if (error.response?.data?.code === 'DEMO_READ_ONLY') {
    setError(error.response.data.message);
  } else {
    setError('Profile update failed');
  }
}
```

### Login page: handle demo rejection
```jsx
// If password login fails with DEMO_ACCOUNT
{authError && authError.includes('DEMO_ACCOUNT') && (
  <div className="bg-red-50 border border-red-200 p-3 rounded-lg mb-4 text-sm text-red-900">
    {authError}
  </div>
)}
```

## Configuration

### Environment variables
```
DEMO_LOGIN_ENABLED=true|false (default: false)
DEMO_CUSTOMER_EMAIL=demo.customer@bizbridge.local (default)
CRON_SECRET=(optional, 32+ char random secret for /api/internal/demo-reset)
```

### Vercel cron (optional)
In `backend/vercel.json`:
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

**Check Vercel docs:** Crons run on Pro+ plan. Free plan fallback: manual `npm run demo:reset -- --confirm`.

## Testing strategy

### Unit tests (backend)
- `demo-login.test.js`: 404 when disabled, 503 when no user, success with token
- `blockDemoUser.test.js`: 403 on profile update, pass-through on addresses
- `demoReset.test.js`: isolate demo user data, preserve other users
- `demo-setup.test.js`: idempotency (run twice → one user)
- `meta.test.js`: `demoLoginEnabled` in response

### Integration tests
- Full demo login flow (request, store token, redirect to `/services`)
- Demo user can browse services, add to booking, see dashboard (no edit)
- Reset clears only demo activity

### Manual tests
1. Home: "Try as a customer" → `/services`
2. Demo banner visible; collapse and expand
3. Try to edit profile → disabled + message
4. Try password login with demo email → 403
5. Click "Create my own account" → logout, go to signup
6. `npm run demo:reset -- --confirm` clears only demo data

