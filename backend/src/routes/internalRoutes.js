/**
 * Internal Routes
 * Spec 4: Endpoints for internal use (cron, admin tasks)
 */

import express from 'express';
import User from '../models/User.js';
import { resetDemoCustomer } from '../services/demoReset.js';

const router = express.Router();

/**
 * @desc Reset demo customer account (for cron job)
 * @route GET /api/internal/demo-reset
 * @access Private (requires CRON_SECRET bearer token)
 */
router.get('/demo-reset', async (req, res) => {
  try {
    // Check if CRON_SECRET is set
    if (!process.env.CRON_SECRET) {
      return res.status(404).json({ error: 'Not found' });
    }

    // Verify bearer token
    const authHeader = req.headers.authorization || '';
    const token = authHeader.replace(/^Bearer\s+/, '');

    if (token !== process.env.CRON_SECRET) {
      return res.status(401).json({ error: 'Unauthorized' });
    }

    // Find demo user
    const demoUser = await User.findOne({ isDemo: true, role: 'customer' });
    if (!demoUser) {
      return res.status(503).json({ error: 'Demo account not set up.' });
    }

    // Reset demo customer
    const result = await resetDemoCustomer(demoUser._id);

    res.json({
      success: true,
      message: 'Demo customer reset.',
      counts: result,
    });
  } catch (error) {
    console.error('❌ Error in /api/internal/demo-reset:', error.message);
    res.status(500).json({
      success: false,
      error: error.message,
    });
  }
});

export default router;
