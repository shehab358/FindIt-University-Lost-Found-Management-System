# FindIt — University Lost & Found Management System

**Course:** CSE5531 / CSE362c — Web Design Concepts  
**Instructor:** Dr. Ahmed Ayoub  
**University:** October University for Modern Sciences and Arts (MSA University)  
**Semester:** Fall 2026

FindIt is a small university service that lets students browse and search lost/found reports, submit a report without creating a student account, and view the public details of a report. An authenticated administrator reviews submissions, updates report statuses, and removes inappropriate or duplicate entries.

## Team

| Student | Student ID | University email |
|---|---:|---|
| Lana Ezzat | 230543 | lana.ezzat@msa.edu.eg |
| Shehabeldeen Yousef | 235725 | shehabeldeen.yousef@msa.edu.eg |

## Main functionality

- Browse existing Lost and Found reports.
- Search by item name and filter by report type, category, and status.
- Open a report detail page.
- Submit a Lost or Found report through a labeled form.
- Validate all submitted data on the server before saving it.
- Store reports in SQLite so they survive a normal server restart.
- Sign in to the administrator area; the dashboard page itself also checks the server-side session before it is served.
- Review report contact details, update status, and delete a report.
- Keep complete contact information out of public API responses and public pages.

The only report types are `Lost` and `Found`. The categories are `Electronics`, `Personal Items`, `Documents`, `Books`, `Clothing`, `Accessories`, and `Other`. The permitted statuses are `Open`, `Claimed`, and `Returned`. New reports always start as `Open`.

## Technology stack

- HTML5, CSS3, and vanilla JavaScript
- Node.js (22.5 or later) and Express.js
- SQLite through Node.js built-in `node:sqlite`
- `express-session` for administrator sessions
- Node.js `crypto.scrypt` for salted password hashing
- Node.js built-in test runner for automated tests

Node's SQLite API is marked experimental in Node 22, so Node may print an experimental warning. The project starts it with `--experimental-sqlite`.

## Requirements

- Node.js **22.5+** (Node 22 LTS recommended)
- npm (included with Node.js)
- A modern browser (Chrome, Edge, Firefox, or Safari)

No separate database server, Docker, cloud account, map service, or file-upload service is needed.

## Installation and first-time setup

1. Extract the FindIt project folder.
2. Open a terminal in the project root (the folder containing `package.json`).
3. Install the two server dependencies:

   ```bash
   npm install
   ```

4. Create a local environment file:

   **Windows PowerShell:**
   ```powershell
   Copy-Item .env.example .env
   ```

   **macOS / Linux:**
   ```bash
   cp .env.example .env
   ```

5. Open `.env` and replace the example values. Set a private administrator username and a password of at least 12 characters. Replace the session secret with a long random value. You can generate a session secret with:

   ```bash
   node -e "console.log(require('node:crypto').randomBytes(48).toString('hex'))"
   ```

   Example configuration (use your own values, not these example credentials):

   ```dotenv
   PORT=3000
   NODE_ENV=development
   SESSION_SECRET=paste-a-long-random-value-here
   ADMIN_USERNAME=your-admin-username
   ADMIN_PASSWORD=your-private-password-of-at-least-12-characters
   ```

   Do not commit or share `.env`. It is excluded by `.gitignore`.

6. Initialize the SQLite schema and sample reports:

   ```bash
   npm run db:init
   ```

   The database is created at `app/data/findit.sqlite`. Eight generic demonstration reports are inserted only when the items table is empty. Their contact addresses use the reserved `.test` domain and are not real student information.

7. Start FindIt:

   ```bash
   npm start
   ```

8. Open [http://localhost:3000](http://localhost:3000). Use the `PORT` value from `.env` if you selected a different port.

On the first successful server start, FindIt creates the administrator account using `ADMIN_USERNAME` and `ADMIN_PASSWORD`, storing only a salted password hash. If that username already exists, the existing stored password remains in effect. To deliberately recreate the database and provision a new initial administrator, stop the server and remove `app/data/findit.sqlite` (and its `-shm` / `-wal` sidecar files) before starting again. This also deletes all submitted reports.

## Running the automated tests

Run the complete test suite after installing dependencies:

```bash
npm test
```

Run the dependency-free validation/database tests separately:

```bash
npm run test:unit
```

Run the real HTTP integration suite separately:

```bash
npm run test:api
```

The HTTP suite starts the Express application on an ephemeral local port and exercises actual requests, session cookies, status codes, database writes, authorization, and persistence. Tests use an isolated temporary SQLite database; they do not modify the normal `app/data/findit.sqlite` file.

## Demonstration guide: J1, J2, and J3

### J1 — Browse or discover

1. Open **Browse items**.
2. Search for an item name such as `headphones`.
3. Apply Lost/Found, category, and status filters.
4. Open a report and inspect its detail page.
5. Optionally inspect the corresponding `GET /api/items` request in the browser Network panel.

### J2 — Create or submit

1. Open **Report an item**.
2. Submit a Lost or Found report using the required fields.
3. Confirm the success message and report link.
4. Open the report or Browse Items and confirm it appears with `Open` status.
5. Inspect the matching SQLite row in `app/data/findit.sqlite` or use the database query examples in `docs/api-reference.md`.

### J3 — Review or update

1. Open **Admin** and sign in with the local credentials configured in `.env`.
2. Review submitted reports and contact information.
3. Change a report status to `Claimed` or `Returned`, then select **Save status**.
4. Confirm that the status changed in the administrator view and public Browse Items page.
5. Use **Delete** to remove an inappropriate or duplicate report after the confirmation prompt.
6. Sign out.

## API overview

| Method | Endpoint | Access | Purpose |
|---|---|---|---|
| GET | `/api/health` | Public | Health check |
| GET | `/api/items` | Public | Browse/search/filter reports |
| GET | `/api/items/:id` | Public | Read one public report (contact hidden) |
| POST | `/api/items` | Public | Create a Lost/Found report |
| POST | `/api/admin/login` | Public | Create administrator session |
| POST | `/api/admin/logout` | Administrator | End administrator session |
| GET | `/api/admin/me` | Session-aware | Check current session |
| GET | `/api/admin/items` | Administrator | List reports with contact information |
| PUT | `/api/items/:id` | Administrator | Update report status |
| DELETE | `/api/items/:id` | Administrator | Delete report |

Detailed request fields, query parameters, and response examples are in [`docs/api-reference.md`](docs/api-reference.md).

## Project structure

```text
FindIt/
├── app/
│   ├── database/       # SQLite schema, seed data, and queries
│   ├── middleware/     # Server-side role authorization
│   ├── routes/         # Express API routes
│   ├── utils/          # Password hashing and input validation
│   ├── public/
│   │   ├── assets/     # Local SVG brand asset
│   │   ├── css/        # Responsive styles
│   │   ├── js/         # Vanilla JavaScript page modules
│   │   ├── index.html
│   │   ├── browse.html
│   │   ├── report.html
│   │   ├── item.html
│   │   ├── admin-login.html
│   │   └── admin.html
│   ├── app.js          # Express application factory
│   ├── config.js       # Local environment configuration
│   └── server.js       # Application startup
├── docs/               # API and requirement documentation
├── evidence/           # Test outputs, evidence index, and check records
├── scripts/            # Database initialization script
├── tests/              # Unit and HTTP integration tests
├── .env.example
├── .gitignore
├── package.json
└── README.md
```

## Data and privacy notes

- Submitted data is stored in SQLite; arrays in browser memory are not used as the database.
- SQL statements use bound parameters.
- Public list and detail responses omit `contactInfo`; the admin report endpoint includes it only after server-side authorization.
- The public form does not upload files or images.
- Demonstration records are examples, not real people or actual campus reports.
- No student registration or student login is implemented. Students can browse and submit without an account. The API's role middleware still distinguishes an authenticated `student` role from an administrator; the integration test verifies a student-role session receives HTTP 403 for protected actions.

## Security implementation and limitations

- Passwords are stored as salted `scrypt` hashes, not plaintext.
- Administrator access is checked in Express middleware; hiding dashboard buttons is not the security boundary.
- Session cookies are HTTP-only and SameSite=Lax; the `Secure` flag is enabled when `NODE_ENV=production`.
- Login failures are rate-limited per IP for a short lockout window.
- JSON request bodies have a size limit and server-side validation.
- Security headers include a restrictive Content Security Policy, frame protection, and MIME sniffing protection.
- The default Express in-memory session store is appropriate only for this local university demonstration. It is not a production multi-instance session store.
- This is a course project, not a security-audited production service. Use HTTPS and a persistent session store before any real deployment.

## Known scope limitations

No chat, messaging, notifications, maps, live tracking, image recognition, image upload, payments, mobile app, external integrations, or public student accounts are included. Public users can see report details but not full contact information.

## Local-only repository note

This folder is the complete local source package. No remote repository is configured or used by this build process. The students will create/update the GitHub repository and perform any external submission themselves. Do not upload `.env`, real personal contact details, or a local SQLite database containing real reports.
