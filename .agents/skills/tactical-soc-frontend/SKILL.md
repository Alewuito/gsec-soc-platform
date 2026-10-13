---
name: tactical-soc-frontend
description: >-
  Use when designing, building, or refining the frontend UI/UX for the GSEC SOC Platform.
  Enforces hyper-realistic Google Chronicle/Mandiant visual aesthetics, dark glassmorphism,
  60 FPS micro-animations, React Flow topology, Shuffle SOAR sequences, and CISO covert alerts.
---

# Tactical SOC Frontend Showstopper Skill

## Overview
This skill governs the construction of a **visually stunning, military-grade SOC war room interface** designed to captivate the Google Safety Engineering Center (GSEC) jury. It prioritizes high data density, flawless aesthetics, zero-latency interactions, and cinematic micro-animations.

---

## The Visual Identity Matrix

### 1. Color Palette (Deep Void & Tactical Accents)
*   **Canvas Void**: `#05070A` (Background principal absoluto)
*   **Surface Cards**: `#0B0F17` con bordes `border border-cyan-500/10` y `backdrop-blur-md`
*   **Status Nominal**: `#06B6D4` (Cian táctico) / `#10B981` (Verde seguro)
*   **Lateral Compromise**: `#EF4444` (Rojo amenaza activa)
*   **Zero-Day Stealth**: `#A855F7` (Púrpura OpSec de exfiltración profunda)
*   **Muted Data**: `#64748B` (Gris frío para metadatos secundarios)

### 2. Dual-Typography System
*   **UI Labels, Botones y Títulos**: `Inter`, `Roboto`, `system-ui` (Afinidad Google, alta legibilidad).
*   **Telemetría, IPs, Hashes y Logs**: `JetBrains Mono`, `Fira Code`, `monospace` (Rigor técnico militar).

---

## Core Visual Showcase Components

### Componente 1: Scrubber Temporal DVR (Security Onion Time Machine)
*   **Ubicación**: Anclado en la parte inferior fija (`fixed bottom-0 left-0 right-0 z-40`).
*   **Comportamiento**:
    *   Slider ultra-fluido de 1 a 30 días con visualización de fecha UTC y ticks de actividad.
    *   Al deslizar, muta instantáneamente el estado global de Zustand (`currentDay`).
    *   Indicadores en tiempo real: Volumen de eventos, Megabytes exfiltrados y estado de alerta.

### Componente 2: Topología de Red Dinámica (Cilium Hubble + VirusTotal Graph)
*   **Librería**: `@xyflow/react` (React Flow).
*   **Alineación Visual**:
    *   **Días 1–11**: Nodos en calma con halos tenues cian/verdes; conexiones estables.
    *   **Día 12**: El nodo `VPN Gateway` entra en alerta: halo pulsante rojo (`shadow-[0_0_25px_rgba(239,68,68,0.6)]`) y paquetes animados viajando hacia el `Database Vault`.
    *   **Día 15 (Clímax)**: Ramificación violenta hacia IPs externas desconocidas (`194.26.29.112`). Líneas púrpuras neón con animación continua `stroke-dashoffset`.

### Componente 3: Secuencia de Contención SOAR (Shuffle Playbook)
*   **Interacción**: Control interactivo **"Swipe to Contain"** (evita botones simples y genéricos).
*   **Coreografía de Framer Motion**:
    1.  Bloque 1 iluminado: `[ANOMALY VERIFIED // MITRE TA0010]` (Verde esmeralda).
    2.  Bloque 2 iluminado: `[SUBNET 10.0.4.0/24 ISOLATED // IPTABLES ENFORCED]` (Ámbar a Verde).
    3.  Bloque 3 iluminado: `[INGRESS 194.26.29.112 REROUTED // HONEYPOT ACTIVE]` (Cian táctico).
*   **Terminal Raw Output**: Contenedor inferior monospaciado que escupe en directo la respuesta de iptables devuelta por el backend en Go.

### Componente 4: Alerta Encubierta CISO (OpSec Smartwatch Companion)
*   **Gatillo**: Se activa automáticamente al llegar al Día 15 (`emergencyActive === true`).
*   **Camuflaje Psicológico**: Simula un widget de smartwatch o móvil en la esquina inferior derecha.
*   **Mensaje**: `"SYSTEM HEALTH: SYNC CODE OMEGA-77"`. En lugar de asustar con sirenas rojas, utiliza lenguaje críptico militar.
*   **Micro-animación**: Vibración háptica de alta frecuencia simulada con Framer Motion (`x: [-1, 1, -1, 1, 0]`).
*   **Swipe to Dismiss**: Arrastre horizontal con física para ocultar la notificación rápidamente.

### Componente 5: Taxonomía Visual TheHive (MITRE Badges)
*   Badges de alto contraste con tipografía mono condensada:
    *   `[TA0010: EXFILTRATION]` en rojo con borde brillante.
    *   `[T1078: VALID ACCOUNTS]` en ámbar.
    *   `[T1048: EXFIL ALTERNATIVE PROTOCOL]` en púrpura neón.

---

## Arquitectura de Resiliencia (Blindaje 100% para la Demo)

Para garantizar que la demo de 7 minutos nunca falle ante el jurado:
1.  **Mocks Reactivos Integrados (`src/mocks/`)**: Si el servidor en Go o la red de la hackathon se congela, el frontend debe cambiar automáticamente a los fixtures estáticos sin romperse ni mostrar pantallas en blanco.
2.  **Optimistic UI Updates**: Cualquier interacción en el scrubber o en el botón de contención actualiza el estado visual inmediatamente a 60 FPS antes de recibir la confirmación HTTP.
3.  **Modularidad de Tokens**: Diseñar cada componente en menos de 100-150 líneas de código para permitir ediciones quirúrgicas sin saturar la ventana de contexto de las IAs.

---

## References & Design Patterns
*   [Visual Components & Code Patterns](./references/visual-components.md)
*   [WOW-Factor Libraries & 3D Globe Guide](./references/wow-libraries.md)
