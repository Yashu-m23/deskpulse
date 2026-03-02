# DeskPulse Feature Specifications

## Overview
This spec defines end-to-end behavior for DeskPulse across backend (DB, services, APIs, automation) and frontend (routes, pages, flows). It follows strict layering: controllers only validate and call services; services own all DB access and business rules. All timestamps are UTC. Business hours are 9am–6pm Mon–Fri. The active database is selected via `DATABASE_URL` (Postgres primary, SQLite fallback).

---

## Feature 1: Foundation + Core Schema

### Backend
DB Tables:
- `users` with role, department, manager, active state, and `password_hash`.
- `sla_policies` keyed by priority.
- `tickets` with SLA due timestamps, lifecycle dates, and routing metadata (`manager_id`, `routing_department`, `routing_reason`).
- `ticket_messages`, `ticket_assignments`.
- `on_call_shifts`.
- `assets`, `asset_assignments`.
- `kb_articles` with `search_keywords`, `search_vector`.
- `ticket_satisfaction` with `submitted_by`.

Models:
- SQLAlchemy declarative mappings in `server/app/db/models.py`.
- Enums for Role, Priority, Category, TicketStatus, AssetType, AssetStatus.

Migrations:
- Alembic migrations create the full schema, single head, and read `DATABASE_URL` from the environment.

Schemas:
- Pydantic schemas for all resources in `server/app/core/schemas`.

### Frontend
- Shared API client types aligned to backend schemas.
- Enums mirrored in frontend type layer.

---

## Feature 2: Ticketing + SLA Engine

### Backend

Business Rules:
- Lifecycle: OPEN → ASSIGNED → IN_PROGRESS → AWAITING_USER → RESOLVED → CLOSED.
- Response SLA resets on reassignment.
- Resolution SLA never resets.
- Business hours only.

SLA:
- `due_response_at` and `due_resolution_at` set on ticket creation.
- Reassignment recalculates `due_response_at` with remaining response time.
- SLA breach flags computed on read:
  - `response_breached`: now > due_response_at AND first_response_at is null.
  - `resolution_breached`: now > due_resolution_at AND status not CLOSED.

Services:
- `TicketService.create_ticket`
- `TicketService.assign_ticket`
- `TicketService.add_message`
- `TicketService.update_status`
- `SLAService` for deadline calculations.

APIs:
- `POST /tickets`
- `GET /tickets` with filters: status, priority, category, requester_id, assigned_agent_id.
- `GET /tickets/{id}`
- `POST /tickets/{id}/assign`
- `POST /tickets/{id}/status`
- `POST /tickets/{id}/messages`
- `GET /tickets/{id}/messages`

### Frontend

Pages:
- Tickets list.
- Ticket detail.

UI Behavior:
- Ticket list shows priority, status, assigned agent, SLA countdown, breach indicators.
- Ticket detail shows message timeline with internal notes visually distinct.
- Assignment and status updates via detail page actions.
- SLA badges computed from API flags.

---

## Feature 3: Automation (Temporal)

### Backend

On-Call Usage:
- Active on-call shift determines P1 auto-assign and breach alert routing.

Workflows:
- P1 auto-assign: run 15 minutes after creation, if unassigned assign to active on-call agent, fallback to round-robin.
- SLA breach alerts: schedule at response and resolution due timestamps, notify on-call team lead.
- Auto-close: after 3 days in RESOLVED with no new user activity.

Services:
- `AutomationService` to schedule workflows.
- `OnCallService.get_active_shift`.

Worker:
- `server/app/worker.py` registers workflows and activities.

### Frontend

- No direct automation UI for MVP beyond reflecting updates in ticket state.

---

## Feature 4: On-Call Shifts

### Backend

APIs:
- `POST /on-call-shifts`
- `GET /on-call-shifts`
- `GET /on-call-shifts/{id}`
- `PATCH /on-call-shifts/{id}`
- Optional: `POST /on-call-shifts/{id}/close`

Business Rules:
- Active shift satisfies `starts_at <= now < ends_at`.
- If multiple shifts active, use latest `starts_at`.

### Frontend

Pages:
- On-call schedule list.
- On-call shift form.

UI Behavior:
- Admin/Team Lead can create/edit shifts.
- Highlight active shift.

---

## Feature 5: Assets

### Backend

APIs:
- `POST /assets`
- `GET /assets`
- `GET /assets/{id}`
- `PATCH /assets/{id}`
- `POST /assets/{id}/assign`
- `POST /assets/{id}/return`

Business Rules:
- Assignments create history records.
- Status updates to ASSIGNED/AVAILABLE/RETIRED.

### Frontend

Pages:
- Asset list.
- Asset detail.

UI Behavior:
- Assign and return actions.
- Show current assignee and history.

---

## Feature 6: Knowledge Base

### Backend

APIs:
- `POST /kb-articles`
- `GET /kb-articles`
- `GET /kb-articles/{id}`
- `PATCH /kb-articles/{id}`
- `GET /kb-articles/suggest?query=&category=`

Business Rules:
- `search_keywords` stored from request.
- `search_vector` stored as nullable text.
- Suggest endpoint matches on title/content/keywords.

### Frontend

Pages:
- KB list.
- KB detail.
- KB editor.

UI Behavior:
- Suggest panel on ticket creation.
- Search and filter by category.

---

## Feature 7: Satisfaction

### Backend

API:
- `POST /tickets/{id}/satisfaction`

Business Rules:
- Requires `submitted_by`.
- Only allowed when ticket is CLOSED.

### Frontend

Page:
- Satisfaction form.

UI Behavior:
- Display after ticket closure.

---

## Mock AD (Supporting Service)

### Backend
API:
- `GET /mock-ad/users/{employee_id}`

Behavior:
- Returns employee profile and manager for enrichment.

### Frontend
- Not directly exposed; used behind ticket creation.

---

## Validation and Error Handling
- All input validated in controller layer.
- Business rules enforced in services with domain-specific errors.
- API returns standard error schema with message and code.

---

## Testing Scenarios
- SLA due time across weekends.
- Response SLA reset on reassignment.
- Resolution SLA stays fixed.
- P1 auto-assign uses active on-call shift.
- Breach alerts use on-call team lead.
- Auto-close after 3 days in RESOLVED.
- KB suggest returns matches from keywords.
- Satisfaction requires `submitted_by` and CLOSED state.
