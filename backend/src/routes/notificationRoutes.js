import express from 'express';
import { protect } from '../middleware/authMiddleware.js';
import { blockDemoUser } from '../middleware/blockDemoUser.js';
import { asyncHandler as h } from '../utils/http.js';
import { listNotifications, markRead, registerDevice, unreadCount, unregisterDevice } from '../controllers/notificationController.js';

const router = express.Router();
router.use(protect);
router.get('/', h(listNotifications));
router.get('/unread-count', h(unreadCount));
router.post('/read', h(markRead));
router.post('/devices', blockDemoUser, h(registerDevice)); // the demo account is shared between strangers
router.delete('/devices', h(unregisterDevice));

export default router;
