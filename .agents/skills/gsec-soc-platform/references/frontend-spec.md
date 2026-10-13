# Frontend Technical Specifications (Node 3 & Node 4)

## 1. Node 3: Core UI & State Architecture (Vite + React + TS)

### Styling & Typography System
*   **Palette**:
    *   Primary Background: `#05070A` (Deepest Void)
    *   Surface Card: `#0C1017` / `#131924`
    *   Borders: `#1E293B`
    *   Accent Cyan: `#06B6D4` (Nominal / Active)
    *   Accent Red: `#EF4444` (Compromised / Lateral)
    *   OpSec Purple: `#A855F7` (Zero-Day Exfiltration / Stealth)
*   **Fonts**:
    *   UI / Headers: `Inter`, `Roboto`, `system-ui`
    *   Telemetry / IPs / Hashes: `JetBrains Mono`, `Fira Code`, `monospace`

### Zustand Global Tactical Store (`src/store/useTacticalStore.ts`)
```typescript
import { create } from 'zustand';

interface TacticalState {
  currentDay: number;
  emergencyActive: boolean;
  isContained: boolean;
  covertDismissed: boolean;
  setDay: (day: number) => void;
  setEmergency: (active: boolean) => void;
  setContained: (contained: boolean) => void;
  dismissCovert: () => void;
}

export const useTacticalStore = create<TacticalState>((set) => ({
  currentDay: 1,
  emergencyActive: false,
  isContained: false,
  covertDismissed: false,
  setDay: (day) => set({ currentDay: day, isContained: false, covertDismissed: false }),
  setEmergency: (active) => set({ emergencyActive: active }),
  setContained: (contained) => set({ isContained: contained }),
  dismissCovert: () => set({ covertDismissed: true }),
}));
```

---

## 2. Node 4: Advanced Visuals & Effects (React Flow + Framer Motion)

### React Flow Topology (`components/visuals/TopologyGraph.tsx`)
*   Uses `@xyflow/react` (formerly React Flow).
*   Must import `@xyflow/react/dist/style.css` in root CSS.
*   Custom nodes for:
    *   `GatewayNode`
    *   `DatabaseNode`
    *   `HostileNode`
*   Pulse effects via Tailwind animation: `animate-pulse shadow-[0_0_20px_rgba(239,68,68,0.7)]`.
*   Animated edges with flowing SVG stroke dashoffset.

### Shuffle SOAR Playbook (`components/visuals/SoarSequence.tsx`)
*   Swipe-to-authorize slider button.
*   Sequential animation:
    1.  `[Step 1: Anomaly Verified - MITRE TA0010]` (Green)
    2.  `[Step 2: Subnet 10.0.4.0/24 Isolated via iptables]` (Amber -> Green)
    3.  `[Step 3: Ingress 194.26.29.112 Routed to Honeypot]` (Cyan)
*   Final terminal container rendering raw `terminal_trace` response with dark monospaced font.

### OpSec Covert Alert Mockup (`components/visuals/CovertSmartwatchAlert.tsx`)
*   Triggers when `emergencyActive === true && !covertDismissed`.
*   Framed as companion device / smartwatch UI in bottom-right corner.
*   Cryptic message: `"SYSTEM HEALTH: PROTOCOL OMEGA-77 SYNC"`.
*   Subtle high-frequency vibration via Framer Motion:
    ```typescript
    animate={{ x: [-1, 1, -1, 1, 0] }}
    transition={{ repeat: Infinity, duration: 0.15, repeatDelay: 3 }}
    ```
*   Swipe-to-dismiss via `drag="x"` and `dragConstraints={{ left: 0, right: 200 }}`.
