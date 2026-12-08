# Technical Discussion Notes

These are short, honest explanations to help prepare for a walkthrough. Be ready to open and explain the corresponding code rather than memorising the wording.

## Authentication and authorization

- Passwords are stored as bcrypt hashes, not plain text.
- Login issues a signed JWT. Protected API requests send it as a bearer token.
- `protect` verifies the token and reloads the user record; it does not trust a role string sent by the browser.
- `requireRole('admin')` protects admin-only endpoints. Intern task reads filter by the intern ID linked to the authenticated user.
- Inactive intern accounts are blocked at login and in the protected-request middleware.
- Login attempts are rate-limited; the API uses Helmet, CORS allow-listing and JSON size limits.

**Trade-off to know:** this assessment client stores the JWT in local storage for a simple standalone front end. A production system with a wider threat model could prefer an HttpOnly, Secure, SameSite cookie strategy with CSRF protections, short-lived access tokens and refresh-session rotation.

## Data model choices

- `User` is for identity, credentials and role.
- `Intern` is the human-resources profile (department, phone, joining date and status).
- `Task` references its intern and creator; submission and review details are embedded in the task because they are a small, task-owned lifecycle record.
- MongoDB indexes support unique email and common status/deadline/task queries.

## Why task status and submission status differ

Task status tracks delivery: `Pending`, `In Progress`, `Completed`.

Submission status tracks review: `Not Submitted`, `Pending Review`, `Approved`, `Revision Requested`.

This is intentional. For example, an intern can submit work while the task is still in progress; approval then marks it complete, while a revision request leaves it in progress.

## Validation

The browser performs basic checks to guide the user, but the Express API validates request bodies with Zod and verifies that linked interns/tasks exist. The API is the authority; UI state is not treated as access control.

## Error handling

- The async route wrapper forwards promise failures into Express error middleware.
- The API returns a consistent `{ success, message, ... }` shape for errors.
- Duplicate key, schema validation and invalid ObjectId errors receive client-readable status codes.

## Limitations worth acknowledging

- Submissions are text and URL based, not binary file uploads, matching the assignment prompt.
- Email notifications, OAuth/SSO, audit exports and multi-tenant company isolation are outside the 48-hour scope.
- The sample seed credentials are for demo use and should be changed before a public deployment.
- Before describing the project as production-ready, complete dependency installation, run end-to-end checks against a real MongoDB instance, configure deployment secrets, and verify the live CORS/deployment setup.
