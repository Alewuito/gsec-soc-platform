# Tarea Parte 2 — Artina (Codex): Frontend Tactical UI & Consola de Analista

> **Objetivo**: Integrar en la consola existente (`tactical-ui`) los requerimientos funcionales y de seguridad estrictos del **Reto 2 (Desarrollo Web)**.  
> **Directorio de trabajo principal**: `gsec-soc-platform/tactical-ui/`  
> **Tecnologías**: React 18, Vite 6, TypeScript, Tailwind CSS, Framer Motion, Zustand.

---

## 1. Misión Principal

El jurado evaluará una consola accesible, reactiva y segura que permita a los analistas explorar la telemetría del incidente. Ya disponemos de una interfaz visualmente sobresaliente (dark glassmorphism, Three.js, React Flow). Tu trabajo es dotarla de la lógica de negocio requerida en el enunciado:
1. **Login con 2 Roles**: Pantalla de acceso y control de permisos (`Analista` vs `Responsable`).
2. **Línea Temporal con Filtros**: Tabla interactiva con filtros por usuario, equipo, origen y rango temporal.
3. **Alertas con Triaje y Notas de Caso**: Sistema de cambio de estado (`Nueva` -> `En Investigación` -> `Cerrada`) y bitácora de anotaciones.
4. **Visualización de Grafo y MITRE ATT&CK**: Grafo del movimiento lateral y mapa de calor de tácticas.
5. **BLINDAJE ANTI-XSS (Crítico para la Nota)**: El enunciado advierte que el jurado inyectará user-agents y nombres de muestras maliciosas (ej. `<iframe src=//evil.example></iframe>`). Todo dato de telemetría debe renderizarse como texto plano escapado, **NUNCA con `dangerouslySetInnerHTML`**.

---

## 2. Componentes a Desarrollar o Ampliar

### A. Autenticación y Control de Acceso (`src/components/auth/LoginModal.tsx`)
- Modal o pantalla de inicio de sesión conectada a `POST /api/auth/login`.
- Selector rápido o inputs para los dos roles:
  - **Analista SOC** (`analista` / `Analista_GSEC.2026`): Acceso a visor temporal, triaje a `En Investigación` y añadir notas.
  - **Responsable de Guardia** (`responsable` / `Lead_GSEC.2026`): Acceso total, cierre de alertas (`Cerrada`), autorización de playbooks SOAR y auditoría.
- Estado persistido en Zustand (`src/store/useAuthStore.ts`):
  ```typescript
  interface AuthState {
    user: { username: string; role: 'analista' | 'responsable'; name: string } | null;
    token: string | null;
    login: (username: string, role: 'analista' | 'responsable') => void;
    logout: () => void;
  }
  ```

### B. Línea Temporal Filtrable (`src/components/timeline/TimelineViewer.tsx`)
- Ubicada en la barra de navegación principal (Tab "Línea Temporal" o "Telemetría").
- **Barra de Filtros**:
  - Input de búsqueda de Usuario (ej. `lgarcia`, `pnavarrol`, `adm_lab`).
  - Input de Host (ej. `ws-mal-017`, `srv-files-01`, `srv-portal-01`).
  - Dropdown de Fuente (`Todas`, `EDR`, `Proxy`, `Firewall`, `WinSec`, `VPN`, `DBAudit`).
  - Selector de Rango Temporal (Inicio y Fin UTC).
- **Tabla de Eventos**:
  - Columnas: Timestamp UTC, Fuente, Host, Usuario, Detalle del Evento, Acción.
  - Paginación dinámica (petición a `/api/events?page=X&limit=50`).
  - Micro-animaciones al actualizar registros.

### C. Sistema de Alertas con Triaje (`src/components/alerts/AlertsTriagePanel.tsx`)
- Bandeja de incidentes con contador en tiempo real (`Nueva`, `En Investigación`, `Cerrada`).
- Alertas clave iniciales del incidente:
  1. `ALERTA-001`: Spear-phishing detectado (Enlace `PoC_CVE-2026-4418.zip`).
  2. `ALERTA-002`: Proceso sospechoso `wupdsvc.dll` balizando hacia `api.telemetry-sync.example`.
  3. `ALERTA-003`: Acceso anómalo a memoria LSASS desde `rundll32.exe`.
  4. `ALERTA-004`: Movimiento lateral con `adm_lab` hacia `srv-files-01`.
  5. `ALERTA-005`: Extracción masiva de base de datos de inteligencia (`intel.case_intel`).
  6. `ALERTA-006`: Exfiltración HTTP PUT masiva (1.38 GB) a `files.cloudbox-storage.example`.
  7. `ALERTA-007`: Despliegue de servicio `MalakaSvc` / ransomware Malaka Locker en 25 puestos.
- Cada alerta permite cambiar estado (guardado en API mediante `PATCH /api/alerts/:id` con estados `"nueva" | "en_investigacion" | "cerrada"`) y desplegar su panel de **Notas de Caso**.

### D. Notas de Caso (`src/components/alerts/CaseNotes.tsx`)
- Área de texto para añadir notas forenses firmadas con el usuario logueado y timestamp UTC.
- Historial de comentarios visible en la alerta.

### E. Mapa de Calor MITRE ATT&CK (`src/components/shared/MitreMatrix.tsx`)
- Matriz visual que resalta las técnicas detectadas:
  - `T1566.002`: Spearphishing Link
  - `T1204.002`: User Execution: Malicious File
  - `T1059.001`: PowerShell Execution
  - `T1053.005`: Scheduled Task: WindowsUpdateCheck
  - `T1003.001`: OS Credential Dumping: LSASS Memory
  - `T1021.002`: SMB/Windows Admin Shares (`ADMIN$`)
  - `T1071.001`: Web Protocols (C2 HTTP/HTTPS)
  - `T1567.002`: Exfiltration to Cloud Storage (`cloudbox-storage.example`)
  - `T1486`: Data Encrypted for Impact (Malaka Locker)

---

## 3. Checklist Paso a Paso para Artina

- [ ] **Paso 1**: Crear `useAuthStore.ts` y añadir el modal/formulario de login en `tactical-ui`. Probar el cambio entre roles `analista` y `responsable`.
- [ ] **Paso 2**: Crear el componente `TimelineViewer.tsx` con filtros reactivos y conectarlo a `api.fetchEvents` (o fallback a datos locales en caso de desconexión del backend).
- [ ] **Paso 3**: Crear `AlertsTriagePanel.tsx` con el selector de estado (`Nueva`, `En Investigación`, `Cerrada`) y el editor de notas de caso.
- [ ] **Paso 4**: Integrar el componente `MitreMatrix.tsx` con chips visuales e indicadores de confianza.
- [ ] **Paso 5**: **Auditoría de Seguridad Anti-XSS**: Asegurar que en ningún componente se use `dangerouslySetInnerHTML` al renderizar campos procedentes de logs (`cmdline`, `user_agent`, `subject`, `details`).
- [ ] **Paso 6**: Ejecutar `npm run build` en `tactical-ui` y comprobar que compila con 0 errores TypeScript.
