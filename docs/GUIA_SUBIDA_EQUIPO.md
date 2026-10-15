# Guía de Trabajo en Equipo y Subida al Repositorio Oficial (extremoblando)

> **Repositorio Oficial de Entrega**: [https://github.com/AdriUMA/entrega-extremoblando](https://github.com/AdriUMA/entrega-extremoblando)  
> **Equipo**: `extremoblando` (IV Malackathon GSEC 2026)  
> **Objetivo**: Integrar los componentes de Base de Datos, Backend, Frontend y DFIR de forma completamente coordinada, limpia y **sin pisarse el código entre compañeros**.

---

## ⚠️ REGLA DE ORO DE GITHUB (IMPRESCINDIBLE)

> [!CAUTION]
> **SIEMPRE QUE VAYAS A HACER UN PUSH, HAZ PRIMERO UN `git fetch` PARA REVISAR SI ALGUIEN HA SUBIDO ALGO.**  
> Nunca hagas `git push --force` sobre `main`. La sincronización limpia garantiza que el historial refleje el esfuerzo conjunto y acumulativo de todo el equipo ante el jurado.

---

## 1. Mapa de Responsabilidades y Carpetas Aisladas

Para evitar conflictos de fusión (*merge conflicts*), cada integrante es el **propietario exclusivo** de su propio directorio técnico:

```
entrega-extremoblando/
├── pg-database/             <--- [ADRIÁN] Base de Datos PostgreSQL, Loader OCSF & Docker
├── gsec-soc-platform/
│   ├── api-engine/          <--- [VLAD] Backend Go REST API Engine
│   └── tactical-ui/         <--- [ARTINA] Frontend React 18 Tactical UI & Consola SOC
├── informe/                 <--- [SUITO] Informes Técnico, Ejecutivo y Plan Legal (AEPD/NIS2)
├── scripts/                 <--- [SUITO/EQUIPO] Scripts forenses y suite de evaluación del jurado
├── docs/                    <--- [EQUIPO] Documentación técnica y bitácoras individuales
│   └── bitacoras/
│       ├── BITACORA_PARTE_1_VLAD.md
│       ├── BITACORA_PARTE_2_ARTINA.md
│       ├── BITACORA_PARTE_3_ADRIAN.md
│       └── BITACORA_PARTE_4_SUITO.md
├── BITACORA.md              <--- [CONSOLIDADO] Bitácora cronológica global
├── ENTREGA.md               <--- [CONSOLIDADO] Ficha técnica oficial para evaluación del jurado
├── respuestas.json          <--- [CONSOLIDADO] Respuestas oficiales validadas (12 preguntas)
├── oleada1.json             <--- [CONSOLIDADO] Detección Oleada 1 validada
├── oleada2.json             <--- [CONSOLIDADO] Detección Oleada 2 validada
└── oleada3.json             <--- [PENDIENTE] Detección Oleada 3 (a las 16:15 CEST)
```

---

## 2. Instrucciones Específicas por Integrante

### 🅰️ Adrián — Base de Datos (DuckDB & PostgreSQL OCSF)
- **Ámbito exclusivo:** Carpeta `pg-database/` y scripts SQL asociados (`docs/reto1_database.sql`).
- **Puntos clave de entrega:**
  1. Mantener las migraciones e inicialización de esquemas en `pg-database/postgres/initdb/`.
  2. Verificar que `pg-database/docker-compose.yml` levanta sin colisionar con otros puertos.
  3. Comprobar que el usuario de evaluación `malackathon` tiene permisos estrictos de solo lectura (`SELECT`).
- **Comandos de subida para Adrián:**
  ```powershell
  # 1. Comprobar si hay cambios remotos
  git fetch origin
  git status

  # 2. Añadir únicamente tus ficheros de base de datos
  git add pg-database/ docs/reto1_database.sql docs/bitacoras/BITACORA_PARTE_3_ADRIAN.md

  # 3. Hacer commit claro
  git commit -m "feat(database): actualizar esquema OCSF y configuracion de acceso malackathon"

  # 4. Integrar con rebase para mantener historial lineal
  git pull --rebase origin main

  # 5. Subir tus cambios
  git push origin main
  ```

---

### 🅱️ Vlad — Backend Go (API Engine & Detección)
- **Ámbito exclusivo:** Carpeta `gsec-soc-platform/api-engine/`.
- **Puntos clave de entrega:**
  1. Todos los tests de Go deben pasar en verde (`go test -v ./...`).
  2. Todas las consultas a la base de datos deben ser **parametrizadas** (cero concatenación de strings para cumplir STRIDE anti-SQLi).
  3. Los endpoints `/health`, `/api/telemetry`, `/api/topology` y `/api/containment` deben responder con los códigos de estado esperados.
- **Comandos de subida para Vlad:**
  ```powershell
  # 1. Verificar tests locales antes de tocar git
  cd gsec-soc-platform/api-engine
  go test -v ./...

  # 2. Regresar a la raíz y comprobar remoto
  cd ../..
  git fetch origin

  # 3. Añadir únicamente ficheros de backend
  git add gsec-soc-platform/api-engine/ docs/bitacoras/BITACORA_PARTE_1_VLAD.md

  # 4. Hacer commit
  git commit -m "feat(backend): optimizar endpoints OLAP y reglas activas de contencion"

  # 5. Traer y subir
  git pull --rebase origin main
  git push origin main
  ```

---

### 🅲 Artina — Frontend React (Tactical UI & Consola SOC)
- **Ámbito exclusivo:** Carpeta `gsec-soc-platform/tactical-ui/`.
- **Puntos clave de entrega:**
  1. **REGLA CRÍTICA SAST:** Prohibido el uso de `dangerouslySetInnerHTML`. La auditoría SAST del jurado penaliza con 0 puntos si detecta inyecciones HTML.
  2. El comando `npm run build` debe completar con **cero errores de TypeScript**.
  3. Respetar la separación visual por roles: `analista` (solo triaje `en_investigacion`) vs `responsable` (cierre `cerrada` y botón de mitigación SOAR).
- **Comandos de subida para Artina:**
  ```powershell
  # 1. Validar compilación limpia antes de commitear
  cd gsec-soc-platform/tactical-ui
  npm run build

  # 2. Regresar a la raíz y comprobar remoto
  cd ../..
  git fetch origin

  # 3. Añadir únicamente ficheros de frontend
  git add gsec-soc-platform/tactical-ui/ docs/bitacoras/BITACORA_PARTE_2_ARTINA.md

  # 4. Hacer commit
  git commit -m "feat(ui): refinar componentes tácticos de triaje y visualización MITRE"

  # 5. Traer y subir
  git pull --rebase origin main
  git push origin main
  ```

---

### 🅳 Suito (Alejandro) — DFIR, Informes, Despliegue y Coordinación
- **Ámbito exclusivo:** Carpeta `informe/`, `scripts/`, `respuestas.json`, `oleadas*.json`, `ENTREGA.md`, `BITACORA.md`.
- **Puntos clave de entrega:**
  1. Validar que `respuestas.json`, `oleada1.json`, `oleada2.json` cumplan al 100% el validador oficial (`starter-kit/validar_respuestas.py`).
  2. Ejecutar la suite completa del jurado:
     ```powershell
     python scripts/test_evaluacion_jurado.py
     ```
  3. Asegurar que `ENTREGA.md` contiene las URLs de despliegue, credenciales de jurado y diagramas C4 y STRIDE.

---

## 3. Protocolo de Sincronización Estándar para Todos

Antes de comenzar a trabajar en cualquier sesión o subir código, sigue siempre este ciclo:

```mermaid
flowchart TD
    A["Inicio de Tarea"] --> B["git fetch origin"]
    B --> C{"¿Hay cambios en el remoto?"}
    C -- Sí --> D["git log origin/main -n 5 --oneline\nRevisar qué subió el compañero"]
    D --> E["git pull --rebase origin main"]
    C -- No --> F["Desarrollar y probar en tu carpeta"]
    E --> F
    F --> G["Ejecutar tests locales del componente"]
    G --> H{"¿Pasan los tests?"}
    H -- No --> F
    H -- Sí --> I["git fetch origin (doble comprobación previa)"]
    I --> J["git add <tu-carpeta>/"]
    J --> K["git commit -m 'feat(...): descripcion'"]
    K --> L["git pull --rebase origin main"]
    L --> M["git push origin main"]
    M --> N["Avisar al canal del equipo"]
```

---

## 4. ¿Qué hacer si hay un conflicto de Git?

Si al hacer `git pull --rebase origin main` aparece un conflicto:
1. No entres en pánico ni uses `git push --force`.
2. Ejecuta `git status` para ver qué ficheros están en conflicto.
3. Si el conflicto está en un fichero compartido como `BITACORA.md` o `ENTREGA.md`:
   - Abre el fichero en VSCode.
   - Acepta ambos cambios (*Accept Both Changes*) o mantén la versión consolidada sin borrar lo que escribió tu compañero.
4. Marca como resuelto y continúa el rebase:
   ```powershell
   git add <fichero-resuelto>
   git rebase --continue
   ```
5. Una vez finalizado el rebase, comprueba con `git status` y realiza el `git push origin main`.
