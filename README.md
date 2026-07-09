# Time Calculator / Freelancer Tracker

A full-stack freelancer time-tracking web app (server + single-page frontend) that supports Google sign-in, projects, time entries, billing and reports.

## What this is
A Node.js + Express backend with a static Single Page App in `public/` that lets users track projects and time entries, get dashboards/reports, and manage profiles.

### Stack
- Language: JavaScript (Node.js) for backend; static frontend assets (HTML/CSS/JS) in `public/`
- Notable libraries: Express, Mongoose (MongoDB), jsonwebtoken, google-auth-library, cors, dotenv

## Repo layout
```
server.js              # main Express server and API routes
package.json
package-lock.json
public/                # frontend static site (index.html, CSS, JS)
README.md              # (this file)
```

## Features & API (key endpoints)
- Auth
  - POST /api/auth/google        — Google sign-in (accepts credential token)
  - POST /api/auth/guest         — Guest auth (name + email)
- Projects
  - GET /api/projects            — list user projects (auth required)
  - POST /api/projects           — create project
  - PUT /api/projects/:id        — update project
  - DELETE /api/projects/:id     — soft-delete project
- Time entries
  - GET /api/time-entries        — list entries (filters: startDate, endDate, projectId)
  - POST /api/time-entries       — create entry
  - DELETE /api/time-entries/:id — delete entry
  - PATCH /api/time-entries/bulk/billing — bulk mark billed/unbilled
  - PATCH /api/time-entries/:id/billing — toggle billed on a single entry
- Dashboard & Reports
  - GET /api/dashboard           — aggregated stats (period=week|month)
  - GET /api/reports             — queryable reports (startDate,endDate,billed)
- Profile
  - GET /api/profile
  - PUT /api/profile

## How to run

Prerequisites
- Node.js (LTS)
- MongoDB (remote or local) — connection string in env

Environment variables (put in `.env`):
- PORT (optional, default 3000)
- MONGO_URI — MongoDB connection string
- JWT_SECRET — secret for signing JWTs (default used if missing in dev)
- GOOGLE_CLIENT_ID — for Google Sign-In flow (optional for testing)

Commands
```bash
# install deps
npm install

# start server (development)
node server.js
# or use a process manager / nodemon for development
# nodemon server.js
```

Open http://localhost:3000 (or configured PORT) to view the frontend; API endpoints are under /api/*.

## Development & Tests
- Inspect `package.json` for scripts (test, start, etc.). Add tests as needed.
- Backend uses Mongoose schemas (User, Project, TimeEntry) defined in server code.

## Troubleshooting
- MongoDB connection errors: verify MONGO_URI and network access.
- Google auth failures: ensure GOOGLE_CLIENT_ID matches the client used by the frontend.
- Token issues: verify JWT_SECRET is consistent between server and any tooling.

## Notes
- The server serves SPA static files from `public/` and falls back to `index.html` for non-API routes.
- Add a LICENSE and adjust environment docs if you use different naming for env vars.
