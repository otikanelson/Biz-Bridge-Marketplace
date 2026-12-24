import express from 'express';
import { demoLoginEnabled, emailVerificationMode, mailProvider, mobileConfig, passwordResetEnabled } from '../config/features.js';

const router = express.Router();

// Public: tells the frontend which auth features to show.
router.get('/auth', (req, res) => {
  res.json({
    success: true,
    mailProvider: mailProvider(),
    demoLoginEnabled: demoLoginEnabled(),
    emailVerification: emailVerificationMode(),
    passwordResetEnabled: passwordResetEnabled(),
  });
});

// Public: version and maintenance info for the mobile app.
router.get('/app', (req, res) => res.json({ success: true, ...mobileConfig() }));

export default router;
