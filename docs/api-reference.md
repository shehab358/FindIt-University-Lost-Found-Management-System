# FindIt API Reference

All API responses use JSON except successful deletion (`204 No Content`). Unless explicitly stated, errors use:

```json
{
  "success": false,
  "error": {
    "code": "VALIDATION_ERROR",
    "message": "A human-readable message.",
    "details": { "fieldName": "What needs to be corrected." }
  }
}
```

## Public endpoints

### `GET /api/health`

Returns a basic application health response.

### `GET /api/items`

Optional query parameters:

| Parameter | Allowed values |
|---|---|
| `search` | Item-name search text, up to 80 characters |
| `type` | `Lost` or `Found` |
| `category` | One of the seven configured categories |
| `status` | `Open`, `Claimed`, or `Returned` |

Example: `GET /api/items?search=headphones&type=Lost`

Public results omit `contactInfo`. The endpoint returns up to 250 newest reports.

### `GET /api/items/:id`

Returns one public report, including item name, type, category, description, location, item date, status, and timestamps. It does not return the submitted contact value.

### `POST /api/items`

Request body:

```json
{
  "itemName": "Blue notebook",
  "type": "Found",
  "category": "Books",
  "description": "Blue spiral notebook with lecture notes inside.",
  "location": "Building B, room 204",
  "itemDate": "2026-12-15",
  "contactInfo": "student@example.test"
}
```

All fields are required. The server checks type, category, date validity, and field lengths. The server sets status to `Open`; clients cannot choose the initial status. A successful create returns `201 Created` and the new public item object.

## Administrator endpoints

### `POST /api/admin/login`

Request body:

```json
{ "username": "your-admin-username", "password": "your-admin-password" }
```

A successful request creates a session and sets an HTTP-only `findit.sid` cookie. Invalid credentials return `401`; repeated failed attempts are briefly rate-limited.

### `POST /api/admin/logout`

Destroys an administrator session. Requires administrator access.

### `GET /api/admin/me`

Returns `{ "authenticated": false }` when no session exists, or the signed-in user's username and role when one exists.

### `GET /api/admin/items`

Returns administrator report data, including contact information. Requires role `admin`.

### `PUT /api/items/:id`

Request body:

```json
{ "status": "Returned" }
```

Only `Open`, `Claimed`, and `Returned` are accepted. The endpoint updates `updated_at`. Requires administrator access.

### `DELETE /api/items/:id`

Permanently deletes the specified report. Requires administrator access. Returns `204 No Content` on success.

## Important status codes

- `200`: Successful read, login, or update.
- `201`: Report created.
- `204`: Report deleted.
- `400`: Invalid ID, query, body, or malformed JSON.
- `401`: No valid signed-in session.
- `403`: Signed-in user does not have the administrator role.
- `404`: Report or API endpoint does not exist.
- `429`: Login attempt rate limit.
- `500`: Unexpected server/session error.

## Database inspection examples

Open `app/data/findit.sqlite` with a SQLite viewer, or run an equivalent SQL query:

```sql
SELECT id, item_name, type, category, location, item_date, status, created_at, updated_at
FROM items
ORDER BY created_at DESC, id DESC;
```

To inspect whether a contact value is stored without exposing it in a public response, use the administrator-only list or inspect the local database directly. Do not add real personal contact information to screenshots or demonstration evidence.
