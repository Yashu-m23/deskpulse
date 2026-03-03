# DeskPulse Frontend Feature Spec (v1)

This spec defines the feature‑by‑feature frontend behavior aligned to the current backend APIs and Carbon Design System usage.

---

## Feature 0 — App Shell + Auth Bootstrap

**Goal**: Authenticated shell with role‑based navigation and route guards.

**User Stories**
- As a user, I can sign in and land on my role dashboard.
- As a user, I cannot access routes outside my role.
- As a returning user, I remain signed in and see my role UI.

**Scope**
- Keep existing Sign In UI; wire to API and store token.
- Add protected and role‑guarded routing.
- Build separate dashboards for Employee, Agent, Lead, Admin.

**UI**
- Shared app shell with Carbon `Header` and role‑specific `SideNav`.
- `PageHeader` component for title, breadcrumb, and actions.

**Data & APIs**
- `POST /auth/login`
- `GET /auth/me`

**Behavior**
- On successful login, store token and redirect to role home.
- On `/auth/me` failure, clear auth and redirect to `/sign-in`.
- Guard all role routes; unauthorized user redirected to `/sign-in`.

**Errors**
- Invalid credentials: show inline error.
- AD verify error: show service unavailable error.

**Acceptance**
- Login success routes to correct dashboard.
- Unauthorized routes are blocked.

---

## Feature 1 — Employee Ticketing + KB Deflection

**Goal**: Employees create tickets, see their tickets, and participate in ticket threads.

**User Stories**
- As an employee, I can create a ticket with subject, category, and description.
- As an employee, I see KB suggestions while typing a subject.
- As an employee, I must acknowledge KB suggestions before submitting if required.
- As an employee, I can view my ticket and reply in the thread.

**Scope**
- Ticket create page with KB suggestion panel.
- Ticket list page filtered by requester.
- Ticket detail page with message timeline and reply.

**UI**
- Ticket list table with status, priority, SLA badge, assignee.
- Ticket create form with `TextInput`, `Dropdown`, `TextArea`.
- KB suggestion panel with `Accordion` or `Tile` list.
- Ticket thread with message cards, timestamps, and sender info.

**Data & APIs**
- `GET /kb-articles/suggest?query=&category=`
- `POST /tickets`
- `GET /tickets?requester_id=me`
- `GET /tickets/{id}`
- `GET /tickets/{id}/messages`
- `POST /tickets/{id}/messages`

**Behavior**
- Debounce subject input; request suggestions.
- If `POST /tickets` returns 409 with `requires_kb_ack`, show suggestion list and require acknowledgement checkbox before resubmitting.
- Ticket detail shows message timeline; internal notes hidden or labeled as not visible to employees (even though backend allows).

**Errors**
- 409 KB acknowledgement required.
- 403 access denied for non‑owner.

**Acceptance**
- Ticket create flow handles KB deflection.
- Ticket list shows only employee tickets.
- Ticket detail renders thread and allows reply.

---

## Feature 2 — Support Agent Work Queue + Ticket Management

**Goal**: Agents manage assigned tickets, update statuses, and add internal notes.

**User Stories**
- As an agent, I see a queue of assigned tickets.
- As an agent, I can update ticket status.
- As an agent, I can add internal notes and external replies.

**Scope**
- Agent ticket queue with filters.
- Ticket detail with status controls and message thread.

**UI**
- Queue with filters for status, priority, category.
- Ticket detail with status dropdown and action buttons.
- Thread shows internal notes with distinct styling.

**Data & APIs**
- `GET /tickets?assigned_agent_id=me`
- `GET /tickets/{id}`
- `POST /tickets/{id}/status`
- `POST /tickets/{id}/messages`

**Behavior**
- Filters update query params and re‑fetch.
- Status update posts and refreshes detail.
- Internal note toggle sets `is_internal_note`.

**Errors**
- Invalid transition: show inline error.
- 403 access denied.

**Acceptance**
- Agent queue and detail flows work end‑to‑end.
- Internal notes clearly distinguished.

---

## Feature 3 — Team Lead Dashboard + Reassignment + On‑Call

**Goal**: Leads monitor SLA compliance, reassign tickets, manage on‑call shifts.

**User Stories**
- As a lead, I can view all team tickets with SLA breach flags.
- As a lead, I can reassign tickets.
- As a lead, I can create and edit on‑call shifts.

**Scope**
- Team ticket list with SLA flags.
- Reassign action from ticket detail.
- On‑call schedule list and form.

**UI**
- SLA breach indicator on tickets.
- Reassign modal with agent picker.
- On‑call list with active shift highlight.

**Data & APIs**
- `GET /tickets`
- `POST /tickets/{id}/assign`
- `GET /on-call-shifts`
- `POST /on-call-shifts`
- `PATCH /on-call-shifts/{id}`

**Behavior**
- Assign action validates `assigned_by` as current user.
- Active shift defined by server; highlight by `starts_at <= now < ends_at`.

**Errors**
- 400 overlap error on on‑call creation.
- 403 access denied.

**Acceptance**
- Reassign updates assignee.
- On‑call create/edit flows work.

---

## Feature 4 — IT Admin Assets

**Goal**: Admins manage asset inventory and assignment history.

**User Stories**
- As an admin, I can create and edit assets.
- As an admin, I can assign and return assets.
- As an admin, I can view assignment history.

**Scope**
- Asset list and detail views.
- Assign and return actions.

**UI**
- Asset table with type, status, tag.
- Detail page with current assignment and history.

**Data & APIs**
- `GET /assets`
- `GET /assets/{id}`
- `POST /assets`
- `PATCH /assets/{id}`
- `POST /assets/{id}/assign`
- `POST /assets/{id}/return`
- `GET /assets/{id}/assignments`

**Behavior**
- Assign action updates asset status to ASSIGNED.
- Return action sets status to AVAILABLE.

**Errors**
- 409 already assigned or not assigned.
- 404 asset not found.

**Acceptance**
- Asset assignment history shows in detail.

---

## Feature 5 — IT Admin Knowledge Base

**Goal**: Admins author KB articles; employees browse and search.

**User Stories**
- As an admin, I can create, edit, and publish KB articles.
- As an employee, I can browse KB and search by category.

**Scope**
- Admin list and editor.
- Employee list and detail.

**UI**
- KB list with filters and publish status.
- Editor with title, content, category, publish toggle.
- Employee search bar.

**Data & APIs**
- `GET /kb-articles`
- `GET /kb-articles/{id}`
- `POST /kb-articles`
- `PATCH /kb-articles/{id}`

**Behavior**
- Admin can toggle publish state.
- Employee view shows published only.

**Errors**
- 403 access denied for non‑admin.

**Acceptance**
- Published articles visible to employees.

---

## Feature 6 — SLA Policy Management

**Goal**: Admins view and update SLA policies.

**User Stories**
- As an admin, I can view all SLA policies.
- As an admin, I can update response and resolution hours.

**Scope**
- SLA policy list and inline edit.

**UI**
- Table with priority, response hours, resolution hours.
- Inline edit with save button.

**Data & APIs**
- `GET /sla-policies`
- `PUT /sla-policies/{priority}`

**Behavior**
- Save updates policy and refreshes list.

**Errors**
- 404 policy not found.

**Acceptance**
- Updates reflect immediately.

---

## Feature 7 — Satisfaction Surveys + Summary

**Goal**: Employees submit surveys; leads/admins view summary.

**User Stories**
- As an employee, I can rate a closed ticket and leave feedback.
- As a lead/admin, I can see average ratings.

**Scope**
- Survey form for closed tickets.
- Summary table.

**UI**
- Star rating input, optional comment.
- Summary table by assignee.

**Data & APIs**
- `POST /tickets/{id}/satisfaction`
- `GET /satisfaction/summary`

**Behavior**
- Form only shown for CLOSED tickets.
- Summary lists average rating and total responses.

**Errors**
- 400 if ticket not closed.
- 409 if already submitted.

**Acceptance**
- Survey submit succeeds once per ticket.

---

## Feature 8 — AD Sync (IT Admin)

**Goal**: Admins sync AD users.

**User Stories**
- As an admin, I can sync a list of employee IDs.
- As an admin, I can see sync results.

**Scope**
- Sync form and results.

**UI**
- Textarea for IDs.
- Result summary with counts.

**Data & APIs**
- `POST /ad/sync`

**Behavior**
- Accepts optional list of employee IDs.
- Shows synced, not_found, failed counts.

**Errors**
- 503 AD unavailable.

**Acceptance**
- Results rendered after sync.

---

## Cross‑Cutting Requirements

- Use Carbon components for all core UI.
- No raw SVGs in components.
- Use React Query for data fetching.
- Use role‑based nav and route guards.
- Use SLA flags from API for badges without re‑calculating business hours.

