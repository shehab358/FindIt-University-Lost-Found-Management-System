# HTTP Integration Test Status

## Included test suite

`tests/api.test.js` is a Node built-in test-runner suite designed to start the Express application on an ephemeral local port and perform actual HTTP requests. It covers:

- Health endpoint and public browse results.
- Name search and type filters.
- Invalid query rejection.
- Valid report creation and automatic `Open` status.
- Invalid report rejection without a database row being added.
- Public contact-field omission and administrator contact-field access.
- Unauthenticated protected requests returning HTTP 401.
- Administrator login and session-cookie use.
- Invalid status rejection.
- Administrator status update and database persistence.
- Authenticated student-role update attempt returning HTTP 403.
- Administrator deletion and subsequent HTTP 404.
- Malformed JSON rejection.
- Database close/reopen persistence.

## Execution status

**NOT EXECUTED in this build environment.** The project source imports the approved `express` and `express-session` dependencies, but they were not installed in the container. An attempt to query npm registry metadata failed with DNS error `EAI_AGAIN` for `registry.npmjs.org`; consequently the HTTP test runner cannot load Express here. The exact test-runner output is retained in `api-test-attempt-output.txt`, and the dependency-resolution error is recorded in `dependency-install-attempt.txt`.

This is an environment limitation, not a passing test. After installing dependencies on the local computer, run:

```bash
npm run test:api
```

The test file uses an isolated temporary database and prints the real TAP test result. Record that output as the HTTP evidence after execution.
