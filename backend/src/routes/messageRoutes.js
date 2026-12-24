import express from 'express';
import rateLimit from 'express-rate-limit';
import { protect } from '../middleware/authMiddleware.js';
import { requireVerifiedEmail } from '../middleware/requireVerifiedEmail.js';
import { asyncHandler as h } from '../utils/http.js';
import { getThread, listThreads, sendMessage } from '../controllers/messageController.js';

const sendLimiter = rateLimit({
  windowMs: 60 * 1000,
  max: 30,
  standardHeaders: true,
  legacyHeaders: false,
  keyGenerator: (req) => req.user._id.toString(),
  skip: () => process.env.NODE_ENV === 'test',
  message: { success: false, message: "You're sending messages too quickly. Wait a moment and try again." },
});

const router = express.Router();
router.use(protect);
router.get('/', h(listThreads));
router.get('/:requestId', h(getThread));
router.post('/:requestId', requireVerifiedEmail, sendLimiter, h(sendMessage));

export default router;
