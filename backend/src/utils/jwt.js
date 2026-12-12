import jwt from 'jsonwebtoken';

const JWT_SECRET = process.env.JWT_SECRET;

if (!JWT_SECRET) {
  throw new Error('Fatal: JWT_SECRET environment variable is not set. Cannot start server.');
}

/**
 * Sign a token for a user
 * @param {Object} user - User object with _id, email, role, isDemo
 * @param {Object} options - Optional JWT sign options (e.g., { expiresIn: '12h' })
 * @returns {string} JWT token
 */
export function signToken(user, options = {}) {
  if (!user || !user._id) {
    throw new Error('User object with _id is required to sign token');
  }

  const defaultOptions = { expiresIn: '7d' };

  return jwt.sign(
    {
      _id: user._id.toString(),
      email: user.email,
      role: user.role,
      isDemo: user.isDemo || false,
    },
    JWT_SECRET,
    { ...defaultOptions, ...options }
  );
}

/**
 * Verify and decode a token
 * @param {string} token - JWT token
 * @returns {Object} Decoded payload
 * @throws {Error} If token is invalid or expired
 */
export function verifyToken(token) {
  try {
    return jwt.verify(token, JWT_SECRET);
  } catch (error) {
    throw new Error(`Invalid or expired token: ${error.message}`);
  }
}

export default {
  signToken,
  verifyToken,
};
