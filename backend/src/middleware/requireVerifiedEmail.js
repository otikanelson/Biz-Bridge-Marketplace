// Blocks actions that reach another person (sending requests, accepting them, listing
// services) until the user has confirmed their email address.
export function requireVerifiedEmail(req, res, next) {
  if (!req.user) {
    return res.status(401).json({ success: false, code: 'UNAUTHENTICATED', message: 'Please log in to continue' });
  }
  if (!req.user.emailVerifiedAt) {
    return res.status(403).json({
      success: false,
      code: 'EMAIL_NOT_VERIFIED',
      message: 'Verify your email address to do this',
    });
  }
  next();
}

export default requireVerifiedEmail;
