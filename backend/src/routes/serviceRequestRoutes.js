import express from 'express';
import { protect, authorize } from '../middleware/authMiddleware.js';
import { requireVerifiedEmail } from '../middleware/requireVerifiedEmail.js';
import { asyncHandler as h } from '../utils/http.js';
import {
  createRequest,
  getMyRequests,
  getInbox,
  getRequest,
  acceptRequest,
  declineRequest,
  cancelRequest,
} from '../controllers/requestController.js';

const router = express.Router();
router.use(protect);

// Customer
router.post('/', authorize('customer'), requireVerifiedEmail, h(createRequest));
router.get('/mine', authorize('customer'), h(getMyRequests));
router.post('/:id/cancel', authorize('customer'), h(cancelRequest));

// Artisan
router.get('/inbox', authorize('artisan'), h(getInbox));
router.post('/:id/accept', authorize('artisan'), requireVerifiedEmail, h(acceptRequest));
router.post('/:id/decline', authorize('artisan'), h(declineRequest));

// Either party
router.get('/:id', h(getRequest));

export default router;
