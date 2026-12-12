// backend/src/routes/authRoutes.js
import express from 'express';
import rateLimit from 'express-rate-limit';
import { protect } from '../middleware/authMiddleware.js';
import { requireVerifiedEmail } from '../middleware/requireVerifiedEmail.js';
import { uploadProfileImage, uploadCACDocument } from '../middleware/upload.js';
import {
  registerUser,
  loginUser,
  getCurrentUser,
  verifyEmailController,
  resendVerificationController,
  logoutUser,
} from '../controllers/authController.js';
import User from '../models/user.js';

const router = express.Router();

// Rate limiters
const registerLoginLimiter = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 minutes
  max: 20, // 20 requests per 15 minutes per IP
  message: { success: false, message: 'Too many registration/login attempts, please try again later' },
  standardHeaders: true,
  legacyHeaders: false,
});

const verifyLimiter = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 minutes
  max: 10, // 10 requests per 15 minutes per IP
  message: { success: false, message: 'Too many verification attempts, please try again later' },
  standardHeaders: true,
  legacyHeaders: false,
});

// @desc    Register customer
// @route   POST /api/auth/register/customer
// @access  Public
router.post('/register/customer', registerLoginLimiter, uploadProfileImage.single('profileImage'), (req, res, next) => {
  req.body.role = 'customer';
  next();
}, registerUser);

// @desc    Register artisan
// @route   POST /api/auth/register/artisan
// @access  Public
router.post('/register/artisan', registerLoginLimiter, uploadProfileImage.single('profileImage'), (req, res, next) => {
  req.body.role = 'artisan';
  next();
}, registerUser);

// @desc    Login user
// @route   POST /api/auth/login
// @access  Public
router.post('/login', registerLoginLimiter, loginUser);

// @desc    Demo login (Spec 4)
// @route   POST /api/auth/demo-login
// @access  Public
router.post('/demo-login', registerLoginLimiter, async (req, res) => {
  try {
    // Check if demo login is enabled
    if (process.env.DEMO_LOGIN_ENABLED !== 'true') {
      return res.status(404).json({ error: 'Not found' });
    }

    // Find demo user
    const demoUser = await User.findOne({ isDemo: true, role: 'customer' });
    if (!demoUser) {
      return res.status(503).json({
        error: 'Demo account not set up. Run `npm run demo:setup`.',
      });
    }

    // Import signToken here to avoid circular dependency
    const { signToken } = await import('../utils/jwt.js');

    // Issue 12-hour token
    const token = signToken(demoUser, { expiresIn: '12h' });

    res.status(200).json({
      success: true,
      message: 'Demo login successful',
      token,
      user: {
        _id: demoUser._id,
        username: demoUser.username,
        email: demoUser.email,
        role: demoUser.role,
        fullName: demoUser.fullName,
        isEmailVerified: !!demoUser.emailVerifiedAt,
        isDemo: true,
      },
    });
  } catch (error) {
    console.error('[AUTH] Demo login error:', error.message);
    res.status(500).json({
      success: false,
      message: 'Demo login failed',
    });
  }
});

// @desc    Verify email
// @route   POST /api/auth/verify-email
// @access  Private
router.post('/verify-email', protect, verifyLimiter, verifyEmailController);

// @desc    Resend verification code
// @route   POST /api/auth/resend-verification
// @access  Private
router.post('/resend-verification', protect, verifyLimiter, resendVerificationController);

// @desc    Get current user
// @route   GET /api/auth/me
// @access  Private
router.get('/me', protect, getCurrentUser);

// @desc    Logout user
// @route   POST /api/auth/logout
// @access  Private
router.post('/logout', protect, logoutUser);

// @desc    Upload CAC document
// @route   POST /api/auth/upload-cac/:userId
// @access  Private
router.post('/upload-cac/:userId', protect, uploadCACDocument.single('cacDocument'), async (req, res) => {
  try {
    if (!req.file) {
      return res.status(400).json({
        success: false,
        message: 'No CAC document uploaded',
      });
    }

    const { userId } = req.params;

    // Find the user and ensure they're an artisan
    const user = await User.findById(userId);
    if (!user) {
      return res.status(404).json({
        success: false,
        message: 'User not found',
      });
    }

    if (user.role !== 'artisan') {
      return res.status(400).json({
        success: false,
        message: 'Only artisans can upload CAC documents',
      });
    }

    // Ensure the user can only upload their own CAC document
    if (req.user._id.toString() !== userId) {
      return res.status(403).json({
        success: false,
        message: 'You can only upload your own CAC document',
      });
    }

    // Update user with CAC document path
    user.CACDocument = req.file.path;
    await user.save();

    res.json({
      success: true,
      message: 'CAC document uploaded successfully',
      documentPath: req.file.path,
    });
  } catch (error) {
    console.error('[AUTH] CAC document upload error:', error.message);
    res.status(500).json({
      success: false,
      message: 'Failed to upload CAC document',
      error: process.env.NODE_ENV === 'development' ? error.message : undefined,
    });
  }
});

export default router;
