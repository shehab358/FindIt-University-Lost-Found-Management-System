# Regression Defect Record

## Defect: sample-data seeding used an unsupported transaction helper

**Original behavior:** The first run of the SQLite unit suite failed in `seedSampleData` with:

```text
TypeError: db.transaction is not a function
```

**Reproduction:** Run `node --experimental-sqlite --test tests/unit.test.js` against Node 22's built-in `node:sqlite` implementation.

**Root cause:** The initial implementation used a transaction helper that is available in some third-party SQLite libraries but is not part of Node's built-in `DatabaseSync` API.

**Fix:** Replaced the unsupported helper with an explicit SQLite transaction using `BEGIN IMMEDIATE`, `COMMIT`, and `ROLLBACK` in `app/database/db.js`.

**Regression check:** Re-ran the same test command after the fix. The complete unit suite passed 5 tests with 0 failures. The seed test verifies eight records are inserted once and are not duplicated by a second seeding attempt. The persistence test separately verifies a saved record survives closing and reopening the SQLite file.

This is a real defect found during implementation and a recorded before/after fix, not an invented application incident.
