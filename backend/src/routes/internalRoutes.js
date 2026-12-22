// Endpoints for scheduled jobs. Only mounted when CRON_SECRET is set.
import express from 'express';
import User from '../models/user.js';
import { asyncHandler as h } from '../utils/http.js';
import { resetDemoCustomer } from '../services/demoReset.js';
import { seedDemoActivity } from '../services/sampleActivity.js';
import Service from '../models/service.js';

const router = express.Router();

// GET /api/internal/demo-reset  (Vercel Cron sends `Authorization: Bearer $CRON_SECRET`)
router.get(
  '/demo-reset',
  h(async (req, res) => {
    if (req.headers.authorization !== `Bearer ${process.env.CRON_SECRET}`) {
      return res.status(401).json({ success: false, message: 'Unauthorized' });
    }
    const demoUser = await User.findOne({ isDemo: true, role: 'customer' });
    if (!demoUser) return res.json({ success: true, message: 'No demo account yet; nothing to reset' });
    const counts = await resetDemoCustomer(demoUser._id);
    // Give the demo account a fresh history so every visitor sees the full flow.
    const services = await Service.find({ isSample: true, isActive: true }).sort({ createdAt: 1 });
    const orders = await seedDemoActivity(demoUser, services);
    res.json({ success: true, counts, demoOrders: orders });
  })
);

export default router;
