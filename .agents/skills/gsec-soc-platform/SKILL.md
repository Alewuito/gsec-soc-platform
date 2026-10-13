---
name: gsec-soc-platform
description: >-
  Comprehensive orchestration skill for building, integrating, and validating the GSEC SOC Incident Response Platform
  (Malackathon UMA). Governs the 4-node architecture: Node 1 (Go DuckDB Data Engine), Node 2 (Threat Logic & Wazuh Active Defense),
  Node 3 (Core UI, Zustand DVR Scrubber, MITRE Taxonomy), and Node 4 (React Flow Topology, VirusTotal Graph, Shuffle SOAR, OpSec Covert Alerts).
---

# GSEC SOC Incident Response Platform Skill

## Overview
This skill operationalizes the architecture and development lifecycle for the **GSEC SOC Incident Response Platform** for the Malackathon ETSII UMA. It enforces Google technological affinity (Golang, high-density telemetry, data integrity) while preserving absolute vendor and brand independence.

The solution is implemented as a monorepo (`gsec-soc-platform`) composed of:
1. `api-engine`: High-performance Go (1.22+) backend with DuckDB OLAP ingestion, Fiber REST API, and host-level active containment.
2. `tactical-ui`: Vite + React + TypeScript frontend featuring a 30-day time-machine DVR scrubber, React Flow network topology, Shuffle SOAR containment playbooks, and CISO OpSec covert alerts.

---

## 4-Node Architectural Separation

```
gsec-soc-platform/
├── api-engine/                 # Backend (Go 1.22+)
│   ├── cmd/
│   │   ├── generator/          # Node 1: 30-day synthetic telemetry generator
│   │   └── server/             # Node 1 & 2: Fiber REST API server
│   ├── internal/
│   │   ├── database/           # Node 1: DuckDB connection & OLAP queries
│   │   ├── models/             # Node 1 & 2: Data models & API contracts
│   │   ├── threats/            # Node 2: Topology state machine & detection
│   │   └── defense/            # Node 2: Active defense OS execution (iptables)
│   ├── data/                   # Generated JSON logs & DuckDB database
│   └── fw_rules.mock.log       # Live trace log of contained threats
└── tactical-ui/                # Frontend (Vite + React + TS)
    └── src/
        ├── store/              # Node 3: Zustand global state (currentDay, emergency flag)
        ├── components/
        │   ├── layout/         # Node 3: DVR timeline scrubber, Sidebar, Intelligence Feed
        │   ├── shared/         # Node 3: MITRE ATT&CK pill tags, high-density stats
        │   └── visuals/        # Node 4: React Flow topology, SOAR sequence, Covert Alerts
        └── mocks/              # Node 3 & 4: Offline fallback fixtures for live demo
```

---

## Execution Procedures

### 1. Verification of Environment
Run the environment verification script before compilation:
```powershell
.\.agents\skills\gsec-soc-platform\scripts\verify-env.ps1
```
*   **Go & CGO**: DuckDB requires CGO (`gcc` must be present in `PATH`). If missing, follow the [Human Action Protocol](#human-action-required-protocol).
*   **Node.js**: Requires Node 18+ for Vite and React 18/19.

### 2. Node 1: Data Engine Workflow
1.  **Synthetic Telemetry Generation**:
    *   Command: `go run ./cmd/generator`
    *   Iterates Days 1–30. Baseline: 50,000 events/day.
    *   Day 15: Simulates massive zero-day exfiltration spike (3x volume, multi-megabyte transfers).
    *   Output: Per-day raw JSON files in `api-engine/data/`.
2.  **DuckDB OLAP Indexing**:
    *   Traverse `data/` and ingest JSON files into an in-memory or file-backed DuckDB `events` table.
    *   Execute: `CREATE INDEX idx_events_day ON events(day);`
    *   Aggregate telemetry queries on demand in sub-millisecond response times.
3.  **Fiber Telemetry Endpoint**:
    *   `GET /api/telemetry?day={1-30}` returning JSON adhering to [API Contracts](./references/api-contracts.md).

### 3. Node 2: Threat Logic & Active Defense Workflow
1.  **Topology State Machine**:
    *   Evaluates day `D`.
    *   Days 1–11: Nominal status (Internal VPN, Database Vault, Foreign IP idle).
    *   Day 12: VPN Gateway compromised, malicious flow edge animated.
    *   Day 15: Zero-day exfiltration. Database Vault dynamically branches to rogue foreign IPs; emergency flag triggers `true`.
2.  **Wazuh-Style Host Execution**:
    *   `POST /api/containment` with payload `{"action": "isolate_subnet", "threat_ip": "..."}`.
    *   Executes host shell command:
        `echo "[$(date -u +'%Y-%m-%dT%H:%M:%SZ')] iptables -A FORWARD -s <threat_ip> -j DROP" >> fw_rules.mock.log`
    *   Returns raw terminal trace proving execution.

### 4. Node 3: Core UI & Layout Workflow
1.  **Zustand Global State**:
    *   Manages `currentDay` (1–30, default 1).
    *   Listens for backend `emergency` flag mutation.
2.  **Chronicle/Mandiant Aesthetics**:
    *   Dark background (`#0A0D12` / `#05070A`), high-density layout.
    *   Inter/Roboto typography for UI; Monospace for IPs, timestamps, and hashes.
3.  **Bottom DVR Scrubber**:
    *   Synchronizes entire viewport to `currentDay` via TanStack Query.
4.  **MITRE ATT&CK Badges**:
    *   Standardized pill tags (`TA0010: EXFILTRATION`, `T1078: VALID ACCOUNTS`).

### 5. Node 4: Advanced Visuals & Effects Workflow
1.  **Cilium Hubble Topology**:
    *   React Flow graph. Nominal nodes calm green/cyan; compromised nodes pulse with intense glow.
    *   Edges animate packet stream during active attacks.
2.  **VirusTotal Graph Exfiltration**:
    *   At Day 15, dynamic branch edges project exfiltration paths to rogue external IPs.
3.  **Shuffle SOAR Containment Playbook**:
    *   Swipe-to-authorize interaction.
    *   Sequentially illuminates blocks: `[Threat Detected] -> [Isolating Subnet] -> [Honeypot Routed]`.
    *   Displays raw terminal output from Go backend.
4.  **Covert CISO Companion App**:
    *   Psychological camouflage on Day 15 emergency: slides in mimicking a smartwatch OS update (`System Sync: Code OMEGA-77`).
    *   High-frequency tactical haptic micro-animation.
    *   Swipe-to-dismiss mechanic.

---

## 7-Minute Pitch Narrative Protocol

| Time | Action | Visual Anchor | Focus for Jury |
| :--- | :--- | :--- | :--- |
| **0:00 - 1:30** | Baseline & Architecture | Day 1 Scrubber, calm React Flow, DuckDB stats | Performance, clean Go stack, Google affinity without cloning |
| **1:30 - 3:30** | Timeline Scrubbing | Scrubber dragged to Day 15 | Sub-millisecond DuckDB aggregation, MITRE tags turn red, topology erupts |
| **3:30 - 4:45** | OpSec Covert Alert | Covert smartwatch alert slides in | Discretion for CISO, sidebar lookup decoding `OMEGA-77` |
| **4:45 - 6:00** | Active Containment | Shuffle SOAR swipe sequence | Real OS execution, `fw_rules.mock.log` trace displayed in dark UI |
| **6:00 - 7:00** | Conclusion & Q&A Prep | Full containment state | Ready for technical code defense during jury audit |

---

## HUMAN ACTION REQUIRED Protocol

When encountering system-level blockers, immediately halt execution and emit a visible prompt:

```text
================================================================================
🚨 HUMAN ACTION REQUIRED: <Issue Title>
================================================================================
Cause: <Detailed explanation of environment limitation>
Command to execute:
  <Exact terminal command for operator>
Verification:
  <How to check it was resolved>
================================================================================
```

### Common Triggers:
1.  **Missing CGO / GCC**: DuckDB driver fails compilation. Operator must install `mingw-w64` or `tdm-gcc` or use precompiled binaries / Docker.
2.  **React 18/19 Peer Conflicts**: Operator must run `npm install --legacy-peer-deps`.
3.  **React Flow CSS missing**: Operator must add `@import '@xyflow/react/dist/style.css';` to global styles.

---

## References & Documentation
*   [API Contracts](./references/api-contracts.md)
*   [Backend Specifications (Node 1 & Node 2)](./references/backend-spec.md)
*   [Frontend Specifications (Node 3 & Node 4)](./references/frontend-spec.md)
