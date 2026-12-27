# DarasaHub release gate

Branch: darasahub-system. This branch is not a production release.

## Results publication
The approval endpoint checks readiness in a database transaction. It temporarily takes SHARE table locks on results, enrollments, curriculum subjects and registrations, blocking concurrent writes to those tables while the check and publication run. This is a conservative correctness-first choice; it can block writes across schools and must be load-tested or replaced by scoped coordination before scale.

Required: at least one enrolled student, at least one curriculum subject, at least one active expected result, no missing compulsory registration, no missing active score, and no results outside active registrations. Unselected optional subjects and recorded exemptions are not expected. Published rows cannot be edited by the existing teacher endpoint.

## Before live school use
- Apply migrations only to an isolated development database; record versions and back up before production.
- Verify rollback and cross-school access with integration tests.
- Verify publication races with real PostgreSQL concurrent sessions.
- Replace or load-test global table locking; configure timeouts and monitoring.
- Add distributed login rate limiting, initial PIN change, secure account recovery and audit retention.
- Provision school administrators securely; do not hard-code credentials.
- Implement and test parent linking, report cards, marks policy, promotion, timetable and messaging.
- Deploy authenticated frontend and backend; verify TLS, origin policy, secrets, logging and restore.
- Pilot with synthetic records and approved school operators before any real student data.
