# InSyncHire Frontend Phased Build Plan (F1 – F12)

> **Document Status**: Authoritative Engineering Execution Plan  
> **Structure**: 12 Sequenced Implementation Phases  
> **Classification**: Execution Roadmap & Acceptance Contracts (Task F0)

---

## 1. Execution Principles

1. **Strict Phased Isolation**: Work proceeds strictly one phase at a time. No phase begins until the preceding phase has satisfied all verification gates and received explicit user approval.
2. **Every Async View Satisfies the Mandate**: Every async screen must provide a custom-matching **Loading Skeleton**, **Success State**, **Empty State**, and **Error State with Retry**. Lone spinners on blank pages are prohibited.
3. **Responsive Verification**: Every phase requires automated visual screenshot verification at all four mandate widths: **375px** (Mobile), **768px** (Tablet), **1024px** (Desktop), and **1440px** (Wide Desktop).
4. **Dual-Implementation Adapters**: All backend interactions sit behind TypeScript interfaces (`Http*Api` vs `Mock*Api`). Non-production builds show a discrete "Demo Data" badge when mock data is active.
5. **Zero Token Storage in JS**: No tokens in `localStorage` or `sessionStorage`. All auth relies on `httpOnly`, `SameSite=Strict` cookies.

---

## 2. Master Phase Summary

```
[Phase F1]  Foundation, Design Tokens, Theming Engine & UI Primitives
    │
[Phase F2]  Authentication, Domain Blocking & Multi-Tenant Onboarding
    │
[Phase F3]  Team Invitation Acceptance & FIX-M3 Status Handling
    │
[Phase F4]  Public Marketing Site & SEO Prerendering (SSR)
    │
[Phase F5]  Public Job Board & Cross-Tenant Application Ingestion
    │
[Phase F6]  Candidate Portal, Profile & Document Vault
    │
[Phase F7]  Company Portal: Dashboard & Job Postings CRUD
    │
[Phase F8]  Applicant Pipeline, AI Ranking & Evidence Panel
    │
[Phase F9]  Interview Scheduler & Team Member Management
    │
[Phase F10] Live Collaborative Interview Room & Real-Time AI Co-Pilot
    │
[Phase F11] Post-Interview Scorecard Rubric & PDF Export
    │
[Phase F12] System Admin Console, Observability & Production Hardening
```

---

## 3. Phase Specifications & Acceptance Criteria

---

### Phase F1 — Foundation, Design System, Theming Engine & UI Primitives

#### 1. Objectives & Scope
Scaffold a clean, standalone Angular 19+ application in `frontend/` utilizing Zoneless Change Detection (`provideExperimentalZonelessChangeDetection()`). Implement the core CSS design token system (`tokens.css`), the 6 selectable themes (`themes.css`), Tailwind layout utilities, the single-origin dev proxy (`proxy.conf.json`), and the foundational UI dumb component library.

#### 2. Key Deliverables
- `tokens.css`: 4px base spacing scale, typography tokens (Editorial Serif Newsreader + Sans Inter + Mono JetBrains Mono), elevation shadows, transition curves.
- `themes.css`: 6 complete token palettes (`Light`, `Dark`, `Midnight`, `Warm Paper`, `High Contrast`, `Vivid Aurora`).
- Zero-flash theme hydration script in `index.html`.
- Core Primitives: `ButtonComponent` (variants, loading spinner), `InputComponent` (forms, validation, error/hint), `BadgeComponent` (role, status, signature AI violet sparkle badge), `ModalComponent` (accessible focus trap), `ToastHostComponent` & `ToastService` (top-right stacking, auto-dismiss 4-6s, action button), `SkeletonComponent`, `EmptyStateComponent`, `ErrorStateComponent`, `StreamingTextComponent` (natural typewriter cadence), `DemoBadgeComponent`.
- Chart Theming Engine (`ChartTheme`): Dynamic resolution of CSS custom properties via `getComputedStyle` on init and `ThemeService` signal changes; full WCAG AA palette (>= 4.5:1 text, >= 3:1 graphical boundaries); leader-line right labels for funnel charts; outside-plot line chart legends; aspect-ratio/clamp heights; reduced-motion animation disabling.
- Reusable Data Table (`DataTableComponent`): Typed column definitions, `aria-sort` toggling, selection checkboxes, sticky headers, density controls (`compact`, `comfortable`, `spacious`), skeleton heights matching density, empty/error states, blind-review `CandidateCellComponent`, `EvidenceCellComponent`, and responsive stacked-card view on `< 640px`.
- Interview Round Tracker (`RoundProgressComponent`): `<app-round-progress>` supporting 1 to 10 rounds, auto-scrolling container, compact/horizontal/vertical orientations, accessible ordered list with text summaries, distinct status indicators (check, pulsing ring, danger reject, success hire).
- `JobsApi` contract and `MockJobsApi` state machine matching B2 (interview rounds JSONB, `current_round`, advance, hire, reject, scheduling round validation).
- Dedicated styleguide route `/dev/styleguide` (development only) demonstrating all primitives, charts, data-tables, round trackers, and themes.

#### 3. Acceptance Criteria
- [ ] `npx ng build` compiles with zero warnings or errors under budget (< 250 kB initial bundle).
- [ ] Theme switcher toggles all 6 themes instantly with zero FOUC on page refresh.
- [ ] ECharts instances redraw reactively across all 6 themes with resolved tokens and zero canvas CSS variable leaks.
- [ ] Data table reflows into compact cards on mobile (< 640px) and maintains density padding on desktop.
- [ ] Round progress tracker scales smoothly from 1 to 10 rounds without overflowing page width.
- [ ] Playwright visual screenshots captured at 375px, 768px, 1024px, 1440px, and 2560px.
- [ ] Contrast audit v2 and unit tests pass with 100% success rate.

---

### Phase F2 — Authentication, Domain Blocking & Onboarding

#### 1. Objectives & Scope
Implement the full user authentication and onboarding flow covering company workspace registration, candidate registration, and secure OTP verification with graceful lockout.

#### 2. Key Deliverables
- `AuthStore`, `AuthService`, `AuthApi` (`HttpAuthApi` + `MockAuthApi`).
- Sign In (`/auth/login`): Email/password, remember me checkbox, inline button loading, demo fill pills, direct redirect by role.
- Company Signup (`/auth/signup/company`): Corporate details, real-time public email domain block banner (`public-domains.ts`), auto-slugified subdomain preview (`https://[subdomain].insynchire.com`).
- Candidate Signup (`/auth/signup/candidate`): Personal email accepted, password complexity meter.
- OTP Verification (`/auth/verify-otp`): 6-digit auto-advancing PIN input, working 60s resend timer, 3-attempt 15-minute graceful cooldown card (`429 Too Many Requests`).
- Tenant Selection (`/auth/tenant-select`): Multi-tenant workspace switcher and custom subdomain manual entry.
- Session Expired Modal (`/auth/session-expired`): In-place re-auth preserving form draft data.

#### 3. Acceptance Criteria
- [ ] Typing `recruiter@gmail.com` immediately displays public webmail warning and blocks submission.
- [ ] Typing `alex@stripe.com` displays corporate domain validated banner.
- [ ] 3 failed OTP attempts trigger the calm 15-minute security cooldown card with countdown timer.
- [ ] Candidate signup verification automatically logs in and redirects to `/candidate/dashboard`.
- [ ] Company signup verification displays tenant database provisioning card and redirects to login.
- [ ] All views reflow fluidly without horizontal scroll from 320px to 1440px.

---

### Phase F3 — Team Invitation Acceptance & FIX-M3 Status Handling

#### 1. Objectives & Scope
Build the dedicated team workspace invite acceptance landing page (`/invite/accept`), providing distinct, graceful UI treatments for all four FIX-M3 status codes returned by Tenant Service.

#### 2. Key Deliverables
- Invite Acceptance Landing Page (`/invite/accept`):
  - Reading `token`, `subdomain`, `company`, and `role` from query parameters.
  - Sending `X-Tenant-Subdomain` header and body `{ invite_token, confirm_candidate_to_company_access }`.
- Handling all 4 status code outcomes:
  - `200 OK`: Valid invitation verified card with target organization name, assigned role badge, and "Enter Workspace" button.
  - `410 Gone`: Expired invitation card explaining the 7-day security limit with "Request New Invite" button.
  - `409 Conflict`: Already claimed invitation card with "Sign In Directly" button.
  - `428 Precondition Required`: Candidate account confirmation prompt explaining dual-role privileges (preserving candidate profile while linking corporate membership) with one-click confirmation.
- Interactive scenario demonstration pills for automated and manual verification.

#### 3. Acceptance Criteria
- [ ] All 4 status states (200, 410, 409, 428) render distinct, branded feedback cards.
- [ ] Re-submitting under 428 sends `confirm_candidate_to_company_access: true` and transitions to 200 OK.
- [ ] Automated Playwright tests exercise all 4 states across mobile (375px) and desktop (1440px).

---

### Phase F4 — Public Marketing Site & SEO Prerendering (SSR)

#### 1. Objectives & Scope
Implement the public marketing website with server-side rendering (SSR) and prerendering for fast First Contentful Paint and search engine indexing.

#### 2. Key Deliverables
- Marketing Pages:
  - Home (`/`): Editorial hero, interactive live room interactive preview, 7-stage pipeline cards, security highlights, pricing preview, FAQ accordion, CTA.
  - Features (`/features`): In-depth multi-agent orchestration and guardrails showcase.
  - How It Works (`/how-it-works`): Responsive visual step-by-step pipeline walkthrough.
  - Security (`/security`): Physical DB isolation, RLS, AES-256 encryption, Kafka event bus architecture.
  - Pricing (`/pricing`): Tier comparison matrix with dynamic seat/interview calculator.
  - About (`/about`), Contact (`/contact` with mock inquiry submission).
  - Legal: Privacy Policy (`/privacy`), Terms of Service (`/terms`), Cookie Policy (`/cookie-policy`).
  - 404 Not Found (`/404`), Maintenance Page (`/maintenance`).
- Prerendering configuration in Angular CLI for all public routes.
- OpenGraph meta tags, Twitter card tags, and JSON-LD structured schemas.

#### 3. Acceptance Criteria
- [ ] Public routes are fully prerendered as static HTML at build time.
- [ ] Lighthouse audit scores $\ge 90$ across Performance, Accessibility, Best Practices, and SEO.
- [ ] Layout is completely responsive from 320px to 2560px with touch targets $\ge 44\text{px}$.

---

### Phase F5 — Public Job Board & Application Ingestion

#### 1. Objectives & Scope
Deliver the public candidate job board reading open positions across active tenant databases, alongside the candidate job application submission flow.

#### 2. Key Deliverables
- Public Jobs Board (`/jobs`):
  - Fetches `GET /api/public/jobs`.
  - Instant client-side search by title, department, location, and required skills.
  - Filter pills (Remote, Hybrid, Seniority).
  - Loading skeleton matching job card geometry.
  - Empty search state with one-click filter clear.
- Public Job Detail View (`/jobs/:id`): Full job description, requirements list, company badge, and "Apply Now" button.
- Candidate Application Modal / Drawer:
  - Header `X-Tenant-Id` attached to request.
  - Resume selection dropdown (or file upload).
  - Cover note textarea with character counter.
  - Calls `POST /api/jobs/:id/apply`.
  - Success confirmation screen and toast notification.

#### 3. Acceptance Criteria
- [ ] Public jobs load cleanly from backend or mock adapter.
- [ ] Applying sends `X-Tenant-Id` matching the job's tenant.
- [ ] If candidate is unauthenticated, prompts smooth login/signup modal preserving application draft.
- [ ] Duplicate application returns friendly 409 Conflict alert ("Already applied to this opening").

---

### Phase F6 — Candidate Portal, Profile & Document Vault

#### 1. Objectives & Scope
Implement the unified candidate experience where candidates manage their global profile, resume documents, and track their application progress across all companies.

#### 2. Key Deliverables
- Candidate Dashboard (`/candidate/dashboard`): Active application status cards, upcoming interview notifications, profile completion meter.
- Candidate Profile (`/candidate/profile`): Name, phone, bio, portfolio links, skill tags, saved via `GET/PUT /api/profile`.
- Resume & Document Vault (`/candidate/resumes`): List resumes via `GET /api/profile/resume`, upload resume simulation, set primary resume via `POST /api/profile/resume/select-primary`.
- My Applications Tracker (`/candidate/applications`): Filterable list of applications across tenants, status timeline stepper (Applied, AI Ranked, Shortlisted, Interviewed, Offer).
- My Scheduled Interviews (`/candidate/interviews`): Upcoming interview cards with countdown timer and 1-click room launch button.

#### 3. Acceptance Criteria
- [ ] Profile edits update in real time with inline saving feedback and toast.
- [ ] Selecting a primary resume updates the active badge across all resume cards.
- [ ] Application progress stepper reflects current stage with clear explanatory text.
- [ ] All screens handle empty states with clear CTAs (e.g. "Browse Open Jobs").

---

### Phase F7 — Company Portal: Dashboard & Job Management

#### 1. Objectives & Scope
Build the recruiter and hiring manager workspace for monitoring hiring pipelines, publishing job openings, and managing job lifecycle states.

#### 2. Key Deliverables
- Company Dashboard (`/portal/dashboard`): Key hiring metrics (Open Jobs, Total Applicants, Interviews Scheduled), pipeline funnel overview, recent activity stream.
- Job Postings Management (`/portal/jobs`): High-density data table with sorting, status pills (`OPEN` / `CLOSED`), applicant counters, and action dropdowns.
- Create New Job Opening (`/portal/jobs/new`): Multi-step form for job title, department, location type, description markdown editor, required skills tag builder, and status selector (`POST /api/jobs`).
- Job Details & Edit (`/portal/jobs/:id`): Edit job details, soft-delete / close job opening via `DELETE /api/jobs/:id`.

#### 3. Acceptance Criteria
- [ ] Creating a job immediately updates the job list table.
- [ ] Closing a job soft-updates status to `CLOSED` without deleting applicant history.
- [ ] High-density table scrolls horizontally on its own container on small viewports without breaking body layout.
- [ ] Unsaved changes guard warns users if navigating away from a partially filled job form.

---

### Phase F8 — Applicant Review, AI Ranking & Evidence Panel

#### 1. Objectives & Scope
Deliver the high-throughput applicant evaluation interface featuring InSyncHire's advisory AI ranking scores and transparent evidence drawer.

#### 2. Key Deliverables
- Applicant Review Table (`/portal/jobs/:id/applicants`):
  - Fetches `GET /api/jobs/:id/applicants` (auto-triggers Graph 2 AI ranking on unranked applications).
  - Columns: Candidate Name, Applied Date, Status Badge, Advisory AI Score (`✦ AI Ranked`), Actions.
  - Filter by status (`SUBMITTED`, `SHORTLISTED`, `REJECTED`).
- Advisory AI Score Badge & Treatment: Violet sparkle accent badge (`✦ 94% Match`) distinct from human metrics.
- AI Evidence Drawer: Slide-out panel displaying transparent scoring rationale, skill keyword overlaps, experience calibration, and guardrail verification tags (never bare numbers).
- Recruiter Ranking Decision Controls: "Approve AI Ranking" (`POST /jobs/:id/ranking/approve` [MOCK]) and "Reject" buttons.
- Candidate Advance / Reject Actions: "Advance Candidate" modal (`POST /applications/:id/advance`) and "Reject Candidate" modal with reason textarea (`POST /applications/:id/reject`).

#### 3. Acceptance Criteria
- [ ] Recruiter can inspect full evidence breakdown for every candidate.
- [ ] Approving or rejecting the AI ranking updates the status and fires confirmation toast.
- [ ] Advancing or rejecting an applicant updates the table row state immediately.
- [ ] Drawer slides smoothly from right on desktop, converts to bottom sheet on mobile.

---

### Phase F9 — Interview Scheduling & Team Management

#### 1. Objectives & Scope
Implement technical interview scheduling with multi-interviewer assignment, staff calendar management, and team member role administration.

#### 2. Key Deliverables
- Schedule Interview View (`/portal/interviews/schedule`):
  - Job opening & candidate picker.
  - Multi-select for interviewers and optional observers (`interviewer_ids`, `observer_ids`).
  - DateTime picker with local timezone conversion.
  - Calls `POST /api/interviews/schedule`.
- Company Interview Schedule Calendar (`/portal/interviews`): Calendar and agenda list view of all upcoming interview sessions with participant avatars and room links.
- Team Members & Invites Management (`/portal/members`):
  - Member roster table with role badges (`company_admin`, `recruiter`, `interviewer`, `observer`).
  - Invite Team Member Modal: corporate email input, role radio group, calls `POST /api/tenant/invites`.
  - Pending invites list with expiration timestamps.
- Workspace Settings (`/portal/settings`): Subdomain preview, organization name, corporate domain whitelist.

#### 3. Acceptance Criteria
- [ ] Scheduling an interview validates that at least one interviewer is assigned.
- [ ] Member invite modal prevents inviting consumer webmail addresses (`@gmail.com`).
- [ ] Success toast displays confirmation when interview is scheduled or invite is dispatched.

---

### Phase F10 — Live Collaborative Interview Room & Real-Time AI Co-Pilot

#### 1. Objectives & Scope
Build the flagship real-time collaborative coding room. Integrates Monaco code editor, WebSocket communication, multi-role chat, debounced code synchronization, and the interviewer-only AI Co-Pilot feed.

#### 2. Key Deliverables
- Pre-Room Hardware & Device Check: Camera, microphone, and browser readiness check before joining.
- Join Handshake: Calls `POST /api/interviews/:id/join` to obtain `room_token` and `ws_connect_token`.
- Live Collaborative Room Layout (`/interview/:id/room`):
  - **Desktop (3-Column Layout)**: Left Problem Pane, Center Monaco Editor & Terminal, Right Chat & Co-Pilot Drawer.
  - **Mobile (Bottom Tabs Layout)**: Pinned top control bar, bottom tabs for Editor, Problem, Chat, and Co-Pilot.
- Monaco Code Editor: Lazy-loaded, syntax highlighting (Python, TypeScript, Go, Java, C++), auto-indent, line numbers.
- Real-Time WebSocket Relay:
  - `code_update`: Debounced broadcast of code changes with snapshot indices.
  - `chat`: Multi-user chat with role badges (Candidate, Interviewer, Observer).
- **Interviewer-Only AI Co-Pilot Feed**:
  - `code_analyzed`: Real-time time & space algorithmic complexity badges.
  - `copilot_suggestion`: Tailored follow-up questions and test edge cases.
  - `integrity_flagged`: Discrete tab-switch and paste-burst notifications.
  - `human_approval_required`: Modal prompt for question injection or phase transitions.
- Session Controls: Phase transition trigger, End Session confirmation modal (`POST /api/interviews/end_session`).

#### 3. Acceptance Criteria
- [ ] Monaco editor reflows cleanly without breaking window scroll.
- [ ] AI Co-Pilot events are strictly invisible to the candidate socket.
- [ ] Simulating WebSocket disconnect immediately shows subtle orange reconnection bar and auto-reconnects with exponential backoff.
- [ ] Observer role cannot type in chat or edit code.
- [ ] Ending session transitions all participants to completed state.

---

### Phase F11 — Post-Interview Scorecards & Evaluation Workflow

#### 1. Objectives & Scope
Implement the post-interview evaluation interface featuring dimensional scoring rubrics, evidence citations, recruiter approval workflow, and printable PDF generation.

#### 2. Key Deliverables
- Scorecard Review Screen (`/portal/interviews/:id/scorecard`):
  - Fetches `GET /api/interviews/scorecards/:id` or `GET /api/interviews/:session_id/scorecard` (MOCK).
  - Overall Recommendation Banner (`STRONG_YES`, `YES`, `LEANING_NO`, `NO`).
  - Dimensional Rubric Breakdown (Problem Solving, Code Quality, System Architecture, Communication, Integrity).
  - Verbatim Evidence Citations linking scores to specific code snapshots or interview dialogue.
  - Scorecard Approval Action: "Approve Scorecard" button (`POST /api/interviews/scorecards/:id/approve` [MOCK]).
- Printable PDF Export View (`/portal/interviews/:id/scorecard/pdf`):
  - Clean executive summary print stylesheet.
  - Direct download trigger for backend-generated PDF via `GET /api/interviews/scorecards/:id/pdf` (MOCK).

#### 3. Acceptance Criteria
- [ ] Scorecard displays dimensional breakdown with visual progress bars.
- [ ] Approving the scorecard sets `is_final = true` and updates status badge.
- [ ] PDF export button initiates direct file download with correct filename (`scorecard_[id].pdf`).
- [ ] Printable stylesheet prints cleanly on standard US Letter / A4 paper.

---

### Phase F12 — System Admin Console, Observability & Production Hardening

#### 1. Objectives & Scope
Build the global platform administration console for `system_admin`, integrate end-to-end observability, and execute production build optimization.

#### 2. Key Deliverables
- System Admin Overview (`/admin/overview`): Real-time counter metrics (Total Tenants, Active Jobs, Total Interviews, System Errors, Guardrail Blocks) via `GET /api/admin/overview`.
- Tenants Roster & Inspector (`/admin/tenants`, `/admin/tenants/:id`): Filterable tenant table with status, plan, user counts, and database connection status.
- AI Guardrails & Safety Monitor (`/admin/guardrails`): Summary metrics (blocked vs flagged), rule breakdown chart, granular guardrail event logs.
- System Error Logs (`/admin/errors`): Error log table with filter by service name and stack trace modal.
- Immutable Audit Trail (`/admin/audit`): Kafka event ledger with JSON payload inspector.
- Kafka Consumer Lag Monitor (`/admin/kafka-lag`): Topic lag offsets and consumer health.
- Global Command Palette (`Ctrl+K`): Instant keyboard search across routes, jobs, and candidate records.
- Production Hardening:
  - Multi-stage Dockerfile + Nginx gateway configuration.
  - Strict Content Security Policy (CSP) headers without inline scripts.
  - Bundle size budgets enforcement ($\le 350\text{kB}$ initial total).
  - CI verification suite: lint, typecheck, unit tests, Playwright visual tests, Axe a11y audit.

#### 3. Acceptance Criteria
- [ ] Admin console routes are strictly inaccessible to non-`system_admin` users (redirects to unauthorized).
- [ ] Command Palette (`Ctrl+K`) opens smoothly and navigates routes with arrow keys.
- [ ] Production build satisfies all bundle budgets.
- [ ] Docker container starts up cleanly and serves the application over Nginx.
- [ ] Zero Axe accessibility violations across all screens.
