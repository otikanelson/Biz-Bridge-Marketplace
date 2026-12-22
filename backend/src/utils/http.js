// Small helpers so controllers can throw instead of hand-writing every error response.

export class HttpError extends Error {
  constructor(status, message, code) {
    super(message);
    this.status = status;
    if (code) this.code = code;
  }
}

/** Wraps an async route handler so thrown errors reach the error middleware. */
export const asyncHandler = (fn) => (req, res, next) => Promise.resolve(fn(req, res, next)).catch(next);

/** Express error middleware: turns known errors into clean JSON responses. */
export function errorResponder(err, req, res, _next) {
  if (err?.name === 'ValidationError') {
    const errors = Object.values(err.errors || {}).map((e) => e.message);
    return res.status(400).json({ success: false, message: errors[0] || 'Invalid data', errors });
  }
  if (err?.name === 'CastError') {
    return res.status(400).json({ success: false, message: `Invalid ${err.path || 'id'}` });
  }
  if (err?.code === 11000) {
    return res.status(409).json({ success: false, message: 'That record already exists' });
  }
  if (err?.type === 'entity.parse.failed') {
    return res.status(400).json({ success: false, message: 'Malformed JSON body' });
  }

  const status = err?.status || err?.statusCode || 500;
  if (status >= 500) console.error('[ERROR]', req.method, req.originalUrl, err);

  res.status(status).json({
    success: false,
    message: status >= 500 && process.env.NODE_ENV === 'production' ? 'Something went wrong' : err.message,
    ...(err?.code && typeof err.code === 'string' ? { code: err.code } : {}),
  });
}

/** Reads ?page & ?limit with sane bounds. */
export function pagination(query, { defaultLimit = 20, maxLimit = 50 } = {}) {
  const page = Math.max(1, parseInt(query.page, 10) || 1);
  const limit = Math.min(maxLimit, Math.max(1, parseInt(query.limit, 10) || defaultLimit));
  return { page, limit, skip: (page - 1) * limit };
}
