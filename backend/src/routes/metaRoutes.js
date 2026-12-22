import express from 'express';
import { demoLoginEnabled, emailVerificationMode, mailProvider } from '../config/features.js';

const router = express.Router();

// Public: tells the frontend which auth features to show.
router.get('/auth', (req, res) => {
  res.json({
    success: true,
    mailProvider: mailProvider(),
    demoLoginEnabled: demoLoginEnabled(),
    emailVerification: emailVerificationMode(),
  });
});

export default router;
