// Authentication middleware: verifies the JWT and loads the user from the database.
import { verifyToken } from '../utils/jwt.js';
import User from '../models/user.js';

const deny = (res, message = 'Please log in to continue') =>
  res.status(401).json({ success: false, code: 'UNAUTHENTICATED', message });

export const protect = async (req, res, next) => {
  const header = req.headers.authorization || '';
  const token = header.startsWith('Bearer ') ? header.slice(7) : null;
  if (!token) return deny(res);

  let decoded;
  try {
    decoded = verifyToken(token);
  } catch {
    return deny(res, 'Your session has expired. Please log in again.');
  }

  try {
    req.user = await User.findById(decoded._id || decoded.userId).select('-password');
    if (!req.user || req.user.isActive === false) return deny(res, 'Account not found');
    // Changing the password logs out every other device.
    if (req.user.passwordChangedAt && decoded.iat * 1000 < req.user.passwordChangedAt.getTime()) {
      return deny(res, 'Your password was changed. Please log in again.');
    }
    // Taken from the database record, never from the token.
    req.isDemo = !!req.user.isDemo;
    next();
  } catch (err) {
    next(err);
  }
};

/** Like `protect`, but lets anonymous visitors through with req.user = null. */
export const optionalAuth = (req, res, next) => {
  if (!req.headers.authorization) {
    req.user = null;
    return next();
  }
  return protect(req, res, next);
};

/** authorize('artisan') or authorize('customer', 'artisan') */
export const authorize = (...roles) => (req, res, next) => {
  if (!req.user || !roles.includes(req.user.role)) {
    return res.status(403).json({
      success: false,
      code: 'FORBIDDEN_ROLE',
      message: `This action is only available to ${roles.join(' or ')} accounts`,
    });
  }
  next();
};
