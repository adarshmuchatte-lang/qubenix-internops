# 2–3 Minute Assessment Demo Script

Use this as a natural walkthrough, not a word-for-word performance. Keep the application and code in separate browser tabs so the demo stays smooth.

## 0:00–0:20 — Introduce the product

> “I built InternOps, a role-based intern management workspace for Qubenix AI. It brings intern profiles, task assignments, submissions, feedback and team metrics into a single workflow. The key design decision was to make both the administrator and intern experiences usable, while enforcing permissions in the API.”

Show the sign-in screen and enter the admin demo account from the README.

## 0:20–0:45 — Dashboard

Show total interns, active interns, task counts, activity chart, status distribution and the review queue.

> “The dashboard is backed by real MongoDB queries rather than hard-coded numbers. It includes overdue work and submissions awaiting review, so it highlights actions rather than just displaying totals.”

## 0:45–1:10 — Intern management

Search/filter the directory. Add a temporary intern using a test email, show that the profile and linked login are created together, and point out that the one-time password appears only after creation. Edit the record, then delete the temporary test record if time allows.

> “The intern record is separate from the login record. The password is hashed before it reaches the database, and admin-only changes are protected server-side.”

## 1:10–1:35 — Assign a task

Create a task with an active intern, a clear description, a priority and a due date. Update its status on the task board and show the overdue indicator on a sample task if present.

> “Task status and submission review status are separate. That lets a task be in progress while its work is waiting for review.”

## 1:35–2:15 — Intern submission

Sign out and sign in as the intern assigned to the task. Open My Tasks, submit a short description and a test link, then sign out.

> “An intern can only retrieve and submit their own tasks. The API verifies the authenticated account and checks the task assignment before accepting the submission.”

## 2:15–2:40 — Review loop

Sign in as admin again, open Submission inbox, inspect the submission, leave feedback and choose Approve or Request changes. Show that approval marks the task completed and a revision request sends feedback back to the intern workspace.

> “This closes the loop from assignment to delivery to review, rather than treating task submission as a static URL field.”

## 2:40–3:00 — Finish strong

Briefly show the repository layout and README setup steps.

> “I prioritised a complete end-to-end flow, role enforcement, clear feedback and a responsive interface. The code is organised into models, middleware and REST routes so that the features can be extended without putting the business logic into the UI.”

## Before recording

- Run the app locally and use demo accounts only.
- Create a small temporary intern/task first so you know exactly which clicks and fields to use.
- Check that both roles work and that the submission can be reviewed.
- Close unrelated tabs and notifications. Do not expose `.env`, JWTs, private links or personal accounts.
- Record at 1080p if possible; use browser zoom 90–100% so dashboard labels are easy to read.
