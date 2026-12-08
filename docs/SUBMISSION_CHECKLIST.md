# Qubenix Assessment Submission Checklist

## Functional verification

- [ ] Admin can sign in; invalid credentials are rejected.
- [ ] Unauthenticated API requests to protected endpoints are rejected.
- [ ] Intern role cannot access admin-only endpoints.
- [ ] Inactive intern cannot sign in or continue using an old session.
- [ ] Create, edit, search/filter and delete intern records.
- [ ] Newly created intern has a separate working login.
- [ ] Assign tasks only to active interns; set priority, status and due date.
- [ ] Update task status and verify dashboard counts update.
- [ ] Intern sees only their own assignments.
- [ ] Intern can submit a description and/or a valid URL.
- [ ] Admin can open the submission, approve it, or request a revision with feedback.
- [ ] Approval marks the task Completed; revision request leaves it In Progress.
- [ ] Resubmission preserves the previous attempt, link, review status and reviewer feedback.
- [ ] Interns and administrators can inspect submission history.
- [ ] Data remains after browser refresh.
- [ ] Empty/loading/error states, mobile navigation, search and table overflow behave properly.

## Submission assets

- [ ] Push the complete project to a new GitHub repository.
- [ ] Ensure `.env` and any live secrets are not committed.
- [ ] Do not seed demo accounts into production by default; if an intentionally public assessment demo needs them, use the documented opt-in and custom passwords.
- [ ] Deploy the API and frontend; configure `MONGODB_URI`, a strong `JWT_SECRET`, `CLIENT_URL` and `VITE_API_URL`.
- [ ] Run the seed command against the deployment database and verify both roles.
- [ ] Add the live URL and reviewer demo credentials to the submission email.
- [ ] Include the README and a 2–3 minute walkthrough video.
- [ ] Confirm the final email is sent before the 48-hour cutoff stated in the original email.

## Final polish

- [ ] Remove temporary test intern/task records from the deployed database.
- [ ] Replace default demo passwords and the example JWT secret.
- [ ] Verify the app on a fresh browser session.
- [ ] Record the demo with no personal notifications or private credentials visible.
- [ ] Keep a copy of the repository URL, live URLs and video link for the application email.
