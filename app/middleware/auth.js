'use strict';

function requireAdmin(req, res, next) {
  if (!req.session || !req.session.user) {
    return res.status(401).json({ success: false, error: { code: 'UNAUTHENTICATED', message: 'Administrator login is required.' } });
  }
  if (req.session.user.role !== 'admin') {
    return res.status(403).json({ success: false, error: { code: 'FORBIDDEN', message: 'This action is restricted to administrators.' } });
  }
  return next();
}

module.exports = { requireAdmin };
