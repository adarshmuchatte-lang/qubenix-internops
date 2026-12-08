# InternOps — Qubenix AI Full-Stack Assessment

A polished, responsive intern management workspace built for the Qubenix AI Private Limited Full-Stack Developer Technical Assessment. InternOps brings intern profiles, task assignment, work submissions, review feedback and team-level reporting into one full-stack application.

> **Assessment scope:** This repository implements all five requested tasks: admin authentication, intern management, task management, task submission/review, and a metrics dashboard. It uses React, Tailwind CSS, Node.js, Express, MongoDB/Mongoose and REST APIs.

## Product highlights

- **Role-aware access:** Admins manage the workspace; interns see only their own assigned tasks and can submit work for review.
- **Intern directory:** Add, search, filter, edit, deactivate and delete intern profiles; each created intern receives a separate login account. Initial credentials are shown once on creation.
- **Task lifecycle:** Assign an owner, priority and due date; update Pending, In Progress and Completed states; spot overdue tasks.
- **Submission workflow:** Interns submit a written summary and/or a GitHub/document URL. Admins can approve work or request revisions with feedback; previous attempts and review notes remain available to both roles.
- **Operational dashboard:** Counts for total/active interns and assigned/completed/pending/in-progress tasks, overdue work, weekly task activity, department mix and submissions awaiting review.
- **Polished UX:** Responsive layout, search and filters, empty states, loading/error feedback, accessible labels, keyboard Escape to close dialogs, and mobile navigation.
- **API safeguards:** Password hashing with bcrypt, signed JWT authentication, role-based middleware, request validation, rate-limited sign-in, Helmet security headers, CORS configuration and consistent error responses.
- **Demo dataset:** Seed script creates sample people and tasks so the app looks alive during review.

## Architecture

```text
frontend/ (React + Vite + Tailwind CSS)
        │ REST / JSON + bearer token
        ▼
backend/ (Express API + validation + auth middleware)
        │ Mongoose
        ▼
MongoDB (users, interns, tasks, embedded submission/review data)
```

### Main data models

- `User`: name, unique email, bcrypt password hash, role (`admin` / `intern`) and optional intern reference.
- `Intern`: name, unique email, phone, department, joining date, status and linked login account.
- `Task`: title, description, assigned intern, creator, priority, task status, deadline, completion timestamp and submission/review details.

### REST API

| Method | Endpoint | Access | Purpose |
|---|---|---|---|
| `GET` | `/api/health` | Public | Health check |
| `POST` | `/api/auth/login` | Public, rate-limited | Sign in |
| `GET` | `/api/auth/me` | Authenticated | Current session profile |
| `GET` | `/api/dashboard` | Admin | Overview metrics and recent activity |
| `GET` | `/api/interns` | Admin | Search/filter intern records |
| `POST` | `/api/interns` | Admin | Create intern and linked login |
| `GET` | `/api/interns/:id` | Admin | Intern detail and assigned tasks |
| `PATCH` | `/api/interns/:id` | Admin | Edit profile / optional password reset |
| `DELETE` | `/api/interns/:id` | Admin | Delete intern, login and assigned tasks |
| `GET` | `/api/tasks` | Admin or intern | Admin sees all; intern sees own tasks only |
| `POST` | `/api/tasks` | Admin | Create and assign task |
| `PATCH` | `/api/tasks/:id` | Admin | Update task details/status |
| `DELETE` | `/api/tasks/:id` | Admin | Delete task |
| `POST` | `/api/tasks/:id/submission` | Assigned intern | Submit work summary/link while preserving prior attempts |
| `PATCH` | `/api/tasks/:id/review` | Admin | Approve or request revision with feedback |

## Run locally

### Prerequisites

- Node.js 22.12 or later
- npm
- MongoDB running locally or a MongoDB Atlas connection string

### 1. Configure and start the backend

```bash
cd backend
npm install
cp .env.example .env
```

Edit `backend/.env`. At minimum, set `MONGODB_URI` and replace `JWT_SECRET` with a long random string. The sample values below are for local assessment/demo use only; do not reuse them for a public production deployment.

```env
PORT=5000
NODE_ENV=development
MONGODB_URI=mongodb://127.0.0.1:27017/qubenix_intern_ops
JWT_SECRET=replace-with-a-long-random-secret-at-least-32-characters
JWT_EXPIRES_IN=1d
CLIENT_URL=http://localhost:5173
ADMIN_NAME=Qubenix Administrator
ADMIN_EMAIL=admin@qubenix.demo
ADMIN_PASSWORD=ChangeMe_Admin_2026!
DEMO_INTERN_PASSWORD=ChangeMe_Intern_2026!
```

Seed a review-ready demo workspace, then start the API:

```bash
npm run seed
npm run dev
```

The API runs at `http://localhost:5000`; verify it at `http://localhost:5000/api/health`.

### 2. Start the frontend

In a second terminal:

```bash
cd frontend
npm install
cp .env.example .env
npm run dev
```

Open the Vite URL printed in your terminal (normally `http://localhost:5173`). Set `VITE_API_URL` in `frontend/.env` if your API is hosted elsewhere.

### Demo accounts

In development, the seed command prints the credentials it used (it intentionally does not print passwords in production logs). With the default local `.env` values:

| Role | Email | Password |
|---|---|---|
| Admin | `admin@qubenix.demo` | `ChangeMe_Admin_2026!` |
| Intern | `aarav.mehta@qubenix.demo` | `ChangeMe_Intern_2026!` |

The sample seed currently adds six demo interns and twelve sample tasks. Re-running the seed script reuses matching demo records instead of blindly recreating the same records. **Change the demo passwords and JWT secret before exposing a deployment publicly.**

## Suggested review walkthrough

1. **Admin login:** Sign in as the demo admin; note the role-aware workspace and dashboard metrics.
2. **Intern CRUD:** Search or filter the directory, add a new intern, capture the one-time initial password, edit the profile, and deactivate or delete a test record.
3. **Task lifecycle:** Create a task, assign an active intern, set priority and deadline, and update its status.
4. **Intern experience:** Sign out and sign in as the intern assigned to the task. Open My Tasks and submit a summary plus a test GitHub/document URL.
5. **Review loop:** Sign back in as admin, open Submission inbox, inspect the submission, leave feedback and approve it or request a revision.
6. **Persistence and responsiveness:** Refresh the page, confirm records remain, and show the dashboard on desktop and mobile-width layouts.

## Deployment checklist

Deploy the API and frontend separately, then connect them through environment variables.

### Backend service

- Root directory: `backend`
- Install: `npm install`
- Start: `npm start`
- Environment: `MONGODB_URI`, `JWT_SECRET`, `JWT_EXPIRES_IN`, `CLIENT_URL`, `NODE_ENV=production`, and the admin/demo seed variables if running the seed step.
- Add the deployed frontend origin to `CLIENT_URL` exactly. Multiple allowed origins can be comma-separated.
- Use a managed MongoDB database, enable network access only where required, and never commit `.env`.
- The demo seed script refuses to run when `NODE_ENV=production` unless `ALLOW_DEMO_SEED_IN_PRODUCTION=true` is explicitly set. For an intentionally seeded public assessment demo only, provide a non-demo `ADMIN_EMAIL`, a custom admin password and a custom demo-intern password of at least 16 characters before enabling this override. Never reuse the `.env.example` credentials. For a normal production deployment, provision reviewer accounts through a controlled administrative process rather than seeding demo accounts.

### Frontend static site

- Root directory: `frontend`
- Build: `npm run build`
- Output directory: `dist`
- Environment: `VITE_API_URL=https://YOUR-API-HOST/api`
- Add a rewrite/fallback to `index.html` if the hosting provider requires it for a single-page app.

### Before sharing the live link

- Replace every sample password and generate a long random JWT secret.
- Run a fresh end-to-end test using the exact deployed URLs.
- Verify CORS, database connectivity, seed records and both account roles.
- Confirm the admin credentials are included in the reviewer instructions but are not exposed in screenshots or the public code beyond clearly labelled demo-only seed defaults.

## Recording the short demo video

Aim for a 2–3 minute screen recording. Keep the narration practical: show the action, the saved result, and the role boundary. Use the walkthrough above and finish by briefly showing the repository structure and deployed URL. Avoid recording any personal accounts, tokens or production secrets.

## Engineering decisions worth explaining

- **One login model, two roles:** avoids duplicating authentication logic while protecting admin-only routes with middleware.
- **Linked user and intern records:** intern profiles remain human-readable domain data while credentials and roles live in `User`.
- **Server-side authorization:** the intern task endpoint filters by the authenticated user's intern ID; hiding a UI control is not treated as security.
- **Review status is separate from task status:** a submission can be `Pending Review`, `Approved` or `Revision Requested`, while the task retains its own Pending / In Progress / Completed lifecycle. Earlier submissions are stored in a task-level history when the intern submits a new attempt, retaining the previous description, link, status and feedback.
- **Validation at the API boundary:** browser checks improve usability, but the API remains responsible for rejecting invalid data.

## Known scope boundaries

This is a focused 48-hour assessment build rather than a complete HRIS. It does not include email delivery, file uploads, payroll, OAuth/SSO, multi-tenant organizations or audit-log exports. Submission evidence is provided through a description and URL, matching the assessment brief. A submission can be screen-shared from the review modal for a meeting walkthrough.

---

**Qubenix AI Private Limited — Technical Assessment**  
*Automate. Integrate. Elevate.*
