# [Zero-Day Quarantine, Real-Time Honeypot & Forensic Audit] Implementation Plan

**Goal:** Implement a cinematic, realistic 5-phase zero-day response pipeline with progressive kernel microsegmentation, split-screen honeypot sandbox with 10s attacker cadence, critical evasion pop-up, real-time editable report with markdown download, formal audit signing, and immutable read-only resolved dossier view.
**Architecture:** Frontend state orchestrator via Zustand with tactical timers, split-screen responsive view in `App.tsx`, progressive microsegmentation controller in `SoarSequence.tsx`, live adversary sandbox in `HoneypotSandboxRoom.tsx`, and audit/dossier modals.
**Tech Stack:** React 18, TypeScript, Tailwind CSS, Lucide React, Framer Motion, Zustand.
**Spec Reference:** [`docs/superpowers/specs/zero-day-quarantine-honeypot.md`](file:///c:/Users/Alejandro/Desktop/SuitoCarpeta/Malackathon/docs/superpowers/specs/zero-day-quarantine-honeypot.md)

---

## File-First Mapping
* **Modified**: `gsec-soc-platform/tactical-ui/src/types/incidents.ts` - New types for Honeypot events, sessions, and forensic dossiers.
* **Modified**: `gsec-soc-platform/tactical-ui/src/store/useTacticalStore.ts` - State management for microsegmentation latency, honeypot progression, critical pop-up, draft report editing, and audit archiving.
* **Modified**: `gsec-soc-platform/tactical-ui/src/components/visuals/SoarSequence.tsx` - Progressive microsegmentation with kernel feedback and hook animation.
* **Created**: `gsec-soc-platform/tactical-ui/src/components/honeypot/HoneypotSandboxRoom.tsx` - Split-screen honeypot room with Sargentin, 10s event cadence, evasion pop-up, and editable report.
* **Created**: `gsec-soc-platform/tactical-ui/src/components/incidents/ForensicAuditModal.tsx` - Step 4 formal audit review and operator cryptographic signature modal.
* **Created**: `gsec-soc-platform/tactical-ui/src/components/incidents/ResolvedIncidentDossierModal.tsx` - Immutable read-only dossier viewer for contained incidents.
* **Modified**: `gsec-soc-platform/tactical-ui/src/App.tsx` - Integration of split-screen honeypot view, audit modal, and read-only dossier modal.

---

## Tasks

### Task 1: Extend State Models and Zustand Store
- [x] Step 1: Define TypeScript interfaces in `src/types/incidents.ts` (`HoneypotStage`, `HoneypotEvent`, `HoneypotSession`, `FullForensicDossier`).
- [x] Step 2: Implement state & actions in `src/store/useTacticalStore.ts`:
  - `isIsolatingHost: Record<string, boolean>` & `isolationStep: Record<string, number>`
  - `startMicrosegmentation(incidentId)` (progresses through 3 kernel phases over ~3.5s)
  - `activeHoneypotIncidentId: string | null` (triggers split-screen honeypot view)
  - `honeypotSessions: Record<string, HoneypotSession>` (stores events, timer, critical alert state, analyst draft)
  - `advanceHoneypotStage(incidentId)` & `dismissCriticalAlert(incidentId)`
  - `updateAnalystNotes(incidentId, notes)` & `closeHoneypotAndPrepareAudit(incidentId)`
  - `signAndArchiveIncident(incidentId, notes)` & `viewingResolvedIncidentId: string | null`
- [x] Step 3: Verify TypeScript compilation via `npx tsc --noEmit`.

### Task 2: Progressive Kernel Micro-Segmentation (Paso 2)
- [x] Step 1: In `src/components/visuals/SoarSequence.tsx`, replace instant `/aislar_host` logic with `isIsolatingHost` animation.
- [x] Step 2: Render progressive visual indicator (Step 1: Compilando XDP eBPF -> Step 2: Inyectando regla RAW iptables -> Step 3: Verificando aislamiento de paquetes).
- [x] Step 3: Pipe live kernel stream messages to `terminalLogs` with timestamps during isolation.
- [x] Step 4: Verify UI behavior and ensure clean transition to Step 3.

### Task 3: Split-Screen Honeypot Sandbox Monitor with Sargentin & Evasion Pop-Up
- [x] Step 1: Create `src/components/honeypot/HoneypotSandboxRoom.tsx`:
  - Visual status HUD: Honeypot Cowrie-DMZ active, live uptime counter, adversary socket.
  - Attacker event sequence with 10-second auto-advancement:
    - Phase 1: Probing & reconnaissance.
    - Phase 2: Stage 2 payload download attempt.
    - Phase 3: Critical Sandbox Escape Attempt (triggers Evasion Pop-up).
    - Phase 4: Payload trapped & memory scraped.
  - Sargentin narration box: Visor avatar updating dynamically, typewriter-like tactical explanation, actionable tips.
  - Critical Evasion Pop-up Modal: Tactical red alert, "AUTORIZAR CONGELACIÓN INMEDIATA", frustrates the evasion.
  - Real-time editable markdown report area with auto-populated IoCs and user editable observations.
  - Download report button (`.md` file generation with proper mime-type).
  - "Concluir Cuarentena" button to return to incident view with Step 4 unlocked.
- [x] Step 2: Integrate `HoneypotSandboxRoom` into `App.tsx` as a split-screen responsive layout when `activeHoneypotIncidentId` is set.
- [x] Step 3: Verify TypeScript compilation via `npx tsc --noEmit`.

### Task 4: Formal Audit Signing Modal (Paso 4)
- [x] Step 1: Create `src/components/incidents/ForensicAuditModal.tsx`:
  - Full-screen tactical overlay showing comprehensive honeypot evidence, enforced rules, analyst signature badge, and SHA-256 seal.
  - Button "Firmar Dictamen y Archivar en DuckDB".
  - On confirm: calls `signAndArchiveIncident`, routes back to Global Map view.
- [x] Step 2: Wire up Step 4 in `SoarSequence.tsx` to open `ForensicAuditModal`.
- [x] Step 3: Verify TypeScript compilation via `npx tsc --noEmit`.

### Task 5: Immutable Read-Only Resolved Incident Dossier
- [x] Step 1: Create `src/components/incidents/ResolvedIncidentDossierModal.tsx`:
  - Read-only forensic view displaying all 4 completed phases, immutable report, and operator stamp.
  - No editable inputs, clear "EXPEDIENTE AUDITADO // REGISTRO INMUTABLE" watermark.
  - Button to re-download the signed forensic report.
- [x] Step 2: Wire up selection of resolved incidents from `IncidentFeedSidebar.tsx` and `App.tsx` to display this modal.
- [x] Step 3: Verify TypeScript compilation via `npx tsc --noEmit`.

### Task 6: Final Verification & Polish
- [x] Step 1: Run `npx tsc --noEmit` and `npm run build` in `tactical-ui`.
- [x] Step 2: Verify all flows end-to-end:
  - Step 1 -> Step 2 (progressive kernel isolation) -> Step 3 (split-screen honeypot + 10s events + critical pop-up + editable report + download) -> Step 4 (audit modal) -> Global Map -> Click resolved incident (read-only dossier).
