# FindIt Build and Verification Status

**Build date:** 16 December 2026  
**Project basis:** supplied FindIt proposal, Project Rules and Milestones, project report template identity, and submission email.  
**Starting assumption:** no application source, database, repository checkout, or working code was supplied; this project was created from a clean folder.

## Delivered in this package

- Complete source structure for the six FindIt pages.
- Express REST API source and role-based administrator access.
- SQLite schema, one-time sample-data initialization, and persistence.
- Server-side field/query/status validation.
- Local administrator setup through `.env`.
- Beginner-friendly setup and running instructions in `README.md`.
- Requirements traceability, API reference, and evidence index.
- Unit tests and HTTP integration test source.
- Postman collection for manual local API checks.
- Organized evidence folders, including actual unit test output, DB initialization output, and a real defect/fix record.

## Executed successfully in the build environment

- `npm run test:unit`: **5 tests passed, 0 failed**.
- `node --check` over all JavaScript source/test files: passed.
- `npm run db:init`: created the schema and inserted 8 sample records; direct SQLite inspection confirmed all 8 started as `Open`.
- `package.json` and Postman collection JSON parsing: passed.
- Static HTML/accessibility-source checks: all six pages passed the structural checks; the required responsive breakpoints and reduced-motion rule are present.
- Regression: a real SQLite seed defect was reproduced, fixed, and the suite re-run successfully.

## Not executed in this environment

- Express application runtime and HTTP integration tests: the Express dependencies were not installed. npm registry access failed with DNS `EAI_AGAIN`; the API-test attempt output is retained in `evidence/02-http/`.
- Full browser interaction, screenshots, desktop/tablet/mobile visual inspection: local navigation was blocked by the container browser policy. No screenshots or browser test results have been fabricated.
- Manual assistive-technology and cross-browser checks.

These items are explicitly marked NOT EXECUTED in the evidence index. After `npm install` on a machine with registry access, run `npm run test:api` and `npm test`, then complete the browser checklist.

## External submission

No GitHub repository was cloned, created, accessed, pushed, or uploaded by this build. The local source package is ready for the students to upload to their own repository. The `.env` file and local SQLite database are excluded from the package by `.gitignore`.
