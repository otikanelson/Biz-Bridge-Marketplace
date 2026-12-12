// backend/src/routes/metaRoutes.js
import express from 'express';

const router = express.Router();

/**
 * @desc Get authentication metadata (public)
 * @route GET /api/meta/auth
 * @access Public
 */
router.get('/auth', (req, res) => {
  res.json({
    success: true,
    mailProvider: process.env.MAIL_PROVIDER || 'demo',
    demoLoginEnabled: process.env.DEMO_LOGIN_ENABLED === 'true',
  });
});

export default router;
