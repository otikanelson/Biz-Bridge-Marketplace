import express from 'express';
import { protect, authorize } from '../middleware/authMiddleware.js';
import { asyncHandler as h } from '../utils/http.js';
import {
  getMyBookings,
  getMyWork,
  getBooking,
  confirmBooking,
  completeBooking,
  cancelBooking,
  reviewBooking,
} from '../controllers/bookingController.js';

const router = express.Router();
router.use(protect);

router.get('/mine', authorize('customer'), h(getMyBookings));
router.get('/work', authorize('artisan'), h(getMyWork));

router.get('/:id', h(getBooking));
router.post('/:id/confirm', authorize('customer'), h(confirmBooking));
router.post('/:id/complete', authorize('customer'), h(completeBooking));
router.post('/:id/cancel', h(cancelBooking));
router.post('/:id/review', h(reviewBooking));

export default router;
