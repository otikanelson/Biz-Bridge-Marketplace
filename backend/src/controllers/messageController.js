// Chat about one service request, between its customer and its artisan.
import Message from '../models/message.js';
import ServiceRequest from '../models/serviceRequest.js';
import { HttpError } from '../utils/http.js';
import { isBlockedBetween } from '../utils/blocks.js';
import { sendPush } from '../services/push.js';

const PEOPLE = 'fullName businessName contactName username profileImage role isActive isDemo';
const POPULATE = [
  { path: 'customer', select: PEOPLE },
  { path: 'artisan', select: PEOPLE },
  { path: 'service', select: 'title images' },
];
const nameOf = (u) => u?.businessName || u?.fullName || u?.contactName || u?.username || 'bizzbridge';
const same = (a, b) => a?.toString() === b?.toString();

async function loadThread(requestId, user) {
  const request = await ServiceRequest.findById(requestId).populate(POPULATE);
  if (!request) throw new HttpError(404, 'Conversation not found');
  const isCustomer = same(request.customer?._id, user._id);
  if (!isCustomer && !same(request.artisan?._id, user._id)) throw new HttpError(403, 'You can only view your own conversations');
  return { request, other: isCustomer ? request.artisan : request.customer };
}

/** Why the user can't write here, or null when they can. */
async function closedReason(request, other, user) {
  if (!['pending', 'booked'].includes(request.status)) return `This request was ${request.status}, so the chat is closed.`;
  if (!other || other.isActive === false) return 'This account has been closed.';
  if (await isBlockedBetween(user._id, other._id)) return "You can't send messages in this conversation.";
  return null;
}

const threadShape = (request, other) => ({
  requestId: request._id,
  bookingId: request.booking || null,
  status: request.status,
  service: request.service ? { _id: request.service._id, title: request.service.title, image: request.service.images?.[0] || null } : null,
  other: other ? { _id: other._id, name: nameOf(other), profileImage: other.profileImage, role: other.role } : null,
});

// GET /api/messages — conversations that have at least one message, newest first
export async function listThreads(req, res) {
  const me = req.user._id;
  const rows = await Message.aggregate([
    { $match: { $or: [{ sender: me }, { recipient: me }] } },
    { $sort: { createdAt: -1 } },
    {
      $group: {
        _id: '$request',
        text: { $first: '$text' },
        sender: { $first: '$sender' },
        at: { $first: '$createdAt' },
        unread: { $sum: { $cond: [{ $and: [{ $eq: ['$recipient', me] }, { $eq: ['$readAt', null] }] }, 1, 0] } },
      },
    },
    { $sort: { at: -1 } },
    { $limit: 100 },
  ]);
  const requests = await ServiceRequest.find({ _id: { $in: rows.map((r) => r._id) } }).populate(POPULATE);
  const byId = new Map(requests.map((r) => [r._id.toString(), r]));

  const threads = rows
    .filter((row) => byId.has(row._id.toString()))
    .map((row) => {
      const request = byId.get(row._id.toString());
      const other = same(request.customer?._id, me) ? request.artisan : request.customer;
      return {
        ...threadShape(request, other),
        lastMessage: { text: row.text, at: row.at, fromMe: same(row.sender, me) },
        unread: row.unread,
      };
    });
  res.json({ success: true, threads });
}

// GET /api/messages/:requestId — the conversation; opening it marks messages to you as read
export async function getThread(req, res) {
  const { request, other } = await loadThread(req.params.requestId, req.user);
  await Message.updateMany({ request: request._id, recipient: req.user._id, readAt: null }, { $set: { readAt: new Date() } });
  const messages = await Message.find({ request: request._id }).sort({ createdAt: -1 }).limit(200).lean();
  res.json({
    success: true,
    thread: { ...threadShape(request, other), closedReason: await closedReason(request, other, req.user) },
    messages: messages.reverse(),
  });
}

// POST /api/messages/:requestId  { text }
export async function sendMessage(req, res) {
  const { request, other } = await loadThread(req.params.requestId, req.user);
  const reason = await closedReason(request, other, req.user);
  if (reason) throw new HttpError(409, reason, 'CHAT_CLOSED');

  const message = await Message.create({ request: request._id, sender: req.user._id, recipient: other._id, text: req.body.text });
  await sendPush(other._id, {
    title: nameOf(req.user),
    body: message.text.length > 120 ? `${message.text.slice(0, 117)}…` : message.text,
    data: { type: 'message_new', requestId: request._id },
  });
  res.status(201).json({ success: true, message });
}
