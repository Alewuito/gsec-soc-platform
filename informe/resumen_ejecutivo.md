# Briefing Ejecutivo — Incidente de Ciberseguridad en GSEC Málaga

| Metadato Estratégico | Detalle de Clasificación |
| :--- | :--- |
| **Destinatarios** | Dirección Ejecutiva de Google GSEC, Chief Information Security Officer (CISO) y Legal Counsel |
| **Referencia** | `GSEC-EXEC-2026-1005` |
| **Clasificación / TLP** | `TLP:AMBER+STRICT` (Distribución Restringida a Liderazgo Ejecutivo y Legal) |
| **Nivel de Severidad** | `CRITICAL / P1` (`#f28b82` — Impacto Catastrófico de Datos & Disrupción Operativa) |
| **Fecha de Emisión** | 05 de Octubre de 2026 — 08:30 UTC |
| **Estado Operativo** | `CONTAINED / MITIGATION IN PROGRESS` (`#fdd663` — Aislamiento Completado) |

---

## 1. Declaración de Situación

El Centro de Ingeniería de Seguridad de Google en Málaga (GSEC) ha sido objeto de una intrusión cibernética dirigida y sofisticada con un vector inicial de explotación Zero-Day (`CVE-2026-4418`). El actor de amenazas implementó una estrategia táctica de **doble extorsión coordinada**:
1. **Fase de Espionaje Silencioso (Septiembre 2026)**: Exfiltración masiva de la base de datos de inteligencia sobre actores hostiles y personas objetivo investigadas bajo acuerdos confidenciales bilaterales (TLP:RED).
2. **Fase Destructiva de Distracción (05/10/2026)**: Despliegue de un ransomware propietario denominado **Malaka Locker**, detonado deliberadamente 14 días después de culminar la exfiltración con el propósito de forzar al equipo de guardia a apagar sistemas, interrumpir los servicios y entorpecer el análisis forense de los registros históricos.

---

## 2. Alcance Cuantificado y Afectación de Negocio

El análisis forense digital concluyente arroja las siguientes magnitudes de impacto:

- **Perímetro de Afectación**: El incidente se encuentra **estrictamente confinado en el enclave de red del laboratorio de malware de GSEC Málaga (`GSEC-LAB`)**. No existe evidencia alguna de compromiso ni afectación sobre la infraestructura central de Google, servicios comerciales en la nube (Google Cloud Platform), cuentas corporativas de empleados ajenos al laboratorio ni datos de usuarios externos.
- **Paciente Cero y Vector**: Analista `lgarcia` en el puesto de trabajo físico `ws-mal-017`, infectada el 11/09/2026 a las 07:19 UTC tras recibir un correo de *spear-phishing* con una supuesta colaboración en una prueba de concepto (PoC) de vulnerabilidad.
- **Credenciales Comprometidas**:
  - `adm_lab`: Administrador local obtenido mediante volcado de memoria de LSASS en el paciente cero.
  - `svc_intel_backup`: Cuenta de servicio de base de datos extraída en texto plano de un script de respaldo administrativo (`backup_intel.ps1`) en el servidor `srv-files-01`.
- **Datos de Inteligencia Exfiltrados**:
  - **184.230 registros** sustraídos de la tabla de producción `intel.case_intel`.
  - **1.380.000.000 bytes (1,38 GB)** transferidos mediante 276 peticiones HTTP multipart hacia el repositorio externo `files.cloudbox-storage.example` (`203.0.113.60`) entre el 21 y 22 de septiembre de 2026.
  - **Información Afectada**: Identificadores, nombres y telemetría de objetivos confidenciales catalogados en `inv_personas_objetivo`.
- **Activos Físicos Cifrados**: **25 sistemas** del laboratorio (incluyendo servidores `srv-files-01` y `srv-portal-01` y 23 estaciones de análisis de malware y operaciones) sufrieron cifrado de disco por el ejecutable `malaka_svc.exe` antes de la intervención de contención.
- **Anomalía Interna Detectada**: Acceso no autorizado por parte de la analista interna `pnavarrol` en `ws-int-044` a registros del objetivo protegido `T-2048771` (Joaquín Escalona Ferrer) dentro de un expediente reservado (TLP:RED `C-2026-0417`), el cual no formaba parte de su cartera de trabajo.

---

## 3. Estado de Contención y Protección Operativa

A la hora de emisión de este informe, el incidente se encuentra **bajo control operativo**:
1. **Aislamiento Perimetral Efectivo**: A las 02:58 UTC del 05/10/2026 se aplicó la regla de firewall perimetral `Deny-Quarantine-VLAN21-22` (ticket IT `INC-2502`), aislando por completo los segmentos comprometidos y neutralizando la propagación del malware.
2. **Bloqueo de Infraestructura Hostil**: Los dominios de mando y control (`api.telemetry-sync.example`) y de exfiltración (`files.cloudbox-storage.example`), junto con sus direcciones IP asociadas, han sido bloqueados y redirigidos a sumideros (*sinkholes*) a nivel de DNS y proxy perimetral.
3. **Revocación de Identidades**: Se han invalidado de inmediato las credenciales de `adm_lab` y `svc_intel_backup`, forzando la expiración de tokens Kerberos y sesiones activas.
4. **Preservación Forense Inmutable**: Se han generado copias forenses de memoria volátil y almacenamiento de los 25 equipos afectados, preservando la cadena de custodia con sellado temporal UTC y hashes criptográficos SHA-256.

---

## 4. Obligaciones Legales y Plan Estratégico de Actuación

El equipo de respuesta a incidentes, en coordinación con la Asesoría Jurídica y el Delegado de Protección de Datos (DPO), ha activado los siguientes protocolos:

| Organismo / Stakeholder | Marco Regulatorio | Estado de Actuación |
| :--- | :--- | :--- |
| **AEPD (Agencia Española de Protección de Datos)** | Art. 33 RGPD (Notificación en 72 horas) | **Borrador formal completado**, listo para firma y envío telemático dentro del plazo reglamentario por filtración de datos de personas objetivo. |
| **INCIBE-CERT / CCN-CERT** | Directiva NIS2 / Código Nacional de Ciberseguridad | **Notificación formal de incidente crítico (Nivel 5)** preparada para remitir, documentando la afectación del portal de intercambio y los IOCs. |
| **Socios de Inteligencia (TLP:RED)** | Acuerdos Bilaterales de Compartición | Activación de canales diplomáticos cifrados para notificar a los centros colaboradores sobre el alcance de los expedientes expuestos. |
| **Erradicación & Recuperación** | Plan de Continuidad de Negocio | Despliegue de imágenes limpias (*golden images*) en los 25 sistemas afectados; prohibición absoluta de pago de rescate; rotación integral de secretos corporativos. |

**Conclusión Ejecutiva**: La capacidad operativa de contención del SOC evitó que el ransomware alcanzara la infraestructura externa de Google. La prioridad ejecutiva en este momento es la comunicación regulatoria rigurosa y la reconstrucción controlada del laboratorio de análisis bajo un modelo de arquitectura *Zero-Trust*.
