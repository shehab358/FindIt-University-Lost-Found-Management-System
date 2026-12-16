# Security Controls and Evidence Status

| Control | Implementation | Verification status |
|---|---|---|
| Password storage | Per-password salt and Node `scrypt`; plaintext is not stored | Hashing/verification unit tests EXECUTED |
| Administrator authorization | Server middleware checks session presence and role; `/admin.html` is server-gated and redirects anonymous/non-admin users | HTTP 401/403 and dashboard-gate cases included in `tests/api.test.js`; NOT EXECUTED here |
| Session cookie | HTTP-only, SameSite=Lax, four-hour max age; Secure in production | Source inspection only; HTTP check NOT EXECUTED |
| Session secret | Required from local `.env`, minimum 32 characters | Configuration validation in source; startup NOT EXECUTED here |
| SQL injection resistance | Prepared statements and bound parameters for user-controlled values | Source inspection; HTTP tests NOT EXECUTED |
| Public contact privacy | Public SELECT statements exclude contact values; admin endpoint is protected | Public field omission unit test EXECUTED; route authorization NOT EXECUTED |
| Input validation | Server validates required values, lengths, allowlists, and strict dates | Unit validator tests EXECUTED; HTTP validation NOT EXECUTED |
| Login guessing | Per-IP short lockout after repeated failed attempts | Implemented; automated HTTP verification NOT EXECUTED |
| Browser security headers | CSP, X-Frame-Options, nosniff, Referrer-Policy, Permissions-Policy | Source inspection only |

The project is a local educational implementation, not a production security certification. It uses Express's default in-memory session store; that store is not suitable for a horizontally scaled production deployment.
