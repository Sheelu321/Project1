const jwt = require('jsonwebtoken');
const config = require('../config');
const { HttpError } = require('../utils/http');

function signToken(user) {
  return jwt.sign({ sub: user.id, role: user.role, name: user.name }, config.jwt.secret, {
    expiresIn: config.jwt.expiresIn,
  });
}

/** Requires a valid "Authorization: Bearer <token>" header; sets req.user. */
function requireAuth(req, _res, next) {
  const header = req.headers.authorization || '';
  const [scheme, token] = header.split(' ');
  if (scheme !== 'Bearer' || !token) {
    return next(new HttpError(401, 'Please log in'));
  }
  try {
    const payload = jwt.verify(token, config.jwt.secret);
    req.user = { id: payload.sub, role: payload.role, name: payload.name };
    return next();
  } catch {
    return next(new HttpError(401, 'Session expired, please log in again'));
  }
}

/** Must run after requireAuth. */
function requireAdmin(req, _res, next) {
  if (req.user?.role !== 'admin') {
    return next(new HttpError(403, 'Admin access required'));
  }
  return next();
}

module.exports = { signToken, requireAuth, requireAdmin };
