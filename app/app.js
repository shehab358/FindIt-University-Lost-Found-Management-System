'use strict';

const path = require('node:path');
const express = require('express');
const session = require('express-session');
const { createItemsRouter } = require('./routes/items');
const { createAdminRouter } = require('./routes/admin');

function createApp({ db, sessionSecret, projectRoot = path.resolve(__dirname, '..'), nodeEnv = 'development' }) {
  if (!db) throw new Error('A SQLite database connection is required.');
  if (!sessionSecret || sessionSecret.length < 32) throw new Error('SESSION_SECRET must contain at least 32 characters.');

  const app = express();
  app.disable('x-powered-by');

  app.use((req, res, next) => {
    res.setHeader('X-Content-Type-Options', 'nosniff');
    res.setHeader('X-Frame-Options', 'DENY');
    res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');
    res.setHeader('Permissions-Policy', 'camera=(), microphone=(), geolocation=()');
    res.setHeader('Content-Security-Policy', "default-src 'self'; script-src 'self'; style-src 'self'; img-src 'self' data:; connect-src 'self'; object-src 'none'; base-uri 'self'; frame-ancestors 'none'");
    next();
  });

  app.use(express.json({ limit: '20kb', strict: true }));
  app.use(session({
    name: 'findit.sid',
    secret: sessionSecret,
    resave: false,
    saveUninitialized: false,
    cookie: {
      httpOnly: true,
      sameSite: 'lax',
      secure: nodeEnv === 'production',
      maxAge: 1000 * 60 * 60 * 4
    }
  }));

  app.get('/api/health', (req, res) => res.json({ success: true, data: { status: 'ok', service: 'FindIt API' } }));
  app.use('/api/items', createItemsRouter(db));
  app.use('/api/admin', createAdminRouter(db));

  const publicDirectory = path.join(projectRoot, 'app', 'public');
  app.get('/admin.html', (req, res) => {
    if (!req.session || !req.session.user || req.session.user.role !== 'admin') {
      return res.redirect('/admin-login.html');
    }
    return res.sendFile(path.join(publicDirectory, 'admin.html'));
  });
  app.use(express.static(publicDirectory, { index: 'index.html', maxAge: nodeEnv === 'production' ? '1h' : 0 }));

  app.use('/api', (req, res) => res.status(404).json({
    success: false,
    error: { code: 'API_ROUTE_NOT_FOUND', message: 'The requested API endpoint does not exist.' }
  }));

  app.use((error, req, res, next) => {
    if (res.headersSent) return next(error);
    if (error instanceof SyntaxError && error.status === 400 && Object.prototype.hasOwnProperty.call(error, 'body')) {
      return res.status(400).json({ success: false, error: { code: 'MALFORMED_JSON', message: 'Request body must contain valid JSON.' } });
    }
    if (error.type === 'entity.too.large' || error.status === 413) {
      return res.status(413).json({ success: false, error: { code: 'REQUEST_TOO_LARGE', message: 'Request body exceeds the 20 KB limit.' } });
    }
    console.error('Unexpected request error:', error.message);
    return res.status(500).json({ success: false, error: { code: 'INTERNAL_ERROR', message: 'An unexpected server error occurred.' } });
  });

  return app;
}

module.exports = { createApp };
