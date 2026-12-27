# Curriculum readiness rollout

Migration 008 adds explicit subject registration. New readiness calculation reports UNREGISTERED, EXEMPT, MISSING, DRAFT and PUBLISHED separately. All class/student/subject joins include school scope and enrollment year.

Before enabling this on production: apply migrations 003–008 in an isolated database first, seed a class and register every subject for every enrolled student, verify electives and exemptions, then run API integration tests. Existing data is not automatically backfilled. The preview remains read-only and publication remains a separate legacy route without a transactional readiness gate.

Example validation: two students, two subjects, one exemption, one draft, one published and one missing should yield expected=3, exempt=1, missing=1, ready=false. An unregistered pair blocks readiness. A zero roster or zero curriculum also blocks readiness.
