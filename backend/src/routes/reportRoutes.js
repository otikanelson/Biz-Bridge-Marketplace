import express from 'express';
import { protect } from '../middleware/authMiddleware.js';
import { asyncHandler as h } from '../utils/http.js';
import { createReport } from '../controllers/safetyController.js';

const router = express.Router();
router.post('/', protect, h(createReport));

export default router;
