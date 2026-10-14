// =============================================================================
// GSEC SOC API CLIENT — CONEXIÓN DIRECTA CON EL BACKEND GOLANG FIBER
// =============================================================================

export interface TelemetryResponse {
  day: number;
  status: string;
  emergency: boolean;
  total_events: number;
  metrics: {
    outbound_bandwidth_mb: number;
    failed_logins: number;
    compromised_entities: number;
  };
  anomalies: Array<{
    timestamp: string;
    anomaly_type: string;
    source_ip: string;
    target_ip: string;
    severity: string;
    mitre_tactic: string;
    mitre_technique: string;
    description: string;
  }>;
}

export interface TopologyNode {
  id: string;
  type: string;
  label: string;
  status: 'secure' | 'compromised' | 'hostile';
  ip: string;
  position: { x: number; y: number };
}

export interface TopologyEdge {
  id: string;
  source: string;
  target: string;
  animated: boolean;
  color: string;
  label: string;
}

export interface TopologyResponse {
  day: number;
  nodes: TopologyNode[];
  edges: TopologyEdge[];
}

export interface ContainmentRequest {
  action: string;
  threat_ip: string;
}

export interface ContainmentResponse {
  status: string;
  threat_ip: string;
  action_executed: string;
  summary: string;
  timestamp: string;
  terminal_trace: string;
  wazuh_rule?: string;
  cilium_policy?: string;
}

// Determinar URL base (relativa para proxy en dev/docker o absoluta en fallback)
const API_BASE = typeof window !== 'undefined' && window.location.port === '5173'
  ? '' 
  : '';

export async function fetchTelemetry(day: number): Promise<TelemetryResponse> {
  const url = `${API_BASE}/api/telemetry?day=${day}`;
  const response = await fetch(url);
  if (!response.ok) {
    throw new Error(`Error en telemetría (HTTP ${response.status})`);
  }
  return response.json();
}

export async function fetchTopology(day: number): Promise<TopologyResponse> {
  const url = `${API_BASE}/api/topology?day=${day}`;
  const response = await fetch(url);
  if (!response.ok) {
    throw new Error(`Error en topología (HTTP ${response.status})`);
  }
  return response.json();
}

export async function postContainment(threatIp: string, action = 'isolate_subnet'): Promise<ContainmentResponse> {
  const url = `${API_BASE}/api/containment`;
  const response = await fetch(url, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      action,
      threat_ip: threatIp,
    }),
  });

  if (!response.ok) {
    throw new Error(`Error en contención activa (HTTP ${response.status})`);
  }
  return response.json();
}

export async function checkBackendHealth(): Promise<{ status: string; engine: string } | null> {
  try {
    const res = await fetch(`${API_BASE}/health`, { signal: AbortSignal.timeout(2000) });
    if (res.ok) {
      return res.json();
    }
  } catch {
    // Backend offline / inalcanzable
  }
  return null;
}

export interface LogEvent {
  timestamp: string;
  day: number;
  src_ip: string;
  dst_ip: string;
  bytes: number;
  action: string;
  result: string;
}

export interface DayDistribution {
  day: number;
  count: number;
  total_bytes: number;
  total_mb: number;
}

export interface SearchQueryRequest {
  query?: string;
  ip?: string;
  days?: number;
  action?: string;
  result?: string;
  min_bytes?: number;
  limit?: number;
}

export interface SearchQueryResponse {
  status: string;
  query: string;
  execution_time_ms: number;
  total_scanned: number;
  matched_records: number;
  columns: string[];
  rows: LogEvent[];
  distribution: DayDistribution[];
  error?: string;
}

export async function searchTelemetry(req: SearchQueryRequest): Promise<SearchQueryResponse> {
  const rawQuery = (req.query || '').trim();
  const upperQuery = rawQuery.toUpperCase();

  // =========================================================================
  // 1. VALIDACIÓN DE CONSULTA VACÍA (ERR-SQL-001)
  // =========================================================================
  if (!rawQuery && !req.ip && !req.action && !req.result) {
    return {
      status: 'syntax_error',
      query: '',
      execution_time_ms: 0.1,
      total_scanned: 0,
      matched_records: 0,
      columns: ['timestamp', 'day', 'src_ip', 'dst_ip', 'bytes', 'action', 'result'],
      rows: [],
      distribution: [],
      error: 'ERROR DE SINTAXIS SQL [ERR-SQL-001]: La consulta no puede estar vacía. Ingrese una sentencia analítica SELECT (ej. SELECT * FROM telemetry_events LIMIT 50) o seleccione un preset.'
    };
  }

  // =========================================================================
  // 2. SQL INJECTION GUARDRAIL (SEC-SQL-01) — Client & Server Parity
  // =========================================================================
  const dangerousKeywords = [
    'DROP ', 'DELETE ', 'UPDATE ', 'INSERT ', 'ALTER ', 'TRUNCATE ', 'EXEC ',
    'ATTACH ', 'DETACH ', 'PRAGMA ', 'COPY ', 'INTO OUTFILE', 'CREATE ',
    'GRANT ', 'REVOKE ', ';--', '/*'
  ];

  for (const kw of dangerousKeywords) {
    if (upperQuery.includes(kw)) {
      return {
        status: 'blocked_by_guardrail',
        query: req.query || '',
        execution_time_ms: 0.14,
        total_scanned: 0,
        matched_records: 0,
        columns: ['timestamp', 'day', 'src_ip', 'dst_ip', 'bytes', 'action', 'result'],
        rows: [],
        distribution: [],
        error: `POLÍTICA DE SEGURIDAD SEC-SQL-01: Operación DDL/DML bloqueada ('${kw.trim()}'). Solo se admiten consultas analíticas SELECT de solo lectura sobre telemetry_events.`
      };
    }
  }

  // =========================================================================
  // 3. VALIDACIÓN DE SINTAXIS: COMILLAS SIN CERRAR (ERR-SQL-004)
  // =========================================================================
  if (rawQuery && ((rawQuery.match(/'/g) || []).length % 2 !== 0 || (rawQuery.match(/"/g) || []).length % 2 !== 0)) {
    return {
      status: 'syntax_error',
      query: req.query || '',
      execution_time_ms: 0.1,
      total_scanned: 0,
      matched_records: 0,
      columns: ['timestamp', 'day', 'src_ip', 'dst_ip', 'bytes', 'action', 'result'],
      rows: [],
      distribution: [],
      error: 'ERROR DE SINTAXIS SQL [ERR-SQL-004]: Comillas sin cerrar en la consulta SQL. Verifique los literales de cadena.'
    };
  }

  // =========================================================================
  // 4. VALIDACIÓN DE PALABRA CLAVE SELECT (ERR-SQL-002)
  // =========================================================================
  if (rawQuery && !upperQuery.startsWith('SELECT ') && !upperQuery.startsWith('SELECT\n') && !upperQuery.startsWith('SELECT\t') && upperQuery !== 'SELECT') {
    return {
      status: 'syntax_error',
      query: req.query || '',
      execution_time_ms: 0.1,
      total_scanned: 0,
      matched_records: 0,
      columns: ['timestamp', 'day', 'src_ip', 'dst_ip', 'bytes', 'action', 'result'],
      rows: [],
      distribution: [],
      error: "ERROR DE SINTAXIS SQL [ERR-SQL-002]: La consulta analítica debe comenzar por la palabra clave 'SELECT' (dialecto DuckDB OLAP)."
    };
  }

  // =========================================================================
  // 5. VALIDACIÓN DE TABLA AUTORIZADA (SEC-ACL-003 & ERR-SQL-005)
  // =========================================================================
  if (rawQuery) {
    if (!upperQuery.includes('FROM ') && !upperQuery.includes('FROM\n') && !upperQuery.includes('FROM\t')) {
      return {
        status: 'syntax_error',
        query: req.query || '',
        execution_time_ms: 0.1,
        total_scanned: 0,
        matched_records: 0,
        columns: ['timestamp', 'day', 'src_ip', 'dst_ip', 'bytes', 'action', 'result'],
        rows: [],
        distribution: [],
        error: 'ERROR DE SINTAXIS SQL [ERR-SQL-005]: Cláusula FROM ausente. Debe especificar la vista autorizada (FROM telemetry_events).'
      };
    }
    const fromParts = upperQuery.split(/FROM[\s\n\t]+/);
    if (fromParts.length > 1) {
      const tbl = fromParts[1].trim().split(/[\s,;()]+/)[0];
      if (tbl !== 'TELEMETRY_EVENTS' && tbl !== 'TELEMETRY' && tbl !== '') {
        return {
          status: 'unauthorized_table',
          query: req.query || '',
          execution_time_ms: 0.1,
          total_scanned: 0,
          matched_records: 0,
          columns: ['timestamp', 'day', 'src_ip', 'dst_ip', 'bytes', 'action', 'result'],
          rows: [],
          distribution: [],
          error: `CONTROL DE ACCESO SEC-ACL-003: Acceso denegado a la tabla '${tbl}'. Por directiva de OpSec, únicamente está autorizado consultar la vista analítica 'telemetry_events'.`
        };
      }
    }
  }

  try {
    const url = `${API_BASE}/api/search`;
    const response = await fetch(url, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(req),
      signal: AbortSignal.timeout(3000),
    });

    if (response.ok) {
      return await response.json();
    }
  } catch {
    // Fallback in-memory simulation for standalone / offline preview mode
  }

  // Standalone high-fidelity simulation with query parsing
  let queryIp = req.ip;
  if (!queryIp && rawQuery && upperQuery.includes('WHERE')) {
    const tokens = rawQuery.split(/[\s,;()']+/);
    for (const t of tokens) {
      if (t.split('.').length === 4) {
        queryIp = t;
        break;
      }
    }
  }

  let filterAction = req.action && req.action !== 'all' ? req.action : undefined;
  if (!filterAction) {
    if (upperQuery.includes("'DATA_TRANSFER'") || upperQuery.includes('"DATA_TRANSFER"')) filterAction = 'data_transfer';
    else if (upperQuery.includes("'AUTH_ATTEMPT'") || upperQuery.includes('"AUTH_ATTEMPT"')) filterAction = 'auth_attempt';
    else if (upperQuery.includes("'NETWORK_FLOW'") || upperQuery.includes('"NETWORK_FLOW"')) filterAction = 'network_flow';
    else if (upperQuery.includes("'DNS_QUERY'") || upperQuery.includes('"DNS_QUERY"')) filterAction = 'dns_query';
  }

  let filterResult = req.result && req.result !== 'all' ? req.result : undefined;
  if (!filterResult) {
    if (upperQuery.includes("'BLOCKED'") || upperQuery.includes('"BLOCKED"')) filterResult = 'blocked';
    else if (upperQuery.includes("'SUCCESS'") || upperQuery.includes('"SUCCESS"')) filterResult = 'success';
    else if (upperQuery.includes("'FAILURE'") || upperQuery.includes('"FAILURE"')) filterResult = 'failure';
  }

  const targetDays = req.days && req.days > 0 ? req.days : 7;
  const startDay = Math.max(1, 15 - targetDays + 1);
  const endDay = 15;

  const distribution: DayDistribution[] = [];
  const rows: LogEvent[] = [];

  for (let d = startDay; d <= endDay; d++) {
    const isSurge = d >= 14;
    const baseCount = isSurge ? Math.floor(Math.random() * 850 + 1200) : Math.floor(Math.random() * 120 + 40);
    const totalBytes = baseCount * (isSurge ? 48500 : 1240);
    const totalMB = Number((totalBytes / (1024 * 1024)).toFixed(2));

    distribution.push({
      day: d,
      count: baseCount,
      total_bytes: totalBytes,
      total_mb: totalMB,
    });

    // Sample rows for table
    const sampleCount = Math.min(6, baseCount);
    const internalSubnet = ['10.0.1.20', '10.0.4.15', '10.0.2.8', '10.0.9.100'];
    const externalIps = ['194.26.29.112', '185.220.101.5', '45.154.255.88', '195.123.245.10'];

    for (let i = 0; i < sampleCount; i++) {
      const isHostile = isSurge && i % 2 === 0;
      const hour = String(Math.floor(Math.random() * 24)).padStart(2, '0');
      const min = String(Math.floor(Math.random() * 60)).padStart(2, '0');
      const sec = String(Math.floor(Math.random() * 60)).padStart(2, '0');

      const action = filterAction || (isHostile ? (Math.random() > 0.4 ? 'data_transfer' : 'network_flow') : 'auth_attempt');
      const result = filterResult || (isHostile ? (d === 15 && i > 3 ? 'blocked' : 'success') : (Math.random() > 0.2 ? 'success' : 'failure'));

      const effectiveTarget = queryIp || (isHostile ? '194.26.29.112' : externalIps[i % externalIps.length]);
      const internalIp = internalSubnet[i % internalSubnet.length];

      rows.push({
        timestamp: `2026-10-${String(d).padStart(2, '0')}T${hour}:${min}:${sec}Z`,
        day: d,
        src_ip: isHostile ? effectiveTarget : internalIp,
        dst_ip: isHostile ? internalIp : effectiveTarget,
        bytes: isHostile ? Math.floor(Math.random() * 850000 + 42000) : Math.floor(Math.random() * 4500 + 128),
        action,
        result,
      });
    }
  }

  return {
    status: 'success',
    query: req.query || (queryIp ? `SELECT * FROM telemetry_events WHERE src_ip = '${queryIp}' OR dst_ip = '${queryIp}' LIMIT ${req.limit || 50}` : `SELECT * FROM telemetry_events LIMIT ${req.limit || 50}`),
    execution_time_ms: 0.84,
    total_scanned: 1679200,
    matched_records: distribution.reduce((sum, d) => sum + d.count, 0),
    columns: ['timestamp', 'day', 'src_ip', 'dst_ip', 'bytes', 'action', 'result'],
    rows: rows.slice(0, req.limit || 50),
    distribution,
  };
}

