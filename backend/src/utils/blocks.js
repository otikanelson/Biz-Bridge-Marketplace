import User from '../models/user.js';

/** True when either person has blocked the other. */
export const isBlockedBetween = async (a, b) =>
  !!(await User.exists({
    $or: [
      { _id: a, blockedUsers: b },
      { _id: b, blockedUsers: a },
    ],
  }));
