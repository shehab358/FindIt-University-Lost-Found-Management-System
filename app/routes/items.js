'use strict';

const express = require('express');
const { requireAdmin } = require('../middleware/auth');
const { validateNewItem, validateListQuery, validateStatus } = require('../utils/validation');
const { listPublicItems, getPublicItem, getAdminItem } = require('../database/db');

function createItemsRouter(db) {
  const router = express.Router();

  router.get('/', (req, res) => {
    const result = validateListQuery(req.query);
    if (!result.valid) {
      return res.status(400).json({ success: false, error: { code: 'INVALID_QUERY', message: 'One or more filters are invalid.', details: result.errors } });
    }
    const items = listPublicItems(db, result.filters);
    return res.json({ success: true, data: { items, count: items.length } });
  });

  router.post('/', (req, res) => {
    const result = validateNewItem(req.body);
    if (!result.valid) {
      return res.status(400).json({ success: false, error: { code: 'VALIDATION_ERROR', message: 'Please correct the highlighted fields.', details: result.errors } });
    }
    const value = result.value;
    const saved = db.prepare(`
      INSERT INTO items (item_name, type, category, description, location, item_date, contact_info, status)
      VALUES (?, ?, ?, ?, ?, ?, ?, 'Open')
    `).run(value.itemName, value.type, value.category, value.description, value.location, value.itemDate, value.contactInfo);
    const item = getPublicItem(db, Number(saved.lastInsertRowid));
    return res.status(201).json({ success: true, message: 'Your report has been submitted.', data: { item } });
  });

  router.get('/:id', (req, res) => {
    const id = Number.parseInt(req.params.id, 10);
    if (!Number.isSafeInteger(id) || id < 1) {
      return res.status(400).json({ success: false, error: { code: 'INVALID_ID', message: 'Item ID must be a positive integer.' } });
    }
    const item = getPublicItem(db, id);
    if (!item) return res.status(404).json({ success: false, error: { code: 'NOT_FOUND', message: 'Report not found.' } });
    return res.json({ success: true, data: { item } });
  });

  router.put('/:id', requireAdmin, (req, res) => {
    const id = Number.parseInt(req.params.id, 10);
    if (!Number.isSafeInteger(id) || id < 1) {
      return res.status(400).json({ success: false, error: { code: 'INVALID_ID', message: 'Item ID must be a positive integer.' } });
    }
    const result = validateStatus(req.body);
    if (!result.valid) {
      return res.status(400).json({ success: false, error: { code: 'VALIDATION_ERROR', message: 'Choose a supported status.', details: result.errors } });
    }
    const update = db.prepare('UPDATE items SET status = ?, updated_at = CURRENT_TIMESTAMP WHERE id = ?').run(result.status, id);
    if (update.changes === 0) return res.status(404).json({ success: false, error: { code: 'NOT_FOUND', message: 'Report not found.' } });
    return res.json({ success: true, message: 'Report status updated.', data: { item: getAdminItem(db, id) } });
  });

  router.delete('/:id', requireAdmin, (req, res) => {
    const id = Number.parseInt(req.params.id, 10);
    if (!Number.isSafeInteger(id) || id < 1) {
      return res.status(400).json({ success: false, error: { code: 'INVALID_ID', message: 'Item ID must be a positive integer.' } });
    }
    const result = db.prepare('DELETE FROM items WHERE id = ?').run(id);
    if (result.changes === 0) return res.status(404).json({ success: false, error: { code: 'NOT_FOUND', message: 'Report not found.' } });
    return res.status(204).end();
  });

  return router;
}

module.exports = { createItemsRouter };
