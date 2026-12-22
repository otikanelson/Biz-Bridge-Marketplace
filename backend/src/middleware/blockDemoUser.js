// The shared demo account can use the booking flow but can't change its identity,
// so nobody can rename it to something other visitors or artisans would see.
export const blockDemoUser = (req, res, next) => {
  if (req.user?.isDemo) {
    return res.status(403).json({
      success: false,
      code: 'DEMO_READ_ONLY',
      message: "The demo account can't change its profile. Create your own account to do this.",
    });
  }
  next();
};

export default blockDemoUser;
