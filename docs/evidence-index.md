# FindIt Testing Evidence Index

This index distinguishes executed evidence from tests that are included but could not be executed in the current build environment. A test is not marked PASS merely because a test script exists.

| Folder | Evidence | What it supports | Execution status |
|---|---|---|---|
| `01-ui/` | `ui-checks.md` | Page structure, primary navigation, responsive CSS rules, and current screenshot limitation | Static checks only; real browser screenshot NOT EXECUTED |
| `02-http/` | `http-integration-status.md`, `api-test-attempt-output.txt`, and `dependency-install-attempt.txt` | HTTP integration test coverage and dependency blocker | NOT EXECUTED in this environment |
| `03-validation/` | `unit-test-results.txt` | Required fields, allowed values, strict dates, browse filters, status validation, password hash checks | EXECUTED — 5 tests passed as a suite |
| `04-database-persistence/` | `persistence-test.md` and `db-init-output.txt` | SQLite schema, sample data, public contact-field omission, close/reopen persistence | EXECUTED in unit suite |
| `05-accessibility-compatibility/` | `static-accessibility-checks.txt` and `manual-checklist.md` | Labeled controls, landmarks, image alt attributes, responsive breakpoints, keyboard checks still required | Static checks executed; visual/assistive-technology checks NOT EXECUTED |
| `06-security/` | `security-status.md` | Implemented password/session/authorization/privacy controls and verification status | Password hashing unit-tested; HTTP authorization NOT EXECUTED here |
| `07-regression/` | `defect-record.md` | Actual database seeding defect, fix, and regression result | EXECUTED — failure reproduced, fixed, and re-tested |
| `08-diagnosis/` | `diagnosis-case.md` | Insufficient-evidence diagnosis case required by the project rules | Documented; simulation NOT EXECUTED |

## Reproducing the tests locally

From the FindIt project root, after `npm install` and environment setup:

```bash
npm run test:unit
npm run test:api
npm test
```

The API integration test creates a temporary SQLite file and performs real HTTP requests against an ephemeral Express server. It does not touch the normal demonstration database. The full evidence package should be updated with the exact local command output and UI screenshots after those checks have been run on a machine where the Node dependencies and browser are available.
