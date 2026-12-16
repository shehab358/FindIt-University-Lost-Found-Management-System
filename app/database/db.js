'use strict';

const fs = require('node:fs');
const path = require('node:path');
const { DatabaseSync } = require('node:sqlite');
const { hashPassword } = require('../utils/password');

function openDatabase(filePath) {
  if (filePath !== ':memory:') fs.mkdirSync(path.dirname(filePath), { recursive: true });
  const db = new DatabaseSync(filePath);
  db.exec('PRAGMA foreign_keys = ON;');
  db.exec('PRAGMA journal_mode = WAL;');
  return db;
}

function initializeSchema(db) {
  db.exec(`
    CREATE TABLE IF NOT EXISTS users (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      username TEXT NOT NULL UNIQUE,
      password_hash TEXT NOT NULL,
      role TEXT NOT NULL CHECK (role IN ('admin', 'student')),
      created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
    );

    CREATE TABLE IF NOT EXISTS app_meta (
      key TEXT PRIMARY KEY,
      value TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS items (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      item_name TEXT NOT NULL CHECK (length(item_name) BETWEEN 2 AND 80),
      type TEXT NOT NULL CHECK (type IN ('Lost', 'Found')),
      category TEXT NOT NULL CHECK (category IN ('Electronics', 'Personal Items', 'Documents', 'Books', 'Clothing', 'Accessories', 'Other')),
      description TEXT NOT NULL,
      location TEXT NOT NULL,
      item_date TEXT NOT NULL,
      contact_info TEXT NOT NULL,
      status TEXT NOT NULL DEFAULT 'Open' CHECK (status IN ('Open', 'Claimed', 'Returned')),
      created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
      updated_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
    );

    CREATE INDEX IF NOT EXISTS idx_items_type ON items(type);
    CREATE INDEX IF NOT EXISTS idx_items_category ON items(category);
    CREATE INDEX IF NOT EXISTS idx_items_status ON items(status);
    CREATE INDEX IF NOT EXISTS idx_items_created_at ON items(created_at DESC);
  `);
}

function seedSampleData(db) {
  const marker = db.prepare('SELECT value FROM app_meta WHERE key = ?').get('sample_data_seeded');
  if (marker) return { inserted: 0, skipped: true };
  const count = db.prepare('SELECT COUNT(*) AS total FROM items').get().total;
  if (count > 0) {
    db.prepare('INSERT INTO app_meta (key, value) VALUES (?, ?)').run('sample_data_seeded', 'existing-data');
    return { inserted: 0, skipped: true };
  }

  const samples = [
    ['Black wireless headphones', 'Lost', 'Electronics', 'Over-ear headphones in a black case. The left ear cup has a small silver mark.', 'Library, second floor', '2026-12-10', 'findit-demo-01@example.test'],
    ['Blue university notebook', 'Found', 'Books', 'A blue spiral notebook with lecture notes inside. No name is written on the cover.', 'Building B, room 204', '2026-12-12', 'findit-demo-02@example.test'],
    ['Student ID card holder', 'Lost', 'Personal Items', 'Transparent card holder with a blue lanyard. The ID details are intentionally not shown.', 'Main cafeteria', '2026-12-11', 'findit-demo-03@example.test'],
    ['USB-C charging adapter', 'Found', 'Electronics', 'White USB-C wall adapter, found beside a study desk.', 'Engineering building, lab corridor', '2026-12-09', 'findit-demo-04@example.test'],
    ['Graph paper folder', 'Lost', 'Documents', 'A thin green folder containing graph paper and printed lecture sheets.', 'Central lecture hall', '2026-12-08', 'findit-demo-05@example.test'],
    ['Silver water bottle', 'Found', 'Personal Items', 'Reusable silver metal bottle with a small sticker near the base.', 'Sports area reception', '2026-12-13', 'findit-demo-06@example.test'],
    ['Black calculator pouch', 'Lost', 'Accessories', 'Small black zip pouch for a scientific calculator. The calculator may be inside.', 'CSE labs, ground floor', '2026-12-14', 'findit-demo-07@example.test'],
    ['Grey hoodie', 'Found', 'Clothing', 'Grey hooded sweatshirt, medium size, found on a chair after a lecture.', 'Building A, room 110', '2026-12-15', 'findit-demo-08@example.test']
  ];

  const insert = db.prepare(`
    INSERT INTO items (item_name, type, category, description, location, item_date, contact_info, status)
    VALUES (?, ?, ?, ?, ?, ?, ?, 'Open')
  `);
  db.exec('BEGIN IMMEDIATE;');
  try {
    for (const row of samples) insert.run(...row);
    db.prepare('INSERT INTO app_meta (key, value) VALUES (?, ?)').run('sample_data_seeded', new Date().toISOString());
    db.exec('COMMIT;');
  } catch (error) {
    db.exec('ROLLBACK;');
    throw error;
  }
  return { inserted: samples.length, skipped: false };
}

function ensureAdmin(db, username, password) {
  if (!username || !password) throw new Error('ADMIN_USERNAME and ADMIN_PASSWORD must be configured in .env.');
  if (password.length < 12) throw new Error('ADMIN_PASSWORD must contain at least 12 characters.');
  const existing = db.prepare('SELECT id FROM users WHERE username = ?').get(username);
  if (existing) {
    const existingAdmin = db.prepare("SELECT id FROM users WHERE username = ? AND role = 'admin'").get(username);
    if (!existingAdmin) throw new Error('Configured username exists but is not an administrator. Choose another ADMIN_USERNAME.');
    return { created: false, id: existing.id };
  }
  const result = db.prepare('INSERT INTO users (username, password_hash, role) VALUES (?, ?, ?)')
    .run(username, hashPassword(password), 'admin');
  return { created: true, id: Number(result.lastInsertRowid) };
}

function listPublicItems(db, filters = {}) {
  const conditions = [];
  const params = [];
  if (filters.search) {
    conditions.push('item_name LIKE ? COLLATE NOCASE');
    params.push(`%${filters.search}%`);
  }
  if (filters.type) { conditions.push('type = ?'); params.push(filters.type); }
  if (filters.category) { conditions.push('category = ?'); params.push(filters.category); }
  if (filters.status) { conditions.push('status = ?'); params.push(filters.status); }
  const where = conditions.length ? `WHERE ${conditions.join(' AND ')}` : '';
  return db.prepare(`
    SELECT id, item_name AS itemName, type, category, description, location,
           item_date AS itemDate, status, created_at AS createdAt, updated_at AS updatedAt
    FROM items ${where} ORDER BY created_at DESC, id DESC LIMIT 250
  `).all(...params);
}

function getPublicItem(db, id) {
  return db.prepare(`
    SELECT id, item_name AS itemName, type, category, description, location,
           item_date AS itemDate, status, created_at AS createdAt, updated_at AS updatedAt,
           1 AS contactAvailable
    FROM items WHERE id = ?
  `).get(id);
}

function getAdminItem(db, id) {
  return db.prepare(`
    SELECT id, item_name AS itemName, type, category, description, location,
           item_date AS itemDate, contact_info AS contactInfo, status,
           created_at AS createdAt, updated_at AS updatedAt
    FROM items WHERE id = ?
  `).get(id);
}

function listAdminItems(db) {
  return db.prepare(`
    SELECT id, item_name AS itemName, type, category, description, location,
           item_date AS itemDate, contact_info AS contactInfo, status,
           created_at AS createdAt, updated_at AS updatedAt
    FROM items ORDER BY created_at DESC, id DESC LIMIT 500
  `).all();
}

module.exports = {
  openDatabase,
  initializeSchema,
  seedSampleData,
  ensureAdmin,
  listPublicItems,
  getPublicItem,
  getAdminItem,
  listAdminItems
};
