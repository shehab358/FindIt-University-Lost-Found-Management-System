# SQLite Persistence Evidence

The executed unit test `SQLite report data survives closing and reopening the database file` creates an isolated SQLite database file, initializes the schema, inserts sample rows and a uniquely named test record, closes the database connection, reopens the same file, and queries the record again.

Assertions passed:

- The record exists after reopening the file.
- The item name is unchanged.
- The default status is `Open`.

The executed SQLite unit suite also verifies eight sample records are inserted only into an empty table, repeated seeding does not duplicate them (including after all reports are later deleted), all sample reports start as `Open`, and public query results omit the `contactInfo` field.

The separate HTTP integration test also contains an end-to-end create/update/close/reopen assertion, but it remains NOT EXECUTED in this container because Express dependencies could not be installed.
