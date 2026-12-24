// Password changes, session renewal and account deletion.
import User from '../models/user.js';
import { HttpError } from '../utils/http.js';
import { signToken } from '../utils/jwt.js';
import { passwordResetEnabled } from '../config/features.js';
import { userPayload } from './authController.js';
import { consumeResetCode, issueResetCode, RESET_FIELDS } from '../services/passwordReset.js';
import { deleteAccount } from '../services/accountDeletion.js';

const tokenFor = (user) => signToken(user, user.isDemo ? { expiresIn: '12h' } : {});

function setPassword(user, password) {
  if (typeof password !== 'string' || password.length < 6) throw new HttpError(400, 'Password must be at least 6 characters');
  user.password = password;
  // Older tokens stop working (see authMiddleware). JWT times are whole seconds, so round down.
  user.passwordChangedAt = new Date(Math.floor(Date.now() / 1000) * 1000);
}

// POST /api/auth/refresh — swaps a still-valid token for a fresh one, so app users stay logged in
export async function refreshSession(req, res) {
  res.json({ success: true, token: tokenFor(req.user), user: userPayload(req.user) });
}

// POST /api/auth/change-password  { currentPassword, newPassword }
export async function changePassword(req, res) {
  const user = await User.findById(req.user._id);
  if (!(await user.comparePassword(String(req.body.currentPassword || '')))) {
    throw new HttpError(400, 'Your current password is incorrect', 'WRONG_PASSWORD');
  }
  setPassword(user, req.body.newPassword);
  await user.save();
  res.json({ success: true, message: 'Password changed. Other devices have been logged out.', token: tokenFor(user), user: userPayload(user) });
}

const requireResetEnabled = () => {
  if (!passwordResetEnabled()) {
    throw new HttpError(400, "Password reset needs real email, which isn't set up on this server.", 'RESET_UNAVAILABLE');
  }
};

// POST /api/auth/forgot-password  { email } — always answers the same, so it can't be used to look up accounts
export async function forgotPassword(req, res) {
  requireResetEnabled();
  const email = String(req.body.email || '').toLowerCase().trim();
  if (!email) throw new HttpError(400, 'Enter your email address');
  const user = await User.findOne({ email, isActive: true }).select(RESET_FIELDS);
  if (user && !user.isDemo) {
    await issueResetCode(user).catch((err) => console.error('[AUTH] Reset code not sent:', err.message));
  }
  res.json({ success: true, message: 'If that email has an account, a 6-digit code is on its way.' });
}

// POST /api/auth/reset-password  { email, code, password }
export async function resetPassword(req, res) {
  requireResetEnabled();
  const email = String(req.body.email || '').toLowerCase().trim();
  const user = await User.findOne({ email, isActive: true }).select(RESET_FIELDS);
  if (typeof req.body.password !== 'string' || req.body.password.length < 6) {
    throw new HttpError(400, 'Password must be at least 6 characters');
  }
  await consumeResetCode(user, String(req.body.code || '').trim());
  setPassword(user, req.body.password);
  if (!user.emailVerifiedAt) user.emailVerifiedAt = new Date(); // they just proved they own the inbox
  await user.save();
  res.json({ success: true, message: 'Password changed', token: tokenFor(user), user: userPayload(user) });
}

// DELETE /api/users/me  { password }
export async function deleteMyAccount(req, res) {
  const user = await User.findById(req.user._id);
  if (!(await user.comparePassword(String(req.body.password || '')))) {
    throw new HttpError(400, 'That password is incorrect', 'WRONG_PASSWORD');
  }
  await deleteAccount(user);
  res.json({ success: true, message: 'Your account has been deleted' });
}
