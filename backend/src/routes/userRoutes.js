// backend/src/routes/userRoutes.js
import express from 'express';
import { protect, optionalAuth } from '../middleware/authMiddleware.js';
import { blockDemoUser } from '../middleware/blockDemoUser.js';
import { uploadProfileImage } from '../middleware/upload.js';
import {
  getUserProfile,
  getMyProfile,
  updateMyProfile,
  uploadProfileImage as uploadImage,
  getFeaturedArtisans,
  getSavedAddresses,
  addSavedAddress,
  updateSavedAddress,
  deleteSavedAddress
} from '../controllers/userController.js';

import { asyncHandler as h } from '../utils/http.js';
import { deleteMyAccount } from '../controllers/accountController.js';
import { getArtisanReviews } from '../controllers/reviewController.js';
import { blockUser, listBlocked, unblockUser } from '../controllers/safetyController.js';

const router = express.Router();

// @desc    Get featured artisans (public)
// @route   GET /api/users/featured
// @access  Public
router.get('/featured', getFeaturedArtisans);

// @desc    Get current user's own profile (private view)
// @route   GET /api/users/me/profile
// @access  Private
router.get('/me/profile', protect, getMyProfile);

// @desc    Update current user's profile
// @route   PUT /api/users/me/profile
// @access  Private
router.put('/me/profile', protect, blockDemoUser, updateMyProfile);

// @desc    Upload profile image
// @route   POST /api/users/me/profile/image
// @access  Private
router.post('/me/profile/image', protect, blockDemoUser, uploadProfileImage.single('profileImage'), uploadImage);

// ========== SAVED ADDRESSES ==========

// @desc    Get saved addresses
// @route   GET /api/users/me/addresses
// @access  Private
router.get('/me/addresses', protect, getSavedAddresses);

// @desc    Add a new saved address
// @route   POST /api/users/me/addresses
// @access  Private
router.post('/me/addresses', protect, addSavedAddress);

// @desc    Update a saved address
// @route   PUT /api/users/me/addresses/:addressId
// @access  Private
router.put('/me/addresses/:addressId', protect, updateSavedAddress);

// @desc    Delete a saved address
// @route   DELETE /api/users/me/addresses/:addressId
// @access  Private
router.delete('/me/addresses/:addressId', protect, deleteSavedAddress);

// ========== ACCOUNT, REVIEWS & BLOCKING ==========

router.delete('/me', protect, blockDemoUser, h(deleteMyAccount));
router.get('/me/blocked', protect, h(listBlocked));
router.post('/:userId/block', protect, blockDemoUser, h(blockUser));
router.delete('/:userId/block', protect, blockDemoUser, h(unblockUser));
router.get('/:userId/reviews', h(getArtisanReviews));

// @desc    Get any user's profile by ID (public view, but context-aware if authenticated)
// @route   GET /api/users/:userId
// @access  Public (but adds user context if logged in)
router.get('/:userId', optionalAuth, getUserProfile);

export default router;
