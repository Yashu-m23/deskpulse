# Detailed Architecture 

## System Context
DeskPulse is an internal enterprise IT helpdesk with strict SLA enforcement, business-hours clocking, automation, and multi-role access control. It combines synchronous REST APIs with asynchronous workflow orchestration for time-based actions, plus an internal HTTP-based Mock AD service for identity enrichment.

## Logical Components

1. Identity & Access
- RBAC with roles: EMPLOYEE, SUPPORT_AGENT, TEAM_LEAD, IT_ADMIN.
- Mock AD HTTP lookup on ticket creation for department, manager, email.
- Authorization gates enforced at API layer via role-aware service calls.

2. Ticketing Core
- Ticket lifecycle: OPEN → ASSIGNED → IN_PROGRESS → AWAITING_USER → RESOLVED → CLOSED.
- Assignment history and message threads (public vs internal notes).
- Status transitions validated by services with audit timestamps.

3. SLA Engine
- Business-hours clock utility: 9am–6pm, Mon–Fri, weekends excluded.
- Response SLA resets on reassignment; resolution SLA never resets.
- Deadlines stored as timestamps on tickets and evaluated by automation.
- Breach state stored on tickets for UI indicators.

4. Automation (Temporal)
- P1 auto-assign at 15 minutes if still unassigned.
- SLA breach alerts at response and resolution deadlines.
- Auto-close after 3 days in RESOLVED with no user action.
- Worker entrypoint in `server/app/worker.py`.

5. Knowledge Base
- KB article CRUD.
- Suggest endpoint used during ticket creation for deflection.
- Simple relevance matching for MVP.

6. Asset Management
- Asset inventory with status and assignment history.
- Assets can be linked to tickets.

7. Satisfaction & Analytics
- Survey triggered on CLOSED state.
- Ratings and comments stored for aggregate reporting.
- Team Lead dashboard uses aggregated SLA and satisfaction data.

8. Mock AD Service (HTTP Boundary)
- Endpoint: `GET /mock-ad/users/{employee_id}`.
- Returns: employee_id, name, email, department, manager.
- Data source: local in-memory dataset or seed table.
- Used by `TicketService.create_ticket` to enrich requester metadata.

## Runtime Deployment (Local)
- Backend: FastAPI on 8000.
- Frontend: Vite on 5173.
- Database: SQLite (primary and local baseline).
- Temporal worker: separate process for workflows and timers.

## Backend Layering
- `app/api`: request validation, routing, auth checks, response shaping.
- `app/services`: business rules, SLA calculations, Mock AD client, Temporal scheduling, DB access.
- `app/db`: SQLAlchemy models, session management, Alembic migrations.
- `app/core`: schemas, enums, shared utilities, business-hours clock.

## Data Model (Core Tables)
- users, roles.
- tickets with SLA due timestamps and breach flags.
- ticket_messages with is_internal for notes.
- ticket_assignments for audit trails.
- sla_policies defining thresholds by priority.
- assets, asset_assignments.
- kb_articles.
- ticket_satisfaction.

## Key Domain Enums
- Role: EMPLOYEE, SUPPORT_AGENT, TEAM_LEAD, IT_ADMIN.
- Priority: P1, P2, P3, P4.
- Category: HARDWARE, SOFTWARE, NETWORK, ACCESS.
- TicketStatus: OPEN, ASSIGNED, IN_PROGRESS, AWAITING_USER, RESOLVED, CLOSED.
- AssetType: LAPTOP, MONITOR, PERIPHERAL.
- AssetStatus: AVAILABLE, ASSIGNED, RETIRED.

## SLA Model
- Response and resolution SLAs derived from priority mapping.
- Each ticket stores: due_response_at, due_resolution_at, response_breached, resolution_breached.
- Business-hours clock computes due times at creation and reassignment.
- Reassignment logic: response deadline recalculated, resolution deadline unchanged.

## Temporal Workflows
- P1 Auto-assign workflow: trigger on P1 ticket creation, timer 15 minutes, auto-assign if still unassigned.
- SLA Breach workflow: trigger on creation or reassignment, timers at response and resolution due timestamps, notify Team Lead and flag breach state.
- Auto-close workflow: trigger on RESOLVED, timer 3 days, close if no new activity.

## API Surface (MVP)
- Tickets: POST /tickets, GET /tickets, GET /tickets/{id}, POST /tickets/{id}/assign, POST /tickets/{id}/status, POST /tickets/{id}/messages, GET /tickets/{id}/messages.
- Assets: POST /assets, GET /assets, GET /assets/{id}, PATCH /assets/{id}, POST /assets/{id}/assign, POST /assets/{id}/return.
- KB Articles: POST /kb-articles, GET /kb-articles, GET /kb-articles/{id}, PATCH /kb-articles/{id}, GET /kb-articles/suggest.
- Satisfaction: POST /tickets/{id}/satisfaction.
- Mock AD: GET /mock-ad/users/{employee_id}.

## Frontend Architecture
- Feature modules: tickets, assets, kb, satisfaction.
- Routing: role-aware routes for Employee, Support Agent, Team Lead, IT Admin.
- TanStack Query for server state (tickets, assets, KB, satisfaction).
- Local UI state for filters, drafts, and dialog visibility.
- Typed API client aligned with backend schemas.
- Centralized error handling and toast notifications.
- Tickets list with priority, status, assigned agent, and SLA countdown badges.
- Ticket detail view with message timeline (public vs internal), assignment history, and status controls.
- SLA indicators with color thresholds and breach flags.
- Knowledge base search and browse.
- KB suggestion panel on ticket creation with relevance ranking.
- Asset inventory list with detail view and assign/return workflows.
- Asset-to-ticket linkage display.
- Satisfaction survey form after closure with confirmation state.
- Global shell with top nav and role-specific sidebar.
- Contextual actions per page (assign, resolve, close).
- Form schemas aligned with backend enums and constraints.
- Inline validation for status transitions and required fields.

## Data Flow Example
1. Employee creates ticket.
2. API validates and calls TicketService.create_ticket.
3. Service calls Mock AD HTTP endpoint to enrich requester metadata.
4. Service maps category → priority and computes SLA deadlines.
5. Ticket persisted with due timestamps.
6. Temporal workflows scheduled.
7. Ticket appears in agent queue with SLA counters.
8. Auto-assign or manual assignment occurs.
9. Status updates and messages logged via service.
10. Resolution triggers auto-close timer.
11. Closure triggers satisfaction survey.
