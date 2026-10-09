# InSyncHire Frontend Screen Inventory

> **Document Status**: Complete Screen Inventory Specification  
> **Application Scope**: Public Marketing, Auth, Candidate Portal, Company Portal, Live Room, Scorecards, Admin Console  
> **Classification**: Authoritative UI Inventory (Task F0)

---

## 1. Overview & Classification Matrix

This document catalogs every distinct screen in the InSyncHire platform. Every asynchronous screen is strictly designed to handle four primary states (**Loading Skeleton**, **Success**, **Empty State**, and **Error State with Retry**) plus any domain-specific boundary conditions.

### Role Key & Permissions Notice
- `anon`: Unauthenticated Anonymous Visitor
- `candidate`: Registered Candidate with global account. **Note**: Candidate role is derived from `GET /auth/me` where `account_type == "candidate"`, not from tenant claims.
- `interviewer`: Company Interviewer (technical staff). **Permission restriction**: Interviewer and Observer roles *cannot* call `/jobs` management endpoints; access is restricted to assigned interview rooms.
- `observer`: Company Observer (read-only live room participant). **Permission restriction**: Same as interviewer; cannot access `/jobs`.
- `recruiter`: Company Recruiter (talent acquisition staff; manages jobs, applicants, interviews).
- `company_admin`: Company Workspace Administrator (full tenant scope).
- `system_admin`: InSyncHire Platform Super-Administrator.
- `staff`: Union of `interviewer`, `recruiter`, `company_admin`.

---

## 2. Public Marketing Site (Prerendered SSR)

| # | Screen Name | Route | Roles Allowed | Real Backend Endpoints Used | Mocked Endpoints / Data | Key States Handled |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| **P1** | **Homepage & Product Tour** | `/` | `anon`, all | None (Static SSR) | Interactive live room simulator (demo script) | Success, Motion-reduced, Video fallback |
| **P2** | **Features & Capability Showcase** | `/features` | `anon`, all | None | Interactive AI Guardrail simulation | Success, Interactive tab switches |
| **P3** | **How It Works (7-Stage Pipeline)** | `/how-it-works` | `anon`, all | None | Pipeline interactive diagram | Success, Responsive vertical timeline |
| **P4** | **Security, RLS & Trust Center** | `/security` | `anon`, all | None | None | Success, Architecture compliance badges |
| **P5** | **Pricing & Tier Calculator** | `/pricing` | `anon`, all | None | Dynamic tier slider calculation | Success, Currency switcher (USD/EUR) |
| **P6** | **About & Mission** | `/about` | `anon`, all | None | None | Success, Team grid |
| **P7** | **Contact & Sales Inquiry** | `/contact` | `anon`, all | None | `POST /api/public/contact` (Mock adapter) | Idle, Submitting, Success banner, Field errors |
| **P8** | **Public Jobs Board** | `/jobs` | `anon`, all | `GET /api/public/jobs` | Search & skill filtering (client-side) | Loading (Job card skeletons), Success, Zero jobs found, Service offline |
| **P9** | **Public Job Detail & Share** | `/jobs/:id` | `anon`, all | `GET /api/public/jobs` (scan by ID) | Direct application redirect | Loading (Job detail skeleton), Success, Job closed/not found, Social share modal |
| **P10**| **Privacy Policy** | `/privacy` | `anon`, all | None | None | Success, Table of contents jump links |
| **P11**| **Terms of Service** | `/terms` | `anon`, all | None | None | Success, Version timestamp banner |
| **P12**| **Cookie Policy & Disclosures** | `/cookie-policy`| `anon`, all | None | None | Success, Consent preferences modal |
| **P13**| **404 Not Found** | `/404` (and `**`) | `anon`, all | None | None | Visual illustration, Helpful navigation links |
| **P14**| **System Maintenance** | `/maintenance` | `anon`, all | None | None | Status indicator, Estimated restoration |

---

## 3. Authentication & Onboarding

| # | Screen Name | Route | Roles Allowed | Real Backend Endpoints Used | Mocked Endpoints / Data | Key States Handled |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| **A1** | **Sign In** | `/auth/login` | `anon` | `POST /api/auth/login` | None | Idle, Submitting (button spinner), Invalid credentials (401), Inactive account (403), Demo fill pills |
| **A2** | **Company Workspace Signup** | `/auth/signup/company` | `anon` | `POST /api/signup/company` | Live client domain blocklist (`public-domains.ts`) | **Note**: Company signup does NOT log user in directly; redirects to `/auth/verify-otp`. Real-time public email block warning, Subdomain auto-slug, Submitting, MX DNS error (400) |
| **A3** | **Candidate Account Signup** | `/auth/signup/candidate`| `anon` | `POST /api/signup/candidate` | None | Idle, Password complexity meter, Submitting, Email already exists (400) |
| **A4** | **OTP Verification Screen** | `/auth/verify-otp` | `anon` | `POST /api/signup/company/verify-otp`, `POST /api/signup/candidate/verify-otp` | None | 6-digit auto-advance input, 60s cooldown countdown, 3-attempt 15m lockout card (429), Provisioning card |
| **A5** | **Workspace Context Selector** | `/auth/tenant-select` | `company_admin`, `recruiter`, `interviewer` | `GET /api/tenant/workspaces`, `POST /api/tenant/select` | None | Multi-tenant organization list, Custom subdomain manual entry, Submitting, No membership (403) |
| **A6** | **Team Invite Acceptance** | `/invite/accept` | `anon`, all | `POST /api/tenant/invites/accept` (header `X-Tenant-Subdomain`) | None | **Note**: Acceptance requires active authentication; unauthenticated users redirect to login/signup preserving invite token query param. States: 200 OK (verified success), 410 Gone (expired > 7d), 409 Conflict (already used), 428 Precondition (candidate confirmation prompt) |
| **A7** | **Session Expired Re-auth** | `/auth/session-expired` (Modal) | All | `POST /api/auth/login`, `POST /api/auth/refresh` | None | In-place modal preserving draft forms, Fingerprint mismatch alert |
| **A8** | **Forgot Password Request** | `/auth/forgot-password`| `anon` | None (Flagged backend gap) | `POST /api/auth/forgot-password` (Mock adapter) | Idle, Submitting, Link dispatched notice |

---

## 4. Candidate Portal (`/candidate/*`)

| # | Screen Name | Route | Roles Allowed | Real Backend Endpoints Used | Mocked Endpoints / Data | Key States Handled |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| **C1** | **Candidate Dashboard** | `/candidate/dashboard` | `candidate` | `GET /api/profile` | Aggregated upcoming interviews & applications (Mock) | Loading skeleton, Active stats overview, Upcoming interview banner, Empty state |
| **C2** | **Candidate Profile & Skills** | `/candidate/profile` | `candidate` | `GET /api/profile`, `PUT /api/profile` | None | Loading skeleton, In-place form edit, Saving spinner, Validation errors, Success toast |
| **C3** | **Resume & Document Vault** | `/candidate/resumes` | `candidate` | `GET /api/profile/resume`, `POST /api/profile/resume`, `POST /api/profile/resume/select-primary` | Simulated file upload (Mock S3/storage handler) | Loading list, Resume cards, Primary badge, Delete confirmation, Empty resume state |
| **C4** | **My Job Applications** | `/candidate/applications`| `candidate` | None (Flagged backend gap) | `GET /api/candidate/applications` (Mock adapter) | Loading table skeleton, Filter by status, Round progress compact indicator (`Round X of N`), Empty application state, Error banner |
| **C5** | **Application Progress Detail**| `/candidate/applications/:id`| `candidate` | `GET /api/jobs/:job_id/my-application` (header `X-Tenant-Id`) | Timeline stage history (Mock) | Loading skeleton, `<app-round-progress>` multi-stage tracker (Application review, 1..N interview rounds, Decision; states: completed, pulsing current, rejected-here, hired) |
| **C6** | **My Scheduled Interviews** | `/candidate/interviews` | `candidate` | None (Flagged backend gap) | `GET /api/candidate/interviews` (Mock adapter) | Countdown timer card, Round number & type badge (e.g. `Round 2: Live Coding`), 1-click "Launch Interview Room" button, Empty state |

---

## 5. Company Workspace Portal (`/portal/*`)

| # | Screen Name | Route | Roles Allowed | Real Backend Endpoints Used | Mocked Endpoints / Data | Key States Handled |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| **R1** | **Company Portal Dashboard** | `/portal/dashboard` | `recruiter`, `company_admin` | None (Reporting aggregate) | `GET /api/portal/dashboard-kpis` (Mock adapter) | Loading KPI skeletons, Active job metrics, Candidate funnel chart, Quick-action pills |
| **R2** | **Job Postings Management** | `/portal/jobs` | `recruiter`, `company_admin` | `GET /api/jobs` | None | High-density data table, Status pills (OPEN/CLOSED), Close job modal, Empty state. **Note**: Interviewer/observer forbidden. |
| **R3** | **Create New Job Opening** | `/portal/jobs/new` | `company_admin`, `recruiter` | `POST /api/jobs` | None | Multi-step form, Dynamic skill tag builder, **Interactive Interview Round Builder** (1..10 contiguous rounds, name, type, duration 15-240m, description), Submitting button state, Field validation errors |
| **R4** | **Job Opening Edit / View** | `/portal/jobs/:id` | `recruiter`, `company_admin` | `GET /api/jobs/:id`, `PUT /api/jobs/:id`, `DELETE /api/jobs/:id` | None | Loading skeleton, In-place updates, Round append & duration editing (respecting B2 immutability when applications exist), Close job confirmation modal, Unsaved changes guard. **Note**: Interviewer/observer forbidden. |
| **R5** | **Applicant List & AI Ranking**| `/portal/jobs/:id/applicants`| `recruiter`, `company_admin` | `GET /api/jobs/:id/applicants`, `POST /api/applications/:id/advance`, `POST /api/applications/:id/hire`, `POST /api/applications/:id/reject` | `POST /api/jobs/:id/ranking/approve` (MOCK), `POST /api/jobs/:id/ranking/reject` (MOCK), Candidate identity blind-review resolver (Mock) | High-density applicant table, Current Round column (`Round X of N`), "Advance to Round N" action, "Hire" action at final round, Advisory AI Score badge (`✦ AI Ranked`), AI Evidence drawer, Advance/Reject modal |
| **R6** | **Applicant Dossier & Notes** | `/portal/jobs/:id/applicants/:app_id`| `recruiter`, `company_admin` | `GET /api/jobs/:id/applicants` (lookup by ID) | Resume content viewer (Mock file preview) | Resume PDF view, Candidate cover note, `<app-round-progress>` visual timeline, Schedule interview button |
| **R7** | **Schedule Interview Session** | `/portal/interviews/schedule`| `company_admin`, `recruiter` | `POST /api/interviews/schedule` | User directory selector (`GET /api/tenant/users` mock) | Candidate picker, **Round Selector** (validating 1 <= round <= job rounds and matching candidate current_round), Multi-interviewer multi-select, Timezone selector, Validation errors |
| **R8** | **Interview Schedule Calendar** | `/portal/interviews` | `staff` | None (Flagged backend gap) | `GET /api/portal/interviews` (Mock adapter) | Calendar/list view toggle, Interview status badges (SCHEDULED, IN_PROGRESS, COMPLETED) |
| **R9** | **Team Members & Invites** | `/portal/members` | `company_admin` | `POST /api/tenant/invites` | Member roster listing (`GET /api/tenant/members` mock) | Active member list, Role change modal, Invite team member modal with domain validation |
| **R10**| **Workspace Settings & Domain**| `/portal/settings` | `company_admin` | None (Flagged backend gap) | `GET/PUT /api/tenant/settings` (Mock adapter) | Subdomain configuration, Company branding, Allowed domain rules, Danger zone |

---

## 6. Live Interview Room (`/interview/:id/room`)

| # | Screen Name | Route | Roles Allowed | Real Backend Endpoints Used | Real-Time WebSocket Frames | Key States Handled |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| **L1** | **Live Interview Lobby / Join**| `/interview/:id/room` (pre-connect) | `candidate`, `staff` | `POST /api/interviews/:id/join` | None | Device check (mock mic/cam UI), Join button, Token generation spinner |
| **L2** | **Live Collaborative Coding Room**| `/interview/:id/room` (active) | `candidate`, `interviewer`, `observer`, `recruiter` | `GET /api/interviews/:id` | WebSocket `/ws/interviews/:id?token=...`<br>Frames: `code_update`, `chat`, `agent_event`, `integrity_event`, `question_request`, `phase_transition_request`, `human_decision`, `end_session` | **Responsive 3-Column Desktop / Mobile Bottom Sheets**:<br>- Monaco code editor with syntax highlighting (Desktop/Tablet) / CodeMirror 6 (Mobile)<br>- Real-time code relay with debounced sync<br>- Collaborative chat room with role labels<br>- AI Co-Pilot drawer (Interviewer-only)<br>- Integrity violation alerts (Interviewer-only)<br>- Human approval modal (Question / Scorecard)<br>- Reconnecting banner with jitter retry<br>- End session confirmation modal<br>- Labeled non-functional mock video tiles (never calls getUserMedia) |

---

## 7. Post-Interview Scorecards (`/portal/interviews/:id/scorecard`) — [MOCK BACKEND]

| # | Screen Name | Route | Roles Allowed | Real Backend Endpoints Used | Mocked Endpoints / Data | Key States Handled |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| **S1** | **Scorecard Review & Approval**| `/portal/interviews/:id/scorecard`| `staff` | None (Backend not built - MOCK) | `GET /api/interviews/scorecards/:scorecard_id`, `GET /api/interviews/:session_id/scorecard`, `POST /api/interviews/scorecards/:scorecard_id/approve` | Dimensional rubric grid (Code, Architecture, Communication, Integrity), Evidence citations, Human approval/reject action, Approved state |
| **S2** | **Scorecard Printable PDF Export**| `/portal/interviews/:id/scorecard/pdf`| `staff` | None (Backend not built - MOCK) | `GET /api/interviews/scorecards/:scorecard_id/pdf` | Clean print preview layout, PDF stream download trigger, Error fallback |

---

## 8. System Administration Console (`/admin/*`) — [MOCK BACKEND]

| # | Screen Name | Route | Roles Allowed | Real Backend Endpoints Used | Mocked Endpoints / Data | Key States Handled |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| **M1** | **Admin System Overview** | `/admin/overview` | `system_admin` | None (Backend not built - MOCK) | `GET /api/admin/overview` | Real-time counters (tenants, jobs, interviews, errors, guardrail blocks), Active agent roster |
| **M2** | **Tenants & Subscription Roster**| `/admin/tenants` | `system_admin` | None (Backend not built - MOCK) | `GET /api/admin/tenants` | Filterable tenant table (status, plan, user counts), Pagination controls, Empty state |
| **M3** | **Tenant Deep-Dive Inspector** | `/admin/tenants/:id` | `system_admin` | None (Backend not built - MOCK) | `GET /api/admin/tenants/:tenant_id` | Loading skeleton, Detailed tenant stats, Active jobs, Application counters |
| **M4** | **AI Guardrails & Safety Monitor**| `/admin/guardrails`| `system_admin` | None (Backend not built - MOCK) | `GET /api/admin/guardrails`, `GET /api/admin/guardrails/logs` | Guardrail summary metrics (blocked vs flagged), Rule frequency distribution, Granular event log stream |
| **M5** | **Platform Error Logs & Traces**| `/admin/errors` | `system_admin` | None (Backend not built - MOCK) | `GET /api/admin/errors` | Filterable error log table (service_name, error_type), Trace ID modal, Stack trace viewer |
| **M6** | **Immutable Audit Trail** | `/admin/audit` | `system_admin` | None (Backend not built - MOCK) | `GET /api/admin/audit-trail` | Kafka event audit ledger, Actor user ID filtering, JSON payload inspector |
| **M7** | **Kafka Message Lag Monitor** | `/admin/kafka-lag` | `system_admin` | None (Backend not built - MOCK) | `GET /api/admin/kafka-lag` | Real-time topic offset tracking, Consumer lag alerts, Refresh pulse indicator |

---

## 9. Global Overlays & Modals

| # | Screen / Overlay Name | Trigger Mechanism | Roles Allowed | Real Backend Endpoints Used | Mocked Endpoints / Data | Key States Handled |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| **O1** | **Command Palette (Ctrl+K)** | Shortcut `Ctrl+K` / Search bar | All | None | Client-side fuzzy search across routes, jobs, and candidates | Keyboard navigation, Empty search results, Instant route transitions |
| **O2** | **Notifications Dropdown** | Bell icon in top nav | All | None (Flagged backend gap) | `GET /api/notifications` (Mock adapter) | Unread notification badges, Read/unread toggle, Clear all action, Empty tray |
| **O3** | **User Preferences Modal** | Avatar menu -> Preferences | All | None | LocalStorage preference sync | 6 theme tiles preview, Motion toggle, Density selector, Keybinding cheat sheet |
| **O4** | **Global Toast Container** | `ToastService.push(...)` | All | None | None | Top-right stacking, Auto-dismiss (4-6s), Action button ("View", "Undo"), Screen reader announcement |
| **O5** | **Offline Banner & Reconnect** | `window.addEventListener('offline')`| All | None | None | Top sticky orange alert, Instant auto-dismiss upon reconnection |
