# InSyncHire Frontend Architectural Decisions & Locked Specifications

> **Document Status**: Authoritative Architectural Decisions (Locked in Task F1)  
> **Audience**: Product Leadership, Technical Lead, Frontend Engineers  
> **Classification**: Closed Decision Record (Task F1)

---

## 1. Decision 1 — Visual Identity Concept Selection
- **Status**: **LOCKED — Concept 1 (Modern Digital Editorial / Executive Terminal)**
- **Typography**: 
  - Headings & Editorial Titles: **Newsreader** (Optical variable digital editorial serif)
  - UI Controls, Body & Data: **Inter** (Modern neutral sans)
  - Code & Technical Readouts: **JetBrains Mono** (Technical monospace)
- **Design Persona**: Deep slate & porcelain backgrounds, high-stakes precision, dignified editorial confidence, balanced density.
- **AI Signature**: Electric Violet / Ultraviolet (`#8b5cf6` / `#7c3aed`), glowing phosphorescent border accents, accompanied always by the `✦` glyph (never color alone).

---

## 2. Decision 2 — Charting Library Selection
- **Status**: **LOCKED — Apache ECharts (Tree-Shaken)**
- **Justification**:
  - Apache ECharts natively supports multi-dimensional radar/spider charts (scorecards), candidate conversion funnel charts (recruiter pipeline), and time-series line charts with rich tooltip customization.
  - Submodules are tree-shaken and lazy-loaded on demand (core + Canvas renderer + Line/Radar/Funnel charts), keeping bundle size low.
  - Full adherence to CSS custom property design tokens across all 6 themes.

---

## 3. Decision 3 — Identity & Session Rehydration Strategy (`GET /auth/me`)
- **Status**: **RESOLVED & BUILT (Backend Milestone B1)**
- **Implementation**:
  - Backend Milestone B1 built and verified `GET /auth/me` (cookie-authenticated via `insynchire_access`, with full session fingerprint re-validation).
  - Returns `user_id`, `email`, `full_name`, `account_type`, `is_email_verified`, and active tenant context (`tenant_id`, `org_id`, `role`) when present.
  - `GET /tenant/workspaces` returns all workspaces the caller belongs to via `user_tenant_index`.
  - Frontend `APP_INITIALIZER` invokes `GET /api/auth/me` to rehydrate state on every page load/reload.

---

## 4. Decision 4 — Code Editor Packaging & Mobile Strategy
- **Status**: **LOCKED — Hybrid Editor (Monaco on Desktop/Tablet, CodeMirror 6 on Phones)**
- **Desktop & Tablet ($\ge 640\text{px}$)**: Lazy-loaded **Monaco Editor** chunk, bundled only on the live interview room route (`/interview/:id/room`).
- **Mobile Phones ($< 640\text{px}$)**: Lightweight **CodeMirror 6** editor designed for mobile touch input and virtual keyboards, avoiding Monaco's heavy virtual DOM overhead on phones.

---

## 5. Decision 5 — Simulated Video/Audio Feed in Live Interview Room
- **Status**: **LOCKED — Labeled Non-Functional Tile (Zero WebRTC / Zero `getUserMedia`)**
- **Implementation**:
  - The live room video area renders high-fidelity participant tiles with role badges, avatar initials, and active speaker visual cues.
  - Displays a clean, professional banner: `"Media Server Disconnected (Simulated Video/Audio Tile)"`.
  - **Zero Media Permissions**: The application **NEVER** calls `navigator.mediaDevices.getUserMedia()`. Microphone and camera permission requests are strictly disabled.
