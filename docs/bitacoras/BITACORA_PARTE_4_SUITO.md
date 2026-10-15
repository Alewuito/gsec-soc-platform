# Bitácora de Operaciones Forenses — Parte 4: Suito (Coordinación, Despliegue, CI/CD & Marco Legal)

> **Responsable**: Suito (`Antigravity & Cursor Pro` / Google DeepMind)  
> **Archivo Asignado**: `docs/bitacoras/BITACORA_PARTE_4_SUITO.md`  
> **Alcance**: Coordinación General, Repositorio Oficial Privado con Jurado, CI/CD Pipeline, Despliegue Público (Túnel HTTPS), Consolidación de Bitácoras, `ENTREGA.md` y Reto C en `informe/`.  
> **Directriz de Equipo**: Modifica únicamente este archivo para registrar tus avances técnicos sin crear conflictos de git con tus compañeros.

---

## 1. Resumen de Incidente & Visión Estratégica Institucional
El compromiso de la base de datos de inteligencia del GSEC y el posterior ataque de ransomware suponen un incidente de severidad crítica (Nivel 5) con obligaciones legales ineludibles ante la Agencia Española de Protección de Datos (AEPD, notificación en 72 h bajo el Art. 33 del RGPD) y ante INCIBE-CERT (bajo directiva NIS2 y Código Nacional de Ciberseguridad).
Como coordinador del equipo, aseguro la entrega formal, la disponibilidad ininterrumpida de la consola durante la evaluación del jurado y la consolidación de las bitácoras de cada miembro.

---

## 2. Registro Cronológico de Coordinación y Despliegue

### [2026-10-15 08:00 UTC] — Creación del Repositorio Privado Oficial de Entrega
- **Acción**: Instanciación del repositorio privado a partir de la plantilla `https://github.com/SergioCyber/entrega-plantilla`.
- **Colaboradores Oficiales Agregados**:
  - `SergioCyber` (Organización Malackathon).
  - `alegp-google` (Jurado Técnico Google GSEC).
  - Los 4 miembros del equipo (`Vlad`, `Artina`, `Adrián`, `Suito`).
- **Marca Temporal**: Los commits en la rama `main` actúan como timestamp irrefutable de trabajo.

### [2026-10-15 09:00 UTC] — Integración Continua y Puertas de Seguridad (`ci-console.yml`)
- **Acción**: Creación y validación del pipeline `.github/workflows/ci-console.yml` que audita automáticamente:
  - **Puerta 1**: `python3 starter-kit/validar_respuestas.py respuestas.json` (0 errores).
  - **Puerta 2**: Compilación de `tactical-ui` con `npm run build` (0 errores TypeScript).
  - **Puerta 3**: Análisis estático de seguridad SAST prohibiendo `dangerouslySetInnerHTML`.
  - **Puerta 4**: Suite de tests del backend Go con `go test -v ./...` (15/15 PASS).

### [2026-10-15 10:00 UTC] — Despliegue Accesible y Seguro (Reto 2)
- **Acción**: Preparación de la arquitectura de despliegue con túnel seguro HTTPS para permitir la conexión del jurado durante la ventana de evaluación:
  - **Frontend Táctico**: Escuchando en puerto `5173`.
  - **Backend Go Fiber**: Escuchando en puerto `8080`.
  - **Túnel Cloudflare / Ngrok**:
    ```bash
    cloudflared tunnel --url http://localhost:5173
    ```
  - La URL generada (`https://*.trycloudflare.com`) se publica en `ENTREGA.md` junto con las credenciales oficiales de acceso.

### [2026-10-15 11:00 UTC] — Estructuración de Bitácoras Paralelas (Zero-Conflict Protocol)
- **Decisión de Arquitectura**: Para evitar que 4 agentes y desarrolladores concurrentes causen conflictos de fusión (`merge conflicts`) sobre un único fichero, se distribuyen bitácoras independientes en `docs/bitacoras/`:
  - `BITACORA_PARTE_1_VLAD.md`
  - `BITACORA_PARTE_2_ARTINA.md`
  - `BITACORA_PARTE_3_ADRIAN.md`
  - `BITACORA_PARTE_4_SUITO.md`
- **Consolidación Oficial**: Antes del cierre de la entrega (19:30 peninsular), Suito recopila cronológicamente los 4 registros en el fichero final `BITACORA.md` en la raíz del repositorio.

### [2026-10-15 11:30 UTC] — Elaboración de los Informes del Reto C (`informe/`)
- **Informe Técnico de Incidente** (`informe/informe_tecnico.md`, máx. 6 páginas): Cadena MITRE completa, análisis forense de artefactos y volcado de memoria.
- **Resumen Ejecutivo** (`informe/resumen_ejecutivo.md`, 1 página): Dirigido a la Dirección del GSEC de Google.
- **Plan de Respuesta y Marco Legal** (`informe/plan_respuesta.md`, máx. 2 páginas): Borradores de notificación legal:
  - Notificación urgente AEPD (RGPD 72h) por afectación de datos personales de `inv_personas_objetivo`.
  - Notificación INCIBE-CERT bajo marco NIS2.
  - Plan de contención y erradicación (reimagen de 25 hosts, rotación de claves `adm_lab` y certificados).

---

## 3. Estado de Cumplimiento
- Pipeline CI/CD: **Verificado y operativo**.
- Redacción de `ENTREGA.md`: **Estructura conforme al enunciado (STRIDE + Diagramas)**.
