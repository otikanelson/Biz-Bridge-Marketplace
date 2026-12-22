import express from 'express';
import { protect, authorize } from '../middleware/authMiddleware.js';
import { asyncHandler as h } from '../utils/http.js';
import { getSummary } from '../controllers/dashboardController.js';

const router = express.Router();
router.get('/summary', protect, authorize('customer', 'artisan'), h(getSummary));

export default router;
