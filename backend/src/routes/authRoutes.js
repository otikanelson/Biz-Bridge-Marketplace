import express from 'express';
import rateLimit from 'express-rate-limit';
import { protect } from '../middleware/authMiddleware.js';
import { blockDemoUser } from '../middleware/blockDemoUser.js';
import { uploadProfileImage } from '../middleware/upload.js';
import { asyncHandler as h } from '../utils/http.js';
import {
  register,
  login,
  demoLogin,
  me,
  verifyEmail,
  resendVerification,
} from '../controllers/authController.js';
import { changePassword, forgotPassword, refreshSession, resetPassword } from '../controllers/accountController.js';

const router = express.Router();

const limiter = (max, message) =>
  rateLimit({
    windowMs: 15 * 60 * 1000,
    max,
    standardHeaders: true,
    legacyHeaders: false,
    skip: () => process.env.NODE_ENV === 'test',
    message: { success: false, message },
  });

const accountLimiter = limiter(30, 'Too many attempts. Please wait a few minutes and try again.');
const codeLimiter = limiter(15, 'Too many verification attempts. Please wait a few minutes.');

router.post('/register/customer', accountLimiter, uploadProfileImage.single('profileImage'), h(register('customer')));
router.post('/register/artisan', accountLimiter, uploadProfileImage.single('profileImage'), h(register('artisan')));
router.post('/login', accountLimiter, h(login));
router.post('/demo-login', accountLimiter, h(demoLogin));

router.get('/me', protect, h(me));
router.post('/logout', (req, res) => res.json({ success: true })); // JWTs are dropped client-side
router.post('/verify-email', protect, codeLimiter, h(verifyEmail));
router.post('/resend-verification', protect, codeLimiter, h(resendVerification));

router.post('/refresh', protect, h(refreshSession));
router.post('/change-password', protect, blockDemoUser, codeLimiter, h(changePassword));
router.post('/forgot-password', codeLimiter, h(forgotPassword));
router.post('/reset-password', codeLimiter, h(resetPassword));

export default router;
