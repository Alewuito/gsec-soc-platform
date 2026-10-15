# ESPECIFICACIÓN TÉCNICA MAESTRA: ROLES RBAC, BACKEND REST Y FRONTEND SOC
**Google Safety Engineering Center (GSEC) // Malackathon 2026**
**Documento de Control y Alineación para Vlad (Backend) y Artina (Frontend)**

---

## 1. DIAGNÓSTICO DEL PROBLEMA ACTUAL

### 1.1. ¿Por qué pulsar "Analista" o "Responsable" lleva actualmente al mismo sitio?
Tras auditar el código fuente del repositorio (`tactical-ui/src/App.tsx`, `AnalystLogin.tsx` y `useTacticalStore.ts`):
1. **Pérdida del rol en Zustand**: La función `login(analystId)` en `useTacticalStore.ts` convierte el usuario a mayúsculas (`'ANALISTA'` o `'RESPONSABLE'`), pero en los componentes se compara contra minúsculas (`currentUser === 'responsable'`), por lo que nunca coincide.
2. **Ausencia de enrutador/conmutador de vistas**: En `App.tsx`, una vez autenticado, el sistema solo evalúa `if (!selectedIncidentId)`, renderizando **siempre** el Globo 3D (`TacticalGlobe3D`) tanto para el analista como para el responsable. No existe distinción de vista por defecto ni separación de flujos.
3. **Backend sin RBAC**: En `cmd/server/main.go`, los endpoints no verifican ningún header de autorización ni rol. Cualquiera puede invocar `POST /api/containment` sin permisos.
4. **Desconexión con el Enunciado (Reto 2)**: El enunciado exige explícitamente:
   - Línea temporal con 4 filtros (`user`, `host`, `source`, `from`/`to`).
   - Alertas con triaje (`nueva`, `en_investigacion`, `cerrada`).
   - Notas de caso persistentes.
   - Login con 2 roles diferenciados.

---

## 2. DIFERENCIA OPERATIVA Y LEGAL ENTRE ROLES (RBAC)

Siguiendo el estándar **NIST SP 800-61r2** (Computer Security Incident Handling Guide) y las directrices internas de **Google SecOps**:

```
+---------------------------------------------------------------------------------+
|                                 USUARIO LOGUEADO                                |
+----------------------------------------+----------------------------------------+
                                         |
            +----------------------------+----------------------------+
            |                                                         |
            v                                                         v
   [ ROL: ANALISTA ]                                         [ ROL: RESPONSABLE ]
   (SOC Tier-2 / DFIR)                                       (Incident Commander / Lead)
   ------------------                                        ---------------------------
   * Vista: Telemetría y Triaje                              * Vista: Mando Global y SOAR
   * Filtrar 9.15M de eventos                                * Visión Macro (Globo 3D/Mapamundi)
   * Analizar IoCs y artefactos                              * Blast Radius y Métricas de Impacto
   * Cambiar alerta: 'en_investigacion'                      * Cierre formal de alerta: 'cerrada'
   * Redactar notas forenses                                 * Ejecutar contención eBPF / iptables
   * Hunting SQL en DuckDB                                   * Desplegar señuelos / honeypots
   x BLOQUEADO: Contención de red                            * Firma del Dictamen Pericial (/auditar)
   x BLOQUEADO: Cierre de alertas                            * Notificación Legal (AEPD / INCIBE)
```

### Matriz Detallada de Control de Acceso (RBAC)

| Capacidad / Acción | Rol `analista` | Rol `responsable` | Justificación Operativa |
| :--- | :---: | :---: | :--- |
| **Vista por defecto al entrar** | **Consola de Telemetría y Triaje** | **Centro de Mando Global (Globo 3D)** | El analista va directo al grano a examinar datos; el lead supervisa la postura global. |
| **Explorador de Eventos (4 filtros)** | Lectura Total | Lectura Total | Ambos necesitan correlacionar telemetría. |
| **Búsqueda SQL Hunting (DuckDB)** | Sí (Read-Only) | Sí (Read-Only) | Herramienta de investigación analítica para ambos. |
| **Triaje: Alerta a `en_investigacion`** | **PERMITIDO** | **PERMITIDO** | El analista toma posesión de la alerta para triagearla. |
| **Triaje: Alerta a `cerrada`** | ⛔ **DENEGADO (403)** | **PERMITIDO (200)** | Solo el Lead de Guardia puede declarar un incidente mitigado/cerrado. |
| **Redacción de Notas de Caso** | **PERMITIDO** | **PERMITIDO** | El analista documenta hallazgos; el lead agrega dictámenes. |
| **Aislamiento de Host (eBPF DROP)** | ⛔ **DENEGADO (403)** | **PERMITIDO (200)** | Aislar servidores en producción causa denegación de servicio de negocio; solo lo autoriza el Lead. |
| **Despliegue de Señuelo / Honeypot** | ⛔ **DENEGADO (403)** | **PERMITIDO (200)** | Requiere reconfiguración de subredes DMZ. |
| **Firma Pericial / Archivo (`/auditar`)**| ⛔ **DENEGADO (403)** | **PERMITIDO (200)** | El sellado de la cadena de custodia es responsabilidad del Incident Commander. |
| **Visor de Notificaciones AEPD/INCIBE**| Solo Lectura | Aprobación / Descarga | Responsabilidad regulatoria (GDPR Art. 33 / NIS2). |

---

## 3. REQUISITOS TÉCNICOS PARA EL BACKEND (VLAD — GO FIBER)

### 3.1. Arquitectura de Middleware de Autenticación
Todas las peticiones del frontend enviarán el token o header de autenticación:
`Authorization: Bearer <token>` o el header canónico de rol: `X-User-Role: analista|responsable` y `X-User-Name: <usuario>`.

El backend Go en `cmd/server/main.go` implementará el middleware de validación:
```go
func RequireRole(allowedRoles ...string) fiber.Handler {
    return func(c *fiber.Ctx) error {
        userRole := c.Get("X-User-Role")
        if userRole == "" {
            // Extraer de JWT / Token si se usa Bearer
            userRole = extractRoleFromToken(c.Get("Authorization"))
        }
        
        for _, role := range allowedRoles {
            if strings.EqualFold(userRole, role) {
                return c.Next()
            }
        }
        
        return c.Status(fiber.StatusForbidden).JSON(fiber.Map{
            "error": "Acción denegada: su rol actual no dispone de permisos suficientes",
            "required_roles": allowedRoles,
            "current_role": userRole,
            "code": "SEC_RBAC_FORBIDDEN",
        })
    }
}
```

### 3.2. Catálogo de Endpoints Obligatorios del Backend

#### 1. Autenticación (`POST /api/auth/login`)
- **Público**.
- **Entrada**:
  ```json
  { "username": "analista", "password": "Analista_GSEC.2026" }
  ```
- **Respuesta (200 OK)**:
  ```json
  {
    "status": "success",
    "token": "gsec_jwt_token_analista_abc123",
    "user": {
      "username": "analista",
      "role": "analista",
      "displayName": "Analista SOC N2"
    }
  }
  ```
- **Error (401 Unauthorized)** si las credenciales no coinciden.

#### 2. Explorador de Telemetría (`GET /api/events`)
- **Roles**: `analista`, `responsable`.
- **Query Params**:
  - `user`: Filtrar por nombre de usuario (ej. `lgarcia`).
  - `host`: Filtrar por nombre de máquina (ej. `ws-mal-017`).
  - `source`: Filtrar por origen (`proxy`, `edr`, `auth`, `suricata`).
  - `from`: Fecha/hora inicio ISO 8601 o epoch UTC.
  - `to`: Fecha/hora fin ISO 8601 o epoch UTC.
  - `limit`: Entero (defecto 50, máx 500).
  - `offset`: Entero (defecto 0 para paginación).
- **Regla Crítica**: La consulta SQL a DuckDB debe ser **100% parametrizada**:
  ```go
  query := "SELECT timestamp, user_name, host_name, event_type, source, action, status, details FROM telemetry WHERE 1=1"
  var args []interface{}
  if user != "" {
      query += " AND user_name = ?"
      args = append(args, user)
  }
  // Jamás concatenar cadenas para evitar SQL Injection
  ```

#### 3. Listado de Alertas (`GET /api/alerts`)
- **Roles**: `analista`, `responsable`.
- **Respuesta (200 OK)**:
  ```json
  {
    "alerts": [
      {
        "id": "ALERT-001",
        "title": "Ejecución de C2 via spear-phishing en ws-mal-017",
        "severity": "CRITICAL",
        "status": "nueva", // "nueva" | "en_investigacion" | "cerrada"
        "timestamp": "2026-09-11T07:20:00Z",
        "host": "ws-mal-017",
        "user": "lgarcia",
        "ioc": "194.26.29.112",
        "assignedTo": null,
        "notesCount": 2
      }
    ]
  }
  ```

#### 4. Triaje de Alerta (`PATCH /api/alerts/:id`)
- **Control de Acceso RBAC**:
  - Si `status == "en_investigacion"`: Permitido para `analista` y `responsable`.
  - Si `status == "cerrada"`: **Permitido ÚNICAMENTE para `responsable`**. Si un `analista` intenta enviar `status: "cerrada"`, el backend debe retornar **403 Forbidden**.
- **Entrada**:
  ```json
  {
    "status": "en_investigacion",
    "assignedTo": "analista",
    "justification": "Iniciando análisis forense de la memoria LSASS"
  }
  ```

#### 5. Notas de Caso (`POST /api/alerts/:id/notes`)
- **Roles**: `analista`, `responsable`.
- **Entrada**:
  ```json
  {
    "author": "analista",
    "content": "Confirmado volcado LSASS con máscara 0x1010 y posterior acceso a srv-files-01 con adm_lab."
  }
  ```
- **Respuesta (201 Created)** con nota persistida y timestamp del servidor.

#### 6. Contención Activa SOAR (`POST /api/containment`)
- **Control de Acceso RBAC**: **EXCLUSIVO PARA `responsable`**.
- Si un `analista` lo ejecuta ➔ **403 Forbidden**:
  ```json
  {
    "error": "Acción denegada: Solo el Responsable de Guardia puede autorizar aislamiento de red y reglas de contención eBPF.",
    "code": "SEC_CONTAINMENT_UNAUTHORIZED"
  }
  ```
- Para `responsable` ➔ Ejecuta el aislamiento con eBPF/iptables y retorna traza de auditoría.

---

## 4. REQUISITOS TÉCNICOS PARA EL FRONTEND (ARTINA — REACT + ZUSTAND)

### 4.1. Almacenamiento de Rol y Estado en Zustand
En `src/store/useTacticalStore.ts`:
```typescript
export interface TacticalState {
  isAuthenticated: boolean;
  currentUser: string | null;
  userRole: 'analista' | 'responsable' | null;
  activeView: 'telemetry_triage' | 'macro_command' | 'threat_hunting' | 'forensic_dossier';
  
  setActiveView: (view: 'telemetry_triage' | 'macro_command' | 'threat_hunting' | 'forensic_dossier') => void;
  login: (username: string, role: 'analista' | 'responsable') => void;
  // ...
}
```

En la acción `login`:
- Si `role === 'analista'`:
  - `userRole: 'analista'`
  - `activeView: 'telemetry_triage'` (Aterriza directamente en la consola de telemetría y eventos).
- Si `role === 'responsable'`:
  - `userRole: 'responsable'`
  - `activeView: 'macro_command'` (Aterriza directamente en el Centro de Mando / Globo 3D).

### 4.2. Barra Superior y Navegación Multifunción
La cabecera de `App.tsx` debe ofrecer pestañas de navegación que adapten la pantalla según la vista activa, mostrando claramente el rol del usuario:

```
+-------------------------------------------------------------------------------------------------------------+
| [G] Google SecOps // Incident Console v6.2 | [gsec-soc-core-prod] | [HEALTHY]                               |
|                                                                                                             |
| PESTAÑAS:  [1. Telemetría & Triaje]   [2. Mando Global 3D]   [3. Threat Hunting SQL]   [4. Dossier Legal]   |
|                                                                                                             |
| Operador: analista [ROL: ANALISTA]  |  Tema: [OSCURO]  |  [Cerrar Sesión]                                  |
+-------------------------------------------------------------------------------------------------------------+
```

### 4.3. Comportamiento Visual Específico por Rol

#### Si el usuario es `analista`:
1. **Pantalla Principal (Landing)**:
   - Panel superior: Línea temporal interactiva con volumen de eventos por fecha (DVR Scrubber de 30 días o gráfico de barras).
   - Panel de 4 Filtros: Selectores para `Usuario` (dropdown o texto libre), `Equipo/Host`, `Fuente de Log` (EDR, Proxy, Sysmon, Auth), y selectores de `Fecha Desde / Hasta`.
   - Tabla de Telemetría: Renderizado de eventos con paginación, severidad y visor de detalles en modal.
   - Bandeja de Alertas: Botón para cambiar estado a `en_investigacion`.
   - Editor de Notas de Caso: Caja de texto para añadir observaciones periciales.
2. **Restricciones en la Interfaz**:
   - En el componente de Alertas: El selector de estado tiene la opción `cerrada` **deshabilitada** con tooltip: `Requiere aprobación de Responsable`.
   - En el componente SOAR (`SoarSequence.tsx`): Los botones de `AISLAR SUBRED`, `XDP DROP` y `DESPLEGAR SEÑUELO` aparecen deshabilitados con candado visual y texto `[REQUIERE ROL RESPONSABLE]`.
   - En el botón de Auditoría (`/auditar`): Oculto o en modo lectura.

#### Si el usuario es `responsable`:
1. **Pantalla Principal (Landing)**:
   - Globo 3D (`TacticalGlobe3D`) o Mapamundi 2D interactivo con coordenadas de los ataques y conexiones hostiles.
   - Panel de Impacto / Blast Radius: Hosts comprometidos (25 equipos), volumen exfiltrado (1.38 GB), usuarios afectados (`lgarcia`, `adm_lab`, `svc_intel_backup`).
   - Botones SOAR de Contención Activa: 100% operativos para aislar máquinas y bloquear IPs C2.
   - Selector de Cierre de Alertas: Puede cambiar el estado a `cerrada`.
   - Firma Formal del Dictamen Forense: Modal de auditoría (`ForensicAuditModal`) con botón `FIRMAR Y SELLAR DOSSIER`.
   - Pestaña de Cumplimiento Legal: Acceso al borrador de notificación para AEPD (72h) e INCIBE-CERT.

### 4.4. Regla Anti-XSS Inquebrantable
Bajo ninguna circunstancia utilizar `dangerouslySetInnerHTML`. Todos los campos de telemetría devueltos por el backend (`user`, `host`, `details`, `command`, `user_agent`) deben renderizarse mediante texto plano de React (`<span>{event.details}</span>`).

---

## 5. CONEXIÓN CON LA BASE DE DATOS DE ADRIÁN (DUCKDB)

Para mantener la regla dorada de **no pisar el trabajo de Adrián**:
1. **La base de datos `incidente_gsec.duckdb` es de SOLO LECTURA** para el backend. Vlad no ejecuta `CREATE TABLE` ni `INSERT` dentro del archivo de Adrián.
2. **Gestión de estado mutable (Alertas y Notas)**:
   - Vlad almacena el triaje de alertas y las notas de caso en una base de datos local ligera (`data/triage.duckdb` o `data/triage.sqlite`) o en un almacén en memoria con persistencia en JSON (`data/alerts_state.json`).
   - Esto desacopla totalmente el motor de telemetría masivo de 9.15M de eventos del estado de gestión del SOC.

---

## 6. RESUMEN DE ENTREGA PARA CADA MIEMBRO

| Miembro | Tarea Crítica Inmediata |
| :--- | :--- |
| **Vlad (Backend)** | 1. Implementar `RequireRole` middleware en Fiber.<br>2. Exponer `POST /api/auth/login`, `GET /api/events` (4 filtros con queries `?`), `GET /api/alerts`, `PATCH /api/alerts/:id` (403 para analista en cerrada), `POST /api/alerts/:id/notes`, `POST /api/containment` (403 para analista).<br>3. Verificar con tests automáticos `go test -v ./...`. |
| **Artina (Frontend)** | 1. Añadir selector de vistas en `App.tsx` (`activeView`).<br>2. Hacer que `analista` aterrice en la Consola de Telemetría/Triaje y `responsable` en el Globo 3D/Mando.<br>3. Deshabilitar botones de contención SOAR y cierre de alerta para el rol `analista`.<br>4. Reemplazar mocks con fetch a `http://localhost:8080`. |
| **Adrián (Database)** | Continuar normalización de los 9.15M de eventos, vista `VISTA_MUY_INTERESANTE` y máscaras TLP:RED en `incidente_gsec.duckdb`. |
| **Suito (Entrega/Legal)** | Mantener `ENTREGA.md`, `contexto.md`, informes regulatorios AEPD/INCIBE y validar que el pipeline de CI/CD verifique la ausencia de vulnerabilidades y tests verdes. |
