// backend/src/routes/demoInboxRoutes.js
import express from 'express';
import { protect } from '../middleware/authMiddleware.js';
import EmailMessage from '../models/emailMessage.js';

const router = express.Router();

/**
 * @desc Get demo inbox for current user
 * @route GET /api/demo-inbox
 * @access Private (only available when MAIL_PROVIDER=demo)
 */
router.get('/', protect, async (req, res) => {
  try {
    // Get the latest 10 emails for this user
    const messages = await EmailMessage.find(
      {
        user: req.user._id,
        to: req.user.email.toLowerCase(),
      }
    )
      .sort({ createdAt: -1 })
      .limit(10)
      .select('-user')
      .lean();

    res.json({
      success: true,
      messages,
    });
  } catch (error) {
    console.error('[DEMO-INBOX] Error:', error.message);
    res.status(500).json({
      success: false,
      message: 'Failed to fetch demo inbox',
    });
  }
});

export default router;
