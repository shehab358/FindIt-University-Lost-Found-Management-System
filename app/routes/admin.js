'use strict';

const express = require('express');
const { verifyPassword } = require('../utils/password');
const { requireAdmin } = require('../middleware/auth');

function createAdminRouter(db) {
  const router = express.Router();
  const failedAttempts = new Map();

  router.post('/login', (req, res) => {
    const username = typeof req.body?.username === 'string' ? req.body.username.trim() : '';
    const password = typeof req.body?.password === 'string' ? req.body.password : '';
    const ip = req.ip || 'unknown';
    const now = Date.now();
    const current = failedAttempts.get(ip);
    if (current && current.blockedUntil > now) {
      return res.status(429).json({ success: false, error: { code: 'LOGIN_RATE_LIMIT', message: 'Too many unsuccessful attempts. Try again in one minute.' } });
    }

    const user = db.prepare('SELECT id, username, password_hash AS passwordHash, role FROM users WHERE username = ?').get(username);
    if (!user || !verifyPassword(password, user.passwordHash)) {
      const attempts = current && current.windowStart > now - 60_000 ? current.attempts + 1 : 1;
      failedAttempts.set(ip, { attempts, windowStart: now, blockedUntil: attempts >= 5 ? now + 60_000 : 0 });
      return res.status(401).json({ success: false, error: { code: 'INVALID_CREDENTIALS', message: 'The username or password is incorrect.' } });
    }

    failedAttempts.delete(ip);
    req.session.regenerate((error) => {
      if (error) return res.status(500).json({ success: false, error: { code: 'SESSION_ERROR', message: 'Unable to start a session.' } });
      req.session.user = { id: user.id, username: user.username, role: user.role };
      return req.session.save((saveError) => {
        if (saveError) return res.status(500).json({ success: false, error: { code: 'SESSION_ERROR', message: 'Unable to save the session.' } });
        return res.json({ success: true, data: { user: { username: user.username, role: user.role } } });
      });
    });
  });

  router.post('/logout', requireAdmin, (req, res) => {
    req.session.destroy((error) => {
      if (error) return res.status(500).json({ success: false, error: { code: 'SESSION_ERROR', message: 'Unable to end the session.' } });
      res.clearCookie('findit.sid', { httpOnly: true, sameSite: 'lax' });
      return res.json({ success: true, message: 'You have been signed out.' });
    });
  });

  router.get('/me', (req, res) => {
    if (!req.session || !req.session.user) return res.json({ success: true, data: { authenticated: false } });
    return res.json({ success: true, data: { authenticated: true, user: req.session.user } });
  });

  router.get('/items', requireAdmin, (req, res) => {
    const items = db.prepare(`
      SELECT id, item_name AS itemName, type, category, description, location,
             item_date AS itemDate, contact_info AS contactInfo, status,
             created_at AS createdAt, updated_at AS updatedAt
      FROM items ORDER BY created_at DESC, id DESC LIMIT 500
    `).all();
    return res.json({ success: true, data: { items, count: items.length } });
  });

  return router;
}

module.exports = { createAdminRouter };
