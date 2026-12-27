# Results readiness API

GET /api/results/readiness?classId=1&year=2027&term=Term%201

Authorization: Bearer <staff-token>

Allowed roles: SCHOOL_ADMIN, HEADTEACHER.
Response includes students, subjects, expected, missing, ready and entries.
Entry statuses: MISSING, DRAFT, PUBLISHED.
No writes or publication are performed by this endpoint.
Responses must not be cached.

The expectation set is currently distinct teacher assignment subjects crossed with the class enrollment roster. It is provisional: it does not account for elective subjects, formal subject registration, exemptions, or students joining mid-term. An empty roster or no assigned subjects returns ready=false.

Important: POST /api/results/publish is a separate legacy operation and does NOT yet enforce readiness. Do not use this preview as a production publication gate. Before production, introduce curriculum/subject registration, publication transaction checks and concurrent-write tests. The readiness response is a snapshot and may change immediately.

Example:
{
  "students": 40,
  "subjects": 8,
  "expected": 320,
  "missing": 3,
  "ready": false
}
