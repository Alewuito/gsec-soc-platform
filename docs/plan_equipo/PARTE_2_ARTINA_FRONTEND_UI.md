# Tarea Parte 2 — Artina (Codex): Frontend Tactical UI & Consola de Analista

> **Objetivo**: Integrar en la consola existente (`tactical-ui`) los requerimientos funcionales y de seguridad estrictos del **Reto 2 (Desarrollo Web)** y refactorizar el diseño al estándar pragmático **"Google Internal SecOps"**.  
> **Directorio de trabajo principal**: `gsec-soc-platform/tactical-ui/`  
> **Tecnologías**: React 18, Vite 6, TypeScript, Tailwind CSS, Framer Motion, Zustand.  
> **Modelo de IA**: Codex

---

## 1. Misión Principal

El jurado evaluará una consola accesible, reactiva, de alta densidad informativa y 100% segura que permita a los analistas de ciberseguridad investigar la telemetría del incidente. Ya disponemos de una interfaz con máquina de estados en 3 pasos (Login -> Macro Global Map -> Micro Incident Detail), coordenadas geográficas reales, avatar SVG de SARGENTIN y playbook Zero-Day. Tu misión es:
1. **Google Internal SecOps Design System**:
   - Eliminar efectos sci-fi estridentes (cero emojis, cero brillos neón, cero degradados pesados).
   - Implementar tokens de superficie Google SecOps / Chronicle (`#131314` canvas, `#1e1f20` surface, `#282a2c` hover, `#3c4043` border).
   - Tipografía técnica y legible (`#e8eaed` primario, `#9aa0a6` secundario, `#5f6368` silenciado).
   - Acentos semánticos Material Dark (`#8ab4f8` azul técnico, `#f28b82` rojo amenaza, `#fdd663` ámbar advertencia, `#81c995` verde resuelto).
   - Badges de atajos de teclado monospace en controles principales (`[ESC]`, `[1-4]`, `[M]`, `[⌘K]`).
2. **Login con 2 Roles (`POST /api/auth/login`)**:
   - Pantalla de acceso y control de permisos:
     - `analista` / `Analista_GSEC.2026`: rol `analista` (acceso a visor temporal, triaje a `en_investigacion` y añadir notas).
     - `responsable` / `Lead_GSEC.2026`: rol `responsable` (acceso total, cierre de alertas `cerrada` y mitigación SOAR).
3. **Línea Temporal con 4 Filtros (`GET /api/events`)**:
   - Tabla interactiva con filtros por usuario (`user`), equipo (`host`), origen (`source`) y rango temporal (`from`/`to`).
4. **Alertas con Triaje y Notas de Caso (`GET /api/alerts` & `PATCH /api/alerts/:id`)**:
   - Bandeja de incidentes con contador en tiempo real (`nueva`, `en_investigacion`, `cerrada`) y persistencia de notas forenses firmadas.
5. **Grafo de Movimiento Lateral y MITRE ATT&CK (`GET /api/incident/graph`)**:
   - Grafo de red React Flow con nodos sobre tarjetas `#1e1f20` y mapa de calor de tácticas.
6. **BLINDAJE ANTI-XSS (Crítico para la Nota)**:
   - El jurado inyectará user-agents y nombres de muestras maliciosas (ej. `<iframe src=//evil.example></iframe>`). Todo dato de telemetría debe renderizarse como texto plano escapado, **NUNCA con `dangerouslySetInnerHTML`**.

---

## 2. Contrato API Inmutable (Puerto 8080)

Tu frontend se conectará a `VITE_API_URL=http://localhost:8080` utilizando exactamente los schemas del archivo `docs/plan_equipo/PLAN_MAESTRO.md`.

---

## 3. Checklist Paso a Paso para Artina

- [ ] **Paso 1**: Verificar que `tailwind.config.js` y `src/index.css` aplican la paleta pragmática Google SecOps.
- [ ] **Paso 2**: Implementar la barra superior Google Cloud / SecOps (emblema GSEC, selector `gsec-soc-core-prod`, chip de estado `[HEALTHY]`, badge del rol `[IR_OPERATOR]`).
- [ ] **Paso 3**: Asegurar que el login soporte conmutación rápida o formulario para `analista` y `responsable`.
- [ ] **Paso 4**: Integrar la tabla de telemetría con los 4 filtros (`user`, `host`, `source`, `from`/`to`).
- [ ] **Paso 5**: Conectar el triaje de alertas con selector de estado y notas de caso persistidas vía `PATCH /api/alerts/:id`.
- [ ] **Paso 6**: Auditoría estricta anti-XSS (cero ocurrencias de `dangerouslySetInnerHTML`).
- [ ] **Paso 7**: Ejecutar `npm run build` y certificar 0 errores TypeScript.
