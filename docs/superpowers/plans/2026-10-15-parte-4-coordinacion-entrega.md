# Parte 4: Coordinación, entrega y despliegue — Plan de ejecución

**Objetivo:** Convertir el estado técnico existente en una entrega evaluable, reproducible y segura sin invadir la responsabilidad de Adrián sobre DuckDB, hunting, respuestas ni oleadas.

**Arquitectura:** Suito gobierna los artefactos institucionales y la integración: `ENTREGA.md`, `informe/`, `BITACORA.md`, CI, Compose y el runbook del túnel. Vlad conserva la API, Artina la consola y Adrián la base de datos y los entregables forenses. Las URLs, colaboradores y evidencias de ejecución se completan solo después de verificarlas en el entorno real.

**Referencia:** `docs/plan_equipo/PARTE_4_SUITO_COORDINACION_DESPLIEGUE_LEGAL.md`, `ENUNCIADO.md`, `docs/plan_equipo/PLAN_MAESTRO.md`.

## Tareas

### 1. Inventario y límites
- [x] Contrastar el enunciado con los cuatro planes y las cuatro bitácoras.
- [x] Identificar contradicciones y artefactos ausentes.
- [x] Excluir explícitamente la base de datos y los entregables de Adrián.

### 2. Entrega institucional
- [ ] Redactar `ENTREGA.md` con placeholders verificables para URL, repositorio y estado del túnel.
- [ ] Crear `informe/informe_tecnico.md`, `informe/resumen_ejecutivo.md` y `informe/plan_respuesta.md`.
- [ ] Revisar que el lenguaje legal sea un borrador de tabletop y no una notificación enviada.

### 3. Integración y despliegue
- [ ] Añadir un runbook PowerShell para levantar Compose, validar salud y arrancar Cloudflare Tunnel.
- [ ] Revisar CI contra la estructura real y evitar afirmar tests no ejecutados.
- [ ] Ejecutar build frontend, tests Go y validador oficial de JSON.

### 4. Consolidación y handoff
- [ ] Consolidar bitácoras en `BITACORA.md` sin reescribir la evidencia de los compañeros.
- [ ] Añadir entradas de Parte 4 con timestamps UTC reales de las acciones ejecutadas.
- [ ] Entregar una lista de bloqueos externos y una checklist de cierre para el operador.
