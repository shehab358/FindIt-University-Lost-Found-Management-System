# Validation Test Coverage

Executed unit tests cover:

- Valid Lost/Found values and rejection of unsupported report types.
- Supported category allowlist.
- Item-name, description, location, contact, and date constraints.
- Calendar validity including leap-year behavior.
- Browse filter validation and rejection of unsupported query values.
- Status allowlist (`Open`, `Claimed`, `Returned`).
- Salted password hashing, matching-password verification, wrong-password rejection, and minimum password length.
- Database seed and public-field selection.

The API integration suite adds real HTTP negative cases for invalid query parameters, missing/invalid creation fields, unsupported status, and malformed JSON. Its execution status is recorded separately in `02-http/http-integration-status.md`.
