# InSyncHire — PHASE_PROMPTS_FRONTEND.md

*Upload alongside `PROJECT_PLAN.md` and `PHASE_PROMPTS.md`. This file
covers Phase 21 onward (the Angular frontend, Section 7) — nothing
before Phase 21 belongs here. Same rule as the backend file: paste ONE
phase's Build prompt at a time, make the agent actually run the Verify
steps and paste real output/screenshots, never accept "it's done" on
faith.*

---

## THE GLOBAL FRONTEND DESIGN MANDATE

**Paste this block at the start of EVERY frontend phase, before that
phase's own Build prompt.** It is not a phase itself — it's the
non-negotiable baseline every phase must satisfy. If a phase's own
prompt conflicts with anything here, this document wins.

```
GLOBAL FRONTEND DESIGN MANDATE — applies to every component, every
screen, every phase from here forward. Do not ship anything that
violates this, and do not ask me whether it's okay to skip part of it
for time — if something here is genuinely infeasible for a specific
screen, stop and tell me why instead of silently dropping it.

1. RESPONSIVE, GENUINELY — not "it doesn't crash on mobile."
   - Support three real breakpoints: mobile (< 640px), tablet
     (640–1024px), desktop (> 1024px). Test all three for every screen
     you build, not just desktop.
   - No fixed pixel widths on containers that hold user content (job
     descriptions, chat, code). Use fluid/relative units (%, rem, ch,
     minmax(), clamp()) so text reflows instead of overflowing or
     forcing horizontal scroll.
   - The ONLY things allowed to scroll horizontally on their own are
     genuinely wide content that can't reflow: the Monaco code editor,
     wide data tables (wrap them in their own overflow-x:auto
     container), and nothing else. The page body itself must never
     scroll horizontally.
   - Respect safe-area insets on mobile (notches, home indicators) for
     anything pinned to the top/bottom of the viewport (the live
     interview room's control bar, mobile nav).
   - Touch targets on mobile/tablet must be at least 44x44px — no
     tiny icon buttons a thumb can't reliably hit.

2. SPACE OPTIMIZATION — deliberate density, not accidental emptiness
   OR accidental cramping.
   - Every screen should look intentionally designed at its actual
     content density: a recruiter's applicant list (high density, lots
     of rows) should not have the same generous whitespace as a
     candidate's empty-state job board (low density, needs breathing
     room to not look broken).
   - No orphaned whitespace from a component that assumed content that
     isn't there (e.g., a card sized for a 3-line description showing
     3 blank lines under a 1-line description).
   - Use a single spacing scale (e.g., 4px base unit: 4/8/12/16/24/32/48/64)
     everywhere — no ad hoc "17px margin because it looked right."

3. NO BREAKING UI, EVER.
   - Every list/grid must handle: zero items (a real empty state, not a
     blank area), one item, a huge number of items (pagination or
     virtual scroll — decide which per screen and say why), and a
     single item with unusually long text (long job titles, long
     candidate names) without breaking the layout.
   - Every async screen must handle: loading (a skeleton matching the
     eventual layout — never just a lone spinner on an otherwise blank
     page), success, empty, and error states. All four. Every time.
   - Test with browser dev tools' responsive mode at real device widths
     (375px, 768px, 1024px, 1440px) before considering any phase done.

4. UNIQUE AND BEAUTIFUL — this must not look like generic Bootstrap/
   Material/shadcn-default output. Specifically avoid: purple-to-blue
   gradient hero sections, generic rounded-card-with-shadow dashboards
   that could be any SaaS product, default system fonts, and any visual
   pattern you'd recognize as "obviously AI-generated placeholder UI."
   - Establish a real design system in Phase 21 first (color palette,
     type scale, spacing scale, elevation/shadow system, a signature
     motion/interaction detail that's distinctly InSyncHire's) and
     reuse it everywhere after — do not improvise new colors or
     spacing per screen.
   - Pick ONE distinctive visual idea and carry it through consistently
     (e.g., a specific accent color used only for AI-generated content
     vs human content, so users can always tell at a glance which is
     which — this also serves a real UX purpose given how much of this
     product is AI-assisted).
   - Support both light and dark mode from Phase 21 onward — not
     bolted on later.

5. TOAST NOTIFICATIONS — one global system, used consistently.
   - A single, app-wide toast/notification service (not ad hoc alerts
     per component). Consistent position (pick one: top-right or
     bottom-right, not different per screen), auto-dismiss after a
     sensible duration (~4-6s for info, longer or manual-dismiss for
     errors), stacks cleanly when multiple fire close together, supports
     an optional action button (e.g. "Undo", "View"), and is screen-
     reader accessible (aria-live regions).
   - Use it for: every mutation's success/failure (job posted, invite
     sent, application submitted, scorecard approved), every
     WebSocket disconnect/reconnect, and every guardrail fallback
     event (Section 13.3 — "AI suggestions temporarily unavailable"
     surfaces here for interviewers, calmly, never as a scary red error).

6. EVERY UI ELEMENT IS ALIVE — nothing should ever look frozen or dead
   while something is happening behind it.
   - Any element waiting on a WebSocket/HTTP response shows a real,
     specific loading state — not a generic spinner slapped over
     everything. A button shows its own inline loading state, a panel
     shows a skeleton of ITSELF, not the whole screen.
   - Anywhere the UI is waiting for an AI/agent response (Co-Pilot
     suggestions, AI ranking evidence, integrity signal panel,
     scorecard generation) must show a persistent, clearly-alive
     "thinking" indicator the whole time it's waiting — a subtly
     pulsing/breathing state, not a static "Loading..." label that
     looks the same whether it's been 1 second or 30.
   - WebSocket connection state (connected/reconnecting/disconnected)
     must always be visible somewhere in the live interview room, with
     a real reconnecting animation, not just silence when the
     connection drops.

7. AI RESPONSE RENDERING MUST FEEL LIKE A LIVE STREAM.
   - Build ONE reusable "streaming text" component/directive in Phase
     21 and reuse it everywhere an AI-generated narrative appears:
     Co-Pilot suggestions, AI ranking evidence narratives, scorecard
     summaries, question rationale text.
   - *** IMPORTANT BACKEND REALITY, DO NOT IGNORE THIS ***: the backend
     does NOT currently stream LLM tokens — Agent Service's LLM calls
     (Phase 15, not yet built) return complete text, and WebSocket
     `agent_event` messages carry complete payloads, not deltas. So for
     now, build the streaming component as a CLIENT-SIDE typewriter
     reveal: the moment a complete AI text payload arrives, reveal it
     progressively (word-by-word or chunk-by-chunk, ~15-40ms per chunk,
     tunable) with a blinking cursor at the reveal point, exactly the
     visual effect of a real stream even though the data arrived all at
     once. Design this component's public interface (e.g. an Input
     `fullText: string` plus an Output/event when reveal completes) so
     that swapping in REAL incremental data later (once Phase 15 adds a
     provider that supports streaming, and the backend is updated to
     forward partial `agent_event` chunks) is a data-source change only
     — the component's visual behavior must not need to change.
   - Never dump a wall of AI-generated text onto the screen instantly.
     If it's AI-generated narrative content, it streams in, every time.

8. ANIMATION — smooth, purposeful, never gratuitous.
   - Page/route transitions, list item enter/exit (stagger new items
     in rather than having them just appear), hover and focus states on
     every interactive element, and the AI "thinking" pulse above should
     all use consistent easing/duration from Phase 21's design system —
     not ad hoc per component.
   - Respect `prefers-reduced-motion` — provide a reduced/no-motion
     fallback for every non-essential animation.
   - Nothing should feel laggy: animate transform/opacity, not
     layout-triggering properties, so everything stays smooth even on
     modest hardware.

9. ACCESSIBILITY IS NOT OPTIONAL.
   - Keyboard navigable end to end (tab order, visible focus rings,
     escape closes modals). Correct ARIA roles on custom components
     (toasts, the live interview room's role-gated panels, the
     streaming text component). Color contrast meeting WCAG AA
     minimums in both light and dark mode.

10. Every phase below inherits ALL of the above automatically. Don't
    re-read this list and cut corners because a specific phase's own
    prompt doesn't repeat it — it doesn't need to.
```

---

## Phase 21 — Frontend Foundation & Design System

**Status: 🔲 NOT BUILT. Must come before every other frontend phase —
nothing else can be built well without this existing first.**

### Build prompt
```
[Paste the GLOBAL FRONTEND DESIGN MANDATE above this line first.]

Read PROJECT_PLAN.md Section 7 (frontend structure) in full before
starting.

Build ONLY Phase 21 from PHASE_PROMPTS_FRONTEND.md -- nothing from
Phase 22 onward, and no feature screens yet (no login form, no
dashboard, nothing role-specific). This phase is the design system and
shared infrastructure ONLY.

Deliverables:
1. Angular 18+ standalone-components-and-signals app scaffold (Section
   7's folder structure: core/, features/, shared/). No NgModules.
2. A real design system, committed as design tokens (CSS custom
   properties or a TS design-tokens file, your choice, but ONE source
   of truth): color palette (with light+dark variants for every
   semantic color -- background, surface, text, border, primary
   accent, success, warning, error, and a DISTINCT "AI-generated
   content" accent color per the Mandate's point 4), type scale,
   spacing scale (4px base per the Mandate), elevation/shadow scale,
   border-radius scale, motion tokens (durations + easings).
3. Shared component library in shared/components/: button (with
   loading state built in), input, modal, badge, table (with sticky
   header + horizontal-scroll-in-its-own-container for wide data),
   skeleton loader (several shapes: text line, card, avatar, table
   row), empty-state, error-state, and the toast/notification system
   (a signal-based ToastService + a toast-container component mounted
   once at the app root).
4. THE reusable streaming-text component (Mandate point 7) -- build
   and demo it against dummy text so you can show me the effect before
   any real AI integration exists.
5. A "thinking/live" indicator component (Mandate point 6) -- the
   pulsing/breathing state used everywhere the UI waits on an AI or
   WebSocket response.
6. Global layout shell: responsive nav (collapses to a mobile drawer/
   bottom-nav below the tablet breakpoint), route-transition animation,
   dark/light mode toggle with persisted preference.
7. AuthGuard and RoleGuard scaffolding (Section 7) -- can be stubbed
   against a mocked identity for now, since Phase 22 builds real auth.

Build a small "kitchen sink" / style-guide route (e.g. /dev/styleguide,
not linked from real nav) that renders every shared component in every
state (including all 4 async states from Mandate point 3) so I can
review the whole design system in one place before any feature screens
exist.

Test/verify: every shared component must be genuinely responsive at
375px/768px/1024px/1440px -- show me screenshots or a recording at all
four widths for the style-guide route specifically. Toast notifications
must stack, auto-dismiss, and be keyboard/screen-reader accessible --
demonstrate this. The streaming-text component must visibly reveal text
progressively, not instantly -- demonstrate this with a recording or
gif, not just a code diff.

After this phase, stop. Do not start Phase 22 until I've reviewed the
style guide and explicitly approved the visual direction -- this is the
one phase worth slowing down for, since every later phase inherits
whatever gets decided here.
```

### Verify
Manual, visual review — there is no pytest-equivalent for "does this
look beautiful." Confirm:
- [ ] Style guide route renders at all 4 breakpoints without breaking
- [ ] Dark/light mode toggle works and persists across reload
- [ ] Toast system: fire 3+ toasts in quick succession, confirm clean
      stacking and correct auto-dismiss timing
- [ ] Streaming-text component visibly reveals progressively (record it)
- [ ] Thinking/live indicator is visibly animated, not static
- [ ] Keyboard-only navigation reaches every interactive element in
      the style guide with visible focus rings
- [ ] `prefers-reduced-motion` genuinely disables non-essential
      animation when toggled in OS/browser settings

**Do not approve this phase based on a code review alone — actually
look at it running in a browser at real widths.**

---

## Phase 22 — Auth & Onboarding

**Status: 🔲 NOT BUILT.**

### Build prompt
```
[Paste the GLOBAL FRONTEND DESIGN MANDATE above this line first.]

Build ONLY Phase 22 from PHASE_PROMPTS_FRONTEND.md -- nothing from
Phase 23 onward. Use Phase 21's design system and shared components
exclusively -- do not invent new colors/spacing/components here.

Backend this talks to: Auth Service (M2) -- /signup/company,
/signup/company/verify-otp, /signup/candidate,
/signup/candidate/verify-otp, /auth/login, /auth/refresh, /auth/logout.
Tenant Service (M3) -- /tenant/select, /tenant/invites/accept (handle
the 410/409/428 status codes from FIX-M3 with real, distinct UI for
each -- expired invite, already-used invite, and the candidate-account
confirmation prompt described in the original plan's Section 4 FIX-M3).

Screens: login, company signup (with real-time domain validation
feedback as they type -- don't wait for submit to tell them
gmail.com is blocked), candidate signup, OTP verification (both flows,
shared component, with a working resend + the 3-attempt lockout UX
handled gracefully, not as a scary error), tenant selection (for a
company_user who belongs to multiple tenants), invite acceptance
landing page (handles all 3 FIX-M3 status codes distinctly).

Every form: real-time validation feedback, loading state on submit
button (not a full-page spinner), toast on success/failure, and every
error message should be the ACTUAL backend error message where the
backend supplies one (Auth Service's error responses are already
specific -- don't replace them with generic "Something went wrong").

Test/verify: full signup -> OTP -> logged-in flow working end to end
against a real running Auth Service, at all 3 breakpoints. The OTP
lockout state, the expired/already-used/candidate-confirm invite
states, and the domain-blocked-in-real-time feedback must all be
demonstrated, not just coded.

After this phase, stop. Show me the full signup flow (recording or
screenshots at each step) before I approve moving to Phase 23.
```

### Verify
Manual walkthrough of the actual signup/login/invite flows in a
browser, at all 3 breakpoints, against a real running Auth Service +
Tenant Service (per `LOCAL_APP_SETUP.md`).

---

## Phase 23 — Dashboard (role-aware landing)

**Status: 🔲 NOT BUILT.**

### Build prompt
```
[Paste the GLOBAL FRONTEND DESIGN MANDATE above this line first.]

Build ONLY Phase 23 from PHASE_PROMPTS_FRONTEND.md -- nothing from
Phase 24 onward.

Build a single dashboard ROUTE that renders a genuinely different
layout per role (not the same layout with a few widgets hidden --
Section 7 calls this "role-aware landing per role", meaning
company_admin/recruiter see hiring-pipeline-shaped widgets, interviewer
sees today's/upcoming interviews, observer sees a minimal view,
candidate sees their own applications + saved jobs). Use RoleGuard
(Phase 21) to pick the right layout. Since most backend list endpoints
for "my stuff" don't exist as dedicated dashboard-summary endpoints
yet, decide explicitly: build against the existing endpoints
(/jobs, /interviews/{id}, /profile) composed client-side, and flag
anywhere a REAL dashboard-summary backend endpoint would be a better
long-term fix (don't silently build a slow N-call dashboard without
saying so).

Every widget must have all 4 async states (Mandate point 3) --
especially "recruiter with zero jobs posted yet" and "candidate with
zero applications yet" as real, well-designed empty states that
actively invite the next action (post a job / browse jobs), not just
"No data."

After this phase, stop and show me all 5 role-specific dashboard
layouts (recordings/screenshots) before Phase 24.
```

### Verify
Manual visual review of all 5 role layouts (company_admin, recruiter,
interviewer, observer, candidate), each in both an empty-data state and
a populated state.

---

## Phase 24 — Jobs (board, management, AI ranking panel, application detail)

**Status: 🔲 NOT BUILT.**

### Build prompt
```
[Paste the GLOBAL FRONTEND DESIGN MANDATE above this line first.]

Build ONLY Phase 24 from PHASE_PROMPTS_FRONTEND.md -- nothing from
Phase 25 onward.

Backend: Job Service (M5) -- public job board, job CRUD, applications,
applicant list. NOTE: ai_rank/ai_rank_evidence fields exist on the
applicant-list response already (Section: "already returns the field
so M6 is purely additive") but are null until Phase 17 (backend) wires
RankingAgentService into Job Service -- if Phase 17 hasn't happened
yet, build the AI Ranking Panel UI against MOCKED evidence data so the
design is ready, but show a clear "AI ranking not yet available for
this job" empty state when the real field is null, using the SAME
streaming-text component from Phase 21 for wherever real evidence
narrative eventually renders (so no rework needed once Phase 17 lands).

Screens: candidate job board (search/filter, application-count display
per Section: STAGE 1), job detail + apply flow, recruiter job
management (CRUD), AI ranking panel (evidence display -- NEVER a bare
numeric score, per the original plan's own explicit design intent --
show the evidence narrative via the streaming-text component, matched
skills as visible tags, gaps as visible tags), application detail view
for a recruiter.

Long job titles/descriptions, huge applicant lists (decide: pagination
or virtual scroll, and say why), and the zero-jobs / zero-applicants
empty states all need real handling per the Mandate.

After this phase, stop and show me the candidate job board, the AI
ranking panel (with mocked evidence if Phase 17 isn't done), and the
recruiter job management screens before Phase 25.
```

### Verify
Manual walkthrough: post a job, apply as a candidate, view the
applicant list as a recruiter, confirm the AI ranking panel's empty/
mocked/real states all render correctly depending on backend status.

---

## Phase 25 — Tenant Settings

**Status: 🔲 NOT BUILT.**

### Build prompt
```
[Paste the GLOBAL FRONTEND DESIGN MANDATE above this line first.]

Build ONLY Phase 25 from PHASE_PROMPTS_FRONTEND.md -- nothing from
Phase 26 onward.

Backend: Tenant Service (M3) -- org settings, member list, invite
creation (company_admin/recruiter role restriction per PERMISSION_MATRIX
-- company_admin cannot be invited, per the original plan's explicit
design: "the only path to company_admin is being the original tenant
creator").

Screens: org settings form, member list (with role badges, invite
status), invite-a-teammate form (role dropdown limited to
recruiter/interviewer/observer only -- do not offer company_admin as an
option, matching the backend's own restriction), pending invites list
with resend/revoke actions if the backend supports them (check --
if not, flag it as a backend gap rather than faking the button).

After this phase, stop and show me the settings + invite flow before
Phase 26.
```

### Verify
Manual walkthrough of inviting a teammate end to end, confirming the
role restriction is enforced in the UI (not just the backend).

---

## Phase 26 — Interview Scheduling

**Status: 🔲 NOT BUILT.**

### Build prompt
```
[Paste the GLOBAL FRONTEND DESIGN MANDATE above this line first.]

Build ONLY Phase 26 from PHASE_PROMPTS_FRONTEND.md -- nothing from
Phase 27 onward.

Backend: Interview Service (M8) -- /interviews/schedule,
/interviews/{id} GET (role-scoped visibility -- interviewer/observer
only see sessions they're assigned to; build the UI so an
interviewer/observer's "my interviews" list only ever shows what the
backend actually returns for them, never fetch-then-hide client-side).

Screens: schedule-an-interview form (candidate + interviewer/observer
picker, time slot selection), "my interviews" list (role-scoped, as
above) with clear status badges (SCHEDULED/IN_PROGRESS/COMPLETED),
interview detail view with a "Join" button that's only enabled at/near
the scheduled time (decide the exact UX for "too early to join" vs
"join now").

After this phase, stop and show me the schedule form + interview list
for at least 2 different roles before Phase 27.
```

### Verify
Manual: schedule an interview as a recruiter, confirm it appears
correctly (and only for assigned people) in each role's "my interviews"
list.

---

## Phase 27 — Live Interview Room, Part 1: Room Shell, Code Editor, Video

**Status: 🔲 NOT BUILT. This is the single most complex frontend phase
— do not merge it with Phase 28.**

### Build prompt
```
[Paste the GLOBAL FRONTEND DESIGN MANDATE above this line first.]

Build ONLY Phase 27 from PHASE_PROMPTS_FRONTEND.md -- nothing from
Phase 28 onward. Do NOT build chat, Co-Pilot, Integrity, or the
question injector in this phase -- those are Phase 28.

Backend: Interview Service's /ws/interviews/{session_id} gateway (M9 +
M10 Slice 2). Build websocket.service.ts (Section 7) FIRST: connection
lifecycle, automatic reconnect with backoff, a real, always-visible
connection-state indicator (connected/reconnecting/disconnected -- per
the Mandate's point 6), and a typed event router that dispatches
incoming message types (session_started, participant_joined/left,
code_update, phase_changed, question_injected, error, and everything
Phase 28 will add -- agent_event, human_approval flows) to the right
observables/signals.

Screens: the live room's overall layout shell (responsive -- on
mobile/tablet, panels must stack or become tabs, NOT shrink into
unusable slivers; decide and document your responsive layout strategy
for this screen specifically since it's the most panel-dense screen in
the app), the collaborative code editor (Monaco, wired to the
code_update message type -- remember this is currently a whole-document
relay, not real Yjs CRDT, per M9's own documented interim status; do
not build UI that assumes conflict-free simultaneous typing works
perfectly), the video panel (build against whichever SFU SDK is
decided, or a clearly-labeled placeholder if video/voice backend
integration hasn't happened yet -- do not fake a working video call).

The phase state machine (WAITING/CODING_ROUND/etc.) should be visibly
represented somewhere persistent in the room (not buried in a menu) --
this becomes especially important once Phase 28 adds phase-transition-
request/confirm.

After this phase, stop and show me the room shell responsive behavior
at all 3 breakpoints, and the WebSocket reconnect behavior (kill the
network and show me the UI response), before Phase 28.
```

### Verify
Manual: join a real interview room, disconnect network mid-session and
confirm the reconnect UX is visible and works, resize the browser
through all 3 breakpoints and confirm the panel layout adapts sensibly.

---

## Phase 28 — Live Interview Room, Part 2: Chat, Co-Pilot, Integrity, Question Injector

**Status: 🔲 NOT BUILT. This is where the streaming-AI-response UX
(Mandate point 7) matters most — take it seriously here.**

### Build prompt
```
[Paste the GLOBAL FRONTEND DESIGN MANDATE above this line first.]

Read PROJECT_PLAN.md Sections 1 (AGENTIC AI WORKFLOW status) and 13
(especially 13.2's AgentBridge decision and 13.3's placeholder-LLM
flag) before starting.

Build ONLY Phase 28 from PHASE_PROMPTS_FRONTEND.md.

Backend: the SAME /ws/interviews/{session_id} gateway from Phase 27,
now handling the M10 Slice 2 message types: agent_event (with
event_type: code_analyzed / copilot_suggestion / integrity_flagged /
integrity_escalation / human_approval_required / fallback),
integrity_event (client sends this), question_request /
phase_transition_request / human_decision (client sends these,
staff-only).

Screens/panels (ALL interviewer-only per role-gating -- an observer/
candidate connection must NEVER see these panels rendered at all, not
just hidden by CSS; gate at the component-instantiation level based on
the room's own role, matching the backend's own "never emitted to
candidate/observer" guarantee):
  - Co-Pilot panel: every copilot_suggestion agent_event renders
    through the Phase 21 streaming-text component. While waiting
    between suggestions, show the Phase 21 "thinking" indicator, not a
    blank panel -- per Section 13.3, remember these are PLACEHOLDER LLM
    responses until Phase 15 lands; do not let the UI imply
    higher-quality output than what's actually being generated right
    now (no need to LABEL it as a placeholder to the interviewer, but
    don't oversell it with excessive AI flourish either).
  - Integrity panel: advisory signals only, rendered calmly (per the
    original plan's own design intent -- this is explicitly NOT meant
    to look like an accusation UI). Show the integrity_escalation
    signal distinctly and clearly when it fires (Rule 5.4) with a
    concrete affordance to use the EXISTING end_session control if the
    interviewer decides to act -- do not build a new "resolve
    escalation" button that doesn't map to any real backend action
    (Section 13.4/PROJECT_PLAN's own note: this is an output signal
    only, not a graph interrupt).
  - Question injector: on question_request, show the "thinking"
    indicator, then on the human_approval_required agent_event
    (approval_type=QUESTION) show the suggested question with clear
    Approve/Edit/Reject actions -- Edit should let the interviewer
    modify the question body before sending an EDITED decision.
    REJECTED should visibly clear the pending suggestion, not just
    silently do nothing.
  - Phase transition control: phase_transition_request +ans the
    resulting human_approval_required (approval_type=PHASE_END)
    confirmation prompt, then phase_changed updates the Phase 27 phase
    indicator for EVERYONE in the room (not just the interviewer who
    requested it -- matches the backend's own room-wide broadcast).
  - Chat panel: role-gated send per Mandate + backend rules (observer
    read-only -- match the backend's own rejection with a clear,
    non-alarming inline message, not a jarring toast for something this
    routine).
  - A `fallback` agent_event (Rule 5.1) shows as a calm, non-scary toast
    ("AI suggestions are temporarily unavailable") -- the session
    continues normally, so the UI must not look broken or alarmed.

Every one of the above must demonstrate the streaming/thinking-state
requirements from the Mandate, live, not just on paper.

After this phase, stop and show me: a full question-suggestion-approve
cycle, a full phase-transition-confirm cycle, an integrity escalation
firing, and the fallback toast firing -- as recordings, before I
approve. This is the phase most likely to look "flat" if you cut
corners on the animation/streaming requirements, so be thorough.
```

### Verify
Manual, live demonstration (recordings) of all 4 flows listed in the
prompt's last paragraph, run against a real interview session with M10
Slice 2's backend.

---

## Phase 29 — Scorecards

**Status: 🔲 NOT BUILT. Depends on backend Phase 16 (M11 Part 2) —
confirm that's built first, or build against a mocked scorecard shape
and flag it clearly, same pattern as Phase 24's AI ranking panel.**

### Build prompt
```
[Paste the GLOBAL FRONTEND DESIGN MANDATE above this line first.]

Build ONLY Phase 29 from PHASE_PROMPTS_FRONTEND.md.

If backend Phase 16 (scorecard approval workflow) isn't built yet,
build this against a clearly-documented mocked scorecard shape matching
PROJECT_PLAN.md's Section 1 scorecard schema, and flag it exactly the
way Phase 24 flagged the AI ranking panel gap.

Screens: post-interview scorecard review (dimension scores + evidence
citations + narrative -- narrative renders via the Phase 21
streaming-text component), interviewer annotation input, approve/
request-revision actions, PDF export trigger + download.

The scorecard's overall_recommendation (STRONG_YES/YES/NO/STRONG_NO)
needs a clear, calm visual treatment -- avoid anything that reads as an
automated hire/reject decision (the backend's own guardrails
deliberately prevent the AI from ever outputting an auto-decision --
the UI must not undo that by making the AI's recommendation LOOK like
a final decision rather than advisory input).

After this phase, stop and show me the scorecard review screen before
Phase 30.
```

### Verify
Manual review of the scorecard screen against both a mocked and (once
available) a real scorecard payload.

---

## Phase 30 — System Admin Dashboard

**Status: 🔲 NOT BUILT. Fully depends on backend Phase 18 (M12,
Reporting Service) — do not start this phase until that exists, since
there is no meaningful data to build against otherwise.**

### Build prompt
```
[Paste the GLOBAL FRONTEND DESIGN MANDATE above this line first.]

Confirm backend Phase 18 (Reporting Service + system admin API) is
built before starting this phase -- if it isn't, stop and tell me
instead of building against mocked data, since this is an internal
admin tool where getting the real data shape right matters more than
shipping fast.

Build ONLY Phase 30 from PHASE_PROMPTS_FRONTEND.md.

Screens: tenant list + stats, error log viewer, guardrail trigger
frequency (by agent/rule/tenant -- this is genuinely useful as a real
chart, not just a table; consider a simple time-series or bar chart
here), audit trail viewer. system_admin role only -- confirm RoleGuard
actually blocks non-system_admin users from this whole route tree, not
just hides the nav link.

After this phase, stop and show me the admin screens before Phase 31.
```

### Verify
Manual review, confirming non-system_admin users are genuinely blocked
(not just UI-hidden) from every admin route.

---

## Phase 31 — Global Polish Pass

**Status: 🔲 NOT BUILT. This is the LAST frontend phase — do it only
after every other Phase 21-30 screen exists.**

### Build prompt
```
[Paste the GLOBAL FRONTEND DESIGN MANDATE above this line first.]

Build ONLY Phase 31 from PHASE_PROMPTS_FRONTEND.md.

This phase is a full audit pass across EVERY screen built in Phases
21-30, checking:
1. Accessibility: run an automated audit (axe or equivalent) across
   every route, fix every violation, then do a genuine keyboard-only
   pass across the whole app (not just the style guide from Phase 21).
2. Responsive edge cases: re-test every screen at 375px/768px/1024px/
   1440px -- specifically hunt for anything that slipped through
   because it wasn't the focus of its own phase (e.g. does the toast
   system still stack correctly ON TOP OF the live interview room's
   dense layout at mobile width?).
2b. Cross-screen consistency: confirm every screen actually uses Phase
   21's design tokens/components -- hunt for any place a later phase
   drifted from the system (a one-off color, a hardcoded spacing value,
   a bespoke loading spinner instead of the shared skeleton component).
3. Performance: check bundle size, lazy-load feature routes if not
   already done, confirm the live interview room specifically doesn't
   jank on a mid-range device (this is the most animation/websocket-
   heavy screen in the app).
4. Consistency of the 4 async states (Mandate point 3) across every
   list/data screen -- confirm none of them still show a "TODO" empty
   state or a lone spinner instead of a proper skeleton.
5. `prefers-reduced-motion` respected everywhere, not just in the
   Phase 21 style guide.

Produce a written findings + fixes summary, not just a diff -- I want
to see what was actually wrong before this pass, not just trust that
it's fixed now.

After this phase, the frontend is considered feature-complete against
Section 7's original scope. Give me the findings summary and wait for
my sign-off.
```

### Verify
Review the written findings/fixes summary + spot-check a handful of
the specific issues it claims to have fixed, live in the browser.
