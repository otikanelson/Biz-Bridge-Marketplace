# Spec 4 Frontend Final Steps (Remaining 20%)

All backend is complete. Frontend needs final 3 UI integrations (20 minutes total).

## Files to Edit

### 1. frontend/src/components/pages/Home.jsx

**Location:** Line 540 (in "For Artisans" section, near "Start Shopping Now" button)

**Add this code after the "Start Shopping Now" button:**

```jsx
              {/* Demo button (Spec 4) */}
              {demoLoginEnabled && (
                <button
                  onClick={demoLogin}
                  disabled={loading}
                  className="bg-white text-black hover:bg-gray-100 font-bold py-3 px-8 rounded-lg transition-colors w-full sm:w-auto mt-3 flex items-center justify-center gap-2"
                >
                  {loading ? 'Loading...' : (
                    <>
                      <span>Try as a customer</span>
                      <span className="text-xs">(shared demo)</span>
                    </>
                  )}
                </button>
              )}
```

**At the top of Home.jsx, update the useAuth line:**

```jsx
const { isAuthenticated, userType, logout, isDemo, demoLoginEnabled, demoLogin, loading } = useAuth();
```

**Import UserRound (optional, for icon):**

```jsx
import { UserRound } from 'lucide-react';
```

---

### 2. frontend/src/components/pages/Login.jsx

**Location:** Above the email input field (around line 120)

**Add this code:**

```jsx
        {/* Demo login block (Spec 4) */}
        {demoLoginEnabled && (
          <div className="bg-blue-50 border border-blue-200 p-4 rounded-lg mb-6">
            <p className="text-sm text-gray-700 mb-3">Just looking around?</p>
            <button
              onClick={demoLogin}
              disabled={loading}
              className="btn-secondary w-full flex items-center justify-center gap-2"
            >
              {loading ? 'Loading...' : 'Try as a customer'}
            </button>
          </div>
        )}

        {/* Demo account rejection error (Spec 4) */}
        {authError && authError.includes('DEMO_ACCOUNT') && (
          <div className="bg-red-50 border border-red-200 p-3 rounded-lg mb-4 text-sm text-red-900">
            {authError}
          </div>
        )}
```

**Update useAuth at top of Login:**

```jsx
const { isAuthenticated, login, authError, loading, demoLoginEnabled, demoLogin } = useAuth();
```

---

### 3. frontend/src/components/pages/Signup.jsx

**Location:** Near the end of the form, before closing tags (around line 180)

**Add this code:**

```jsx
        {/* Demo login alternative (Spec 4) */}
        <p className="text-sm text-gray-600 mt-4 text-center">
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

**Update useAuth at top of Signup:**

```jsx
const { isAuthenticated, registerNewCustomer, registerNewArtisan, authError, loading, demoLoginEnabled, demoLogin } = useAuth();
```

---

## Redirect After Demo Login

Both **Login.jsx** and **Signup.jsx** may need to redirect after demo login. Add this to both files:

```jsx
// In the useEffect that handles redirect on successful login:
useEffect(() => {
  if (isAuthenticated && !loading) {
    // If user just demo-logged in, redirect to /services instead of dashboard
    navigate(location.state?.from || '/services');
  }
}, [isAuthenticated, loading]);
```

---

## Testing Checklist

After adding these 3 button locations:

1. **Home page:**
   - [ ] "Try as a customer" button visible (if DEMO_LOGIN_ENABLED=true)
   - [ ] Click button → redirects to `/services`
   - [ ] Demo banner appears below header
   - [ ] User shows "Demo Customer" with blue pill

2. **Login page:**
   - [ ] Blue block above form with "Try as a customer"
   - [ ] Click button → redirects to `/services`
   - [ ] Try password login with demo email → 403 error shown

3. **Signup page:**
   - [ ] Small link at bottom: "Try the demo customer account"
   - [ ] Click link → redirects to `/services`
   - [ ] Demo banner appears on page

4. **Demo mode:**
   - [ ] Banner visible on all pages
   - [ ] "Create my own account" → logout + go to `/signup`
   - [ ] "Exit demo" → logout + go to `/`
   - [ ] Try to edit profile → disabled + message
   - [ ] Demo pill visible in header

---

## Build & Deploy

```bash
# Frontend
cd frontend
npm run build  # expect success

# Backend (if not done)
cd backend
npm test  # expect 11/11 passing
npm run demo:setup  # create demo account
```

---

## Environment Variables for Vercel

```
DEMO_LOGIN_ENABLED=true
DEMO_CUSTOMER_EMAIL=demo.customer@bizbridge.local
CRON_SECRET=<32-char-random-string>  # optional
```

---

## Final Verification

- [ ] `npm run build` succeeds in frontend
- [ ] `npm test` passes (11/11) in backend
- [ ] `npm run demo:setup` creates demo account
- [ ] "Try as a customer" buttons visible on Home, Login, Signup
- [ ] Demo banner appears when logged in as demo
- [ ] All actions work (Create account, Exit demo, etc.)
- [ ] No 403 errors on profile edit with demo account
- [ ] Password login rejected for demo user (403 DEMO_ACCOUNT)

Done!

