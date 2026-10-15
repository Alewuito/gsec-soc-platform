# Guía de Diseño & Interfaz de Colores para Análisis de Ciberseguridad (SOC / SIEM / DFIR)

> **Estándar de la Plataforma**: Google Safety Engineering Center (GSEC) // SOC Pragmatic Interface  
> **Objetivo**: Garantizar legibilidad analítica en turnos de 8 horas, erradicando fatiga visual (*low eye-strain*), reflejando fielmente la taxonomía estándar de severidad de incidentes (NIST SP 800-61r2, MITRE ATT&CK, Google Chronicle y Mandiant).

---

## 1. Filosofía Cromática de Ciberdefensa
En una sala de operaciones de ciberseguridad (SOC) gubernamental o de grado militar, la interfaz de usuario no es una pieza decorativa ni un videojuego con brillos neón. Cada color tiene un significado operacional unívoco:
- **Cero neón / Cero emojis / Cero fondos negros puros (`#000000`)**: El negro puro genera halos y fatiga retiniana severa con texto claro. Se utiliza la paleta de superficies mate de Google Dark.
- **Micro-contrastes y Jerarquía de Superficie**: Separación de capas basada en elevación (`#131314` -> `#1e1f20` -> `#282a2c`) y bordes nítidos (`#3c4043`).
- **Fondos Tintados para Alertas**: Los avisos de alta prioridad no se muestran con degradados agresivos, sino con chips o contenedores mate tintados al 10-12% de opacidad y borde con 30-40% de opacidad.

---

## 2. Taxonomía de Severidad y Estados Operativos

| Nivel de Severidad / Estado | Token Oscuro (HEX) | Token Claro (HEX) | Fondo Tintado (Alpha) | Significado Operacional SOC |
| :--- | :--- | :--- | :--- | :--- |
| **CRITICAL / ZERO-DAY / ATTACK** | `#f28b82` (Muted Coral Red) | `#d93025` (Google Red) | `rgba(242, 139, 130, 0.12)` | Amenaza activa sin firma, ransomware ejecutándose, balizamiento C2 activo, exfiltración masiva. |
| **HIGH / WARNING / ISOLATION** | `#fdd663` (Tactical Amber) | `#f29900` (Google Amber) | `rgba(253, 214, 99, 0.12)` | Alerta bajo triaje, proceso sospechoso, host en aislamiento preventivo, regla DROP eBPF. |
| **MEDIUM / SUSPICIOUS / MITRE** | `#8ab4f8` (Technical Blue) | `#1a73e8` (Google Blue) | `rgba(138, 180, 248, 0.12)` | Acción del operador, táctica MITRE en evaluación, foco activo, filtro seleccionado. |
| **LOW / INFORMATIONAL / ASSET** | `#9aa0a6` (SecOps Secondary) | `#5f6368` (Google Gray) | `rgba(154, 160, 166, 0.10)` | Tráfico de red nominal, telemetría estándar, metadatos de equipos (IP, ASN, SO). |
| **RESOLVED / NOMINAL / DEFENDED** | `#81c995` (Sage Green) | `#1e8e3e` (Google Green) | `rgba(129, 201, 149, 0.12)` | Incidente mitigado, host limpiado, enclave seguro, verificación de firma post-incidente. |

---

## 3. Jerarquía de Superficies y Contenedores

### Modo Oscuro (Predeterminado para Operación SOC)
```css
--secops-canvas:    #131314; /* Fondo principal de pantalla / workspace */
--secops-surface-1: #1e1f20; /* Tarjetas de widgets, paneles laterales, header */
--secops-surface-2: #282a2c; /* Hover de filas, botones inactivos, inputs */
--secops-border:    #3c4043; /* Divisores nítidos de 1px solid */
--secops-text:      #e8eaed; /* Tipografía principal */
--secops-secondary: #9aa0a6; /* Metadatos, etiquetas de cabecera */
--secops-muted:     #5f6368; /* Textos de ayuda, atajos de teclado [ESC] */
```

### Modo Claro (Para Exportación de Informes y Auditoría)
```css
--secops-light-canvas:    #f8f9fa; /* Fondo papel industrial */
--secops-light-surface:   #ffffff; /* Tarjetas de informes */
--secops-light-border:    #dadce0; /* Bordes estructurales */
--secops-light-text:      #202124; /* Tipografía principal de alta legibilidad */
--secops-light-secondary: #5f6368; /* Metadatos */
```

---

## 4. Clases de Tailwind Aplicables en el Proyecto

- **Tarjeta de Incidente Crítico Activo**:
  `rounded-md border border-[#f28b82]/40 bg-[#f28b82]/10 text-[#f28b82]`
- **Badge de Estado en Aislamiento / Drop**:
  `px-2 py-0.5 rounded text-[10px] font-mono border border-[#fdd663]/40 bg-[#fdd663]/10 text-[#fdd663]`
- **Badge de Incidente Mitigado**:
  `px-2 py-0.5 rounded text-[10px] font-mono border border-[#81c995]/40 bg-[#81c995]/10 text-[#81c995]`
- **Badge de Atajo de Teclado**:
  `font-mono text-[9px] px-1.5 py-0.5 rounded border border-[#3c4043] bg-[#282a2c] text-[#9aa0a6]`
- **Fila de Tabla de Telemetría (Striping)**:
  `border-b border-[#3c4043] hover:bg-[#282a2c]/60 text-xs font-mono`
