# DeskPulse — IT Helpdesk & SLA Ticketing System

DeskPulse is an internal IT helpdesk platform for enterprises. It brings structured SLA accountability to every support interaction, with automation for escalations, assignments, and closure. From hardware failures to access requests, every ticket follows a priority-based resolution path, backed by knowledge base deflection, asset tracking, and satisfaction measurement.

This repo is a scaffold intended to be built out to the DeskPulse specification.

## Product Overview

**Personas**
- Employee: raise tickets, browse knowledge base, submit closure surveys
- Support Agent: resolve tickets, add notes, update status
- Team Lead: monitor SLA compliance, reassign, receive breach alerts
- IT Admin: manage assets, KB articles, SLA policies, team config

**Core Features**
- Ticket lifecycle: Open → Assigned → In Progress → Awaiting User → Resolved → Closed
- SLA engine: P1=1h/4h, P2=4h/24h, P3=8h/72h, P4=24h/1w (45 business hours)
- Business hours only: 9am–6pm Mon–Fri, weekends excluded
- Temporal automation: P1 auto-assign in 15 min, breach alerts, auto-close after 3 days
- Reassignment logic: response clock does not reset, resolution clock continues
- Asset management: assignments with history
- Knowledge base: real-time suggestions on ticket subject
- Mock AD: identity + department/manager lookup
- Satisfaction survey: rating + feedback on closure

## Tech Stack

**Backend**
- FastAPI
- SQLAlchemy + Alembic
- PostgreSQL (primary via Docker) with SQLite as local fallback

**Frontend**
- React 19 + TypeScript
- Vite

## Architecture Summary

Layering is enforced:
- `app/api`: HTTP layer (validation + routing). Calls services only.
- `app/services`: business logic, SLA rules, automation entrypoints.
- `app/db`: models, sessions, migrations.
- `app/core`: settings, shared schemas, utilities.

Module boundaries are documented in `AGENTS.md`.

## Project Structure

```
.
├── AGENTS.md
├── README.md
├── setup.md
├── client/
│   ├── src/
│   └── tests/
└── server/
    ├── app/
    ├── tests/
    └── app/db/migrations/
```

## Local Development

Follow the full setup steps in `setup.md`. Quick start:

```bash
# Frontend dependencies
pnpm -C client install

# Backend virtualenv
cd server
python3 -m venv .venv
source .venv/bin/activate

# Backend dependencies
pip install -e ".[dev]"

# Environment
cp .env.example .env
export DATABASE_URL="postgresql+psycopg://deskpulse:deskpulse@localhost:5432/deskpulse"

# Start Postgres
cd ..
docker compose up -d
cd server

# Migrations (uses DATABASE_URL if set)
alembic upgrade head

# Start backend
uvicorn app.main:app --reload --port 8000

# Start frontend (new terminal)
pnpm -C client dev
```

SLA breach emails use Mailhog in local Docker:
- Start Mailhog: `docker compose up -d mailhog`
- SMTP host/port: `mailhog:1025` (when running backend in Docker)
- UI: `http://localhost:8025`
- Environment: `EMAIL_ENABLED=true`, `SMTP_HOST=mailhog`, `SMTP_PORT=1025`, `SMTP_FROM=no-reply@deskpulse.local`, `SMTP_TIMEOUT_SECONDS=10`

## Testing

```bash
# Client checks
pnpm -C client check

# Server tests
cd server && pytest -q
```

## Notes

- The repo is currently a scaffold with a healthcheck endpoint and a baseline UI.
- Implementations should follow the DeskPulse spec described above.
- Read `AGENTS.md` before making architecture changes.
- For frontend workflow rules, read `client/AGENTS.md`.
- One-time SQLite → Postgres migration script: `server/scripts/migrate_sqlite_to_postgres.py`.

## AD Auto-Sync (Optional)

To run AD auto-sync every 10 minutes without Temporal, use the optional scheduler container:

```bash
AD_SYNC_API_URL=http://host.docker.internal:8000/ad/sync \
AD_SYNC_SECRET=<shared_secret> \
docker compose -f docker-compose.yml -f docker-compose.autosync.yml up -d
```

Set `AD_SYNC_INTERVAL_MINUTES` to override the default 10-minute schedule.
If `AD_SYNC_SECRET` is set, `/ad/sync` will require the `X-AD-SYNC-SECRET` header.
