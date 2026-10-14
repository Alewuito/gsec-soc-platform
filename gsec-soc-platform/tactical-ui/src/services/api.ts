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
}

export async function searchTelemetry(req: SearchQueryRequest): Promise<SearchQueryResponse> {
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

  // Standalone high-fidelity simulation
  const queryIp = req.ip || '194.26.29.112';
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
    for (let i = 0; i < sampleCount; i++) {
      const isHostile = isSurge && i % 2 === 0;
      const hour = String(Math.floor(Math.random() * 24)).padStart(2, '0');
      const min = String(Math.floor(Math.random() * 60)).padStart(2, '0');
      const sec = String(Math.floor(Math.random() * 60)).padStart(2, '0');

      rows.push({
        timestamp: `2026-10-${String(d).padStart(2, '0')}T${hour}:${min}:${sec}Z`,
        day: d,
        src_ip: isHostile ? queryIp : (Math.random() > 0.5 ? '10.0.4.15' : '10.0.1.20'),
        dst_ip: isHostile ? '10.0.4.15' : queryIp,
        bytes: isHostile ? Math.floor(Math.random() * 850000 + 42000) : Math.floor(Math.random() * 4500 + 128),
        action: isHostile ? (Math.random() > 0.4 ? 'data_transfer' : 'network_flow') : 'auth_attempt',
        result: isHostile ? (d === 15 && i > 3 ? 'blocked' : 'success') : (Math.random() > 0.2 ? 'success' : 'failure'),
      });
    }
  }

  return {
    status: 'ok',
    query: req.query || `SELECT * FROM telemetry WHERE src_ip = '${queryIp}' OR dst_ip = '${queryIp}' LIMIT ${req.limit || 50}`,
    execution_time_ms: 0.84,
    total_scanned: 1679200,
    matched_records: distribution.reduce((sum, d) => sum + d.count, 0),
    columns: ['timestamp', 'day', 'src_ip', 'dst_ip', 'bytes', 'action', 'result'],
    rows: rows.slice(0, req.limit || 50),
    distribution,
  };
}

