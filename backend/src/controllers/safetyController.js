// Reporting and blocking.
import Report from '../models/report.js';
import Service from '../models/service.js';
import ServiceRequest from '../models/serviceRequest.js';
import User from '../models/user.js';
import { HttpError } from '../utils/http.js';

// POST /api/reports  { targetType, targetId, reason, details }
export async function createReport(req, res) {
  const { targetType, targetId, reason, details } = req.body;
  const me = req.user._id;
  const exists = {
    service: () => Service.exists({ _id: targetId }),
    user: () => User.exists({ _id: targetId }),
    conversation: () => ServiceRequest.exists({ _id: targetId, $or: [{ customer: me }, { artisan: me }] }),
  }[targetType];
  if (!exists || !targetId) throw new HttpError(400, 'Choose what to report');
  if (!(await exists())) throw new HttpError(404, 'That no longer exists');

  // Reporting the same thing again updates the first report.
  await Report.findOneAndUpdate(
    { reporter: me, targetType, targetId },
    { $set: { reason, details: details || '', status: 'open' } },
    { upsert: true, new: true, runValidators: true, setDefaultsOnInsert: true }
  );
  console.warn(`[REPORT] ${targetType} ${targetId}: ${reason}`);
  res.status(201).json({ success: true, message: 'Thanks. Your report has been recorded.' });
}

// GET /api/users/me/blocked
export async function listBlocked(req, res) {
  const user = await User.findById(req.user._id)
    .select('blockedUsers')
    .populate('blockedUsers', 'fullName businessName contactName username profileImage role');
  res.json({ success: true, users: user.blockedUsers || [] });
}

// POST /api/users/:userId/block
export async function blockUser(req, res) {
  if (req.params.userId === req.user._id.toString()) throw new HttpError(400, "You can't block yourself");
  if (!(await User.exists({ _id: req.params.userId }))) throw new HttpError(404, 'User not found');
  await User.updateOne({ _id: req.user._id }, { $addToSet: { blockedUsers: req.params.userId } });
  res.json({ success: true, message: 'Blocked. They can no longer message you or send you requests.' });
}

// DELETE /api/users/:userId/block
export async function unblockUser(req, res) {
  await User.updateOne({ _id: req.user._id }, { $pull: { blockedUsers: req.params.userId } });
  res.json({ success: true, message: 'Unblocked' });
}
