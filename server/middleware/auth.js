const jwt = require('jsonwebtoken');
const User = require('../models/User');

const JWT_SECRET = process.env.JWT_SECRET || 'nooray-dev-secret';

function sign(user) {
  return jwt.sign({ id: user._id.toString(), role: user.role, email: user.email }, JWT_SECRET, {
    expiresIn: '30d',
  });
}

async function attachUser(req, _res, next) {
  const header = req.headers.authorization || '';
  const token = header.startsWith('Bearer ') ? header.slice(7) : null;
  if (!token) return next();
  try {
    const payload = jwt.verify(token, JWT_SECRET);
    const user = await User.findById(payload.id).lean();
    if (user) req.user = user;
  } catch (err) {
    /* invalid or expired token: continue as guest */
  }
  next();
}

function requireAuth(req, res, next) {
  if (!req.user) return res.status(401).json({ error: 'برای این کار باید وارد حساب شوید.' });
  next();
}

function requireAdmin(req, res, next) {
  if (!req.user) return res.status(401).json({ error: 'ابتدا وارد حساب مدیریت شوید.' });
  if (req.user.role !== 'admin') return res.status(403).json({ error: 'دسترسی مدیریت لازم است.' });
  next();
}

module.exports = { sign, attachUser, requireAuth, requireAdmin, JWT_SECRET };
