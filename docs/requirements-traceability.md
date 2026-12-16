# FindIt Requirements Traceability

This matrix maps the approved proposal, Project Rules and Milestones, and the submission instructions to implementation locations and reproducible checks. `IMPLEMENTED` describes source coverage; it is not a claim that all integration testing has been executed in the build environment. See `evidence/` for the actual execution status.

| ID | Requirement | Implementation | Verification |
|---|---|---|---|
| R01 | Responsive HTML/CSS interface | `app/public/*.html`, `css/styles.css` | UI checks at desktop/tablet/mobile widths |
| R02 | Vanilla JavaScript event handling and state-driven rendering | `app/public/js/*.js` | Browser interactions; J1/J2/J3 walkthrough |
| R03 | Browse reports | `GET /api/items` | API integration test |
| R04 | Search by item name | `GET /api/items?search=` | API integration test |
| R05 | Filter by type/category/status | `GET /api/items?type=&category=&status=` | API integration test |
| R06 | Read report details | `GET /api/items/:id` | API integration test |
| R07 | Create a Lost or Found report | `POST /api/items` | API integration test |
| R08 | Server-side required-field and type validation | `app/utils/validation.js` | Unit and API negative tests |
| R09 | Category and status allowlists | `app/utils/validation.js`, SQLite CHECK constraints | Unit and API negative tests |
| R10 | New reports default to Open | SQL INSERT omits status and schema default is Open | API + database test |
| R11 | Persistent storage | SQLite file at `app/data/findit.sqlite` | Close/reopen persistence test |
| R12 | Administrator authentication | `POST /api/admin/login`, salted scrypt hashes | API integration test |
| R13 | Server-side authorization | `app/middleware/auth.js` | Unauthenticated 401 and student-role 403 tests |
| R14 | Administrator can view full reports | `GET /api/admin/items` | Authorized API integration test |
| R15 | Administrator can update status | `PUT /api/items/:id` | API integration test + SQLite assertion |
| R16 | Administrator can delete reports | `DELETE /api/items/:id` | API integration test + database assertion |
| R17 | Public contact privacy | Public SELECT statements exclude contact info | API response-field assertions |
| R18 | Parameterized SQL | Prepared statements in `app/database/db.js` and routes | Code inspection + API tests |
| R19 | Controlled HTTP errors | Route status codes and central error middleware | API integration test |
| R20 | README with tested setup/run steps | `README.md` | Fresh local setup walkthrough |
| R21 | Testing evidence organized | `evidence/` and `docs/evidence-index.md` | Evidence index review |
| R22 | Insufficient-evidence diagnosis | `evidence/08-diagnosis/diagnosis-case.md` | Review of evidence requirements |

## Journey acceptance criteria

### J1 — Browse or discover

A student can load the Browse Items page, search item names, filter by report type/category/status, open a report detail, and see an empty-result state. The browser calls Express endpoints; SQLite supplies persistent records.

### J2 — Create or submit

A student can submit all required item fields. The server validates the request before the INSERT. An accepted report receives a generated ID, `Open` status, and database timestamps. Invalid input must not change the table.

### J3 — Review or update

An administrator signs in, reads the full report list, changes a report to one of the allowed statuses, and deletes an inappropriate/duplicate record. These routes are protected in the backend. Unauthenticated requests return 401; authenticated non-admin roles return 403.

## Scope constraints

No registration requirement for students and no image uploads were added. Excluded proposal features such as chat, email/push notification, maps, live tracking, AI recognition, payments, mobile apps, and external integrations are not implemented.
