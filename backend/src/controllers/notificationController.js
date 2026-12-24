import Notification from '../models/notification.js';
import Message from '../models/message.js';
import User from '../models/user.js';
import { HttpError, pagination } from '../utils/http.js';
import { isExpoPushToken } from '../services/push.js';

// GET /api/notifications
export async function listNotifications(req, res) {
  const { page, limit, skip } = pagination(req.query);
  const filter = { user: req.user._id };
  const [notifications, total, unread] = await Promise.all([
    Notification.find(filter).sort({ createdAt: -1 }).skip(skip).limit(limit).lean(),
    Notification.countDocuments(filter),
    Notification.countDocuments({ ...filter, readAt: null }),
  ]);
  res.json({ success: true, notifications, unread, total, page, pages: Math.ceil(total / limit) || 1 });
}

// GET /api/notifications/unread-count — the numbers on the app's badges
export async function unreadCount(req, res) {
  const [notifications, messages] = await Promise.all([
    Notification.countDocuments({ user: req.user._id, readAt: null }),
    Message.countDocuments({ recipient: req.user._id, readAt: null }),
  ]);
  res.json({ success: true, notifications, messages });
}

// POST /api/notifications/read  { id? } — one, or all of them when no id is given
export async function markRead(req, res) {
  const filter = { user: req.user._id, readAt: null };
  if (req.body.id) filter._id = req.body.id;
  const { modifiedCount } = await Notification.updateMany(filter, { $set: { readAt: new Date() } });
  res.json({ success: true, updated: modifiedCount });
}

// POST /api/notifications/devices  { token, platform }
export async function registerDevice(req, res) {
  const { token, platform } = req.body;
  if (!isExpoPushToken(token)) throw new HttpError(400, 'Invalid push token');
  // A phone belongs to whoever is logged in on it now.
  await User.updateMany({ 'pushTokens.token': token }, { $pull: { pushTokens: { token } } });
  await User.updateOne(
    { _id: req.user._id },
    {
      $push: {
        pushTokens: {
          $each: [{ token, platform: platform === 'ios' ? 'ios' : 'android', addedAt: new Date() }],
          $slice: -10,
        },
      },
    }
  );
  res.status(201).json({ success: true });
}

// DELETE /api/notifications/devices  { token }
export async function unregisterDevice(req, res) {
  await User.updateOne({ _id: req.user._id }, { $pull: { pushTokens: { token: String(req.body.token || '') } } });
  res.json({ success: true });
}
