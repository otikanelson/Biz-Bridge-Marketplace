import jwt from 'jsonwebtoken';

const secret = () => {
  if (!process.env.JWT_SECRET) throw new Error('JWT_SECRET is not set');
  return process.env.JWT_SECRET;
};

/** Signs a session token. Only the id is trusted later; the user is reloaded from the DB on every request. */
export function signToken(user, options = {}) {
  return jwt.sign({ _id: user._id.toString(), role: user.role }, secret(), { expiresIn: '7d', ...options });
}

export function verifyToken(token) {
  return jwt.verify(token, secret());
}

export default { signToken, verifyToken };
