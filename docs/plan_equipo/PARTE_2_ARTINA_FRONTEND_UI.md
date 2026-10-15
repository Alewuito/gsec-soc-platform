# Tarea Parte 2 — Artina (Codex): Frontend Tactical UI & Consola de Analista

> **Objetivo**: Desarrollar de forma autónoma en `tactical-ui` los requerimientos funcionales y de seguridad estrictos del **Reto 2 (Desarrollo Web)** y refactorizar el diseño al estándar pragmático **"Google Internal SecOps"** siguiendo la **Interfaz de Colores de Análisis de Ciberseguridad**, usando fixtures locales antes de conectar la API real.
> **Directorio de trabajo principal**: `gsec-soc-platform/tactical-ui/`  
> **Tecnologías**: React 18, Vite 6, TypeScript, Tailwind CSS, Framer Motion, Zustand.  
> **Modelo de IA**: Codex  
> **Bitácora Exclusiva Asignada**: [`docs/bitacoras/BITACORA_PARTE_2_ARTINA.md`](file:///c:/Users/Alejandro/Desktop/SuitoCarpeta/Malackathon/docs/bitacoras/BITACORA_PARTE_2_ARTINA.md)

---

## 0. Autonomía del track

Este track se desarrolla sin depender de Vlad, Adrián ni Suito. La consola
debe funcionar con un `MockApiClient` y fixtures locales propios. El cliente
HTTP real se conectará únicamente durante la Fase 5 de Integración.

Artina debe poder compilar, navegar y demostrar login, timeline, alertas,
grafo, MITRE y playbook con el backend apagado. El handoff incluirá el build,
tests de componentes, capturas y la lista de endpoints consumidos.

## 1. Misión Principal

El backend `http://localhost:8080` no es un requisito durante el desarrollo.
La conexión real se valida únicamente en la Fase 5 mediante el adaptador
`HttpApiClient`.

El jurado evaluará una consola accesible, reactiva, de alta densidad informativa y 100% segura que permita a los analistas de ciberseguridad investigar la telemetría del incidente. Ya disponemos de una interfaz con máquina de estados en 3 pasos (Login -> Macro Global Map -> Micro Incident Detail), coordenadas geográficas reales, avatar SVG de SARGENTIN y playbook Zero-Day. Tu misión es seguir estrictamente [`docs/plan_equipo/ESPECIFICACION_TECNICA_ROLES_BACKEND_FRONTEND.md`](file:///c:/Users/Alejandro/Desktop/SuitoCarpeta/Malackathon/docs/plan_equipo/ESPECIFICACION_TECNICA_ROLES_BACKEND_FRONTEND.md):
1. **Interfaz de Colores de Ciberseguridad**:
   - Respetar rigurosamente [`docs/paleta_ciberseguridad_soc.md`](file:///c:/Users/Alejandro/Desktop/SuitoCarpeta/Malackathon/docs/paleta_ciberseguridad_soc.md).
   - Eliminar efectos sci-fi estridentes (cero emojis, cero brillos neón, cero degradados pesados).
   - Implementar tokens de superficie Google SecOps / Chronicle (`#131314` canvas, `#1e1f20` surface, `#282a2c` hover, `#3c4043` border).
   - Tipografía técnica y legible (`#e8eaed` primario, `#9aa0a6` secundario, `#5f6368` silenciado).
   - Acentos semánticos Material Dark (`#8ab4f8` azul técnico, `#f28b82` rojo amenaza, `#fdd663` ámbar advertencia, `#81c995` verde resuelto).
   - Badges de atajos de teclado monospace en controles principales (`[ESC]`, `[1-4]`, `[M]`, `[⌘K]`).
2. **Diferenciación de Vistas por Rol en el Login (`POST /api/auth/login`)**:
   - **Rol `analista` (`analista` / `Analista_GSEC.2026`)**:
     - **Vista de Aterrizaje Inmediato**: Consola Operativa de Telemetría y Triaje (Línea temporal con 4 filtros, tabla de eventos, triaje preliminar a `en_investigacion` y notas de caso).
     - **Restricción**: Botones de contención SOAR (`Aislar Host`, `XDP Drop`) y cierre de alerta (`cerrada`) deshabilitados visualmente con badge `[REQUIERE ROL RESPONSABLE]`.
   - **Rol `responsable` (`responsable` / `Lead_GSEC.2026`)**:
     - **Vista de Aterrizaje Inmediato**: Centro de Mando Estratégico (Globo 3D / Mapamundi 2D, Blast Radius de impacto, alertas críticas).
     - **Permisos Totales**: Botones SOAR 100% operativos, cierre de alertas (`cerrada`) habilitado, firma del dictamen pericial forense y visor de notificaciones legales AEPD/INCIBE.
   - Pestañas superiores en `App.tsx` para permitir cambiar de vista respetando siempre las restricciones del rol: `[1. Telemetría & Triaje]`, `[2. Mando Global 3D]`, `[3. Threat Hunting SQL]`, `[4. Dossier Legal]`.
3. **Línea Temporal con 4 Filtros (`GET /api/events`)**:
   - Tabla interactiva con filtros por usuario (`user`), equipo (`host`), origen (`source`) y rango temporal (`from`/`to`).
4. **Alertas con Triaje y Notas de Caso (`GET /api/alerts` & `PATCH /api/alerts/:id`)**:
   - Bandeja de incidentes con contador en tiempo real (`nueva`, `en_investigacion`, `cerrada`) y persistencia de notas forenses firmadas.
5. **Grafo de Movimiento Lateral y MITRE ATT&CK (`GET /api/incident/graph`)**:
   - Grafo de red React Flow con nodos sobre tarjetas `#1e1f20` y mapa de calor de tácticas.
6. **BLINDAJE ANTI-XSS (Crítico para la Nota)**:
   - El jurado inyectará user-agents y nombres de muestras maliciosas (ej. `<iframe src=//evil.example></iframe>`). Todo dato de telemetría debe renderizarse como texto plano escapado, **NUNCA con `dangerouslySetInnerHTML`**.
7. **Mantenimiento de Bitácora Personal**:
   - Registrar cada hito de desarrollo y correlación del caso del ENUNCIADO en `docs/bitacoras/BITACORA_PARTE_2_ARTINA.md`. No toques los archivos de otros compañeros.

---

## 2. Gestión de Bitácora y Casos del ENUNCIADO a Documentar

Cada vez que implementes o verifiques una vista o componente, añade una entrada en `docs/bitacoras/BITACORA_PARTE_2_ARTINA.md` con timestamp UTC describiendo:
- **Protección del Analista (Anti-XSS)**: Cómo la interfaz neutraliza nombres de malware hostiles y strings de telemetría maliciosa.
- **Visualización del Paciente Cero**: Representación de `lgarcia` y `ws-mal-017` en el visor de telemetría y en el mapa de calor MITRE.
- **Grafo de Ataque**: Conexión entre `ws-mal-017`, `srv-files-01`, `db-intel-01` y `files.cloudbox-storage.example`.
- **Triaje de Malaka Locker**: Cambio de estado de las alertas (`ALERTA-01` a `ALERTA-07`) y persistencia de notas forenses firmadas.
- **Contención en Playbook Zero-Day**: Validación de las 4 compuertas (`CAPTURA`, `AISLAMIENTO`, `ENCLAVE`, `AUDITORÍA`).

---

## 3. Checklist Paso a Paso para Artina

- [ ] **Paso 1**: Registrar el inicio de jornada en `docs/bitacoras/BITACORA_PARTE_2_ARTINA.md`.
- [ ] **Paso 2**: Verificar que `tailwind.config.js` y `src/index.css` aplican la paleta pragmática Google SecOps.
- [ ] **Paso 3**: Implementar la barra superior Google Cloud / SecOps (emblema GSEC, selector `gsec-soc-core-prod`, chip de estado `[HEALTHY]`, badge del rol `[IR_OPERATOR]`).
- [ ] **Paso 4**: Asegurar que el login soporte conmutación rápida o formulario para `analista` y `responsable`.
- [ ] **Paso 5**: Integrar la tabla de telemetría con los 4 filtros (`user`, `host`, `source`, `from`/`to`).
- [ ] **Paso 6**: Conectar el triaje de alertas con selector de estado y notas de caso persistidas vía `PATCH /api/alerts/:id`.
- [ ] **Paso 7**: Auditoría estricta anti-XSS (cero ocurrencias de `dangerouslySetInnerHTML`).
- [ ] **Paso 8**: Ejecutar `npm run build` y certificar 0 errores TypeScript.
- [ ] **Paso 9**: Actualizar `BITACORA_PARTE_2_ARTINA.md` con las evidencias de la interfaz.

## 4. Handoff y criterios de aceptación independientes

- [ ] `MockApiClient` cubre todos los estados necesarios para la demo.
- [ ] La aplicación mantiene una ruta clara de fallback cuando la API no está
  disponible.
- [ ] Los datos hostiles se renderizan como texto, sin
  `dangerouslySetInnerHTML`.
- [ ] `npm run build` y los tests de componentes funcionan sin backend.
- [ ] El contrato HTTP consumido queda documentado y aislado del cliente real.
- [ ] La integración con Vlad se limita a cambiar el adaptador, no a
  reescribir los componentes visuales.
