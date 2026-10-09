# InSyncHire Backend Gaps & Contract Enhancements Specification

> **Document Status**: Authoritative Gap Analysis & Proposed API Contracts  
> **Audience**: Backend Engineering Team, Frontend Architecture Team  
> **Classification**: Architectural Gap Report (Task F0)

---

## 1. Overview & Policy on Mocking

Per the project architectural policy, **no missing backend capability is ever silently faked or hardcoded in frontend UI components**. Every capability that does not exist in the current backend sits behind a typed TypeScript interface (e.g. `JobsApi`, `ProfileApi`, `InterviewApi`) with two concrete implementations:
1. `Http*Api` (Production HTTP client communicating with backend microservices)
2. `Mock*Api` (Typed, deterministic in-memory adapter for standalone development & review)

When an interface is served by a mock adapter in non-production builds, a visible and tasteful **Demo Data Badge** is rendered in the global status bar.

The following table categorizes all identified backend gaps ranked in order of severity.

---

## 2. Gap Ranking & Severity Matrix

| Rank | Severity | Gap Name | Target Service | Frontend Impact | Proposed Endpoint / Status |
| :--- | :--- | :--- | :--- | :--- | :--- |
| **G1** | **SEV-1 (RESOLVED)** | **Restore Identity on Page Reload (`/auth/me`)** | Auth Service (8001) | Resolved in Backend B1: restores user identity and tenant context on F5 | `GET /auth/me`, `GET /tenant/workspaces` (BUILT) |
| **G2** | **SEV-2 (HIGH)** | **Tenant User Directory for Interview Scheduling** | Tenant Service (8002) | Recruiters cannot select interviewers by name/email; UUIDs unknown | `GET /tenant/users` |
| **G3** | **SEV-2 (HIGH)** | **Candidate Applications List Across Tenants** | User Profile Service (8003) | Candidates cannot view their submitted applications on dashboard | `GET /profile/applications` |
| **G4** | **SEV-2 (HIGH)** | **User Interview Schedule List (Staff & Candidate)** | Interview Service (8005) | No calendar or list view of upcoming/past interview sessions | `GET /interviews/my` |
| **G5** | **SEV-2 (HIGH)** | **Tenant Members & Pending Invites Roster** | Tenant Service (8002) | Company admins cannot view active team members or pending invites | `GET /tenant/members`, `GET /tenant/invites` |
| **G6** | **SEV-2 (HIGH)** | **Direct Multipart Resume File Upload** | User Profile Service (8003) | Candidates cannot upload a PDF/DOCX file directly from browser | `POST /profile/resume/upload` |
| **G7** | **SEV-3 (MEDIUM)** | **In-App Notifications Query & Read Status** | User Profile Service (8003) | Notification bell cannot display or mark in-app notifications read | `GET /profile/notifications`, `POST /profile/notifications/{id}/read` |
| **G8** | **SEV-3 (MEDIUM)** | **Tenant Branding & Workspace Settings** | Tenant Service (8002) | Company settings page cannot save workspace preferences or logo | `GET/PUT /tenant/settings` |
| **G9** | **SEV-3 (MEDIUM)** | **Forgot Password & Password Reset Flow** | Auth Service (8001) | Users who forget their password have no recovery mechanism | `POST /auth/forgot-password`, `POST /auth/reset-password` |
| **G10**| **SEV-3 (MEDIUM)** | **Public Contact Form Ingestion** | Job/Auth Service | Marketing contact inquiries cannot be submitted | `POST /public/contact` |
| **G11**| **SEV-4 (LOW)** | **WebRTC / SFU Video & Audio Relay** | Interview Service (8005) | Video/voice panels in live room are simulated placeholders | Labeled non-functional tile (no getUserMedia) |
| **G12**| **SEV-4 (LOW)** | **True Yjs CRDT Multi-Cursor Code Sync** | Interview Service (8005) | Code relay uses whole-document last-write-wins sync | Yjs WebSocket Provider |
| **G13**| **SEV-4 (LOW)** | **Token-Level LLM Streaming Output** | Agent / Interview Service | AI responses appear monolithic rather than streaming token-by-token | Server-Sent Events (SSE) / WS Stream |
| **G14**| **SEV-2 (HIGH)** | **Invite Email Has No Link / Plaintext Token** | Tenant Service (8002) | `POST /tenant/invites` does not return invite URL; frontend needs link generation | `POST /tenant/invites` response with link / mock link |
| **G15**| **SEV-3 (MEDIUM)** | **Applicant Full Names Missing from AI Ranking** | Job / User Profile Service | `GET /jobs/:id/applicants` lacks user full_names | Default to Blind-Review Mode (`Applicant #N`) |
| **G16**| **SEV-2 (RESOLVED B2)**| **Interview Rounds per Job & Application Progress** | Job & Interview Services (8004, 8005) | Job openings need configurable interview rounds, application progress tracking, and round-bound interview scheduling | JSONB `interview_rounds`, `current_round`, `POST /applications/{id}/advance`, `POST /applications/{id}/hire`, `POST /applications/{id}/reject` |

---

## 3. Detailed Gap Specifications & Proposed Contracts

### G1. SEV-1: Restore Identity on Page Reload (`GET /auth/me`)

#### The Problem:
The backend sets `insynchire_access` and `insynchire_refresh` as `httpOnly` cookies. Client-side JavaScript cannot read `httpOnly` cookies. When a user presses F5 or opens the application, Angular boots up with zero user state in memory. Without an endpoint to validate the active cookie and return user profile details, the frontend cannot restore route guards or display the user's name and role without forcing an explicit re-login.

#### Proposed Endpoint:
`GET /auth/me`  
**Authentication**: Required via cookie (`insynchire_access`). Checks fingerprint.

#### Proposed Response (`200 OK`):
```json
{
  "user_id": "9b1deb4d-3b7d-4bad-9bdd-2b0d7b3dcb6d",
  "email": "sarah.connor@acmerobotics.io",
  "full_name": "Sarah Connor",
  "account_type": "company_user",
  "is_email_verified": true,
  "active_tenant": {
    "tenant_id": "a3b2c1d0-1234-5678-9abc-def012345678",
    "subdomain": "acmerobotics",
    "company_name": "Acme Robotics Inc",
    "role": "company_admin"
  },
  "available_tenants": [
    {
      "tenant_id": "a3b2c1d0-1234-5678-9abc-def012345678",
      "subdomain": "acmerobotics",
      "company_name": "Acme Robotics Inc",
      "role": "company_admin"
    },
    {
      "tenant_id": "b4c3d2e1-5678-90ab-cdef-1234567890ab",
      "subdomain": "quantumai",
      "company_name": "Quantum AI Labs",
      "role": "interviewer"
    }
  ]
}
```

#### Interim Frontend Mock Adapter Behavior:
`MockAuthApi` persists a simulated session in memory (synchronized with an encrypted session key in `sessionStorage` purely for dev reload simulation). It returns mock user profiles matching whichever quick-demo pill was selected (`Candidate`, `Recruiter`, or `Admin`).

---

### G2. SEV-2: Tenant User Directory for Interview Scheduling (`GET /tenant/users`)

#### The Problem:
`POST /interviews/schedule` in `InterviewService` requires:
```json
{
  "job_id": "uuid",
  "application_id": "uuid",
  "candidate_user_id": "uuid",
  "interviewer_ids": ["uuid1", "uuid2"],
  "observer_ids": ["uuid3"],
  "scheduled_at": "ISO8601"
}
```
Currently, there is no endpoint in `TenantService` to retrieve the roster of staff members belonging to the current tenant. The recruiter UI cannot populate an interviewer selection dropdown without knowing the `user_id`s.

#### Proposed Endpoint:
`GET /tenant/users?role=interviewer`  
**Authentication**: Required (`company_admin`, `recruiter`).

#### Proposed Response (`200 OK`):
```json
[
  {
    "user_id": "c1a2b3c4-d5e6-7f8a-9b0c-1d2e3f4a5b6c",
    "email": "alex.chen@acmerobotics.io",
    "full_name": "Alex Chen",
    "role": "interviewer",
    "status": "ACTIVE"
  },
  {
    "user_id": "d2e3f4a5-b6c7-8f9a-0b1c-2d3e4f5a6b7c",
    "email": "elena.rostova@acmerobotics.io",
    "full_name": "Elena Rostova",
    "role": "interviewer",
    "status": "ACTIVE"
  }
]
```

#### Interim Frontend Mock Adapter Behavior:
`MockTenantApi.listUsers()` returns a typed roster of 6 engineers with realistic names, roles, and avatar initials.

---

### G3. SEV-2: Candidate Applications List Across Tenants (`GET /profile/applications`)

#### The Problem:
`JobService` provides `GET /jobs/{id}/my-application`, which requires the candidate to provide both `job_id` and the specific company's `X-Tenant-Id`. When a candidate visits `/candidate/applications`, there is no unified endpoint to list all jobs applied to across multiple organizations.

#### Proposed Endpoint:
`GET /profile/applications` (in User Profile Service, querying `users_db.user_applications_index`).  
**Authentication**: Candidate only (`account_type === 'candidate'`).

#### Proposed Response (`200 OK`):
```json
[
  {
    "application_id": "7f8a9b0c-1d2e-3f4a-5b6c-7d8e9f0a1b2c",
    "job_id": "3f4a5b6c-7d8e-9f0a-1b2c-3d4e5f6a7b8c",
    "tenant_id": "a3b2c1d0-1234-5678-9abc-def012345678",
    "company_name": "Acme Robotics Inc",
    "job_title": "Senior Distributed Systems Engineer",
    "applied_at": "2026-09-28T14:30:00Z",
    "status": "SHORTLISTED",
    "stage": "STAGE_5_INTERVIEW_SCHEDULED"
  }
]
```

---

### G4. SEV-2: User Interview Schedule List (`GET /interviews/my`)

#### The Problem:
`InterviewService` provides `GET /interviews/{session_id}`, which retrieves a single interview by ID. Neither candidates nor staff members have an endpoint to view their upcoming calendar of scheduled interviews.

#### Proposed Endpoint:
`GET /interviews/my?status=UPCOMING`  
**Authentication**: Any authenticated user. Returns sessions where `user_id` matches `candidate_user_id` or appears in `interviewer_ids`/`observer_ids`.

#### Proposed Response (`200 OK`):
```json
[
  {
    "session_id": "11223344-5566-7788-99aa-bbccddeeff00",
    "tenant_id": "a3b2c1d0-1234-5678-9abc-def012345678",
    "company_name": "Acme Robotics Inc",
    "job_title": "Staff Backend Engineer",
    "scheduled_at": "2026-10-10T15:00:00Z",
    "duration_minutes": 60,
    "status": "SCHEDULED",
    "role_in_session": "interviewer",
    "candidate_name": "Marcus Aurelius"
  }
]
```

---

### G5. SEV-2: Tenant Members & Pending Invites Roster (`GET /tenant/members`)

#### The Problem:
Company admins can invite team members via `POST /tenant/invites`, but `TenantService` has no endpoint to retrieve the roster of existing members or view pending invites that have not yet been accepted.

#### Proposed Endpoints:
- `GET /tenant/members`
- `GET /tenant/invites`
- `DELETE /tenant/invites/{invite_id}`

#### Proposed Response (`200 OK` for `/tenant/members`):
```json
[
  {
    "membership_id": "55667788-99aa-bbcc-ddee-ff0011223344",
    "user_id": "c1a2b3c4-d5e6-7f8a-9b0c-1d2e3f4a5b6c",
    "full_name": "Alex Chen",
    "email": "alex.chen@acmerobotics.io",
    "role": "interviewer",
    "joined_at": "2026-08-15T09:00:00Z",
    "is_active": true
  }
]
```

---

### G6. SEV-2: Direct Multipart Resume File Upload (`POST /profile/resume/upload`)

#### The Problem:
`User Profile Service` has `POST /profile/resume` which accepts:
```json
{
  "file_url": "https://storage.insynchire.com/resumes/12345.pdf",
  "parsed_data": {},
  "is_primary": true
}
```
There is no HTTP endpoint to accept a `multipart/form-data` binary upload (PDF/DOCX) from the candidate's browser, store it in object storage (MinIO/S3), and extract its initial text.

#### Proposed Endpoint:
`POST /profile/resume/upload`  
**Content-Type**: `multipart/form-data`  
**Body**: `file: File (PDF, DOCX <= 10MB)`

#### Proposed Response (`201 CREATED`):
```json
{
  "resume_id": "8899aabb-ccdd-eeff-0011-223344556677",
  "file_url": "https://storage.insynchire.com/resumes/8899aabb.pdf",
  "file_name": "Marcus_Aurelius_Resume_2026.pdf",
  "file_size_bytes": 145820,
  "is_primary": true,
  "created_at": "2026-10-05T14:30:00Z"
}
```

---

### G7. SEV-3: In-App Notifications Query & Read Status

#### The Problem:
`users_db.user_notifications` stores notifications generated by Kafka consumers in `User Profile Service`, but there are no HTTP routes to query these notifications or dismiss them in the UI.

#### Proposed Endpoints:
- `GET /profile/notifications?unread_only=false`
- `POST /profile/notifications/{notification_id}/read`
- `POST /profile/notifications/read-all`

#### Proposed Response (`200 OK`):
```json
[
  {
    "notification_id": "44556677-8899-aabb-ccdd-eeff00112233",
    "title": "Interview Scheduled",
    "message": "Your technical interview for Senior Systems Engineer is set for Oct 10 at 15:00 UTC.",
    "action_url": "/candidate/interviews",
    "is_read": false,
    "created_at": "2026-10-05T12:00:00Z"
  }
]
```

---

### G8. SEV-3: Tenant Branding & Workspace Settings

#### The Problem:
Company settings view `/portal/settings` has no endpoint to manage company display name, corporate logo URL, default timezone, or allowed email domain whitelist.

#### Proposed Endpoints:
- `GET /tenant/settings`
- `PUT /tenant/settings`

---

### G9. SEV-3: Forgot Password & Password Reset Flow

#### The Problem:
If a user forgets their password, there is no self-serve recovery endpoint.

#### Proposed Endpoints:
- `POST /auth/forgot-password` `{ "email": "user@example.com" }`
- `POST /auth/reset-password` `{ "token": "...", "new_password": "..." }`

---

### G10. SEV-3: Public Contact Form Ingestion

#### The Problem:
Marketing contact page `/contact` cannot persist enterprise inquiry requests.

#### Proposed Endpoint:
- `POST /public/contact` `{ "full_name": "...", "email": "...", "company": "...", "message": "..." }`

---

### G14. SEV-2: Invite Email Has No Link / Plaintext Token

#### The Problem:
`POST /tenant/invites` (Tenant Service 8002) creates an invite and stores `token_hash` in `invited_users`. In the current backend, the plaintext token is dispatched to a Kafka topic / logged in debug logs, but the HTTP API response returns `{ "invite_id": "...", "email": "...", "role": "...", "expires_at": "..." }` without an invite URL.

#### Frontend Impact & Mitigation:
- When a company admin creates an invite in the UI (`/portal/members`), the admin expects to copy the invite link directly.
- **Contract Solution**: In mock/dev mode, `MockTenantApi` generates a direct link (`https://{subdomain}.insynchire.com/invite/accept?token={token}`). In production, when the backend response lacks the token, the UI states `"Invite dispatched via secure email to {email}"`.

---

### G15. SEV-3: Applicant Full Names Missing from AI Ranking Response

#### The Problem:
`GET /jobs/{id}/applicants` in Job Service returns candidate applications (`application_id`, `candidate_user_id`, `ranking_score`, `ranking_reasoning`, `status`), but the candidate's actual `full_name` resides in `global_users` (Auth Service) or `user_profiles` (User Profile Service).

#### Frontend Solution & Blind-Review Mode:
- Rather than displaying ugly raw UUIDs or breaking layouts, the applicant list defaults to **Blind-Review Mode** (`Applicant #1`, `Applicant #2`, displaying role match score, key skills, and AI evaluation reasoning).
- Blind review is an industry best-practice for reducing demographic bias during initial screening.
- When expanding the applicant dossier, the candidate profile adapter resolves or reveals the candidate profile details.

---

### G16. SEV-2: Interview Rounds per Job & Application Progress Tracking (Backend B2)

#### The Problem:
Previously, jobs did not support multi-round interview pipelines; applications had no stage progress beyond a coarse `status` flag; candidates could not inspect their progress across rounds; and interview scheduling could not bind sessions to specific interview stages.

#### Backend Resolution (Built in B2):
1. **Job Openings Schema**:
   `job_openings` table includes `interview_rounds` JSONB containing ordered rounds `1..N` (1 to 10 rounds). Each round defines `{ round_number, name, type, duration_minutes, description }`. Supported round types: `SCREENING`, `LIVE_CODING`, `SYSTEM_DESIGN`, `TECHNICAL_DEEP_DIVE`, `BEHAVIORAL`, `HIRING_MANAGER`, `TAKE_HOME`, `CUSTOM`.
2. **Application Progress State Machine**:
   `job_applications` maintains `current_round` (INT, default 0 for application review, 1..N for round stages) and `rejected_at_round` (INT NULL).
   - `POST /applications/{id}/advance`: Advances candidate to `current_round + 1` with status `ADVANCED`. Reaching final round requires `/hire` or `/reject` (returns 409 if advance called at last round).
   - `POST /applications/{id}/hire`: Available to `company_admin` and `recruiter`. Requires `current_round == last_round`, sets terminal status `HIRED`.
   - `POST /applications/{id}/reject`: Sets terminal status `REJECTED` and records `rejected_at_round`.
3. **Interview Scheduling Integration**:
   `interview_sessions` records `round_number`. Scheduling validates `1 <= round_number <= job_rounds` and `round_number == application.current_round` (409 otherwise).
4. **Frontend Architecture & Mocking**:
   Until deployed across all staging environments, frontend components consume the `JobsApi` contract with `MockJobsApi` enforcing this exact state machine and validation rules.

