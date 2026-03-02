# DeskPulse

DeskPulse is an internal IT helpdesk and SLA ticketing system for enterprises. It enforces structured support workflows with strict SLA tracking, automation (auto-assign, breach alerts, auto-close), knowledge base deflection, asset tracking, and satisfaction surveys.

Backend uses FastAPI + SQLAlchemy + Alembic with PostgreSQL (Docker) and SQLite as a local fallback. Frontend uses React 19 + TypeScript + Vite. This repo currently contains a scaffold; features are to be implemented according to the DeskPulse spec.

## Data Model
Core entities include Tickets, Users/Roles, SLA Policies/Clocks, Ticket Notes, Assignment History, Assets, Knowledge Base Articles, and Satisfaction Surveys. See `server/app/db/models.py` once implemented.

## Backend Architecture
Data models live in `server/app/db`. A DB session is scoped to a request. API handlers validate input and call services; APIs must never access the DB directly.
Services contain business logic (SLA calculation, reassignment rules, escalations, auto-close) and handle all DB reads/writes.

## SLA Engine (Business Hours)
SLA timers are calculated strictly within business hours (9am–6pm, Mon–Fri; weekends excluded).
- Response SLA resets on reassignment.
- Resolution SLA never resets.
- P1 auto-assigns if unassigned for 15 minutes.
- Auto-close runs 3 days after Resolved if no user action.

## Temporal Automation
Use Temporal (or equivalent worker) for:
- P1 auto-assign job (15 minutes after ticket creation if unassigned)
- SLA breach alerts to Team Lead
- Auto-close workflow (3 days after Resolved)
Worker entrypoint lives in `server/app/worker.py` (extend this).

## REST APIs
- APIs must be typed with clear request/response schemas.
- Use standard resource conventions with REST verbs.
- Extra actions use `POST /{resource}/{id}/{action}`.
- Actions affecting multiple objects use `POST /{resources}/{action}`.

## Module Boundaries
- `app/api` depends on `app/services` and `app/core` only (not `app/db`).
- `app/services` depends on `app/db` and `app/core` only.
- `app/db` does not import from `app/api` or `app/services`.

## Development Workflow
Run backend on port 8000 and frontend on port 5173. If either server is required and not running, ask the developer to start it.
Alembic must have a single head at all times; resolve multiple heads before continuing.
Postgres is provided via `docker-compose.yml` at repo root. The active database is selected via `DATABASE_URL` (in shell or `server/.env`).

## Other AGENTS.md
Read the other agents guide for frontend details at `client/AGENTS.md` when implementing UI features.
