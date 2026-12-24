// Authentication: email + password with JWTs, optional email verification by code,
// and a one-click demo customer login.
import User from '../models/user.js';
import { signToken } from '../utils/jwt.js';
import { HttpError } from '../utils/http.js';
import { emailVerificationMode, demoLoginEnabled } from '../config/features.js';
import { issueCode, verifyCode, EmailVerificationError } from '../services/emailVerification.js';
import { ensureDemoCustomer } from '../services/demoAccount.js';
import { getFileUrl } from '../middleware/upload.js';

const VERIFICATION_FIELDS =
  '+emailVerification.codeHash +emailVerification.expiresAt +emailVerification.attempts +emailVerification.lastSentAt';

/** The user shape every auth endpoint returns. */
export function userPayload(user) {
  const base = {
    _id: user._id,
    username: user.username,
    email: user.email,
    role: user.role,
    profileImage: user.profileImage || null,
    isEmailVerified: !!user.emailVerifiedAt,
    isDemo: !!user.isDemo,
    createdAt: user.createdAt,
  };
  if (user.role === 'customer') {
    return { ...base, fullName: user.fullName, customerLocation: user.customerLocation };
  }
  if (user.role === 'artisan') {
    return {
      ...base,
      contactName: user.contactName,
      businessName: user.businessName,
      phoneNumber: user.phoneNumber,
      location: user.location,
      business: user.business,
    };
  }
  return base;
}

const toInt = (v) => (v === undefined || v === null || v === '' ? null : parseInt(v, 10) || null);

// POST /api/auth/register/customer and /register/artisan (the route decides the role)
export const register = (role) => async (req, res) => {
  const b = req.body;
  const email = (b.email || '').toLowerCase().trim();
  const username = (b.username || '').trim();

  if (!email || !username || !b.password) throw new HttpError(400, 'Email, username and password are required');
  if (String(b.password).length < 6) throw new HttpError(400, 'Password must be at least 6 characters');

  const existing = await User.findOne({ $or: [{ email }, { username }] }).select('email');
  if (existing) throw new HttpError(409, existing.email === email ? 'That email is already registered' : 'That username is taken');

  const data = { email, username, password: b.password, role };
  if (role === 'customer') {
    data.fullName = (b.fullName || username).trim();
    data.customerLocation = { city: 'Lagos', state: 'Lagos', lga: b.customerLga || b.lga || null };
  } else {
    data.contactName = b.contactName;
    data.businessName = b.businessName;
    data.phoneNumber = b.contactPhone || b.phoneNumber;
    data.location = { address: b.contactAddress || null, city: 'Lagos', state: 'Lagos', lga: b.lga || null };
    data.business = {
      yearEstablished: toInt(b.yearEstablished),
      staffStrength: toInt(b.staffStrength),
      isCACRegistered: b.isCAC === 'Yes',
      websiteURL: b.websiteURL || undefined,
    };
  }
  if (req.file) data.profileImage = getFileUrl(req.file.path);
  if (emailVerificationMode() === 'off') data.emailVerifiedAt = new Date();

  const user = await User.create(data);

  let verificationSent = false;
  if (!user.emailVerifiedAt) {
    try {
      await issueCode(user);
      verificationSent = true;
    } catch (err) {
      // The account still works; the user can press "Resend code" later.
      console.error('[AUTH] Could not send verification code:', err.message);
    }
  }

  res.status(201).json({
    success: true,
    message: 'Account created',
    token: signToken(user),
    user: userPayload(user),
    verificationSent,
  });
};

// POST /api/auth/login
export async function login(req, res) {
  const email = (req.body.email || '').toLowerCase().trim();
  const { password } = req.body;
  if (!email || !password) throw new HttpError(400, 'Email and password are required');

  const user = await User.findOne({ email }).select('+password');
  if (user?.isDemo) {
    throw new HttpError(403, 'Use "Try as a customer" to open the demo account.', 'DEMO_ACCOUNT');
  }
  if (!user || !(await user.comparePassword(password))) throw new HttpError(401, 'Incorrect email or password');
  if (user.isActive === false) throw new HttpError(403, 'This account has been deactivated');

  user.lastActive = new Date();
  await user.save();
  res.json({ success: true, token: signToken(user), user: userPayload(user) });
}

// POST /api/auth/demo-login
export async function demoLogin(req, res) {
  if (!demoLoginEnabled()) throw new HttpError(404, 'Demo login is not enabled');
  // Self-healing: creates the demo customer on first use if setup was never run.
  const { user } = await ensureDemoCustomer();
  res.json({ success: true, token: signToken(user, { expiresIn: '12h' }), user: userPayload(user) });
}

// GET /api/auth/me
export async function me(req, res) {
  res.json({ success: true, user: userPayload(req.user) });
}

// POST /api/auth/verify-email  { code }
export async function verifyEmail(req, res) {
  const user = await User.findById(req.user._id).select(VERIFICATION_FIELDS);
  try {
    await verifyCode(user, String(req.body.code || '').trim());
  } catch (err) {
    if (err instanceof EmailVerificationError) throw new HttpError(err.statusCode || 400, err.message, err.code);
    throw err;
  }
  res.json({ success: true, message: 'Email verified', user: userPayload(user) });
}

// POST /api/auth/resend-verification
export async function resendVerification(req, res) {
  const user = await User.findById(req.user._id).select(VERIFICATION_FIELDS);
  if (user.emailVerifiedAt) throw new HttpError(400, 'Your email is already verified', 'ALREADY_VERIFIED');
  try {
    await issueCode(user);
  } catch (err) {
    if (err instanceof EmailVerificationError) {
      return res.status(err.statusCode || 400).json({
        success: false,
        code: err.code,
        message: err.message,
        retryAfterSeconds: err.retryAfterSeconds,
      });
    }
    throw err;
  }
  res.json({ success: true, message: 'A new code is on its way', retryAfterSeconds: 60 });
}
