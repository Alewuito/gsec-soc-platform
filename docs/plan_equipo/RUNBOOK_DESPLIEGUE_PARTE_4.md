# Runbook de despliegue y publicación — Parte 4

## 0. Regla de seguridad

No se comparte una URL pública hasta que la consola responda localmente, el
backend esté sano y la autenticación/roles estén comprobados. Cloudflare
Tunnel o ngrok exponen el servicio temporalmente; no convierten una API sin
autorización en una aplicación segura.

## 1. Preflight

Desde PowerShell en la raíz:

```powershell
docker version
docker compose version
python --version
git remote -v
git status --short
```

Comprobar que la rama no contiene un secreto real:

```powershell
git grep -n -I -E '(token|password|secret|api[_-]?key)' -- ':!package-lock.json'
```

Interpretar cada coincidencia manualmente; las credenciales de demostración
del reto no deben confundirse con secretos de producción.

## 2. Arranque local

```powershell
Set-Location gsec-soc-platform
docker compose up --build -d
docker compose ps
Invoke-WebRequest http://localhost:8080/health
Invoke-WebRequest http://localhost:5173
```

Debe verificarse:

- `api-engine` en estado `healthy`;
- `tactical-ui` sirviendo HTML;
- los volúmenes de `data/` y `fw_rules.mock.log` montados;
- la UI puede cargar sus peticiones `/api/*`;
- la contención deja una línea auditable y repetible.

Logs de diagnóstico:

```powershell
docker compose logs --tail=200 api-engine
docker compose logs --tail=200 tactical-ui
```

## 3. Pruebas funcionales mínimas

```powershell
Invoke-WebRequest 'http://localhost:8080/api/telemetry?day=1'
Invoke-WebRequest 'http://localhost:8080/api/telemetry?day=15'
Invoke-WebRequest 'http://localhost:8080/api/topology?day=15'
```

La ruta de contención se prueba solo con una IP sintética de la demo y se
comprueba que `fw_rules.mock.log` crece. Nunca se ejecuta una regla real de
iptables sobre el portátil del presentador.

## 4. Túnel Cloudflare Quick Tunnel

Instalar `cloudflared` por el canal aprobado del equipo. En una segunda
terminal, con Compose levantado:

```powershell
cloudflared tunnel --url http://localhost:5173
```

Copiar la URL `https://*.trycloudflare.com` únicamente tras abrirla en una
ventana privada y comprobar login, timeline y una lectura de datos. Registrar
la hora UTC, no la URL en un commit si es efímera:

```text
URL de evaluación: PENDIENTE
Validada en UTC: PENDIENTE
Backend sano en UTC: PENDIENTE
Responsable que la comprobó: PENDIENTE
```

Para detenerlo, `Ctrl+C` en la terminal de `cloudflared` y después:

```powershell
docker compose down
```

## 5. Handoff al jurado

Entregar por canal privado:

1. URL HTTPS actual;
2. URL del repositorio privado;
3. credenciales de `analista` y `responsable`;
4. breve orden de demo: login → día 1 → día 15 → alerta → contención;
5. limitación explícita: datos sintéticos, entorno de evaluación y traza de
   contención simulada/controlada;
6. contacto del único presentador.

## 6. Cierre antes de las 19:30

```powershell
python starter-kit/validar_respuestas.py --all .
git status --short
git diff --check
git log --oneline -5
```

Si el validador falla, se corrige el JSON responsable —Adrián— antes de
publicar. No se hace `push --force` ni se reescribe el historial.
