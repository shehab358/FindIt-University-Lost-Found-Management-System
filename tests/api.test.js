'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const { createApp } = require('../app/app');
const { openDatabase, initializeSchema, seedSampleData, ensureAdmin } = require('../app/database/db');
const { hashPassword } = require('../app/utils/password');

const ADMIN_PASSWORD = 'Test-Admin-Password-2026';
const STUDENT_PASSWORD = 'Test-Student-Password-2026';
const SESSION_SECRET = 'findit-test-session-secret-32-characters-minimum';

async function http(baseUrl, route, options = {}, cookie = '') {
  const headers = new Headers(options.headers || {});
  if (options.body !== undefined) headers.set('Content-Type', 'application/json');
  if (cookie) headers.set('Cookie', cookie);
  const response = await fetch(`${baseUrl}${route}`, { ...options, headers });
  let body = null;
  if (response.status !== 204) body = await response.json();
  const setCookie = response.headers.get('set-cookie');
  return { response, body, cookie: setCookie ? setCookie.split(';')[0] : cookie };
}

function closeServer(server) {
  return new Promise((resolve, reject) => server.close((error) => error ? reject(error) : resolve()));
}

test('FindIt HTTP integration: browse, create, validation, roles, update, delete, and persistence', async () => {
  const tempDirectory = fs.mkdtempSync(path.join(os.tmpdir(), 'findit-api-'));
  const dbPath = path.join(tempDirectory, 'findit-test.sqlite');
  const db = openDatabase(dbPath);
  initializeSchema(db);
  seedSampleData(db);
  ensureAdmin(db, 'testadmin', ADMIN_PASSWORD);
  db.prepare('INSERT INTO users (username, password_hash, role) VALUES (?, ?, ?)')
    .run('teststudent', hashPassword(STUDENT_PASSWORD), 'student');

  const app = createApp({ db, sessionSecret: SESSION_SECRET, projectRoot: path.resolve(__dirname, '..') });
  const server = app.listen(0);
  await new Promise((resolve) => server.once('listening', resolve));
  const baseUrl = `http://127.0.0.1:${server.address().port}`;

  try {
    const health = await http(baseUrl, '/api/health');
    assert.equal(health.response.status, 200);
    assert.equal(health.body.data.status, 'ok');

    const browse = await http(baseUrl, '/api/items');
    assert.equal(browse.response.status, 200);
    assert.equal(browse.body.data.count, 8);
    assert.equal(Object.hasOwn(browse.body.data.items[0], 'contactInfo'), false);

    const search = await http(baseUrl, '/api/items?search=headphones&type=Lost');
    assert.equal(search.body.data.count, 1);
    assert.match(search.body.data.items[0].itemName, /headphones/i);
    const invalidQuery = await http(baseUrl, '/api/items?type=Stolen');
    assert.equal(invalidQuery.response.status, 400);

    const initialCount = db.prepare('SELECT COUNT(*) AS count FROM items').get().count;
    const invalidPayloads = [
      { ...validItem(), itemName: '' },
      { ...validItem(), description: '' },
      { ...validItem(), location: '' },
      { ...validItem(), contactInfo: '' },
      { ...validItem(), itemDate: '2026-02-30' },
      { ...validItem(), type: 'Stolen' },
      { ...validItem(), category: 'Vehicles' }
    ];
    for (const invalidPayload of invalidPayloads) {
      const invalidCreate = await http(baseUrl, '/api/items', {
        method: 'POST', body: JSON.stringify(invalidPayload)
      });
      assert.equal(invalidCreate.response.status, 400);
      assert.equal(db.prepare('SELECT COUNT(*) AS count FROM items').get().count, initialCount);
    }

    const invalidItemId = await http(baseUrl, '/api/items/not-an-id');
    assert.equal(invalidItemId.response.status, 400);
    const missingItem = await http(baseUrl, '/api/items/99999');
    assert.equal(missingItem.response.status, 404);

    const unauthenticatedUpdate = await http(baseUrl, '/api/items/1', { method: 'PUT', body: JSON.stringify({ status: 'Returned' }) });
    assert.equal(unauthenticatedUpdate.response.status, 401);
    const unauthenticatedDelete = await http(baseUrl, '/api/items/1', { method: 'DELETE' });
    assert.equal(unauthenticatedDelete.response.status, 401);
    const protectedAdminList = await http(baseUrl, '/api/admin/items');
    assert.equal(protectedAdminList.response.status, 401);
    const anonymousDashboard = await fetch(`${baseUrl}/admin.html`, { redirect: 'manual' });
    assert.equal(anonymousDashboard.status, 302);
    assert.equal(anonymousDashboard.headers.get('location'), '/admin-login.html');

    const create = await http(baseUrl, '/api/items', {
      method: 'POST', body: JSON.stringify(validItem())
    });
    assert.equal(create.response.status, 201);
    assert.equal(create.body.data.item.status, 'Open');
    assert.equal(Object.hasOwn(create.body.data.item, 'contactInfo'), false);
    const createdId = create.body.data.item.id;
    assert.equal(db.prepare('SELECT status FROM items WHERE id = ?').get(createdId).status, 'Open');

    const login = await http(baseUrl, '/api/admin/login', {
      method: 'POST', body: JSON.stringify({ username: 'testadmin', password: ADMIN_PASSWORD })
    });
    assert.equal(login.response.status, 200);
    assert.equal(login.body.data.user.role, 'admin');
    const adminCookie = login.cookie;
    assert.ok(adminCookie.startsWith('findit.sid='));
    const authorizedDashboard = await fetch(`${baseUrl}/admin.html`, { headers: { Cookie: adminCookie } });
    assert.equal(authorizedDashboard.status, 200);
    assert.match(await authorizedDashboard.text(), /Report management/);

    const adminList = await http(baseUrl, '/api/admin/items', {}, adminCookie);
    assert.equal(adminList.response.status, 200);
    assert.equal(adminList.body.data.items.length, 9);
    assert.equal(Object.hasOwn(adminList.body.data.items[0], 'contactInfo'), true);

    const invalidStatus = await http(baseUrl, `/api/items/${createdId}`, {
      method: 'PUT', body: JSON.stringify({ status: 'Resolved' })
    }, adminCookie);
    assert.equal(invalidStatus.response.status, 400);

    const updateMissing = await http(baseUrl, '/api/items/99999', {
      method: 'PUT', body: JSON.stringify({ status: 'Returned' })
    }, adminCookie);
    assert.equal(updateMissing.response.status, 404);

    const update = await http(baseUrl, `/api/items/${createdId}`, {
      method: 'PUT', body: JSON.stringify({ status: 'Returned' })
    }, adminCookie);
    assert.equal(update.response.status, 200);
    assert.equal(update.body.data.item.status, 'Returned');
    assert.equal(db.prepare('SELECT status FROM items WHERE id = ?').get(createdId).status, 'Returned');

    const studentLogin = await http(baseUrl, '/api/admin/login', {
      method: 'POST', body: JSON.stringify({ username: 'teststudent', password: STUDENT_PASSWORD })
    });
    assert.equal(studentLogin.response.status, 200);
    const studentCookie = studentLogin.cookie;
    const studentDashboard = await fetch(`${baseUrl}/admin.html`, { headers: { Cookie: studentCookie }, redirect: 'manual' });
    assert.equal(studentDashboard.status, 302);
    const studentUpdate = await http(baseUrl, `/api/items/${createdId}`, {
      method: 'PUT', body: JSON.stringify({ status: 'Claimed' })
    }, studentCookie);
    assert.equal(studentUpdate.response.status, 403);
    const studentAdminList = await http(baseUrl, '/api/admin/items', {}, studentCookie);
    assert.equal(studentAdminList.response.status, 403);
    assert.equal(db.prepare('SELECT status FROM items WHERE id = ?').get(createdId).status, 'Returned');

    const deleteTarget = 1; // Remove one seeded duplicate-like report to verify administrator deletion.
    const deletion = await http(baseUrl, `/api/items/${deleteTarget}`, { method: 'DELETE' }, adminCookie);
    assert.equal(deletion.response.status, 204);
    assert.equal(db.prepare('SELECT id FROM items WHERE id = ?').get(deleteTarget), undefined);
    const missing = await http(baseUrl, `/api/items/${deleteTarget}`);
    assert.equal(missing.response.status, 404);

    const logout = await http(baseUrl, '/api/admin/logout', { method: 'POST' }, adminCookie);
    assert.equal(logout.response.status, 200);
    const loggedOutAdminList = await http(baseUrl, '/api/admin/items', {}, adminCookie);
    assert.equal(loggedOutAdminList.response.status, 401);

    const malformed = await fetch(`${baseUrl}/api/items`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: '{bad json' });
    assert.equal(malformed.status, 400);
  } finally {
    await closeServer(server);
    db.close();
  }

  const reopened = openDatabase(dbPath);
  try {
    const persisted = reopened.prepare('SELECT item_name AS itemName, status FROM items WHERE item_name = ?').get('Blue notebook');
    assert.ok(persisted);
    assert.equal(persisted.status, 'Returned');
    assert.equal(persisted.itemName, 'Blue notebook');
  } finally {
    reopened.close();
    fs.rmSync(tempDirectory, { recursive: true, force: true });
  }
});

function validItem() {
  return {
    itemName: 'Blue notebook',
    type: 'Found',
    category: 'Books',
    description: 'Blue spiral notebook with lecture notes inside.',
    location: 'Building B, room 204',
    itemDate: '2026-12-15',
    contactInfo: 'student@example.test'
  };
}
