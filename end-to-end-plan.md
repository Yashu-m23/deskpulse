# DeskPulse Architecture Plan (MVP-first, End-to-End)

**Summary**
This plan defines a full end-to-end architecture for DeskPulse, starting with an MVP and extending to the full spec. It aligns backend layering rules, the database schema in `db.md`, Temporal automation, and a frontend integration strategy. The plan is decision complete and ready for implementation.

**Current State Snapshot**
- Core SQLAlchemy models and Alembic migrations are in place for the DeskPulse schema.
- Postgres is provided via `docker-compose.yml`; SQLite remains a local fallback.
- One-time SQLite → Postgres migration script lives at `server/scripts/migrate_sqlite_to_postgres.py`.
- Frontend scaffold exists with standard feature-based structure.

**Milestones**
1. Foundation and Core Schema
2. Ticketing + SLA Engine (MVP core workflows)
3. Automation (Temporal)
4. Assets + Knowledge Base + Satisfaction
5. Frontend Integration + Polishing

---

## 1) Foundation and Core Schema

**Backend modules and dependencies**
- `app/api` only depends on `app/services` and `app/core`.
- `app/services` depends on `app/db` and `app/core`.
- `app/db` is models, sessions, and migrations only.

**Database models (from `db.md`)**
- Users, SLA Policies, Tickets, Ticket Messages, Ticket Assignments, Assets, Asset Assignments, KB Articles, Ticket Satisfaction.
- All enumerations become SQLAlchemy `Enum` types with clear names.
- Timestamps use timezone-aware `DateTime`.

**Implementation details**
- SQLAlchemy models live in `server/app/db/models.py` using declarative mappings.
- Alembic migrations live under `server/app/db/migrations` with a single head.
- Migrations read `DATABASE_URL` from the environment.

**API foundations**
- Add routers for each resource domain in `server/app/api/routes/`.
- Add Pydantic schemas in `app/core/schemas/` (new module).
- Add common pagination and filtering helpers in `app/core/`.

**Mock AD service (HTTP boundary)**
- Add a mock Active Directory HTTP API under `app/api/routes/mock_ad.py`.
- Route shape: `GET /mock-ad/users/{employee_id}` returns identity, department, manager, and email.
- Add a small in-memory dataset or seed table for fake AD profiles.
- Add `app/services/ad_client.py` to call the mock AD endpoint from ticket creation.
- `TicketService.create_ticket` invokes the AD client to enrich requester metadata used for routing.

**Public API changes**
- New REST resources: `users`, `tickets`, `ticket-messages`, `ticket-assignments`, `sla-policies`, `assets`, `asset-assignments`, `kb-articles`, `ticket-satisfaction`.
- New mock AD resource: `mock-ad`.

---

## 2) Ticketing + SLA Engine (MVP core workflows)

**Business rules (MVP)**
- Ticket lifecycle: `OPEN → ASSIGNED → IN_PROGRESS → AWAITING_USER → RESOLVED → CLOSED`.
- Response SLA resets on reassignment.
- Resolution SLA never resets.
- Business hours: 9am–6pm Mon–Fri, weekends excluded.

**SLA calculations**
- Add a dedicated SLA service module in `app/services/sla.py`.
- Implement business-hours clock utilities in `app/core/sla_clock.py`.
- Compute and persist `due_response_at` and `due_resolution_at` on ticket creation.
- On reassignment, recompute `due_response_at` based on remaining SLA and business-hours elapsed.

**Ticket services**
- `TicketService.create_ticket(requester_id, payload)` creates ticket and assigns SLA due dates.
- `TicketService.assign_ticket(ticket_id, assigned_agent_id, assigned_by)` updates ticket, creates assignment history, resets response clock.
- `TicketService.add_message(ticket_id, sender_id, message_body, is_internal_note)` logs ticket message and optionally sets first response time.
- `TicketService.update_status(ticket_id, status)` updates status and sets timestamps for `resolved_at` or `closed_at`.

**API endpoints (MVP)**
- `POST /tickets` create ticket.
- `GET /tickets` list with filters: status, priority, category, requester_id, assigned_agent_id.
- `GET /tickets/{id}` details.
- `POST /tickets/{id}/assign` assign to agent.
- `POST /tickets/{id}/status` status transitions.
- `POST /tickets/{id}/messages` add message or note.
- `GET /tickets/{id}/messages` list messages.

**Public API changes**
- New request/response schemas for ticket creation, assignment, status change, and messaging.
- New enums exposed in schemas for status, priority, category, role, asset status.

---

## 3) Automation (Temporal)

**Temporal entrypoints**
- Extend `server/app/worker.py` to register workflows and activities.
- Add `app/services/automation.py` for scheduling and activity wrappers.

**Workflows and timing**
- P1 auto-assign: schedule at ticket creation for P1; run after 15 minutes if still unassigned.
- SLA breach alerts: schedule response and resolution breach checks based on due timestamps.
- Auto-close: schedule 3 days after `RESOLVED` if no user action.

**Activities**
- Check assignment and auto-assign to default queue or round-robin agent for P1.
- Send SLA breach notifications to Team Lead (initially a log + placeholder email hook).
- Close tickets after the 3-day timer if unchanged.

**Public API changes**
- No new HTTP endpoints required for automation in MVP.
- Internal service functions exposed for workflow triggers.

---

## 4) Assets + Knowledge Base + Satisfaction

**Assets**
- CRUD for assets and assignments.
- Track asset assignment history.

**Knowledge Base**
- CRUD for KB articles.
- Ticket creation can query KB suggestions by category and subject text.

**Satisfaction**
- On `RESOLVED` → `CLOSED` transition, user can submit rating and comment.

**API endpoints**
- `POST /assets`, `GET /assets`, `GET /assets/{id}`, `PATCH /assets/{id}`.
- `POST /assets/{id}/assign`, `POST /assets/{id}/return`.
- `POST /kb-articles`, `GET /kb-articles`, `GET /kb-articles/{id}`, `PATCH /kb-articles/{id}`.
- `GET /kb-articles/suggest?query=&category=`.
- `POST /tickets/{id}/satisfaction`.

---

## 5) Frontend Integration + Polishing

**Frontend feature modules**
- `features/tickets` for list, detail, creation, assignment, status updates, messages.
- `features/assets`, `features/kb`, `features/satisfaction`.
- Use generated API SDK for data fetching.
- Use TanStack Query for all server data.

**Pages**
- `Tickets` list page.
- `TicketDetails` page with timeline, SLA clocks, and actions.
- `Assets` management page.
- `KB` browse and editor page.
- `Satisfaction` submission page after ticket resolution.

**Design workflow**
- Follow `client/AGENTS.md` for feature workflow and testing.

---

## Important Interfaces and Types

**Enums**
- `Role`: `EMPLOYEE`, `SUPPORT_AGENT`, `TEAM_LEAD`, `IT_ADMIN`
- `Priority`: `P1`, `P2`, `P3`, `P4`
- `Category`: `HARDWARE`, `SOFTWARE`, `NETWORK`, `ACCESS`
- `TicketStatus`: `OPEN`, `ASSIGNED`, `IN_PROGRESS`, `AWAITING_USER`, `RESOLVED`, `CLOSED`
- `AssetType`: `LAPTOP`, `MONITOR`, `PERIPHERAL`
- `AssetStatus`: `AVAILABLE`, `ASSIGNED`, `RETIRED`

**Core schema objects**
- `TicketCreate`, `TicketUpdateStatus`, `TicketAssign`, `TicketMessageCreate`
- `TicketListResponse`, `TicketDetailResponse`
- `AssetCreate`, `AssetAssign`, `AssetReturn`
- `KbArticleCreate`, `KbArticleUpdate`
- `SatisfactionCreate`

---

## Tests and Scenarios

**Backend tests**
- SLA calculation across business hours, including weekend rollovers.
- Response SLA resets on reassignment; resolution does not.
- Ticket creation sets due dates correctly.
- Auto-close only after 3 days with no changes.
- P1 auto-assign job fires only if unassigned at 15 minutes.

**Frontend tests**
- Ticket list filters and status transitions.
- Ticket details timeline renders messages and assignment history.
- SLA countdown display correctness for business-hours clock.
- Asset assignment and return flows.
- KB suggestion display during ticket creation.
- Satisfaction submission on closed tickets.

---

## Assumptions and Defaults

- Default assignment strategy for P1 auto-assign is round-robin among active support agents.
- SLA breach notification initially logs and exposes a placeholder email hook.
- All timestamps stored in UTC.
- PostgreSQL is the primary database for development via Docker; SQLite is a fallback.
- MVP excludes advanced reporting/analytics beyond SLA breach visibility.

---

## Open Items (for implementation-time alignment)

- Decide on notification transport for SLA breaches: email, Slack, or internal dashboard.
- Confirm desired default team lead resolution path for breaches.
