# DarasaHub development deployment

The web client is served by the same Express origin as its API. Do not connect the public preview Worker to production data.

## Isolated development startup

1. Provision an isolated PostgreSQL development database.
2. Review and apply migrations 003–011 in order with a migration ledger and backup. Do not blindly rerun SQL files.
3. Configure DATABASE_URL, DARASAHUB_JWT_SECRET (random >=32 bytes), DARASAHUB_DUMMY_PIN_HASH (bcrypt hash), PUBLIC_ORIGIN (exact origin without trailing slash), NODE_ENV=production on HTTPS.
4. Run npm install, npm run darasahub:test, then npm run darasahub:start.
5. Bootstrap school and administrator using a separately audited secure process. No default password is supplied.
6. Verify health, login, logout, cross-school denial and publication race before real data.

## Known gaps

No production deployment is represented by this branch. The UI covers only a subset of endpoints. Parent linking, report PDF, fees, timetable, promotions, first-use PIN change and distributed throttling remain incomplete. Staff login uses email; students use admission number and PIN. Browser cookies are HttpOnly, SameSite Strict, Secure in production; unsafe requests require the configured exact Origin. Logout revokes active sessions for that user.
