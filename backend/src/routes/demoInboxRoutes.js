import express from 'express';
import { protect } from '../middleware/authMiddleware.js';
import { asyncHandler as h } from '../utils/http.js';
import EmailMessage from '../models/emailMessage.js';

const router = express.Router();

// GET /api/demo-inbox — the logged-in user's own "emails" (only mounted when MAIL_PROVIDER=demo).
// Never takes an address as input, so nobody can read another person's codes.
router.get(
  '/',
  protect,
  h(async (req, res) => {
    const messages = await EmailMessage.find({ user: req.user._id, to: req.user.email.toLowerCase() })
      .sort({ createdAt: -1 })
      .limit(10)
      .select('subject text html createdAt to')
      .lean();
    res.json({ success: true, messages });
  })
);

export default router;
