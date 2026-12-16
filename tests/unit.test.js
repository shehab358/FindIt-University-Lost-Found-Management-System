'use strict';

const test = require('node:test');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const assert = require('node:assert/strict');
const {
  REPORT_TYPES, CATEGORIES, STATUSES, isValidCalendarDate,
  validateNewItem, validateListQuery, validateStatus
} = require('../app/utils/validation');
const { hashPassword, verifyPassword } = require('../app/utils/password');
const { openDatabase, initializeSchema, seedSampleData, listPublicItems } = require('../app/database/db');

const validItem = {
  itemName: 'Blue notebook',
  type: 'Found',
  category: 'Books',
  description: 'Blue spiral notebook with lecture notes inside.',
  location: 'Building B, room 204',
  itemDate: '2026-12-15',
  contactInfo: 'student@example.test'
};

test('FindIt validation rules accept valid records and reject invalid values', () => {
  assert.deepEqual(REPORT_TYPES, ['Lost', 'Found']);
  assert.deepEqual(CATEGORIES, ['Electronics', 'Personal Items', 'Documents', 'Books', 'Clothing', 'Accessories', 'Other']);
  assert.deepEqual(STATUSES, ['Open', 'Claimed', 'Returned']);

  const valid = validateNewItem(validItem);
  assert.equal(valid.valid, true);
  assert.deepEqual(valid.errors, {});
  assert.equal(validateNewItem({ ...validItem, itemName: ' ' }).valid, false);
  assert.equal(validateNewItem({ ...validItem, type: 'Stolen' }).valid, false);
  assert.equal(validateNewItem({ ...validItem, category: 'Vehicles' }).valid, false);
  assert.equal(validateNewItem({ ...validItem, description: 'tiny' }).valid, false);
  assert.equal(validateNewItem({ ...validItem, location: '' }).valid, false);
  assert.equal(validateNewItem({ ...validItem, itemDate: '2026-02-30' }).valid, false);
  assert.equal(validateNewItem({ ...validItem, contactInfo: '' }).valid, false);
});

test('FindIt date, browse-filter, and status validators are strict', () => {
  assert.equal(isValidCalendarDate('2024-02-29'), true);
  assert.equal(isValidCalendarDate('2025-02-29'), false);
  assert.equal(isValidCalendarDate('2026-2-09'), false);
  assert.equal(validateListQuery({ search: 'notebook', type: 'Found', category: 'Books', status: 'Open' }).valid, true);
  assert.equal(validateListQuery({ type: 'Maybe' }).valid, false);
  assert.equal(validateListQuery({ status: 'Resolved' }).valid, false);
  assert.equal(validateStatus({ status: 'Claimed' }).valid, true);
  assert.equal(validateStatus({ status: 'Resolved' }).valid, false);
});

test('Administrator passwords are salted, hashed, and verified without plaintext storage', () => {
  const firstHash = hashPassword('Strong-Admin-Pass-123');
  const secondHash = hashPassword('Strong-Admin-Pass-123');
  assert.notEqual(firstHash, secondHash);
  assert.notEqual(firstHash, 'Strong-Admin-Pass-123');
  assert.equal(verifyPassword('Strong-Admin-Pass-123', firstHash), true);
  assert.equal(verifyPassword('wrong-password', firstHash), false);
  assert.equal(verifyPassword('Strong-Admin-Pass-123', 'invalid'), false);
  assert.throws(() => hashPassword('short'), /at least 12 characters/);
});

test('SQLite schema, seed data, and public field selection work', () => {
  const db = openDatabase(':memory:');
  try {
    initializeSchema(db);
    const seed = seedSampleData(db);
    assert.equal(seed.inserted, 8);
    assert.equal(seed.skipped, false);
    assert.equal(seedSampleData(db).skipped, true);
    const all = listPublicItems(db, {});
    assert.equal(all.length, 8);
    assert.equal(all.every((item) => item.status === 'Open'), true);
    assert.equal(Object.hasOwn(all[0], 'contactInfo'), false);
    const filtered = listPublicItems(db, { type: 'Lost', category: 'Electronics' });
    assert.equal(filtered.length, 1);
    assert.equal(filtered[0].type, 'Lost');
    db.prepare('DELETE FROM items').run();
    const afterDeletion = seedSampleData(db);
    assert.equal(afterDeletion.skipped, true);
    assert.equal(listPublicItems(db, {}).length, 0);
  } finally {
    db.close();
  }
});


test('SQLite report data survives closing and reopening the database file', () => {
  const tempDirectory = fs.mkdtempSync(path.join(os.tmpdir(), 'findit-persistence-'));
  const filePath = path.join(tempDirectory, 'persistence.sqlite');
  let db = openDatabase(filePath);
  try {
    initializeSchema(db);
    seedSampleData(db);
    db.prepare(`
      INSERT INTO items (item_name, type, category, description, location, item_date, contact_info)
      VALUES (?, ?, ?, ?, ?, ?, ?)
    `).run('Persistence test item', 'Lost', 'Other', 'A test record to check normal database restarts.', 'Test location', '2026-12-16', 'test@example.test');
  } finally {
    db.close();
  }

  db = openDatabase(filePath);
  try {
    const saved = db.prepare('SELECT item_name AS itemName, status FROM items WHERE item_name = ?').get('Persistence test item');
    assert.ok(saved);
    assert.equal(saved.status, 'Open');
    assert.equal(saved.itemName, 'Persistence test item');
  } finally {
    db.close();
    fs.rmSync(tempDirectory, { recursive: true, force: true });
  }
});
