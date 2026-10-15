# Tarea Parte 4 — Suito (Antigravity & Cursor Pro): Coordinación, Despliegue y Marco Legal

> **Objetivo**: Liderar la entrega institucional, garantizar el acceso público y seguro de la consola para el jurado (**Reto 2**), documentar los accesos y seguridad en **`ENTREGA.md`**, consolidar las bitácoras en **`BITACORA.md`**, y elaborar la documentación ejecutiva y legal del **Reto C (Tabletop, INCIBE y AEPD)**.  
> **Herramientas**: Antigravity, Cursor Pro, Cloudflare Tunnel / ngrok, Docker Compose.  
> **Directorio de entrega**: `informe/`, `ENTREGA.md`, `BITACORA.md`.  
> **Bitácora Exclusiva Asignada**: [`docs/bitacoras/BITACORA_PARTE_4_SUITO.md`](file:///c:/Users/Alejandro/Desktop/SuitoCarpeta/Malackathon/docs/bitacoras/BITACORA_PARTE_4_SUITO.md)

---

## 0. Autonomía del track y límites de coordinación

Parte 4 se ejecuta de forma independiente y no bloquea a Vlad, Artina ni
Adrián. Suito trabajará con plantillas, placeholders, mocks y comprobaciones
de estructura. No publicará una URL ni afirmará que la consola está disponible
hasta que exista una verificación real en la Fase 5 de Integración.

La documentación legal es un borrador para tabletop: no es una notificación
enviada ni asesoramiento jurídico. La base de datos, sus permisos y sus
hallazgos siguen siendo responsabilidad exclusiva de Adrián.

El handoff de Suito incluye `ENTREGA.md`, los tres documentos de `informe/`, el
runbook de despliegue, el pipeline, las checklists, la matriz de riesgos y un
registro de decisiones. Cada avance se comunica también fuera del repositorio
mediante un informe de estado al equipo.

## 1. Misión Principal

Como coordinador del equipo, eres el responsable de que todo el esfuerzo técnico se traduzca en la máxima calificación durante la ventana de evaluación y ante el jurado:
1. **Configuración del Repositorio Privado Oficial**: Crear el repo a partir de la plantilla oficial de la organización (`https://github.com/SergioCyber/entrega-plantilla`) y añadir a los evaluadores `SergioCyber` y `alegp-google`.
2. **Despliegue Accesible y Seguro (Reto 2)**: Levantar la consola SOC mediante Docker Compose o túnel seguro (Cloudflare Tunnel o ngrok con HTTPS) para que el jurado pueda interactuar con ella sin cortes.
3. **Elaboración de `ENTREGA.md`**: El documento que el jurado leerá para evaluar los Retos 1 y 2 (credenciales, diagrama de arquitectura, explicación de `VISTA_MUY_INTERESANTE` y medidas de seguridad).
4. **Consolidación de Bitácoras (Zero-Conflict Protocol)**:
   - Durante el trabajo paralelo, cada compañero registra en su archivo de `docs/bitacoras/`.
   - Antes de la entrega (19:30 peninsular), recopilar y ordenar cronológicamente las 4 bitácoras en el fichero oficial `BITACORA.md` en la raíz del repositorio.
5. **Documentación del Reto C en `informe/`**:
   - **Informe Técnico de Incidente** (máx. 6 páginas) siguiendo la taxonomía de ciberseguridad.
   - **Resumen Ejecutivo** (1 página) orientado a la dirección de Google / GSEC.
   - **Plan de Respuesta y Marco Legal** (máx. 2 páginas) con borradores de notificación a **INCIBE-CERT** y **AEPD** (RGPD 72 h).
6. **Preparación de la Presentación Final**: Estructurar los 10 minutos de exposición + 10 minutos de defensa técnica.

---

## 2. Gestión de Bitácora y Casos del ENUNCIADO a Documentar

Cada vez que verifiques un hito o coordines una entrega, añade una entrada en `docs/bitacoras/BITACORA_PARTE_4_SUITO.md` con timestamp UTC describiendo:
- **Gestión de Identidades y Repositorio**: Adición de `SergioCyber` y `alegp-google`, verificación del estado privado del repositorio.
- **Túnel y Disponibilidad de la Consola**: Publicación de la URL HTTPS (`https://*.trycloudflare.com`) y credenciales de acceso para los roles `analista` y `responsable`.
- **Análisis de Impacto Normativo**: Afectación de datos confidenciales TLP:RED de la base de datos de inteligencia (`inv_personas_objetivo`).
- **Notificación AEPD en 72 Horas**: Borrador formal conforme al Art. 33 del RGPD por filtración de 184.230 registros hacia `files.cloudbox-storage.example`.
- **Notificación INCIBE-CERT**: Borrador técnico bajo el marco NIS2 por disrupción del servicio de intercambio de muestras y cifrado de 25 puestos de trabajo.

---

## 3. Protocolo de Consolidación de Bitácoras en `BITACORA.md`

Para entregar una única bitácora coherente y profesional al jurado:
1. Revisa que `docs/bitacoras/BITACORA_PARTE_1_VLAD.md` contiene los logs de la API Go y parametrización SQL.
2. Revisa que `docs/bitacoras/BITACORA_PARTE_2_ARTINA.md` contiene los logs de la interfaz React, UX y anti-XSS.
3. Revisa que `docs/bitacoras/BITACORA_PARTE_3_ADRIAN.md` contiene los logs de la investigación de DuckDB, respuestas y oleadas.
4. Revisa que `docs/bitacoras/BITACORA_PARTE_4_SUITO.md` contiene los logs de despliegue, CI/CD y marco legal.
5. Concatena e intercala las entradas ordenadas por timestamp en el archivo raíz `BITACORA.md`.

---

## 4. Checklist Paso a Paso para Suito

- [ ] **Paso 1**: Registrar el inicio de jornada en `docs/bitacoras/BITACORA_PARTE_4_SUITO.md`.
- [ ] **Paso 2**: Crear el repositorio privado desde la plantilla oficial y añadir a `SergioCyber` y `alegp-google`.
- [ ] **Paso 3**: Levantar la plataforma local y habilitar el túnel HTTPS con Cloudflare o ngrok.
- [ ] **Paso 4**: Redactar el borrador completo de `ENTREGA.md` con las URLs y credenciales.
- [ ] **Paso 5**: Redactar los 3 archivos en `informe/` (`informe_tecnico.md`, `resumen_ejecutivo.md`, `plan_respuesta.md`).
- [ ] **Paso 6**: Consolidar las 4 bitácoras en `BITACORA.md`.
- [ ] **Paso 7**: Ensayar el guion de defensa de 10 minutos (2 min contexto/arquitectura, 3 min demo en vivo de la consola y scrubber temporal, 3 min reconstrucción del ataque con evidencia, 2 min plan legal y contención).

## 5. Handoff y criterios de aceptación independientes

- [ ] `ENTREGA.md` puede revisarse con placeholders sin exigir una URL activa.
- [ ] Los tres informes respetan los límites de extensión y distinguen hechos,
  hipótesis y campos pendientes.
- [ ] El runbook puede ejecutarse después de que los otros tracks terminen,
  pero no es requisito para que trabajen.
- [ ] CI valida cada track por separado y no oculta fallos mediante fallbacks.
- [ ] La consolidación de `BITACORA.md` conserva las bitácoras individuales y
  no modifica las de otros compañeros.
- [ ] La publicación del túnel solo ocurre después de probar autenticación,
  navegación, datos y contención de extremo a extremo.

## 6. Fase 5 de Integración

La integración se realiza después de recibir los cuatro handoffs:

1. comparar contratos y seleccionar adaptadores;
2. conectar API, frontend y snapshots/base de datos;
3. ejecutar pruebas end-to-end;
4. levantar Docker Compose;
5. validar la demo completa;
6. abrir el túnel HTTPS;
7. registrar URL, hora UTC, credenciales y evidencias;
8. congelar la entrega.
