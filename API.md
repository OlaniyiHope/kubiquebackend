# HTTP reference
Base path /api. Public GET /health and /config. Protected endpoints require a verified Better Auth session cookie. For writes send Origin equal to APP_URL, Content-Type application/json and JSON ({} for commands). Use the same cookie jar for login and further calls.

## Authentication under /auth
POST /sign-up/email with name, username, email, password and callbackURL "/?verified=1". Follow the email link. POST /sign-in/email with email and password. GET /get-session. POST /sign-out. Other Better Auth routes include POST /is-username-available, /request-password-reset (email, redirectTo set to APP_URL + "/?reset=1"), /reset-password (token, newPassword), /change-password, /sign-in/social, /revoke-other-sessions and GET /list-sessions.

## Workspace
GET /workspace returns the React draft object or {}. PUT /workspace replaces it, returning 204. The API accepts up to 10 MB subject to hosting limits.

## Accounting
GET /engagements lists your engagements. POST /engagements accepts

    {"name":"Main company","year":2025,"currency":"NGN"}

201 returns an engagement including id and revision 1. GET /engagements/:id returns the latest state. For all changes below supply X-Revision with the current integer. Each successful change returns the full updated state and increments the revision. Reload on 409. 428 means missing revision. 422 indicates invalid data. 404 also covers another user's records.

Amounts are non-negative integer minor units (NGN kobo). Do not send the UI's thousands-of-naira figures directly. Convert using exact decimal arithmetic. Use one line per code, with both debit and credit fields. Import parsed JSON rows after spreadsheet selection and exclusions.

PUT /engagements/:id/trial-balance

    {"accounts":[{"code":"101","name":"Bank","debit":125000,"credit":0,"category":"Assets"},{"code":"401","name":"Sales","debit":0,"credit":125000,"category":"Revenue"}]}

Replaces opening balances until a journal exists. Category is optional until reporting. GET /accounts under the engagement returns opening accounts. GET /trial-balance returns posted net balances.

PUT /engagements/:id/mappings

    {"mappings":[{"code":"101","category":"Assets"}]}

Categories: Assets, Liabilities, Equity, Revenue, Expenses.

POST /engagements/:id/journals

    {"date":"2025-12-31","description":"Additional sale","lines":[{"code":"101","debit":500,"credit":0},{"code":"401","debit":0,"credit":500}]}

GET /engagements/:id/journals lists entries. POST /engagements/:id/journals/:journalId/post or /void with {} for drafts. POST /engagements/:id/journals/:journalId/reverse with {} creates a compensating entry on the original date once. GET /engagements/:id/reports returns profitAndLoss and financialPosition. GET /engagements/:id/audit returns the event list. GET or POST /engagements/:id/notes with {"title":"Cash","text":"Bank reconciled"} for writes.

PUT /engagements/:id/lock with {"locked":true,"reason":"Reviewed"} after mapping and resolving drafts. Use false with a reason to reopen.

POST /engagements/consolidate is a read-only calculation without X-Revision. Submit {"ids":["first UUID","second UUID"],"eliminations":[]} using 2–20 different engagements with matching currency, year, names and categories for shared codes. Optional balanced elimination lines use the journal line format. Source revisions are returned. No source entries change.
