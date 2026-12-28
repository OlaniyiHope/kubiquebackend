# Kubique API

Backend only. Node 24.x, Express 5, Better Auth, MongoDB native driver and Zod. No React build. Use Node 24 (the previous Mac Node 20 version cannot load the local SQLite adapter).

    nvm install 24
    nvm use 24
    npm ci
    cp .env.example .env
    npm run dev

GET http://localhost:3000/api/health returns JSON. npm start runs without watch. npm test uses a temporary in-memory SQLite database, registers two test identities and verifies isolation and accounting operations. Never commit .env, cookies, reset links or database files.

## Connect the existing React app

The React code uses relative /api paths and cookie sessions. Keep one public origin. In development set backend APP_URL=http://localhost:5173 and PORT=3000 if Vite runs on 5173. In the frontend Vite config set server.proxy to { "/api": "http://localhost:3000" }. Run Vite directly in the React project (npx vite --port 5173 --strictPort). Open the frontend on localhost, including the port. Do not start the old combined Express server. Use the same hostname everywhere.

Production example with two Vercel projects

1. Deploy this backend folder with Node 24, preset Other, no build command, no static output override. api/index.js exports the app. The included vercel.json routes API requests. Configure the environment below and redeploy.
2. In the frontend project use Vite, npm run build and dist. Remove the old backend function entry point there and replace its API rewrite with the following rule in frontend vercel.json, substituting the actual backend host. Preserve any unrelated rules. Put the API rule before any SPA fallback.

        {"rewrites":[{"source":"/api/:path*","destination":"https://YOUR-BACKEND.vercel.app/api/:path*"}]}

3. Set backend APP_URL to https://kubiqueng.vercel.app (the public frontend origin, no trailing slash). Do not use the backend origin for this setting. All browser requests including email callbacks must flow through that public origin. Check /api/health and /api/config through the frontend domain. /api/auth/get-session should return null when signed out and /api/workspace should return 401. Check function logs if you get 500. For a traditional Node host use npm start behind the equivalent reverse proxy.
4. Production and Vercel require MONGODB_URI with a database name, BETTER_AUTH_SECRET (generate with openssl rand -hex 32), HTTPS APP_URL, SMTP_URL and MAIL_FROM. Use a MongoDB replica set such as Atlas, restrict database access to the backend, and configure a verified SMTP sender. For Google, configure GOOGLE_CLIENT_ID and GOOGLE_CLIENT_SECRET and register https://kubiqueng.vercel.app/api/auth/callback/google. Vercel request and response limits may be lower than the Express limits. Keep datasets small.

Local only: when MONGODB_URI is unset SQLite uses kubique.sqlite. Without SMTP the private development terminal prints verification and reset links. Set a stable secret or restarting invalidates tokens. If reusing the existing database and authentication origin, keep the existing secret. The previous workspace records use the same storage format. No automatic SQLite to MongoDB migration.

## Layout
- src/config — environment, database and Better Auth configuration
- src/models — workspace and engagement persistence, ledger validation schemas
- src/controllers — request handling, revisions and audit metadata
- src/services — email delivery and accounting operations
- src/routes — API endpoints, including Better Auth's native handler
- src/middleware — verified sessions, origin and error handling
- src/app.js — HTTP composition, server.js — local listener, api/index.js — function entry

Better Auth owns users, accounts, verification and sessions. Accounting data uses one owner-scoped engagement document per year and entity. The revision conditional write commits journal changes and audit metadata together. See API.md.

## Scope
The original frontend reads and writes the private workspace snapshot. Its screens need explicit integration to use the new engagement APIs. Never treat the snapshot as a ledger. It is last-write-wins, separate from server-managed balances. The APIs support a single owner, calendar-year reporting, basic position and income summaries, and same-currency consolidation by matching codes with caller-supplied eliminations. No automatic intercompany matching, FX, ownership adjustments, statutory report generation, team permissions or independent approval workflow. Audit metadata is not an immutable regulatory archive. Use test figures pending accounting and deployment review. Production MongoDB, OAuth, SMTP and live Vercel require separate verification.
