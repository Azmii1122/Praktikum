const jwt = require('jsonwebtoken');

function apiKey(req, res, next) {
  const key = req.headers['x-api-key'];
  if (!key || !process.env.API_KEY || key !== process.env.API_KEY) {
    return next({ status: 401, message: 'API Key tidak valid' });
  }
  next();
}

function verifyToken(req, res, next) {
  const authHeader = req.headers.authorization;
  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    return next({ status: 401, message: 'Token tidak valid atau kedaluwarsa' });
  }
  const token = authHeader.slice(7);
  try {
    req.user = jwt.verify(token, process.env.JWT_SECRET);
    next();
  } catch {
    next({ status: 401, message: 'Token tidak valid atau kedaluwarsa' });
  }
}

function adminOnly(req, res, next) {
  if (!req.user || req.user.role !== 'admin') {
    return next({ status: 403, message: 'Akses ditolak, hanya untuk admin' });
  }
  next();
}

module.exports = { apiKey, verifyToken, adminOnly };
