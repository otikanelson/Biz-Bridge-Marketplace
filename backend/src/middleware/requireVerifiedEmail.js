/**
 * Middleware to require verified email
 * Returns 403 if user hasn't verified their email
 */

export function requireVerifiedEmail(req, res, next) {
  if (!req.user) {
    return res.status(401).json({
      success: false,
      message: 'Authentication required',
    });
  }

  if (!req.user.emailVerifiedAt) {
    return res.status(403).json({
      success: false,
      code: 'EMAIL_NOT_VERIFIED',
      message: 'Verify your email to perform this action',
    });
  }

  next();
}

export default requireVerifiedEmail;
