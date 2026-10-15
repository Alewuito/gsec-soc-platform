# Tarea Parte 4 — Suito (Antigravity & Cursor Pro): Coordinación, Despliegue y Marco Legal

> **Objetivo**: Liderar la entrega institucional, garantizar el acceso público y seguro de la consola para el jurado (**Reto 2**), documentar los accesos y seguridad en **`ENTREGA.md`**, y elaborar la documentación ejecutiva y legal del **Reto C (Tabletop, INCIBE y AEPD)**.  
> **Herramientas**: Antigravity, Cursor Pro, Cloudflare Tunnel / ngrok, Docker Compose.  
> **Directorio de entrega**: `informe/`, `ENTREGA.md`.

---

## 1. Misión Principal

Como coordinador del equipo, eres el responsable de que todo el esfuerzo técnico se traduzca en la máxima calificación durante la ventana de evaluación y ante el jurado:
1. **Configuración del Repositorio Privado Oficial**: Crear el repo a partir de la plantilla oficial de la organización y añadir a los evaluadores.
2. **Despliegue Accesible y Seguro (Reto 2)**: Levantar la consola SOC mediante Docker Compose o túnel seguro (Cloudflare Tunnel o ngrok con HTTPS) para que el jurado pueda interactuar con ella sin cortes.
3. **Elaboración de `ENTREGA.md`**: El documento que el jurado leerá para evaluar los Retos 1 y 2 (credenciales, diagrama de arquitectura, explicación de `VISTA_MUY_INTERESANTE` y medidas de seguridad).
4. **Documentación del Reto C en `informe/`**:
   - **Informe Técnico de Incidente** (máx. 6 páginas).
   - **Resumen Ejecutivo** (1 página) orientado a la dirección de Google / GSEC.
   - **Plan de Respuesta y Marco Legal** (máx. 2 páginas) con borradores de notificación a **INCIBE-CERT** y **AEPD** (RGPD 72 h).
5. **Preparación de la Presentación Final**: Estructurar los 10 minutos de exposición + 10 minutos de defensa técnica.

---

## 2. Configuración del Repositorio de Entrega

1. Acceder a `https://github.com/SergioCyber/entrega-plantilla`.
2. Pulsar **Use this template → Create a new repository**:
   - Nombre sugerido: `entrega-<nombre-equipo>`.
   - Visibilidad: **Private** (Obligatorio).
3. En el nuevo repo: **Settings → Collaborators → Add people**:
   - Añadir a **`SergioCyber`** (Organizador).
   - Añadir a **`alegp-google`** (Jurado Google GSEC).
   - Añadir a los 4 miembros del equipo.
4. Enviar la URL por el canal oficial del evento.

---

## 3. Despliegue Público de la Consola SOC

El enunciado exige que la aplicación esté accesible para el jurado durante la ventana de evaluación.
- **Opción A (Docker Compose Local + Cloudflare Tunnel)**:
  1. En `gsec-soc-platform/`:
     ```bash
     docker compose up --build -d
     ```
  2. Publicar puerto con Cloudflare Tunnel gratuito:
     ```bash
     cloudflared tunnel --url http://localhost:5173
     ```
  3. Copiar la URL `https://*.trycloudflare.com` generada y colocarla en `ENTREGA.md`.
- **Opción B (Ngrok)**:
  ```bash
  ngrok http 5173
  ```

---

## 4. Contenido Requerido en `ENTREGA.md`

El archivo `ENTREGA.md` en la raíz del repo debe incluir obligatoriamente:
1. **URL de Acceso a la Consola**: Enlace HTTPS público.
2. **Credenciales de los Roles**:
   - Rol Analista: `analista` / `Analista_GSEC.2026`
   - Rol Responsable: `responsable` / `Lead_GSEC.2026`
3. **Acceso a la Base de Datos (Reto 1)**:
   - Usuario de solo lectura: `malackathon`
   - Contraseña: `Mlk.2026_xxxxxxx`
   - Instrucciones de conexión (CLI DuckDB o consola web).
4. **Explicación de `VISTA_MUY_INTERESANTE`**:
   - Descripción de cómo detecta discrepancias entre consultas a inteligencia TLP:RED y casos asignados (evidenciando la fuga de `T-2048771`).
5. **Medidas de Seguridad Aplicadas**:
   - Principio de mínimo privilegio, enmascaramiento dinámico de datos TLP:RED, consultas 100% parametrizadas (anti-SQLi), renderizado seguro (anti-XSS) y HTTPS obligatorio.
6. **Capturas de Pantalla**: Vista global (Globo/Mapa), Línea temporal filtrable, Triaje de alertas y Grafo React Flow.

---

## 5. Carpeta `informe/` (Reto C y Defensa)

Crea y redacta los tres documentos en `informe/`:

### A. `informe/informe_tecnico.md` (Máximo 6 páginas)
- Descripción de la cadena de ataque completa (MITRE ATT&CK: Acceso Inicial T1566.002, Ejecución T1059.001, Persistencia T1053.005, Volcado Credenciales T1003.001, Movimiento Lateral T1021.002, Exfiltración T1567.002, Ransomware T1486).
- Evidencia forense reproducible (IDs de evento, hashes, consultas DuckDB).
- Descarte razonado de falsos positivos (Red Team INC-2231 y ShareLab en DMZ).

### B. `informe/resumen_ejecutivo.md` (1 página)
- Resumen no técnico para la Dirección del GSEC:
  - Qué ocurrió: Ataque dirigido con compromiso de credenciales y exfiltración de 184.230 registros de inteligencia antes del cifrado de 25 equipos.
  - Estado actual: Contención aplicada (VLAN 21/22 aislada, 02:58 UTC), sin persistencia activa en servidores centrales.
  - Impacto reputacional y legal.

### C. `informe/plan_respuesta.md` (Máximo 2 páginas - Reto C)
- **Fase de Erradicación y Recuperación**: Reimagen de los 25 equipos, revocación de contraseñas de dominio y servicio (`adm_lab`, `svc_intel_backup`), rotación de certificados.
- **Borrador Notificación INCIBE-CERT**: Notificación formal de incidente crítico bajo directiva NIS2 / Código Nacional de Ciberseguridad.
- **Borrador Notificación AEPD (RGPD Art. 33 en 72 h)**: Notificación de brecha de datos personales que afecta a los registros confidenciales de `inv_personas_objetivo`.
- **Protocolo de Comunicación TLP con Socios**: Aviso a las organizaciones socias cuyos informes TLP:RED fueron consultados indebidamente.

---

## 6. Checklist Paso a Paso para Suito

- [ ] **Paso 1**: Crear el repositorio privado desde la plantilla oficial y añadir a `SergioCyber` y `alegp-google`.
- [ ] **Paso 2**: Levantar la plataforma local con Docker Compose / Vite y habilitar el túnel HTTPS con Cloudflare o ngrok.
- [ ] **Paso 3**: Redactar el borrador completo de `ENTREGA.md` con las URLs y credenciales.
- [ ] **Paso 4**: Redactar los 3 archivos en `informe/` (`informe_tecnico.md`, `resumen_ejecutivo.md`, `plan_respuesta.md`).
- [ ] **Paso 5**: Ensayar el guion de defensa de 10 minutos (2 min contexto/arquitectura, 3 min demo en vivo de la consola y scrubber temporal, 3 min reconstrucción del ataque con evidencia, 2 min plan legal y contención).
