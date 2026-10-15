# Pendientes de integración final

Este inventario separa lo que ya tiene responsable de lo que no está cubierto
por ninguna parte. La base de datos queda fuera de este fichero: Adrián es su
responsable completo.

## P0 — Imprescindible antes de publicar la URL

| Pendiente | Evidencia actual | Responsable que debe cerrarlo |
|---|---|---|
| Contrato de autenticación real | El servidor revisado no expone `POST /api/auth/login` | Vlad + Artina |
| Contrato de eventos | No se encontró `GET /api/events` en `cmd/server/main.go` | Vlad + Artina |
| Timeline oficial | No se encontró `GET /api/stats/timeline` | Vlad + Artina |
| Alertas y triaje | No se encontraron `GET /api/alerts` ni `PATCH /api/alerts/:id` | Vlad + Artina |
| Grafo oficial | El servidor expone `/api/topology`, no `/api/incident/graph` | Vlad + Artina |
| Contrato único | Conviven contratos del mega-prompt (`telemetry/topology`) y del plan maestro (`events/alerts/graph`) | Tech lead |
| Backend real de la demo | La API actual inicializa `data/gsec_telemetry.duckdb` y datos generados; hay que confirmar si consume `incidente_gsec.duckdb` de Adrián o si la demo será una integración simulada | Vlad + Adrián |
| Login antes del túnel | El runbook no permite publicar si no hay autenticación conectada | Suito verifica; Vlad/Artina implementan |

No se debe solucionar este cuadro cambiando claves JSON a escondidas. Hay que
elegir un contrato canónico y adaptar cliente/servidor mediante una decisión
explícita del equipo.

## P1 — Necesario para puntuar y defender

| Pendiente | Por qué importa | Responsable |
|---|---|---|
| Enlazar `ENTREGA.md` con el diagrama real de DuckDB | El enunciado lo exige para el Reto 1 | Adrián + Suito |
| Confirmar usuario `malackathon` y máscara TLP:RED | El jurado comprobará qué ve exactamente | Adrián |
| Completar `oleada1.json`, `oleada2.json`, `oleada3.json` | El Reto A puntúa cada primera versión válida | Adrián |
| Ejecutar validación oficial sobre los JSON de entrega | Evita entregar un fichero que no puntúe | Suito + Adrián |
| Capturas de la consola y del flujo de contención | `ENTREGA.md` las solicita | Artina + Suito |
| Prueba end-to-end desde login hasta traza | Las pruebas unitarias actuales no prueban la consola completa | Vlad + Artina |
| Confirmar que la regla de contención es una simulación controlada | El escenario corre en Windows y no debe ejecutar iptables real | Vlad + Suito |

## P2 — Riesgos técnicos detectados

| Riesgo | Evidencia | Acción |
|---|---|---|
| Dataset de demo distinto al dataset oficial | INTEGRATION_PROGRESS habla de 1.679.200 eventos; el enunciado habla de 9.156.675 | Etiquetar claramente demo sintética frente a investigación oficial |
| Dockerfile no usa CGO DuckDB | Compila con `CGO_ENABLED=0`; el backend documenta un motor in-memory | No afirmar DuckDB real dentro del contenedor sin prueba |
| Credenciales en documentación | Los planes contienen contraseñas de demostración | Mantenerlas solo en canal privado y usar variables de entorno para secretos |
| API pública sin rate limit/allowlist | CORS no equivale a control de acceso | Añadir autenticación real y restringir túnel si el tiempo lo permite |
| `docker compose config` advierte `version` obsoleto | Compose imprime warning | Eliminar `version: '3.8'` en una pasada separada si no rompe compatibilidad |
| Artefactos binarios locales | Hay `.exe` y datos generados en el árbol de trabajo | Revisar `.gitignore` y confirmar qué debe entrar en el repositorio de entrega |

## Fuera de alcance de Suito

- No modificar tablas, vistas, permisos, máscaras, consultas forenses ni
  `respuestas.json`.
- No inventar resultados de oleadas no publicadas.
- No crear colaboradores de GitHub sin la cuenta autenticada del propietario.
- No publicar un túnel con URL o credenciales no verificadas.
