# DeskPulse Frontend v1 Plan (Carbon + Role Dashboards)

**Summary**
Build a Carbon-based, role‑segmented frontend that integrates with existing backend APIs. The app will use a shared auth bootstrap and separate dashboards per role (Employee, Support Agent, Team Lead, IT Admin), each with tailored navigation and feature access. Core features include ticketing, SLA visibility, KB deflection, assets, on‑call scheduling, SLA policy management, AD sync, and satisfaction surveys/summary.

---

## Public Interfaces & Routes

**New/Updated Routes**
- `/sign-in` (keep existing UI, wire to API)
- `/employee` (dashboard + ticket creation + ticket list + KB browser + satisfaction)
- `/employee/tickets` (list)
- `/employee/tickets/new` (create with KB deflection)
- `/employee/tickets/:id` (detail + conversation)
- `/employee/kb` (KB list + detail)
- `/employee/surveys/:ticketId` (satisfaction form)
- `/agent` (dashboard + work queue)
- `/agent/tickets` (assigned queue + filters)
- `/agent/tickets/:id` (detail + status updates + notes)
- `/lead` (dashboard + SLA monitoring + reassignment + on‑call)
- `/lead/tickets` (all team tickets + filters)
- `/lead/on-call` (schedule list + form)
- `/admin` (dashboard + assets + KB admin + SLA policies + AD sync + satisfaction summary)
- `/admin/assets` (list + detail + assign/return)
- `/admin/assets/:id` (detail + history)
- `/admin/kb` (list + editor + publish toggle)
- `/admin/kb/:id` (editor)
- `/admin/sla-policies` (list + edit)
- `/admin/ad-sync` (sync form + results)
- `/admin/satisfaction` (summary report)

**Shared Layout/Navigation**
- Carbon `Header` + `SideNav` layout per role, with role‑specific nav items.
- A shared `PageLayout` variant per role for consistent header, breadcrumbs, and page titles.

---

## Feature 0: App Shell + Auth Bootstrap

**Goal**
Provide a stable authenticated shell with role‑based routing.

**Work Items**
- Use existing `AuthBootstrapContainer` to validate token and populate store.
- Add `ProtectedRoute` and `RoleRoute` wrappers to gate routes by `activeRole`.
- Decide post‑login redirect: send users to role home (`/employee`, `/agent`, `/lead`, `/admin`).
- Keep existing Sign In UI; wire to `/auth/login` and store token in `authStore`.

**Carbon Components**
- `Header`, `SideNav`, `Breadcrumb`, `InlineNotification`, `SkeletonText`.

**APIs**
- `POST /auth/login`
- `GET /auth/me`

**Tests**
- Sign in success redirects to role dashboard.
- Unauthorized access redirects to `/sign-in`.
- Stored token rehydrates and `AuthBootstrap` fetches `/auth/me`.

---

## Feature 1: Employee Ticketing + KB Deflection

**Goal**
Employees can create tickets with KB suggestions, view their tickets, and converse on tickets.

**Pages**
- `/employee/tickets/new`: ticket creation form with KB suggestion panel.
- `/employee/tickets`: list of requester’s tickets.
- `/employee/tickets/:id`: ticket details + message thread.

**UI Behavior**
- Subject input triggers KB suggest calls with debounce.
- If `POST /tickets` returns 409 with `requires_kb_ack`, show KB suggestions and require acknowledgement checkbox before resubmitting.
- Ticket detail shows message timeline; internal notes hidden or labeled as not visible to employees (even though backend allows).

**Carbon Components**
- `Form`, `TextInput`, `TextArea`, `Dropdown`, `Search`, `Tile`, `Tag`, `Accordion`, `DataTable`, `InlineNotification`.

**APIs**
- `GET /kb-articles/suggest`
- `POST /tickets`
- `GET /tickets` with `requester_id`
- `GET /tickets/{id}`
- `GET /tickets/{id}/messages`
- `POST /tickets/{id}/messages`

**Tests**
- Ticket create with KB suggestions requires acknowledgement flow.
- Ticket list renders statuses and priorities.
- Ticket detail loads messages and can post a reply.

---

## Feature 2: Support Agent Work Queue + Ticket Management

**Goal**
Agents manage assigned tickets, update status, and add internal notes.

**Pages**
- `/agent/tickets`: queue view, filters (status, priority, category).
- `/agent/tickets/:id`: detail view with status controls and message thread.

**UI Behavior**
- Filters drive query params for `GET /tickets`.
- Agent can post messages and internal notes (`is_internal_note`).
- Status updates via `POST /tickets/{id}/status`.
- SLA badges show countdown and breach flags from API.

**Carbon Components**
- `DataTable`, `Tabs`, `Tag`, `Button`, `OverflowMenu`, `ProgressBar`, `Tooltip`.

**APIs**
- `GET /tickets?assigned_agent_id=me`
- `POST /tickets/{id}/status`
- `POST /tickets/{id}/messages`

**Tests**
- Agent queue loads assigned tickets.
- Status update changes visible status.
- Internal note appears in thread.

---

## Feature 3: Team Lead Dashboard + Reassignment + On‑Call

**Goal**
Team Leads monitor SLA compliance, reassign tickets, manage on‑call shifts.

**Pages**
- `/lead/tickets`: team‑wide tickets with SLA breach flags.
- `/lead/tickets/:id`: detail + reassignment control.
- `/lead/on-call`: on‑call schedule list + create/edit.

**UI Behavior**
- Reassignment uses `POST /tickets/{id}/assign`.
- SLA breach indicators highlighted.
- On‑call list highlights active shift.

**Carbon Components**
- `DataTable`, `DatePicker`, `Modal`, `InlineNotification`, `Tag`.

**APIs**
- `GET /tickets`
- `POST /tickets/{id}/assign`
- `GET /on-call-shifts`
- `POST /on-call-shifts`
- `PATCH /on-call-shifts/{id}`

**Tests**
- Reassign modal submits and updates assignee.
- On‑call shift creation appears in list.

---

## Feature 4: IT Admin Assets

**Goal**
Admins manage asset inventory and assignment history.

**Pages**
- `/admin/assets`: list + filters.
- `/admin/assets/:id`: detail + assign/return + history.

**UI Behavior**
- Assign asset action uses `POST /assets/{id}/assign`.
- Return asset uses `POST /assets/{id}/return`.
- History list uses `GET /assets/{id}/assignments`.

**Carbon Components**
- `DataTable`, `Modal`, `Button`, `Tag`, `InlineLoading`.

**APIs**
- `GET /assets`
- `GET /assets/{id}`
- `PATCH /assets/{id}`
- `POST /assets/{id}/assign`
- `POST /assets/{id}/return`
- `GET /assets/{id}/assignments`

**Tests**
- Asset list renders.
- Assign/return updates status and history.

---

## Feature 5: IT Admin Knowledge Base

**Goal**
Admins create, edit, publish KB articles. Employees browse and search.

**Pages**
- `/admin/kb`: list + filter + status (published/unpublished).
- `/admin/kb/:id`: editor.
- `/employee/kb`: list + search + detail.

**UI Behavior**
- Search uses `GET /kb-articles?category=&is_published=`.
- Editor uses `POST /kb-articles` and `PATCH /kb-articles/{id}`.
- Publish toggle updates `is_published`.

**Carbon Components**
- `Search`, `DataTable`, `Toggle`, `TextArea`, `Form`, `Accordion`.

**APIs**
- `GET /kb-articles`
- `GET /kb-articles/{id}`
- `POST /kb-articles`
- `PATCH /kb-articles/{id}`

**Tests**
- Admin can create and publish article.
- Employee KB list shows published only.

---

## Feature 6: SLA Policy Management (IT Admin)

**Goal**
Admins view and update SLA policies.

**Pages**
- `/admin/sla-policies`: list + inline edit.

**UI Behavior**
- Edit uses `PUT /sla-policies/{priority}`.
- Display response/resolution hours per priority.

**Carbon Components**
- `DataTable`, `NumberInput`, `InlineNotification`.

**APIs**
- `GET /sla-policies`
- `PUT /sla-policies/{priority}`

**Tests**
- SLA update persists and re‑renders.

---

## Feature 7: Satisfaction Surveys + Summary

**Goal**
Employees submit surveys; Team Leads/Admins see summary.

**Pages**
- `/employee/surveys/:ticketId`: rating form after closed status.
- `/admin/satisfaction`: summary table.

**UI Behavior**
- Submit uses `POST /tickets/{id}/satisfaction`.
- Summary uses `GET /satisfaction/summary`.

**Carbon Components**
- `Rating` or custom star selector, `TextArea`, `DataTable`.

**APIs**
- `POST /tickets/{id}/satisfaction`
- `GET /satisfaction/summary`

**Tests**
- Survey submit success.
- Summary list renders average ratings.

---

## Feature 8: AD Sync (IT Admin)

**Goal**
Admins can sync users by employee IDs.

**Pages**
- `/admin/ad-sync`: input form + results.

**UI Behavior**
- Form submits to `/ad/sync`.
- Show counts and failures.

**Carbon Components**
- `TextArea`, `Button`, `InlineNotification`, `Tag`.

**APIs**
- `POST /ad/sync`

**Tests**
- AD sync returns results and renders counts.

---

## Cross‑Cutting Implementation Details

**Data Layer**
- Use `api-sdk` for all new endpoints via TanStack Query hooks.
- Centralize auth header injection in the SDK client or a fetch wrapper that reads `authStore.token`.

**Shared Components (Design System)**
- `SlaBadge` (priority + countdown + breach)
- `TicketStatusTag`
- `PriorityTag`
- `EmptyState`
- `PageHeader` wrapper for Carbon title + actions
- `InlineError`

**State**
- Server data via React Query.
- UI state local where possible.
- URL search params for filters to allow shareable links.

---

## Test Cases & Scenarios (E2E)

- Sign in: invalid credentials error and valid login redirect.
- Role route guards: employee cannot access `/admin`.
- Ticket creation with KB deflection and acknowledgement loop.
- Ticket list filters by status/priority/category.
- Ticket detail: post message and update status.
- Reassignment by Team Lead.
- On‑call shift create + edit.
- Asset assign/return with history.
- KB create/publish + employee search.
- SLA policy edit persists.
- Satisfaction form submit + admin summary load.
- AD sync results display.

---

## Assumptions & Defaults

- API base URL from `VITE_API_BASE_URL` or `http://localhost:8000`.
- Auth token stored in `authStore` and used for all protected calls.
- Role dashboards are separate routes as selected.
- Keep existing Sign In UI; only wire to API and add route guards.
- KB deflection uses the 409 response flow from `POST /tickets`.
- SLA countdown uses due timestamps from API without re‑calculating business hours in the UI.
