# Bitácora de Investigación DFIR — Incidente GSEC Málaga

**Equipo:** extremoblando  
**Fecha de inicio:** 15/10/2026  
**Estado del incidente:** En investigación activa (Contención pendiente)

---

## Entrada 01 — Activación del equipo, triaje inicial y formulación de hipótesis
- **Hora (Local / UTC):** 11:58 CEST (09:58 UTC)
- **Autor:** Equipo extremoblando
- **Contexto recibido (Día 0):**
  1. El portal de intercambio de muestras con socios no responde (posible impacto de disponibilidad o sabotaje).
  2. Aparición de ficheros extraños en el servidor de ficheros (SMB) del laboratorio de análisis de malware.
  3. Sospecha de acceso no autorizado y exfiltración sobre la Base de Datos de Inteligencia (`TLP:RED` e identidades de personas objetivo).

### Hipótesis iniciales de trabajo
* **H1 (Ruido vs. Ataque Real):** Gran parte del tráfico de red, DNS y procesos sospechosos procederá de detonaciones legítimas del *sandbox farm*. Las muestras legítimas tienen hashes reales, mientras que el malware del incidente usa hashes inéditos fuera de este dataset.
* **H2 (Vector de entrada y Paciente Cero):** Compromiso inicial de una estación de análisis o cuenta del laboratorio (vía phishing, uso de VPN sin presencia física en los tornos del edificio, o ejecución fuera del sandbox).
* **H3 (Movimiento Lateral y Escalada):** Pivote desde el Paciente Cero hacia el servidor SMB del laboratorio y la Base de Datos de Inteligencia.
* **H4 (Exfiltración):** Consultas masivas a informes `TLP:RED` sin caso asignado, empaquetado en el servidor de ficheros y exfiltración.

### Plan de acción inmediato
1. Descargar la telemetría base de 30 días y la Oleada 1.
2. Aislar las detonaciones legítimas del *sandbox farm*.
3. Cruzar accesos físicos al edificio con logins lógicos y auditoría de la BD de inteligencia.
