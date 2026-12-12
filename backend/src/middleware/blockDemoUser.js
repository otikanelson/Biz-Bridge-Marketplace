/**
 * Middleware: blockDemoUser
 * Spec 4: Prevents demo account from modifying profile
 * Returns 403 if user is demo account
 */

export const blockDemoUser = (req, res, next) => {
  if (req.user && req.user.isDemo) {
    return res.status(403).json({
      code: 'DEMO_READ_ONLY',
      message: 'The demo account can't change its profile. Create your own account to do this.',
    });
  }
  next();
};

export default blockDemoUser;
