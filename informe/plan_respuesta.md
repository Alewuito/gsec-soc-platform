# Plan de Respuesta a Incidentes & Marco Regulatorio

| Metadato Operativo | Clasificación / Valor |
| :--- | :--- |
| **Referencia** | `GSEC-IRP-2026-1005` (Plan Integral de Contención, Erradicación y Notificación) |
| **Clasificación de Seguridad** | `TLP:AMBER+STRICT` (Uso Exclusivo de Operaciones SOC, Asesoría Legal y Reguladores) |
| **Nivel de Severidad** | `CRITICAL / P1` (`#f28b82` — Impacto Catastrófico de Datos & Disrupción Operativa) |
| **Marco Metodológico** | NIST SP 800-61r2, ISO/IEC 27035, RGPD Art. 33/34, Directiva NIS2 / Esquema Nacional |
| **Aprobado por** | Dirección de Incident Response GSEC & Chief Privacy Officer (CPO) |

---

## 1. Fases Operativas de Respuesta Técnica

```mermaid
flowchart LR
    C["FASE 1: Contención (0-4h)\n- Regla Quarentine VLAN 21/22\n- Revocación adm_lab y svc\n- Aislamiento 25 hosts\n- Sinkhole C2 y Exfil"] --> E["FASE 2: Erradicación (4-24h)\n- Re-imagen total de 25 hosts\n- Sanitización de scripts\n- Credential Guard (LSA)\n- Cero pago de rescate"]
    E --> R["FASE 3: Recuperación (24-72h)\n- Restauración backups limpios\n- Retorno escalonado de servicios\n- Telemetría EDR reforzada\n- Notificaciones AEPD & INCIBE"]
```

### Fase 1: Contención Inmediata (Horas 0 a 4)
1. **Aislamiento de Red**: Aplicación forzada de la regla de cuarentena perimetral `Deny-Quarantine-VLAN21-22` (Ticket `INC-2502`), aislando las estaciones de análisis (`MAL`, IP `10.10.21.0/24`) y operaciones (`OPS`, IP `10.10.22.0/24`) del núcleo corporativo y DMZ.
2. **Aislamiento de Activos Clave**: Desconexión física y aislamiento por software vía EDR de `ws-mal-017` (Paciente Cero), `srv-files-01` (`10.10.5.21`), `srv-portal-01` y los 23 puestos adicionales donde se detectó el binario `malaka_svc.exe`.
3. **Revocación de Identidades Comprometidas**:
   - Inhabilitación y reseteo inmediato de la cuenta de administrador local de laboratorio `adm_lab`.
   - Inhabilitación de la cuenta de base de datos `svc_intel_backup`; purga de sesiones activas en DuckDB/PostgreSQL.
   - Forzado de expiración de tickets Kerberos TGT en controladores de dominio del laboratorio (`krbtgt`).
4. **Bloqueo Perimetral e Infraestructura Hostil**:
   - Bloqueo en firewall y resolución DNS (*sinkholing*) hacia `api.telemetry-sync.example` y `files.cloudbox-storage.example`.
   - Regla perimetral de descarte de paquetes (DROP) hacia la IP externa `203.0.113.60` en puerto 443.
5. **Preservación Forense de Evidencias**:
   - Adquisición en caliente de memoria RAM volátil mediante herramientas forenses validadas antes de cualquier apagado forzoso.
   - Clonado forense bit a bit de los discos de los 25 sistemas comprometidos, registrando hashes SHA-256 en el acta de cadena de custodia.

### Fase 2: Erradicación y Remediación Técnica
1. **Re-imagen Obligatoria de los 25 Sistemas Afectados**:
   - Reinstalación completa de los 25 puestos (servidores `srv-files-01`, `srv-portal-01` y las 23 estaciones) partiendo exclusivamente de imágenes maestras corporativas limpias (*golden images*). Se prohíbe taxativamente cualquier intento de descifrado o negociación de pago con los atacantes.
   - Destrucción segura y sustitución de sectores de arranque comprometidos.
2. **Sanitización de Almacenamiento de Credenciales**:
   - Eliminación del script vulnerable `D:\Datos\Plataformas\scripts\backup_intel.ps1`.
   - Migración obligatoria de los secretos de base de datos a un gestor corporativo centralizado (*Google Secret Manager* / *Vault*) con autenticación mTLS y rotación dinámica cada 24 horas. Prohibición de credenciales en scripts de texto claro.
3. **Endurecimiento de Endpoints contra Técnicas LotL**:
   - Habilitación obligatoria de **Windows Defender Credential Guard** y protección de LSA (`RunAsPPL = 1`) en toda la flota de laboratorio para impedir lecturas de memoria no autorizadas sobre `lsass.exe` (`GrantedAccess = 0x1010`).
   - Bloqueo de invocación arbitraria de librerías mediante `rundll32.exe` en directorios de usuario (`AppData`, `Temp`) mediante políticas de AppLocker/WDAC.

### Fase 3: Recuperación y Retorno a la Operación Segura
1. **Restauración de Datos Seguros**: Restauración selectiva de las bases de datos de inteligencia a partir de respaldos fríos (*cold backups*) validados y verificados con fecha anterior al inicio del ataque (11/09/2026 00:00 UTC).
2. **Reconexión Escalonada**:
   - Verificación de integridad y escaneo estático de binarios previo a la reanudación del tráfico de red.
   - Restablecimiento escalonado: primero servicios internos de autenticación, seguido por servidores de repositorio, portal de intercambio con socios (`share.gsec-lab.test`) y finalmente puestos de analistas.
3. **Monitorización Post-Incidente**:
   - Ventana de telemetría intensiva de 90 días con reglas de detección Sigma/eBPF orientadas al tráfico de extracción paginada y conexiones multipart PUT anómalas.

---

## 2. Protocolo de Gestión y Notificación a Socios (FIRST TLP v2.0)

El compromiso de expedientes compartidos por centros de inteligencia internacionales exige la activación inmediata del protocolo de revelación responsable bajo el estándar **FIRST Traffic Light Protocol v2.0**:

| Nivel TLP | Alcance de la Información Comprometida | Canal y Protocolo de Notificación a Socios |
| :--- | :--- | :--- |
| **TLP:RED** | Informes confidenciales de ciberamenazas y personas objetivo (`inv_personas_objetivo`). | **Canal Bilateral Restringido**: Contacto directo y cifrado (llaves PGP verificadas) exclusivamente con el CISO y responsable legal de cada centro emisor afectado. Prohibición absoluta de publicación externa. |
| **TLP:AMBER+STRICT** | Detalles técnicos de los IOCs y vulnerabilidad Zero-Day `CVE-2026-4418`. | Distribución interna exclusiva al equipo SOC/DFIR y personal técnico con necesidad estricta de conocer (*need-to-know*). |
| **TLP:AMBER** | Indicadores de compromiso sanitizados (hashes, dominios de C2 y destinos de exfiltración). | Compartición con la comunidad de socios de confianza y CERTs nacionales para detección perimetral preventiva. |
| **TLP:CLEAR** | Comunicación pública post-mitigación sobre la resolución del incidente. | Boletín público emitido únicamente tras la erradicación total y autorización del Comité de Crisis. |

---

## 3. Borrador Oficial de Notificación a la AEPD (RGPD Art. 33)

> **FORMULARIO DE NOTIFICACIÓN DE BRECHA DE DATOS PERSONALES A LA AUTORIDAD DE CONTROL**  
> *Conforme a los Artículos 33 del Reglamento (UE) 2016/679 (RGPD) y 73 de la Ley Orgánica 3/2018 (LOPDGDD)*

```text
1. DATOS DEL RESPONSABLE DEL TRATAMIENTO Y DE CONTACTO
   - Responsable: Google Spain, S.L. / Google Safety Engineering Center Málaga (GSEC).
   - NIF: B-83726514. Dirección: Paseo de la Farola, 8, 29016 Málaga, España.
   - Delegado de Protección de Datos (DPO): DPO Google España (dpo-spain@google.com).
   - Punto de Contacto de Seguridad (CISO/DFIR): Dirección de Respuesta a Incidentes GSEC (gsec-ir@google.com).

2. NATURALEZA Y CIRCUNSTANCIAS DE LA BRECHA DE SEGURIDAD
   - Fecha y Hora de la Brecha: Ocurrida entre el 18/09/2026 y el 22/09/2026 (Exfiltración hacia la nube).
   - Fecha y Hora de Detección / Conocimiento Confirmado: 05/10/2026 a las 07:30:00 UTC.
   - Plazo de Notificación: Cumplimiento estricto dentro de la ventana legal de 72 horas (Transcurridas < 2 horas).
   - Tipología de la Brecha: Violación de Confidencialidad y Disponibilidad provocada por intrusión externa dirigida y abuso de credenciales de servicio, seguida de cifrado por ransomware.

3. COLECTIVOS Y CATEGORÍAS DE DATOS AFECTADOS
   - Volumen Afectado: Exactamente 184.230 registros de la base de datos intel.case_intel.
   - Colectivo Afectado: Personas investigadas y objetivos confidenciales de campañas de ciberamenazas catalogados en el inventario 'inv_personas_objetivo'.
   - Categorías de Datos Expuestos: Nombres completos, identificadores internos de seguimiento (target_id), cuentas de correo electrónico, metadatos técnicos de perfiles investigados y notas analíticas de inteligencia.
   - Incidencia Interna Adicional: Acceso no autorizado documentado por la analista interna pnavarrol al sujeto Joaquín Escalona Ferrer (T-2048771) en expediente confidencial C-2026-0417.

4. CONSECUENCIAS PROBABLES Y EVALUACIÓN DEL RIESGO
   - Evaluación del Riesgo: ALTO para los derechos y libertades de las personas investigadas.
   - Consecuencias: Pérdida de confidencialidad de identidades protegidas bajo investigación de ciberseguridad, potencial exposición de datos a actores hostiles y riesgo de contrainteligencia.

5. MEDIDAS TÉCNICAS Y CORRECTIVAS ADOPTADAS
   - Aislamiento perimetral preventivo inmediato de las redes afectadas (Deny-Quarantine-VLAN21-22).
   - Inhabilitación inmediata y rotación forzada de credenciales administrativas y de servicio (adm_lab, svc_intel_backup).
   - Bloqueo en proxy, firewall y DNS del destino de exfiltración (files.cloudbox-storage.example / 203.0.113.60).
   - Implementación de enmascaramiento dinámico (inv_personas_objetivo_masked) y control de acceso estricto en bases de datos.
   - Plan de reinstalación y re-imagen de los 25 sistemas comprometidos. Preservación forense íntegra de evidencias.
```

---

## 4. Borrador Oficial de Notificación a INCIBE-CERT (Marco NIS2)

> **REPORTE DE CIBERINCIDENTE SIGNIFICATIVO — CÓDIGO NACIONAL DE CIBERSEGURIDAD / NIS2**  
> *Dirigido a: INCIBE-CERT (Instituto Nacional de Ciberseguridad) // CCN-CERT*

```text
1. IDENTIFICACIÓN DE LA ENTIDAD REPORTANTE
   - Entidad: Google Safety Engineering Center (GSEC) — Laboratorio de Ciberdefensa de Málaga.
   - Sector: Entidad Esencial / Infraestructura Digital y Servicios de Ciberseguridad (Directiva NIS2, Anexo I).
   - Clasificación del Incidente: NIVEL 5 (CRÍTICO / MUY ALTO) — Exfiltración de inteligencia y disrupción por ransomware.

2. DESCRIPCIÓN DEL INCIDENTE Y VECTORES TÉCNICOS
   - Vector de Entrada Inicial: Spear-phishing de precisión el 11/09/2026 simulando colaboración científica con archivo 'PoC_CVE-2026-4418.zip'.
   - Explotación Zero-Day: Ejecución encubierta mediante rundll32.exe del payload wupdsvc.dll.
   - Elevación de Privilegios: Volcado de memoria de LSASS (GrantedAccess=0x1010) sobre la cuenta adm_lab.
   - Movimiento Lateral y Exfiltración: Desplazamiento SMB hacia srv-files-01, captura de svc_intel_backup y exfiltración de 1,38 GB (184.230 registros de intel.case_intel) en 276 transferencias multipart PUT hacia files.cloudbox-storage.example (203.0.113.60).
   - Ataque Destructivo: Despliegue del ransomware Malaka Locker (malaka_svc.exe, SHA-256: bf2b009d3b858160514495152c4aba16ff1afb8c379e235764046f189e55216e) a las 02:30 UTC del 05/10/2026, afectando a 25 sistemas e inhabilitando temporalmente el portal de intercambio con socios 'share.gsec-lab.test'.

3. IMPACTO OPERACIONAL Y EN INFRAESTRUCTURAS
   - Sistemas Afectados: 25 hosts (servidores srv-files-01, srv-portal-01 y 23 puestos de trabajo de laboratorio).
   - Continuidad de Negocio: Red corporativa global de Google y servicios cloud comerciales NO afectados. El impacto queda restringido al laboratorio de malware.
   - Maniobra Táctica: El ransomware actuó como pantalla de humo destructiva 14 días después de culminar la exfiltración.

4. INDICADORES DE COMPROMISO (IOCs) PARA DISTRIBUCIÓN
   - SHA-256 Malaka Locker: bf2b009d3b858160514495152c4aba16ff1afb8c379e235764046f189e55216e
   - Dominio C2: api.telemetry-sync.example (34.298 peticiones periódicas registradas)
   - Dominio Exfiltración: files.cloudbox-storage.example (IP: 203.0.113.60)
   - Dominio Phishing: research-collab-share.example
   - Dominio Descarga DLL: cdn-metrics-update.example

5. ESTADO DE CONTENCIÓN Y ASISTENCIA REQUERIDA
   - Estado: Aislamiento perimetral completado (INC-2502). Re-imagen y erradicación de hosts en curso.
   - Solicitud a INCIBE-CERT: Coordinación de alerta temprana sectorial sobre IOCs y coordinación con proveedores cloud.
```

---

## 5. Preguntas Clave para el Comité de Crisis y Jurado Evaluador

1. **¿Existe evidencia de que el ransomware haya alcanzado redes fuera del laboratorio?**  
   *No*. La telemetría de firewall confirma que a las 02:58 UTC la regla `Deny-Quarantine-VLAN21-22` selló el laboratorio. Cero propagación a la red corporativa de Google.
2. **¿Por qué se esperaron 14 días para detonar el ransomware?**  
   El atacante buscaba separar temporalmente la exfiltración (21/09) de la disrupción (05/10), buscando que la respuesta se focalizase en la recuperación del desastre y se purgasen o sobreescribiesen logs clave.
3. **¿Cómo garantizamos que no existen puertas traseras tras la recuperación?**  
   Los 25 sistemas serán objeto de un borrado a bajo nivel y reinstalación desde imágenes maestras limpias con credenciales rotadas dinámicamente y aislamiento Zero-Trust.
