# InSyncHire Frontend Architecture Specification

> **Document Status**: Authoritative Architecture Specification  
> **Target Framework**: Angular 19+ (Standalone Components, Signals, Zoneless Change Detection)  
> **Scope**: Master Architecture Specification (Task F0)  
> **Classification**: Strict Engineering Contract

---

## 1. Executive Summary & Architectural Mandate

InSyncHire is a multi-tenant enterprise SaaS platform orchestrating autonomous, AI-assisted technical hiring pipelines across four physically isolated PostgreSQL databases, an asynchronous Kafka event bus, and real-time collaborative coding environments.

This document sets the complete architectural blueprint for the newly rebuilt frontend application. The frontend is engineered with zero tolerance for generic placeholder templates, default component libraries, or accidental layout cramping. It operates under a strict **Single-Origin Proxy Model** to satisfy `SameSite=Strict` and `httpOnly` cookie-based authentication, encapsulates every backend capability behind **Dual-Implementation Typed Adapters** (HTTP vs. Mock), and delivers responsive visual elegance from 320px smartphones to 2560px ultrawide displays.

---

## 2. System Architecture & Topology

```
+---------------------------------------------------------------------------------------------------+
|                                      BROWSER CLIENT (Origin: https://app.insynchire.com)         |
|  - Angular 19+ Standalone SPA / Zoneless Signals                                                  |
|  - Cookie Storage: insynchire_access (15m), insynchire_refresh (7d) [httpOnly, SameSite=Strict]  |
|  - Zero LocalStorage / SessionStorage for tokens                                                  |
+---------------------------------------------------------------------------------------------------+
                                                  |
                                   HTTPS / WSS Request Stream
                                                  |
                                                  v
+---------------------------------------------------------------------------------------------------+
|               DEV / PROD REVERSE PROXY LAYER (Single Origin Virtual Gateway)                     |
|  Dev: Angular CLI Dev Server (proxy.conf.json)  |  Prod: Nginx / Caddy Edge Gateway              |
|                                                                                                   |
|  /api/auth/*, /api/signup/*             --->  http://auth-service:8001/                           |
|  /api/tenant/*                          --->  http://tenant-service:8002/                         |
|  /api/profile/*                         --->  http://user-profile-service:8003/                   |
|  /api/jobs/*, /api/applications/*,                                                                |
|  /api/public/*                          --->  http://job-service:8004/                            |
|  /api/interviews/*                      --->  http://interview-service:8005/                      |
|  /ws/*                                  --->  ws://interview-service:8005/ws/*                    |
+---------------------------------------------------------------------------------------------------+
```

### 2.1 Single-Origin Proxy Specification
The backend issues JWT credentials via two encrypted cookies:
- `insynchire_access` (TTL: 15 minutes, payload AES-256 encrypted before RS256 signing)
- `insynchire_refresh` (TTL: 7 days, rotated on every refresh invocation)

Both cookies are flagged `httpOnly`, `Secure` (in production), and `SameSite=Strict`. Because `SameSite=Strict` prohibits the browser from sending cookies on cross-origin XHR/Fetch calls or external navigation, **the frontend must never make cross-origin requests**.

#### Development Proxy Configuration (`proxy.conf.json`)
Every API call uses a single `/api` prefix, stripped and routed by the first path segment. There are NO double prefixes (e.g. `/api/auth/login`, NOT `/api/auth/auth/login`).
```json
{
  "/api/auth": {
    "target": "http://localhost:8001",
    "secure": false,
    "changeOrigin": true,
    "pathRewrite": { "^/api": "" },
    "logLevel": "debug"
  },
  "/api/signup": {
    "target": "http://localhost:8001",
    "secure": false,
    "changeOrigin": true,
    "pathRewrite": { "^/api": "" },
    "logLevel": "debug"
  },
  "/api/tenant": {
    "target": "http://localhost:8002",
    "secure": false,
    "changeOrigin": true,
    "pathRewrite": { "^/api": "" },
    "logLevel": "debug"
  },
  "/api/profile": {
    "target": "http://localhost:8003",
    "secure": false,
    "changeOrigin": true,
    "pathRewrite": { "^/api": "" },
    "logLevel": "debug"
  },
  "/api/jobs": {
    "target": "http://localhost:8004",
    "secure": false,
    "changeOrigin": true,
    "pathRewrite": { "^/api": "" },
    "logLevel": "debug"
  },
  "/api/applications": {
    "target": "http://localhost:8004",
    "secure": false,
    "changeOrigin": true,
    "pathRewrite": { "^/api": "" },
    "logLevel": "debug"
  },
  "/api/public": {
    "target": "http://localhost:8004",
    "secure": false,
    "changeOrigin": true,
    "pathRewrite": { "^/api": "" },
    "logLevel": "debug"
  },
  "/api/interviews": {
    "target": "http://localhost:8005",
    "secure": false,
    "changeOrigin": true,
    "pathRewrite": { "^/api": "" },
    "logLevel": "debug"
  },
  "/ws": {
    "target": "ws://localhost:8005",
    "secure": false,
    "ws": true,
    "changeOrigin": true,
    "logLevel": "debug"
  }
}
```

#### Production Nginx Gateway Configuration
```nginx
server {
    listen 443 ssl http2;
    server_name insynchire.com *.insynchire.com;

    # SSL & Security Headers
    ssl_certificate /etc/ssl/certs/insynchire.crt;
    ssl_certificate_key /etc/ssl/private/insynchire.key;
    add_header X-Content-Type-Options "nosniff" always;
    add_header X-Frame-Options "DENY" always;
    add_header X-XSS-Protection "1; mode=block" always;
    add_header Referrer-Policy "strict-origin-when-cross-origin" always;
    add_header Content-Security-Policy "default-src 'self'; script-src 'self'; style-src 'self' 'unsafe-inline'; font-src 'self' data:; img-src 'self' data: https:; connect-src 'self' wss://*.insynchire.com https://*.insynchire.com;" always;

    # Static Angular SPA Assets
    location / {
        root /usr/share/nginx/html;
        index index.html;
        try_files $uri $uri/ /index.html;
        expires 1y;
        add_header Cache-Control "public, max-age=31536000, immutable";
    }

    # SPA Entrypoint HTML (Never Cache)
    location = /index.html {
        root /usr/share/nginx/html;
        expires -1;
        add_header Cache-Control "no-store, no-cache, must-revalidate";
    }

    # Microservice API Routes (Single /api prefix stripped by first segment)
    location ~ ^/api/(auth|signup)/(.*)$ {
        proxy_pass http://auth-service:8001/$1/$2$is_args$args;
        include /etc/nginx/proxy_params;
    }
    location ~ ^/api/(tenant)/(.*)$ {
        proxy_pass http://tenant-service:8002/$1/$2$is_args$args;
        include /etc/nginx/proxy_params;
    }
    location ~ ^/api/(profile)/(.*)$ {
        proxy_pass http://user-profile-service:8003/$1/$2$is_args$args;
        include /etc/nginx/proxy_params;
    }
    location ~ ^/api/(jobs|applications|public)/(.*)$ {
        proxy_pass http://job-service:8004/$1/$2$is_args$args;
        include /etc/nginx/proxy_params;
    }
    location ~ ^/api/(interviews)/(.*)$ {
        proxy_pass http://interview-service:8005/$1/$2$is_args$args;
        include /etc/nginx/proxy_params;
    }

    # Live Room WebSocket Relay
    location /ws/ {
        proxy_pass http://interview-service:8005/ws/;
        proxy_http_version 1.1;
        proxy_set_header Upgrade $http_upgrade;
        proxy_set_header Connection "upgrade";
        proxy_read_timeout 3600s;
        proxy_send_timeout 3600s;
        include /etc/nginx/proxy_params;
    }
}
```

---

## 3. Frontend Directory & Modular Architecture

The frontend follows an atomic, boundary-enforced folder architecture separating immutable domain contracts, adapters, reusable visual primitives, and lazy-loaded domain features:

```
frontend/
├── src/
│   ├── app/
│   │   ├── core/                        # Singleton infrastructure (services, adapters, guards)
│   │   │   ├── adapters/                # Dual-implementation API layer (HTTP & Mock)
│   │   │   │   ├── auth/                # AuthApi, HttpAuthApi, MockAuthApi
│   │   │   │   ├── tenant/              # TenantApi, HttpTenantApi, MockTenantApi
│   │   │   │   ├── profile/             # ProfileApi, HttpProfileApi, MockProfileApi
│   │   │   │   ├── jobs/                # JobsApi, HttpJobsApi, MockJobsApi
│   │   │   │   ├── interview/           # InterviewApi, HttpInterviewApi, MockInterviewApi
│   │   │   │   ├── reporting/           # ReportingApi, HttpReportingApi, MockReportingApi
│   │   │   │   └── api-provider.token.ts # InjectionTokens & factory selectors
│   │   │   ├── guards/                  # Route guards (auth, role, tenantContext, pendingChanges)
│   │   │   ├── interceptors/            # HTTP interceptors (credentials, errorTranslation, traceId)
│   │   │   ├── models/                  # Strict TypeScript domain interfaces and DTOs
│   │   │   ├── services/                # Global services (ToastService, ThemeService, WebSocketService)
│   │   │   └── stores/                  # Signal-based global reactive stores (AuthStore, TenantStore)
│   │   ├── shared/                      # Reusable, UI dumb components & design tokens
│   │   │   ├── components/              # Buttons, inputs, modals, badges, skeletons, callouts
│   │   │   │   ├── button/              # Variant-driven button with loading spinner
│   │   │   │   ├── input/               # Reactive form-bound input with inline validation & hints
│   │   │   │   ├── badge/               # Status, role, and signature AI badges
│   │   │   │   ├── modal/               # Accessible focus-trapped dialogs
│   │   │   │   ├── toast/               # Top-right stacked notification surface
│   │   │   │   ├── skeleton/            # Geometry-matching layout skeleton loaders
│   │   │   │   ├── empty-state/         # Zero-item contextual fallback cards
│   │   │   │   ├── error-state/         # Async failure cards with retry trigger
│   │   │   │   ├── streaming-text/      # Typewriter effect with punctuation cadence
│   │   │   │   └── demo-badge/          # Non-intrusive indicator when MockApi is serving
│   │   │   ├── directives/              # FocusTrap, Autogrow, Tooltip, ClickOutside
│   │   │   └── pipes/                   # RelativeTime, FileSize, SafeHtml, ScoreFormat
│   │   ├── features/                    # Domain features (100% lazy-loaded route subtrees)
│   │   │   ├── public/                  # Marketing pages (Home, Features, Pricing, Jobs Board)
│   │   │   ├── auth/                    # Login, Signup (Company & Candidate), OTP, Tenant Select
│   │   │   ├── invite/                  # Invite acceptance flow (200, 410, 409, 428 states)
│   │   │   ├── candidate/               # Candidate portal (Profile, Resumes, Applications, Interviews)
│   │   │   ├── portal/                  # Company portal (Dashboard, Jobs CRUD, Candidates, Ranking)
│   │   │   ├── live-room/               # Monaco code editor, real-time chat, AI Co-Pilot feed
│   │   │   ├── scorecard/               # Post-interview evaluation, dimensional rubric, PDF export
│   │   │   ├── admin/                   # System Admin console (Tenants, Errors, Guardrails, Audit)
│   │   │   └── settings/                # User preferences (Theme, Motion, Density, Shortcuts)
│   │   ├── app.config.ts                # Application providers (Router, HttpClient, Zoneless)
│   │   ├── app.routes.ts                # Root lazy route definitions with guards
│   │   └── app.component.ts             # Root shell with ToastHost, OfflineBanner, Modals
│   ├── assets/                          # Static SVGs, branding icons, illustrations
│   ├── styles/                          # Global CSS, Design Tokens, Theme Definitions
│   │   ├── tokens.css                   # Core scales (spacing, typography, transitions, shadows)
│   │   ├── themes.css                   # 6 selectable token palettes (light, dark, midnight, etc.)
│   │   └── utilities.css                # Base typography and container utility classes
│   ├── index.html                       # HTML shell with zero-flash theme pre-hydration script
│   └── main.ts                          # Bootstrap script with provideZonelessChangeDetection()
├── scripts/                             # CI verification scripts (screenshots, a11y audit)
├── tailwind.config.js                   # Layout-only utility config mapped to CSS tokens
└── tsconfig.json                        # Strict mode TypeScript configuration
```

---

## 4. Routing Map & Guard Hierarchy

All routes are lazy-loaded via standalone `loadComponent` or `loadChildren`. Route access is strictly governed by a chain of functional guards:

```
[Incoming URL]
       |
       v
+------------------+     No
|  isPublicRoute?  | ---------> [authGuard] (Checks AuthStore session validity)
+------------------+                 |
       | Yes                         v Valid Session
       |                     +------------------+     No
       |                     |  hasValidRole?   | ---------> Redirect to /auth/unauthorized
       |                     +------------------+
       |                             | Yes
       |                             v
       |                     +----------------------+     No
       v                     | isTenantContextReq?  | ---------> [tenantContextGuard] (Prompts /auth/tenant-select)
[Render Public Page]         +----------------------+
                                     | Yes
                                     v
                             [Render App Feature]
```

### 4.1 Master Route Definitions
| Route | Access / Roles | Key Guards | Primary Purpose |
| :--- | :--- | :--- | :--- |
| `/` | Public (Unauthenticated) | None | Marketing landing page: hero, interactive preview, FAQ |
| `/features` | Public | None | In-depth platform capability showcase & AI guardrails |
| `/how-it-works` | Public | None | Walkthrough of 7-stage technical hiring pipeline |
| `/security` | Public | None | Physical DB isolation, RLS, AES-256, LangSmith audit |
| `/pricing` | Public | None | Transparent SaaS tier comparison and enterprise calculator |
| `/about`, `/contact` | Public | None | Mission statement, team narrative, contact inquiry form |
| `/jobs` | Public | None | Cross-tenant open technical jobs board (`GET /public/jobs`) |
| `/privacy`, `/terms` | Public | None | Legal compliance, cookie disclosures, data protection |
| `/auth/login` | Anonymous / Logged-out | `unauthOnlyGuard` | Email & password login with session remember checkbox |
| `/auth/signup/company` | Anonymous | `unauthOnlyGuard` | Corporate workspace signup with real-time domain blocker |
| `/auth/signup/candidate`| Anonymous | `unauthOnlyGuard` | Candidate profile registration (personal webmail allowed) |
| `/auth/verify-otp` | Anonymous | None | 6-digit confirmation PIN with 15-minute lockout UX |
| `/auth/tenant-select` | Company Users | `authGuard`, `companyUserGuard` | Multi-workspace switcher and custom subdomain prompt |
| `/invite/accept` | Public / Hybrid | None | Invite verification landing page handling 410/409/428 |
| `/auth/session-expired` | Public | None | Clean re-authentication modal preserving pending form state |
| `/candidate/dashboard` | `candidate` | `authGuard`, `roleGuard('candidate')` | Candidate home: active applications & upcoming interviews |
| `/candidate/profile` | `candidate` | `authGuard`, `roleGuard('candidate')` | Global profile management and primary resume selection |
| `/candidate/applications`| `candidate` | `authGuard`, `roleGuard('candidate')` | Status tracker for all submitted company applications |
| `/candidate/interviews` | `candidate` | `authGuard`, `roleGuard('candidate')` | Scheduled interview sessions with 1-click room launch |
| `/portal/dashboard` | Staff Roles | `authGuard`, `tenantContextGuard` | Recruiter/Admin KPI overview: active pipelines & jobs |
| `/portal/jobs` | Staff Roles | `authGuard`, `tenantContextGuard` | Tenant job openings list with status toggle |
| `/portal/jobs/new` | `company_admin`, `recruiter` | `authGuard`, `roleGuard` | Structured job creation form with skill tag builder |
| `/portal/jobs/:id` | Staff Roles | `authGuard`, `tenantContextGuard` | Job opening configuration & edit view |
| `/portal/jobs/:id/applicants`| Staff Roles | `authGuard`, `tenantContextGuard` | Applicant list with AI Ranking drawer & evidence panel |
| `/portal/interviews/schedule`| `company_admin`, `recruiter` | `authGuard`, `roleGuard` | Interview scheduler: candidate, interviewers, date/time |
| `/portal/interviews` | Staff Roles | `authGuard`, `tenantContextGuard` | Staff interview schedule calendar and past sessions |
| `/portal/settings` | `company_admin` | `authGuard`, `roleGuard('company_admin')` | Organization settings, domain policies, audit config |
| `/portal/members` | `company_admin` | `authGuard`, `roleGuard('company_admin')` | Team roster, pending invites list, and invite modal |
| `/interview/:id/room` | Participant Roles | `authGuard`, `interviewAccessGuard` | Live collaborative coding room, chat, and AI Co-Pilot |
| `/portal/interviews/:id/scorecard`| Staff Roles | `authGuard`, `tenantContextGuard` | Post-interview scorecard rubric review and approval |
| `/admin/overview` | `system_admin` | `authGuard`, `roleGuard('system_admin')` | Global platform health, Kafka lag, total tenants |
| `/admin/tenants` | `system_admin` | `authGuard`, `roleGuard('system_admin')` | All tenants across platform with suspension controls |
| `/admin/guardrails` | `system_admin` | `authGuard`, `roleGuard('system_admin')` | AI Guardrail triggers, frequency charts, rule breakdowns |
| `/admin/errors` | `system_admin` | `authGuard`, `roleGuard('system_admin')` | System-wide error logs and stack traces |
| `/admin/audit` | `system_admin` | `authGuard`, `roleGuard('system_admin')` | Immutable security audit trail of Kafka events |
| `/settings` | All Authenticated | `authGuard` | User preferences: 6 themes, motion, density, keyboard |

---

## 5. State Management: Zoneless Signals Architecture

The application adopts **Zoneless Change Detection** (`provideExperimentalZonelessChangeDetection()`) natively supported in modern Angular. Change detection relies entirely on fine-grained reactive Signals rather than dirty-checking the entire component tree on DOM events.

### 5.1 Global Signal Stores
Global state is organized into cohesive, single-responsibility injectable stores:

1. **`AuthStore`**:
   - `user = signal<CurrentUser | null>(null)`
   - `tenantContext = signal<TenantContext | null>(null)`
   - `isAuthenticated = computed(() => !!this.user())`
   - `userRole = computed(() => this.tenantContext()?.role ?? (this.user()?.accountType === 'candidate' ? 'candidate' : null))`
   - `isLockedOut = signal<boolean>(false)`
   - `lockoutRemainingSeconds = signal<number>(0)`

2. **`TenantStore`**:
   - `activeTenant = signal<TenantDetails | null>(null)`
   - `memberships = signal<TenantMembership[]>([]);`
   - `isSwitchingTenant = signal<boolean>(false)`

3. **`InterviewRoomStore`**:
   - `sessionState = signal<InterviewSession | null>(null)`
   - `connectionStatus = signal<'connecting' | 'connected' | 'disconnected' | 'reconnecting'>('connecting')`
   - `codeContent = signal<string>('')`
   - `codeLanguage = signal<string>('typescript')`
   - `chatFeed = signal<ChatMessage[]>([])`
   - `copilotFeed = signal<CopilotSuggestion[]>([])`
   - `integrityAlerts = signal<IntegritySignal[]>([])`
   - `pendingHumanApproval = signal<HumanApprovalRequest | null>(null)`

4. **`ToastStore`**:
   - `activeToasts = signal<ToastNotification[]>([])`
   - `push(toast: NewToast): void`
   - `dismiss(id: string): void`

### 5.2 Store Integrity Rules
- Component templates read state exclusively via `store.property()`.
- State mutations are encapsulated in public store methods (`store.updateProfile(...)`, `store.setLanguage(...)`).
- Async operations inside stores update fine-grained status signals (`isLoading = signal(false)`, `error = signal<string | null>(null)`).

---

## 6. Typed API & Dual-Implementation Adapter Layer

To guarantee that the frontend can be developed, tested, and demonstrated reliably even when specific backend endpoints do not yet exist, every service domain is placed behind a strict TypeScript contract with two concrete implementations:

```
                          +------------------------+
                          |   Domain API Interface  |
                          |     (e.g., JobsApi)    |
                          +------------------------+
                                      |
                 +--------------------+--------------------+
                 |                                         |
                 v                                         v
   +---------------------------+             +---------------------------+
   |        HttpJobsApi        |             |        MockJobsApi        |
   | - Calls /api/jobs/*       |             | - Typed in-memory state   |
   | - Uses Angular HttpClient |             | - Simulates latency (300ms)|
   | - Native Backend Errors   |             | - Comprehensive test data |
   +---------------------------+             +---------------------------+
                 ^                                         ^
                 +--------------------+--------------------+
                                      |
                             Environment Switch
                       (environment.useMockAdapters)
```

### 6.1 Injection Token Architecture
```typescript
// Core API Token Definition
export const JOBS_API = new InjectionToken<JobsApi>('JOBS_API', {
  providedIn: 'root',
  factory: () => {
    const config = inject(APP_CONFIG);
    return config.useMockAdapters ? inject(MockJobsApi) : inject(HttpJobsApi);
  },
});
```

### 6.2 Visual "Demo Data" Indicator
Whenever an active view is populated by a `Mock*Api` implementation, a subtle, tasteful badge appears in the bottom status bar:
`[ ✦ Demo Data Mode: Jobs Service Mock Active ]`
In production builds (`environment.production === true`), mock adapters are pruned via tree-shaking, and the demo badge component renders nothing.

---

## 7. WebSocket & Real-Time Collaborative Architecture

The Live Interview Room communicates through a dedicated, type-safe WebSocket service wrapping the browser's native `WebSocket` API.

### 7.1 Connection Lifecycle & Resiliency
1. **Join Handshake**:
   The client calls `POST /api/interviews/{id}/join` to obtain `room_token` and `ws_connect_token`.
2. **WebSocket Connect**:
   The client opens `wss://insynchire.com/ws/interviews/{id}?token={ws_connect_token}`.
3. **Heartbeat Protocol**:
   The client sends a ping frame every 30 seconds; if no response is received within 10 seconds, the connection enters reconnect mode.
4. **Exponential Backoff Reconnection**:
   On abnormal closure (`event.code !== 1000`), the client attempts reconnection with backoff delays of `1s`, `2s`, `4s`, `8s`, up to a maximum of `15s`, plus random jitter ($\pm 20\%$).
5. **State Resynchronization**:
   Upon reconnect, the client requests a snapshot of the current interview state to recover any missed chat or code updates.

### 7.2 Message Frame Protocol (Discriminated Unions)

#### Client -> Server Frames
```typescript
export type ClientWebSocketFrame =
  | { type: 'chat'; body: string }
  | { type: 'code_update'; content: string; language?: string; current_question?: any }
  | { type: 'integrity_event'; event_type: string; confidence_score: number; raw_signal_data: string }
  | { type: 'question_request'; topic_tags?: string[]; current_question?: string }
  | { type: 'phase_transition_request'; next_phase: string }
  | { type: 'human_decision'; decision: 'APPROVED' | 'EDITED' | 'REJECTED' | 'CONFIRMED'; approval_type?: string; notes?: string }
  | { type: 'end_session' };
```

#### Server -> Client Frames
```typescript
export type ServerWebSocketFrame =
  | { type: 'session_started' }
  | { type: 'participant_joined'; role_in_session: string }
  | { type: 'participant_left'; role_in_session: string }
  | { type: 'chat'; from_user_id: string; from_role: string; body: string }
  | { type: 'code_update'; content: string; language: string; snapshot_index: number; from_user_id: string }
  | { type: 'phase_changed'; phase: string }
  | { type: 'question_injected'; question: any }
  | { type: 'agent_event'; event_type: AgentEventType; payload: any }
  | { type: 'session_completed' }
  | { type: 'error'; detail: string };
```

### 7.3 Role-Gated Agent Broadcasts
The backend ensures that `agent_event` frames are **never** delivered to candidate or observer sockets:
- **Interviewer / Recruiter / Admin**: Receive `code_analyzed`, `copilot_suggestion`, `integrity_flagged`, `human_approval_required`, and `fallback` notices.
- **Candidate**: Sees only code editor, candidate chat, active question injected into problem pane, and stage progress. No AI prompt suggestions or integrity alarms are ever visible.

---

## 8. Design Tokens, Theming & Styling Architecture

The visual presentation of InSyncHire avoids generic CSS frameworks, Bootstrap defaults, or unstyled utility bloat. Styling is structured upon **CSS Custom Properties** as the single source of truth, complemented by Tailwind utility classes for layout geometry (flexbox, grid, spacing, and responsive modifiers).

### 8.1 Six Selectable Design Themes
The application supports six WCAG AA compliant theme palettes:
1. **Corporate Dark (Default)**: Deep graphite (`#0b0d13`), subtle slate card elevations, crisp indigo primary.
2. **Clean Light**: High-clarity editorial porcelain (`#fcfcfd`), charcoal ink typography, warm borders.
3. **Midnight Sapphire**: Deep navy oceanic background (`#070d18`), vivid cyan primary, cobalt borders.
4. **Warm Paper / Editorial**: Textured cream newsprint (`#f6f4ee`), sepia ink, deep crimson accents.
5. **High Contrast**: Pure black background (`#000000`), maximum-contrast white borders and text ($\ge 7:1$), neon amber accents.
6. **Vivid Aurora**: Dark violet obsidian base (`#0f0c1b`), radiant violet and teal gradients, luminous highlights.

### 8.2 Distinctive Visual Feature: Dedicated AI Accent Treatment
Given that InSyncHire features continuous AI agent interaction (AI ranking, code complexity analysis, question recommendation, integrity monitoring), users must be able to distinguish AI-generated guidance from human content instantly:
- **Human Content**: Uses standard typography, neutral card backgrounds, and `--color-primary` accents (indigo/blue).
- **AI-Generated Content**: Always features a distinct **Violet Sparkle Accent** (`--color-ai: #8b5cf6`), subtle purple-tinted surface elevation (`--surface-ai: rgba(139, 92, 246, 0.06)`), a distinct sparkle badge (`✦ AI Advisory`), and glowing micro-borders.

### 8.3 Zero-Flash Theme Hydration
To eliminate any White/Dark flash-of-unstyled-content (FOUC) when loading the app, `index.html` includes an inline execution script before the first stylesheet or body tag:
```html
<script>
  (function() {
    var stored = localStorage.getItem('insynchire_theme');
    var theme = stored || (window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light');
    document.documentElement.setAttribute('data-theme', theme);
  })();
</script>
```

---

## 9. Responsive Layout Strategy & Mobile Safe Areas

The application enforces three true responsive breakpoints across every single view:
- **Mobile**: `< 640px` (optimized for thumb reach, full-width touch targets $\ge 44\text{px}$)
- **Tablet**: `640px – 1024px` (adaptive split-views, collapsible sidebar drawers)
- **Desktop**: `> 1024px` (multi-column density, high-throughput recruiter data tables)
- **Ultrawide**: `> 1600px` (clamped reading widths, generous breathing gutters)

### 9.1 Live Interview Room Responsive Layout Matrix
The live room presents the highest layout complexity: Monaco code editor, problem statement, chat feed, participant video placeholders, and AI Co-Pilot drawer.
- **Desktop (> 1024px)**: 3-column layout: Left (Problem / Question pane), Center (Monaco Editor & Terminal), Right (Collaborative Chat & AI Co-Pilot tabs).
- **Tablet (768px – 1024px)**: 2-column layout: Left (Monaco Editor & Problem tabs), Right (Chat & Co-Pilot tabs).
- **Mobile (< 768px)**: Single-column Tab Bar layout: Top pinned control bar with timer and participant avatars, bottom swipeable tabs:
  `[ Code Editor ] [ Problem ] [ Chat ] [ Co-Pilot ]`
  Touch targets on room controls are padded to $\ge 44 \times 44\text{px}$. Bottom action bars respect `env(safe-area-inset-bottom)`.

---

## 10. SSR & Prerendering Architecture

- **Public Marketing Subtree (`/`, `/features`, `/how-it-works`, `/security`, `/pricing`, `/jobs`)**:
  Prerendered at build time using Angular SSR (`@angular/ssr`). Delivers instant First Contentful Paint (FCP $\le 0.8\text{s}$), fully populated OpenGraph / Twitter meta tags, and structured JSON-LD schemas for search engines.
- **Application & Live Room Subtrees (`/portal/*`, `/candidate/*`, `/interview/*`, `/admin/*`)**:
  Rendered exclusively on the client side. SSR is bypassed for authenticated subtrees to eliminate memory overhead, prevent session state leaking in prerendered HTML, and avoid server-side cookie race conditions.

---

## 11. Security Model & Production Hardening

1. **Token Inaccessibility**:
   Client-side JavaScript has zero access to JWT tokens. `localStorage` and `sessionStorage` are strictly barred from storing authentication credentials.
2. **Session Hijack Prevention**:
   Every request carries the browser's implicit cookies. If a stolen cookie is presented from an unfamiliar IP address or altered `User-Agent`, the backend's `session_fingerprint` verification fails, immediately clearing the cookies.
3. **Input Sanitization**:
   All user-generated inputs (job descriptions, candidate bios, code updates) are sanitized using Angular's native `DomSanitizer` before rendering to prevent XSS.
4. **Candidate Code Isolation**:
   The frontend Monaco editor communicates with a sandboxed backend runner. Candidate code is never evaluated locally (`eval()` and `new Function()` are prohibited in the codebase).
5. **Content Security Policy (CSP)**:
   The reverse proxy enforces a strict CSP disallowing inline script execution and unauthorized external domains.

---

## 12. Verification & Quality Gates

Every implementation phase must satisfy four rigorous verification gates before approval:
1. **TypeScript Strict Typecheck**: Zero `any` types; `tsc --noEmit` exits with code 0.
2. **Karma / Vitest Unit Testing**: All store signals, adapters, guards, and services tested with $\ge 90\%$ branch coverage.
3. **Playwright Responsive Visual Verification**: Automated visual snapshots captured at 375px, 768px, 1024px, and 1440px.
4. **Automated Axe Accessibility Audit**: Zero WCAG 2.1 AA violations on color contrast, form labels, dialog focus trapping, and ARIA live regions.
