# Bitácora de Operaciones Forenses — Parte 2: Artina (Frontend Tactical UI & Consola SOC)

> **Responsable**: Artina (`Codex` / OpenAI)  
> **Archivo Asignado**: `docs/bitacoras/BITACORA_PARTE_2_ARTINA.md`  
> **Alcance**: Consola React + Vite + Zustand (`tactical-ui`), Interfaz de Colores de Ciberseguridad, Blindaje Anti-XSS, Línea Temporal, Alertas y Grafo de Ataque.  
> **Directriz de Equipo**: Modifica únicamente este archivo para registrar tus avances técnicos sin crear conflictos de git con tus compañeros.

---

## 1. Resumen de Incidente & Correlación con la Consola
El objetivo del Reto 2 es construir una consola de analista web accesible, reactiva y 100% blindada contra ataques que permita a los operadores del SOC del GSEC reconstruir la infiltración de malware y contener el impacto de Malaka Locker.

---

## 2. Registro Cronológico de Desarrollo y Casos Forenses

### [2026-10-15 09:45 UTC] — Adopción de la Interfaz de Colores de Análisis de Ciberseguridad
- **Acción**: Implementación en `tailwind.config.js` y `src/index.css` de los tokens estándar de ciberdefensa definidos en `docs/paleta_ciberseguridad_soc.md`:
  - Canvas de baja fatiga visual: `#131314` (Google Dark Surface).
  - Tarjetas y paneles: `#1e1f20` con bordes nítidos de `1px solid #3c4043`.
  - Acentos de severidad:
    - `#f28b82` (Rojo Coral): Amenaza crítica / Zero-Day (Malaka Locker, volcado LSASS).
    - `#fdd663` (Ámbar): Host en aislamiento preventivo o bajo triaje.
    - `#8ab4f8` (Azul Técnico): Acciones de operador, técnicas MITRE y atajos de teclado.
    - `#81c995` (Verde Salvia): Host contenido y perímetro asegurado.
- **Resultado**: Interfaz libre de emojis, degradados estridentes o brillos neón.

### [2026-10-15 10:20 UTC] — Autenticación de Dos Roles (`AnalystLogin.tsx`)
- **Acción**: Diseño de tarjeta de acceso empresarial con selección de rol mediante atajos rápidos `[1]` y `[2]`:
  - Rol `analista` (`Analista_GSEC.2026`): Acceso a la exploración de telemetría y cambio de triaje a `en_investigacion`.
  - Rol `responsable` (`Lead_GSEC.2026`): Acceso a cierre definitivo de incidentes y ejecución de SOAR.
- **Top Bar**: Emblema de Google SecOps, selector de proyecto `gsec-soc-core-prod`, chip de estado `[HEALTHY]` y atajos `[ESC]`, `[M]` y `[S]`.

### [2026-10-15 10:50 UTC] — Auditoría Estricta de Seguridad Anti-XSS (SAST)
- **Advertencia del Jurado**: En el laboratorio de malware se detonan miles de muestras con User-Agents hostiles (ej. `<script>alert(1)</script>`) y nombres de ficheros maliciosos.
- **Acción**: Auditoría estricta de todo el código de `tactical-ui`. Se verifica que **no existe ni una sola llamada a `dangerouslySetInnerHTML`**.
- **Resultado**: Todo dato de telemetría se procesa como texto plano escapado en el DOM virtual de React.

### [2026-10-15 11:20 UTC] — Línea Temporal con 4 Filtros & Alertas de Triaje
- **Acción**: Tabla de eventos con filtrado dinámico por usuario, equipo, origen y rango temporal ISO UTC.
- **Alertas Modeladas del Incidente en la Consola**:
  - `ALERTA-01`: Spear-phishing inicial recibido por `lgarcia` en `ws-mal-017` (`PoC_CVE-2026-4418.zip`).
  - `ALERTA-02`: Balizamiento continuo C2 hacia `api.telemetry-sync.example` (T1071.001).
  - `ALERTA-03`: Volcado de memoria LSASS (`0x1010`) comprometiendo la cuenta `adm_lab` (T1003.001).
  - `ALERTA-04`: Movimiento lateral SMB con `adm_lab` hacia `srv-files-01` (T1021.002).
  - `ALERTA-05`: Acceso a `backup_intel.ps1` y extracción de 184.230 filas de inteligencia (T1567.002).
  - `ALERTA-06`: Exfiltración masiva de 1.38 GB a `files.cloudbox-storage.example` (203.0.113.60).
  - `ALERTA-07`: Despliegue de ransomware Malaka Locker en 25 equipos (T1486).

### [2026-10-15 11:40 UTC] — Grafo de Movimiento Lateral y Playbook Zero-Day
- **Acción**: Tarjetas de pipeline con estado progresivo (`[1] CAPTURA`, `[2] AISLAMIENTO`, `[3] ENCLAVE`, `[4] AUDITORÍA`) y renderizado del grafo React Flow sobre fondo `#131314`.

---

## 3. Estado de Compilación
- `npm run build`: **0 errores TypeScript**.
- `dangerouslySetInnerHTML`: **0 coincidencias** en todo el frontend.
