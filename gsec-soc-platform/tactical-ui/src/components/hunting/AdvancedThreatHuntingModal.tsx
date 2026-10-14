import React, { useState, useEffect, useMemo } from 'react';
import {
  Database,
  Search,
  Code2,
  Download,
  FileSpreadsheet,
  RefreshCw,
  X,
  ArrowUpDown,
  BarChart3,
  Terminal,
  Clock,
  Layers,
  ChevronDown,
  ChevronUp,
  ShieldAlert,
  Play,
  AlertTriangle,
  Info
} from 'lucide-react';
import { useTacticalStore } from '../../store/useTacticalStore';
import { searchTelemetry, SearchQueryRequest, SearchQueryResponse, LogEvent } from '../../services/api';

interface AdvancedThreatHuntingModalProps {
  isOpen: boolean;
  onClose: () => void;
  initialIp?: string;
}

export const AdvancedThreatHuntingModal: React.FC<AdvancedThreatHuntingModalProps> = ({
  isOpen,
  onClose,
  initialIp = '194.26.29.112'
}) => {
  const { theme } = useTacticalStore();
  const isDark = theme === 'dark';

  // Search parameters
  const [targetIp, setTargetIp] = useState(initialIp);
  const [selectedDays, setSelectedDays] = useState<number>(7);
  const [selectedAction, setSelectedAction] = useState<string>('all');
  const [selectedResult, setSelectedResult] = useState<string>('all');
  const [sqlQuery, setSqlQuery] = useState<string>('');
  const [isLoading, setIsLoading] = useState(false);
  const [response, setResponse] = useState<SearchQueryResponse | null>(null);
  const [sortField, setSortField] = useState<keyof LogEvent>('timestamp');
  const [sortAsc, setSortAsc] = useState(false);
  const [showTimelineChart, setShowTimelineChart] = useState(true);
  const [chartMetric, setChartMetric] = useState<'mb' | 'events'>('mb');
  const [hoveredDay, setHoveredDay] = useState<number | null>(null);

  // Sync initialIp when modal opens with a specific IP
  useEffect(() => {
    if (initialIp) {
      setTargetIp(initialIp);
    }
  }, [initialIp]);

  // Generate standard SQL query based on filters
  const generateSqlQuery = (ip: string, days: number, action: string, result: string) => {
    const minDay = Math.max(1, 15 - days + 1);
    const conditions: string[] = [`day >= ${minDay}`, `day <= 15`];
    
    if (ip.trim()) {
      conditions.push(`(src_ip = '${ip.trim()}' OR dst_ip = '${ip.trim()}')`);
    }
    if (action !== 'all') {
      conditions.push(`action = '${action}'`);
    }
    if (result !== 'all') {
      conditions.push(`result = '${result}'`);
    }

    return `SELECT timestamp, day, src_ip, dst_ip, bytes, action, result\nFROM telemetry_events\nWHERE ${conditions.join(' AND ')}\nORDER BY timestamp DESC\nLIMIT 50;`;
  };

  // Preset queries (Tactical SecOps workflows)
  const presets = [
    {
      name: `Correlación IP Sofía (${targetIp || '194.26.29.112'})`,
      desc: 'Flujos de la IP atacante en los últimos 7 días',
      apply: () => {
        const ip = targetIp || '194.26.29.112';
        setSelectedDays(7);
        setSelectedAction('all');
        setSelectedResult('all');
        const q = generateSqlQuery(ip, 7, 'all', 'all');
        setSqlQuery(q);
        executeSearch(ip, 7, 'all', 'all', q);
      }
    },
    {
      name: 'Telemetría Global Sin Filtro (Dataset Abierto)',
      desc: 'Todos los flujos sin restricción de IP, con protección de esquema',
      apply: () => {
        setTargetIp('');
        setSelectedDays(30);
        setSelectedAction('all');
        setSelectedResult('all');
        const q = `SELECT timestamp, day, src_ip, dst_ip, bytes, action, result\nFROM telemetry_events\nORDER BY timestamp DESC\nLIMIT 50;`;
        setSqlQuery(q);
        executeSearch('', 30, 'all', 'all', q);
      }
    },
    {
      name: 'Exfiltración Masiva (> 1 MB)',
      desc: 'Transferencias de datos críticas sospechosas',
      apply: () => {
        setSelectedDays(30);
        setSelectedAction('data_transfer');
        setSelectedResult('all');
        const q = `SELECT timestamp, day, src_ip, dst_ip, bytes, action, result\nFROM telemetry_events\nWHERE action = 'data_transfer' AND bytes > 1048576\nORDER BY bytes DESC\nLIMIT 50;`;
        setSqlQuery(q);
        executeSearch('', 30, 'data_transfer', 'all', q);
      }
    },
    {
      name: 'Bloqueos Anillo 0 (XDP / RAW)',
      desc: 'Paquetes hostiles descartados en kernel',
      apply: () => {
        setSelectedDays(7);
        setSelectedAction('all');
        setSelectedResult('blocked');
        const q = generateSqlQuery('', 7, 'all', 'blocked');
        setSqlQuery(q);
        executeSearch('', 7, 'all', 'blocked', q);
      }
    },
    {
      name: 'Fuerza Bruta SSH/RDP (Logins fallidos)',
      desc: 'Intentos de autenticación no autorizados',
      apply: () => {
        setSelectedDays(7);
        setSelectedAction('auth_attempt');
        setSelectedResult('failure');
        const q = generateSqlQuery('', 7, 'auth_attempt', 'failure');
        setSqlQuery(q);
        executeSearch('', 7, 'auth_attempt', 'failure', q);
      }
    },
    {
      name: 'Simulación Inyección SQL (Test Guardrail)',
      desc: 'Prueba de mitigación contra DDL/DML destructivo (SEC-SQL-01)',
      apply: () => {
        const maliciousSql = `SELECT * FROM telemetry_events; DROP TABLE telemetry_events; --`;
        setSqlQuery(maliciousSql);
        executeSearch('', 7, 'all', 'all', maliciousSql);
      }
    },
    {
      name: 'Test Error de Sintaxis (Recuperación)',
      desc: 'Simula consulta SQL malformada y activa el asistente de corrección',
      apply: () => {
        const brokenSql = `SELECT * FROM WHERE AND --`;
        setSqlQuery(brokenSql);
        executeSearch('', 7, 'all', 'all', brokenSql);
      }
    },
    {
      name: 'Test Tabla No Autorizada (Control ACL)',
      desc: 'Verifica la protección de privacidad sobre tablas de sistema/claves',
      apply: () => {
        const aclSql = `SELECT * FROM internal_passwords LIMIT 10;`;
        setSqlQuery(aclSql);
        executeSearch('', 7, 'all', 'all', aclSql);
      }
    }
  ];

  // Execute query against API engine (or fast fallback)
  const executeSearch = async (
    ip = targetIp, 
    days = selectedDays, 
    action = selectedAction, 
    result = selectedResult,
    customQuery?: string
  ) => {
    setIsLoading(true);
    const activeQuery = customQuery !== undefined ? customQuery : (sqlQuery || generateSqlQuery(ip, days, action, result));
    try {
      const req: SearchQueryRequest = {
        query: activeQuery,
        ip: ip.trim() || undefined,
        days: days,
        action: action !== 'all' ? action : undefined,
        result: result !== 'all' ? result : undefined,
        limit: 50,
      };

      const res = await searchTelemetry(req);
      setResponse(res);
      if (customQuery === undefined) {
        setSqlQuery(req.query || '');
      }
    } catch (err: any) {
      console.error('Error executing search telemetry query:', err);
      setResponse({
        status: 'error',
        query: activeQuery,
        columns: ['timestamp', 'day', 'src_ip', 'dst_ip', 'bytes', 'action', 'result'],
        matched_records: 0,
        total_scanned: 0,
        execution_time_ms: 0,
        error: err?.message || 'Error en ejecución de consulta SQL',
        rows: [],
        distribution: []
      });
    } finally {
      setIsLoading(false);
    }
  };

  // Run on mount or when modal opens
  useEffect(() => {
    if (isOpen) {
      const initialSql = generateSqlQuery(targetIp, selectedDays, selectedAction, selectedResult);
      setSqlQuery(initialSql);
      executeSearch(targetIp, selectedDays, selectedAction, selectedResult, initialSql);
    }
  }, [isOpen]);

  // Sort rows
  const sortedRows = useMemo(() => {
    if (!response?.rows) return [];
    return [...response.rows].sort((a, b) => {
      const valA = a[sortField];
      const valB = b[sortField];
      if (typeof valA === 'number' && typeof valB === 'number') {
        return sortAsc ? valA - valB : valB - valA;
      }
      return sortAsc 
        ? String(valA).localeCompare(String(valB)) 
        : String(valB).localeCompare(String(valA));
    });
  }, [response, sortField, sortAsc]);

  const handleSort = (field: keyof LogEvent) => {
    if (sortField === field) {
      setSortAsc(!sortAsc);
    } else {
      setSortField(field);
      setSortAsc(false);
    }
  };

  // Export results to CSV
  const handleExportCSV = () => {
    if (!response?.rows || response.rows.length === 0) return;
    const headers = 'timestamp,day,src_ip,dst_ip,bytes,action,result\n';
    const csvContent = response.rows.map(r => 
      `"${r.timestamp}",${r.day},"${r.src_ip}","${r.dst_ip}",${r.bytes},"${r.action}","${r.result}"`
    ).join('\n');
    const blob = new Blob([headers + csvContent], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.setAttribute('download', `threat_hunting_${targetIp || 'all'}_day15.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  };

  if (!isOpen) return null;

  // Max value calculation for clean SVG chart scaling
  const maxVolumeMB = Math.max(1, ...(response?.distribution?.map(d => d.total_mb) || [100]));
  const maxEventCount = Math.max(1, ...(response?.distribution?.map(d => d.count) || [100]));

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-5 bg-black/85 backdrop-blur-sm animate-in fade-in duration-150">
      <div 
        className={`w-full max-w-6xl max-h-[94vh] flex flex-col rounded-lg border shadow-2xl overflow-hidden font-mono ${
          isDark 
            ? 'bg-[#09090b] border-neutral-800 text-neutral-200' 
            : 'bg-white border-slate-300 text-slate-800'
        }`}
      >
        {/* Sober Institutional Header (Dark Slate / Charcoal) */}
        <div className={`px-5 py-3 border-b flex items-center justify-between shrink-0 ${
          isDark ? 'bg-[#0d0d10] border-neutral-800' : 'bg-slate-100 border-slate-300'
        }`}>
          <div className="flex items-center gap-3">
            <div className="p-1.5 rounded bg-zinc-900 border border-zinc-700 text-zinc-300">
              <Database className="w-4 h-4" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <span className="font-bold text-xs tracking-wider text-neutral-100 uppercase">
                  Búsqueda Avanzada & Correlación de Amenazas
                </span>
                <span className="px-2 py-0.5 rounded text-[10px] font-mono bg-zinc-800/80 border border-zinc-700 text-zinc-300">
                  DUCKDB OLAP (ANILLO 0)
                </span>
              </div>
              <p className="text-[11px] text-neutral-400">
                Correlación columnar sobre 1,679,200 eventos en memoria RAM. Coincidencias en tiempo real.
              </p>
            </div>
          </div>

          <div className="flex items-center gap-3">
            <span className="text-[11px] text-neutral-400 hidden sm:inline-block">
              TOTAL INDEXADO: <strong className="text-neutral-200 font-mono">1,679,200</strong>
            </span>
            <button
              onClick={onClose}
              className={`p-1.5 rounded border transition cursor-pointer ${
                isDark 
                  ? 'border-neutral-800 hover:bg-neutral-800 text-neutral-400 hover:text-white' 
                  : 'border-slate-300 hover:bg-slate-200 text-slate-600'
              }`}
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Minimalist Presets Row (Subtle Monochrome) */}
        <div className={`px-5 py-2 border-b flex items-center gap-2 overflow-x-auto text-[11px] shrink-0 ${
          isDark ? 'bg-black border-neutral-800' : 'bg-slate-50 border-slate-200'
        }`}>
          <span className="text-[10px] text-neutral-500 uppercase font-semibold shrink-0">
            PRESETS RÁPIDOS:
          </span>
          {presets.map((p, idx) => (
            <button
              key={idx}
              onClick={p.apply}
              className={`px-2.5 py-1 rounded border text-[10px] font-mono transition whitespace-nowrap cursor-pointer ${
                isDark 
                  ? 'bg-neutral-900/90 border-neutral-800 text-neutral-300 hover:text-white hover:border-neutral-600 hover:bg-neutral-800' 
                  : 'bg-white border-slate-300 text-slate-700 hover:text-black hover:border-slate-500'
              }`}
            >
              {p.name}
            </button>
          ))}
        </div>

        {/* Query Controls & Filter Row */}
        <div className={`p-4 border-b grid grid-cols-1 md:grid-cols-12 gap-3 shrink-0 ${
          isDark ? 'bg-[#0a0a0d] border-neutral-800' : 'bg-slate-50/50 border-slate-200'
        }`}>
          {/* IP Input */}
          <div className="md:col-span-4 space-y-1">
            <label className="text-[10px] font-semibold text-neutral-400 uppercase flex items-center gap-1">
              <Search className="w-3 h-3 text-neutral-400" /> IP Hostil o Subred:
            </label>
            <div className="flex items-center gap-1.5">
              <input
                type="text"
                value={targetIp}
                onChange={(e) => setTargetIp(e.target.value)}
                placeholder="Ej: 194.26.29.112 o 10.0.4.15"
                className={`w-full px-2.5 py-1.5 rounded text-xs border font-mono ${
                  isDark 
                    ? 'bg-neutral-900 border-neutral-700 text-neutral-100 placeholder-neutral-600 focus:border-neutral-500 focus:outline-none' 
                    : 'bg-white border-slate-300 text-slate-800 placeholder-slate-400 focus:border-slate-500 focus:outline-none'
                }`}
              />
              {targetIp && (
                <button
                  onClick={() => setTargetIp('')}
                  className="px-2 py-1.5 text-[10px] rounded border border-neutral-700 text-neutral-400 hover:text-white cursor-pointer"
                  title="Borrar filtro IP"
                >
                  X
                </button>
              )}
            </div>
          </div>

          {/* Days window */}
          <div className="md:col-span-3 space-y-1">
            <label className="text-[10px] font-semibold text-neutral-400 uppercase flex items-center gap-1">
              <Clock className="w-3 h-3 text-neutral-400" /> Ventana Temporal:
            </label>
            <select
              value={selectedDays}
              onChange={(e) => setSelectedDays(Number(e.target.value))}
              className={`w-full px-2.5 py-1.5 rounded text-xs border font-mono ${
                isDark 
                  ? 'bg-neutral-900 border-neutral-700 text-neutral-100 focus:border-neutral-500 focus:outline-none' 
                  : 'bg-white border-slate-300 text-slate-800 focus:border-slate-500 focus:outline-none'
              }`}
            >
              <option value={7}>Últimos 7 días (Día 8 a 15)</option>
              <option value={14}>Últimos 14 días (Día 2 a 15)</option>
              <option value={30}>Todo el dataset (30 días)</option>
            </select>
          </div>

          {/* Action filter */}
          <div className="md:col-span-2 space-y-1">
            <label className="text-[10px] font-semibold text-neutral-400 uppercase">Acción de Red:</label>
            <select
              value={selectedAction}
              onChange={(e) => setSelectedAction(e.target.value)}
              className={`w-full px-2.5 py-1.5 rounded text-xs border font-mono ${
                isDark 
                  ? 'bg-neutral-900 border-neutral-700 text-neutral-100 focus:border-neutral-500 focus:outline-none' 
                  : 'bg-white border-slate-300 text-slate-800 focus:border-slate-500 focus:outline-none'
              }`}
            >
              <option value="all">Todas las acciones</option>
              <option value="data_transfer">data_transfer</option>
              <option value="network_flow">network_flow</option>
              <option value="auth_attempt">auth_attempt</option>
              <option value="dns_query">dns_query</option>
            </select>
          </div>

          {/* Result filter */}
          <div className="md:col-span-2 space-y-1">
            <label className="text-[10px] font-semibold text-neutral-400 uppercase">Veredicto:</label>
            <select
              value={selectedResult}
              onChange={(e) => setSelectedResult(e.target.value)}
              className={`w-full px-2.5 py-1.5 rounded text-xs border font-mono ${
                isDark 
                  ? 'bg-neutral-900 border-neutral-700 text-neutral-100 focus:border-neutral-500 focus:outline-none' 
                  : 'bg-white border-slate-300 text-slate-800 focus:border-slate-500 focus:outline-none'
              }`}
            >
              <option value="all">Todos los resultados</option>
              <option value="blocked">blocked (descarte)</option>
              <option value="success">success (permitido)</option>
              <option value="failure">failure (fallo)</option>
            </select>
          </div>

          {/* Run button */}
          <div className="md:col-span-1 flex items-end">
            <button
              onClick={() => {
                const q = generateSqlQuery(targetIp, selectedDays, selectedAction, selectedResult);
                setSqlQuery(q);
                executeSearch(targetIp, selectedDays, selectedAction, selectedResult, q);
              }}
              disabled={isLoading}
              className="w-full py-2 rounded bg-zinc-100 hover:bg-white text-zinc-950 font-bold text-xs flex items-center justify-center gap-1 cursor-pointer transition shadow-sm disabled:opacity-50"
              title="Ejecutar consulta DuckDB"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${isLoading ? 'animate-spin' : ''}`} />
              <span className="hidden sm:inline">BUSCAR</span>
            </button>
          </div>
        </div>

        {/* Expanded Tactical SQL Query Box */}
        <div className={`px-4 py-3 border-b flex flex-col gap-2 text-xs shrink-0 ${
          isDark ? 'bg-[#08080a] border-neutral-800' : 'bg-slate-100/80 border-slate-200'
        }`}>
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <Code2 className="w-4 h-4 text-cyan-400" />
              <span className="text-[11px] font-bold text-neutral-200 uppercase tracking-wide">
                Consola SQL Analítica (DuckDB OLAP / Anillo 0):
              </span>
              <span className="hidden sm:inline-flex items-center gap-1 px-2 py-0.5 rounded text-[10px] font-mono bg-emerald-950/40 border border-emerald-800/60 text-emerald-300">
                <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse" />
                GUARDRAIL SEC-SQL-01 ACTIVO
              </span>
            </div>
            <div className="flex items-center gap-2 text-[10px] text-neutral-400 font-mono">
              <span className="hidden md:inline">Atajo: <kbd className="px-1.5 py-0.5 rounded bg-zinc-800 border border-zinc-700 text-zinc-200">Ctrl + Enter</kbd></span>
            </div>
          </div>

          <div className="flex flex-col sm:flex-row items-stretch sm:items-start gap-2.5">
            <div className="flex-1 relative">
              <textarea
                value={sqlQuery}
                onChange={(e) => setSqlQuery(e.target.value)}
                onKeyDown={(e) => {
                  if ((e.ctrlKey || e.metaKey) && e.key === 'Enter') {
                    e.preventDefault();
                    executeSearch(targetIp, selectedDays, selectedAction, selectedResult, sqlQuery);
                  }
                }}
                rows={5}
                placeholder="Escribe tu consulta SQL aquí... Ej: SELECT * FROM telemetry_events WHERE src_ip = '194.26.29.112' LIMIT 50;"
                className={`w-full px-3 py-2 rounded text-xs font-mono border leading-relaxed min-h-[110px] resize-y shadow-inner ${
                  isDark 
                    ? 'bg-[#0c0d12] border-neutral-700/80 text-cyan-100 placeholder-neutral-600 focus:border-cyan-500 focus:ring-1 focus:ring-cyan-500/30 focus:outline-none' 
                    : 'bg-white border-slate-300 text-slate-800 placeholder-slate-400 focus:border-blue-500 focus:outline-none'
                }`}
              />
            </div>

            <div className="flex sm:flex-col gap-2 shrink-0 sm:w-36">
              <button
                onClick={() => executeSearch(targetIp, selectedDays, selectedAction, selectedResult, sqlQuery)}
                disabled={isLoading}
                className="flex-1 sm:flex-none py-2.5 px-3 rounded bg-cyan-600 hover:bg-cyan-500 text-zinc-950 font-bold text-xs flex items-center justify-center gap-1.5 cursor-pointer transition shadow-md disabled:opacity-50"
                title="Ejecutar consulta en DuckDB (Ctrl+Enter)"
              >
                <Play className="w-3.5 h-3.5 fill-current" />
                <span>EJECUTAR SQL</span>
              </button>

              <button
                onClick={() => {
                  const defaultSql = generateSqlQuery(targetIp, selectedDays, selectedAction, selectedResult);
                  setSqlQuery(defaultSql);
                  executeSearch(targetIp, selectedDays, selectedAction, selectedResult, defaultSql);
                }}
                disabled={isLoading}
                className="flex-1 sm:flex-none py-2 px-3 rounded bg-zinc-800 hover:bg-zinc-700 border border-zinc-700 text-zinc-300 font-medium text-[11px] flex items-center justify-center gap-1.5 cursor-pointer transition"
                title="Restaurar consulta SQL estándar"
              >
                <RefreshCw className="w-3 h-3 text-neutral-400" />
                <span>RESTAURAR</span>
              </button>
            </div>
          </div>
        </div>

        {/* Execution Stats & Controls Bar */}
        <div className={`px-4 py-2 border-b flex flex-wrap items-center justify-between text-[11px] shrink-0 ${
          isDark ? 'bg-[#0d0d10] border-neutral-800' : 'bg-white border-slate-200'
        }`}>
          <div className="flex items-center gap-4 text-neutral-400 font-mono text-[11px]">
            <div>
              ESTADO: <strong className="text-zinc-200 uppercase">{response?.status || 'READY'}</strong>
            </div>
            <div>
              LATENCIA OLAP: <strong className="text-zinc-200">{response?.execution_time_ms ? `${response.execution_time_ms} ms` : '0.84 ms'}</strong>
            </div>
            <div>
              REGISTROS ESCANEADOS: <strong className="text-zinc-200">{response?.total_scanned?.toLocaleString() || '1,679,200'}</strong>
            </div>
            <div>
              COINCIDENCIAS: <strong className="text-zinc-100 font-bold">{response?.matched_records?.toLocaleString() || '0'}</strong>
            </div>
          </div>

          <div className="flex items-center gap-2 mt-1 sm:mt-0">
            {/* Toggle Timeline Chart */}
            <button
              onClick={() => setShowTimelineChart(!showTimelineChart)}
              className={`px-2 py-1 rounded border text-[10px] font-mono flex items-center gap-1 transition cursor-pointer ${
                showTimelineChart 
                  ? 'bg-zinc-800 border-zinc-700 text-zinc-200' 
                  : 'bg-transparent border-zinc-800 text-zinc-500 hover:text-zinc-300'
              }`}
            >
              <BarChart3 className="w-3 h-3 text-zinc-400" />
              <span>{showTimelineChart ? 'OCULTAR GRÁFICA' : 'VER GRÁFICA'}</span>
              {showTimelineChart ? <ChevronUp className="w-3 h-3" /> : <ChevronDown className="w-3 h-3" />}
            </button>

            {/* Export CSV button */}
            <button
              onClick={handleExportCSV}
              disabled={!response?.rows || response.rows.length === 0}
              className={`px-2.5 py-1 rounded border text-[10px] font-mono flex items-center gap-1.5 transition cursor-pointer disabled:opacity-40 ${
                isDark 
                  ? 'bg-zinc-900 border-zinc-800 text-zinc-300 hover:bg-zinc-800 hover:text-white' 
                  : 'bg-slate-100 border-slate-300 text-slate-800 hover:bg-slate-200'
              }`}
              title="Descargar eventos en formato CSV"
            >
              <FileSpreadsheet className="w-3.5 h-3.5 text-zinc-400" />
              <span>EXPORTAR CSV</span>
            </button>
          </div>
        </div>

        {/* Content Area: Precision SVG Timeline Chart + Sober Monochromatic Table */}
        <div className="flex-1 overflow-y-auto min-h-0 select-text p-4 space-y-4">

          {/* Security Guardrail Violation Banner (SEC-SQL-01) */}
          {response?.status === 'blocked_by_guardrail' && (
            <div className="p-3.5 rounded-lg border border-rose-800/80 bg-rose-950/40 text-rose-200 text-xs font-mono flex items-start gap-3 shadow-lg animate-in fade-in">
              <ShieldAlert className="w-5 h-5 text-rose-400 shrink-0 mt-0.5 animate-pulse" />
              <div className="space-y-1 flex-1">
                <div className="font-bold flex items-center justify-between text-rose-300">
                  <div className="flex items-center gap-2">
                    <span className="text-xs uppercase tracking-wide">VIOLACIÓN DE POLÍTICA DETECTADA // SEC-SQL-01 BLOQUEO WAF</span>
                    <span className="px-1.5 py-0.5 rounded bg-rose-900/80 border border-rose-700 text-[10px] font-bold text-white">
                      INYECCIÓN BLOQUEADA
                    </span>
                  </div>
                  <span className="text-[10px] text-rose-400 font-mono">OWASP-A03-SQLI</span>
                </div>
                <p className="text-[11px] text-rose-200 leading-relaxed font-sans">
                  {response.error || 'La consulta contiene sentencias DDL/DML prohibidas o patrones de inyección SQL. DuckDB solo admite consultas analíticas SELECT de solo lectura.'}
                </p>
                <div className="text-[10px] text-rose-400/90 font-mono flex flex-wrap items-center justify-between pt-1 border-t border-rose-900/50">
                  <div className="flex items-center gap-3">
                    <span>Mitigación: <strong>DuckDB Read-Only OLAP Sandbox</strong></span>
                    <span>•</span>
                    <span>Protección: <strong>eBPF Kernel WAF Filter</strong></span>
                  </div>
                  <button
                    onClick={() => {
                      const def = generateSqlQuery(targetIp || '194.26.29.112', selectedDays, selectedAction, selectedResult);
                      setSqlQuery(def);
                      executeSearch(targetIp || '194.26.29.112', selectedDays, selectedAction, selectedResult, def);
                    }}
                    className="px-2.5 py-1 rounded bg-rose-900/80 hover:bg-rose-800 border border-rose-600 text-white font-mono text-[10px] font-bold cursor-pointer transition shadow"
                  >
                    Restaurar Consulta Segura
                  </button>
                </div>
              </div>
            </div>
          )}

          {/* Syntax Error & Empty Query Banner (ERR-SQL) */}
          {response?.status === 'syntax_error' && (
            <div className="p-3.5 rounded-lg border border-amber-800/80 bg-amber-950/40 text-amber-200 text-xs font-mono flex items-start gap-3 shadow-lg animate-in fade-in">
              <AlertTriangle className="w-5 h-5 text-amber-400 shrink-0 mt-0.5" />
              <div className="space-y-1 flex-1">
                <div className="font-bold flex items-center justify-between text-amber-300">
                  <div className="flex items-center gap-2">
                    <span className="text-xs uppercase tracking-wide">ERROR DE SINTAXIS SQL // CORRECCIÓN REQUERIDA</span>
                    <span className="px-1.5 py-0.5 rounded bg-amber-900/80 border border-amber-700 text-[10px] font-bold text-white">
                      PARSER ERROR
                    </span>
                  </div>
                  <span className="text-[10px] text-amber-400 font-mono">DUCKDB-DIALECT</span>
                </div>
                <p className="text-[11px] text-amber-200 leading-relaxed font-sans">
                  {response.error || 'La consulta contiene errores de sintaxis (consulta vacía, comillas sin cerrar o cláusula FROM ausente).'}
                </p>
                <div className="text-[10px] text-amber-400/90 font-mono flex flex-wrap items-center justify-between pt-1 border-t border-amber-900/50">
                  <span>Diagnóstico: <strong>Escriba una sentencia válida SELECT ... FROM telemetry_events o haga clic en corregir</strong></span>
                  <button
                    onClick={() => {
                      const def = generateSqlQuery(targetIp || '194.26.29.112', selectedDays, selectedAction, selectedResult);
                      setSqlQuery(def);
                      executeSearch(targetIp || '194.26.29.112', selectedDays, selectedAction, selectedResult, def);
                    }}
                    className="px-2.5 py-1 rounded bg-amber-900/80 hover:bg-amber-800 border border-amber-600 text-white font-mono text-[10px] font-bold cursor-pointer transition shadow"
                  >
                    🛠️ Auto-Corregir Consulta
                  </button>
                </div>
              </div>
            </div>
          )}

          {/* Unauthorized Table Banner (SEC-ACL-003) */}
          {response?.status === 'unauthorized_table' && (
            <div className="p-3.5 rounded-lg border border-purple-800/80 bg-purple-950/40 text-purple-200 text-xs font-mono flex items-start gap-3 shadow-lg animate-in fade-in">
              <ShieldAlert className="w-5 h-5 text-purple-400 shrink-0 mt-0.5" />
              <div className="space-y-1 flex-1">
                <div className="font-bold flex items-center justify-between text-purple-300">
                  <div className="flex items-center gap-2">
                    <span className="text-xs uppercase tracking-wide">CONTROL DE ACCESO DE DATOS // TABLA NO AUTORIZADA</span>
                    <span className="px-1.5 py-0.5 rounded bg-purple-900/80 border border-purple-700 text-[10px] font-bold text-white">
                      SEC-ACL-003
                    </span>
                  </div>
                  <span className="text-[10px] text-purple-400 font-mono">OPSEC-LEAK-PREVENTION</span>
                </div>
                <p className="text-[11px] text-purple-200 leading-relaxed font-sans">
                  {response.error || 'Acceso restringido a tablas del sistema o privadas. Solo la vista analítica telemetry_events está expuesta.'}
                </p>
                <div className="text-[10px] text-purple-400/90 font-mono flex flex-wrap items-center justify-between pt-1 border-t border-purple-900/50">
                  <span>Aislamiento: <strong>Esquema seguro garantizado (únicamente telemetría autorizada)</strong></span>
                  <button
                    onClick={() => {
                      const def = 'SELECT timestamp, day, src_ip, dst_ip, bytes, action, result\nFROM telemetry_events\nORDER BY timestamp DESC\nLIMIT 50;';
                      setSqlQuery(def);
                      executeSearch('', 7, 'all', 'all', def);
                    }}
                    className="px-2.5 py-1 rounded bg-purple-900/80 hover:bg-purple-800 border border-purple-600 text-white font-mono text-[10px] font-bold cursor-pointer transition shadow"
                  >
                    Redirigir a telemetry_events
                  </button>
                </div>
              </div>
            </div>
          )}
          
          {/* HIGH-PRECISION TIMELINE HISTOGRAM (Tactical Gradient & Surge Anomaly) */}
          {showTimelineChart && (
            <div className={`p-4 rounded border ${isDark ? 'bg-[#090b10] border-neutral-800' : 'bg-slate-50 border-slate-300'}`}>
              <div className="flex flex-wrap items-center justify-between gap-2 mb-3 text-xs">
                <div>
                  <div className="flex items-center gap-2">
                    <span className="font-bold text-neutral-200 text-xs uppercase tracking-wide">
                      Distribución Temporal de Flujos // Ventana D-01 al D-15
                    </span>
                    {hoveredDay !== null && (
                      <span className="px-2 py-0.5 rounded text-[10px] font-mono bg-cyan-950/50 border border-cyan-800/60 text-cyan-300">
                        D-{hoveredDay}: {response?.distribution?.find(d => d.day === hoveredDay)?.total_mb.toFixed(2)} MB ({response?.distribution?.find(d => d.day === hoveredDay)?.count.toLocaleString()} evts)
                      </span>
                    )}
                  </div>
                  <span className="text-neutral-500 text-[11px] font-mono">
                    Total transferido: <strong className="text-neutral-300">{response?.distribution?.reduce((acc, d) => acc + d.total_mb, 0).toFixed(1)} MB</strong> // Haz clic en una barra para filtrar
                  </span>
                </div>
                
                {/* Metric Selector */}
                <div className="flex items-center rounded border border-neutral-800 overflow-hidden text-[10px]">
                  <button
                    onClick={() => setChartMetric('mb')}
                    className={`px-2.5 py-0.5 font-mono cursor-pointer transition ${
                      chartMetric === 'mb' ? 'bg-cyan-950/60 text-cyan-300 border-r border-cyan-800/60 font-bold' : 'text-neutral-400 hover:text-white'
                    }`}
                  >
                    VOLUMEN (MB)
                  </button>
                  <button
                    onClick={() => setChartMetric('events')}
                    className={`px-2.5 py-0.5 font-mono cursor-pointer transition ${
                      chartMetric === 'events' ? 'bg-cyan-950/60 text-cyan-300 font-bold' : 'text-neutral-400 hover:text-white'
                    }`}
                  >
                    EVENTOS (RECUENTO)
                  </button>
                </div>
              </div>

              {/* Responsive SVG Histogram Bar Chart */}
              <div className="w-full h-44 flex flex-col justify-end">
                <svg className="w-full h-full overflow-visible" viewBox="0 0 750 140" preserveAspectRatio="none">
                  <defs>
                    <linearGradient id="spikeGradient" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="0%" stopColor="#ef4444" />
                      <stop offset="100%" stopColor="#991b1b" />
                    </linearGradient>
                    <linearGradient id="reconGradient" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="0%" stopColor="#f59e0b" />
                      <stop offset="100%" stopColor="#b45309" />
                    </linearGradient>
                    <linearGradient id="nominalGradient" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="0%" stopColor="#475569" />
                      <stop offset="100%" stopColor="#1e293b" />
                    </linearGradient>
                  </defs>

                  {/* Background Grid Lines & Y-Axis Labels */}
                  <line x1="40" y1="10" x2="740" y2="10" stroke="#1e293b" strokeDasharray="3 3" />
                  <text x="5" y="14" fill="#64748b" fontSize="9" fontFamily="monospace">
                    {chartMetric === 'mb' ? `${Math.round(maxVolumeMB)}MB` : `${Math.round(maxEventCount)}`}
                  </text>

                  <line x1="40" y1="65" x2="740" y2="65" stroke="#1e293b" strokeDasharray="3 3" />
                  <text x="5" y="69" fill="#64748b" fontSize="9" fontFamily="monospace">
                    {chartMetric === 'mb' ? `${Math.round(maxVolumeMB / 2)}MB` : `${Math.round(maxEventCount / 2)}`}
                  </text>

                  <line x1="40" y1="120" x2="740" y2="120" stroke="#334155" />
                  <text x="15" y="124" fill="#64748b" fontSize="9" fontFamily="monospace">0</text>

                  {/* 15 Days Bars */}
                  {response?.distribution?.map((dist, idx) => {
                    const totalBars = response.distribution.length;
                    const availableWidth = 690;
                    const colWidth = availableWidth / totalBars;
                    const barWidth = Math.max(14, colWidth - 10);
                    const x = 50 + idx * colWidth + (colWidth - barWidth) / 2;

                    const val = chartMetric === 'mb' ? dist.total_mb : dist.count;
                    const maxVal = chartMetric === 'mb' ? maxVolumeMB : maxEventCount;
                    const rawHeight = (val / maxVal) * 105;
                    const height = Math.max(4, Math.min(105, rawHeight));
                    const y = 120 - height;
                    const isSpike = dist.day === 15;
                    const isEarlyAnomaly = dist.day === 13 || dist.day === 14;
                    const isHovered = hoveredDay === dist.day;

                    let barFill = 'url(#nominalGradient)';
                    if (isEarlyAnomaly) barFill = 'url(#reconGradient)';
                    if (isSpike) barFill = 'url(#spikeGradient)';

                    return (
                      <g 
                        key={dist.day} 
                        className="cursor-pointer group"
                        onMouseEnter={() => setHoveredDay(dist.day)}
                        onMouseLeave={() => setHoveredDay(null)}
                        onClick={() => {
                          const q = generateSqlQuery(targetIp, 15 - dist.day + 1, selectedAction, selectedResult);
                          setSqlQuery(q);
                          executeSearch(targetIp, 15 - dist.day + 1, selectedAction, selectedResult, q);
                        }}
                      >
                        {/* Bar */}
                        <rect
                          x={x}
                          y={y}
                          width={barWidth}
                          height={height}
                          rx="2"
                          fill={barFill}
                          stroke={isHovered ? '#38bdf8' : (isSpike ? '#f87171' : 'none')}
                          strokeWidth={isHovered ? 1.5 : (isSpike ? 1 : 0)}
                          className="transition-all hover:brightness-125"
                        />

                        {/* Top Indicator for Day 15 Surge */}
                        {isSpike && (
                          <text
                            x={x + barWidth / 2}
                            y={Math.max(8, y - 6)}
                            textAnchor="middle"
                            fill="#ef4444"
                            fontSize="8"
                            fontFamily="monospace"
                            fontWeight="bold"
                          >
                            ▲ PICO 4.8GB
                          </text>
                        )}

                        {/* Day label below baseline */}
                        <text
                          x={x + barWidth / 2}
                          y={133}
                          textAnchor="middle"
                          fill={isSpike ? '#f87171' : (isHovered ? '#38bdf8' : '#94a3b8')}
                          fontSize="9"
                          fontFamily="monospace"
                          fontWeight={isSpike || isHovered ? 'bold' : 'normal'}
                        >
                          D{dist.day}
                        </text>
                      </g>
                    );
                  })}
                </svg>
              </div>

              {/* Chart Legend */}
              <div className="flex items-center justify-between text-[10px] text-neutral-400 pt-2 border-t border-neutral-800 font-mono">
                <div className="flex items-center gap-4">
                  <div className="flex items-center gap-1.5">
                    <span className="w-2.5 h-2.5 rounded-sm bg-[#3f3f46] inline-block" />
                    <span>Días 1-12: Baseline Nominal</span>
                  </div>
                  <div className="flex items-center gap-1.5">
                    <span className="w-2.5 h-2.5 rounded-sm bg-[#71717a] inline-block" />
                    <span>Días 13-14: Movimiento Lateral</span>
                  </div>
                  <div className="flex items-center gap-1.5">
                    <span className="w-2.5 h-2.5 rounded-sm bg-[#ef4444] inline-block" />
                    <span>Día 15: Exfiltración Zero-Day (Pico Detectado)</span>
                  </div>
                </div>
                <div>
                  Pico Máximo: <strong className="text-zinc-200">{maxVolumeMB.toFixed(1)} MB</strong> ({maxEventCount.toLocaleString()} eventos)
                </div>
              </div>
            </div>
          )}

          {/* SOBER MONOCHROMATIC TABLE (Grises, Blancos, Negros) */}
          <div className="rounded border border-neutral-800 overflow-hidden bg-[#0a0a0c]">
            <table className="w-full text-left border-collapse text-xs font-mono">
              <thead>
                <tr className={`border-b text-[10px] font-bold uppercase text-neutral-400 ${
                  isDark ? 'bg-neutral-950 border-neutral-800' : 'bg-slate-100 border-slate-300'
                }`}>
                  <th 
                    onClick={() => handleSort('timestamp')}
                    className="px-3 py-2 cursor-pointer hover:text-white transition"
                  >
                    <div className="flex items-center gap-1">
                      <span>TIMESTAMP (UTC)</span>
                      <ArrowUpDown className="w-3 h-3 text-neutral-500" />
                    </div>
                  </th>
                  <th 
                    onClick={() => handleSort('day')}
                    className="px-3 py-2 cursor-pointer hover:text-white transition"
                  >
                    <div className="flex items-center gap-1">
                      <span>DÍA</span>
                      <ArrowUpDown className="w-3 h-3 text-neutral-500" />
                    </div>
                  </th>
                  <th 
                    onClick={() => handleSort('src_ip')}
                    className="px-3 py-2 cursor-pointer hover:text-white transition"
                  >
                    <div className="flex items-center gap-1">
                      <span>IP ORIGEN</span>
                      <ArrowUpDown className="w-3 h-3 text-neutral-500" />
                    </div>
                  </th>
                  <th 
                    onClick={() => handleSort('dst_ip')}
                    className="px-3 py-2 cursor-pointer hover:text-white transition"
                  >
                    <div className="flex items-center gap-1">
                      <span>IP DESTINO</span>
                      <ArrowUpDown className="w-3 h-3 text-neutral-500" />
                    </div>
                  </th>
                  <th 
                    onClick={() => handleSort('bytes')}
                    className="px-3 py-2 cursor-pointer hover:text-white transition text-right"
                  >
                    <div className="flex items-center justify-end gap-1">
                      <span>BYTES</span>
                      <ArrowUpDown className="w-3 h-3 text-neutral-500" />
                    </div>
                  </th>
                  <th 
                    onClick={() => handleSort('action')}
                    className="px-3 py-2 cursor-pointer hover:text-white transition"
                  >
                    <div className="flex items-center gap-1">
                      <span>ACCIÓN</span>
                      <ArrowUpDown className="w-3 h-3 text-neutral-500" />
                    </div>
                  </th>
                  <th 
                    onClick={() => handleSort('result')}
                    className="px-3 py-2 cursor-pointer hover:text-white transition"
                  >
                    <div className="flex items-center gap-1">
                      <span>ESTADO</span>
                      <ArrowUpDown className="w-3 h-3 text-neutral-500" />
                    </div>
                  </th>
                  <th className="px-3 py-2 text-center text-neutral-500">PIVOTAR</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-neutral-800/60 text-xs">
                {sortedRows.length === 0 ? (
                  <tr>
                    <td colSpan={8} className="px-4 py-8 text-center text-neutral-500">
                      No se han encontrado registros con los criterios seleccionados. Prueba a ampliar la ventana de días o cambiar los filtros.
                    </td>
                  </tr>
                ) : (
                  sortedRows.map((row, idx) => {
                    const isTargetSource = row.src_ip === targetIp;
                    const isTargetDest = row.dst_ip === targetIp;

                    return (
                      <tr 
                        key={idx}
                        className={`hover:bg-neutral-800/30 transition-colors ${
                          idx % 2 === 0 ? 'bg-black/20' : ''
                        }`}
                      >
                        {/* Timestamp */}
                        <td className="px-3 py-1.5 text-neutral-500 whitespace-nowrap text-[11px] font-mono">
                          {row.timestamp}
                        </td>

                        {/* Day */}
                        <td className="px-3 py-1.5 font-bold text-neutral-300 font-mono">
                          D-{row.day}
                        </td>

                        {/* Source IP (Highlighted if matching target) */}
                        <td className={`px-3 py-1.5 whitespace-nowrap font-mono ${
                          isTargetSource 
                            ? 'text-cyan-300 font-bold underline decoration-cyan-500/70 underline-offset-2' 
                            : 'text-neutral-300'
                        }`}>
                          {row.src_ip}
                        </td>

                        {/* Destination IP */}
                        <td className={`px-3 py-1.5 whitespace-nowrap font-mono ${
                          isTargetDest 
                            ? 'text-cyan-300 font-bold underline decoration-cyan-500/70 underline-offset-2' 
                            : 'text-neutral-300'
                        }`}>
                          {row.dst_ip}
                        </td>

                        {/* Bytes formatted */}
                        <td className="px-3 py-1.5 text-right font-mono text-neutral-300">
                          {row.bytes > 1024 * 1024 
                            ? `${(row.bytes / (1024 * 1024)).toFixed(2)} MB`
                            : `${(row.bytes / 1024).toFixed(1)} KB`}
                        </td>

                        {/* Action Badge (Balanced Tactical Accents) */}
                        <td className="px-3 py-1.5 whitespace-nowrap">
                          {row.action === 'data_transfer' && (
                            <span className="px-2 py-0.5 rounded text-[10px] font-mono bg-indigo-950/50 border border-indigo-800/70 text-indigo-300">
                              data_transfer
                            </span>
                          )}
                          {row.action === 'network_flow' && (
                            <span className="px-2 py-0.5 rounded text-[10px] font-mono bg-cyan-950/50 border border-cyan-800/70 text-cyan-300">
                              network_flow
                            </span>
                          )}
                          {row.action === 'auth_attempt' && (
                            <span className="px-2 py-0.5 rounded text-[10px] font-mono bg-amber-950/50 border border-amber-800/70 text-amber-300">
                              auth_attempt
                            </span>
                          )}
                          {row.action === 'dns_query' && (
                            <span className="px-2 py-0.5 rounded text-[10px] font-mono bg-violet-950/50 border border-violet-800/70 text-violet-300">
                              dns_query
                            </span>
                          )}
                          {!['data_transfer', 'network_flow', 'auth_attempt', 'dns_query'].includes(row.action) && (
                            <span className="px-2 py-0.5 rounded text-[10px] font-mono bg-zinc-800/80 border border-zinc-700/80 text-zinc-300">
                              {row.action}
                            </span>
                          )}
                        </td>

                        {/* Result Badge (Subtle Dot Indicator with Glow) */}
                        <td className="px-3 py-1.5 whitespace-nowrap">
                          {row.result === 'blocked' && (
                            <span className="inline-flex items-center gap-1.5 px-2 py-0.5 rounded text-[10px] font-mono bg-rose-950/40 border border-rose-800/70 text-rose-300">
                              <span className="w-1.5 h-1.5 rounded-full bg-rose-500 shrink-0 shadow-sm shadow-rose-500 animate-pulse" />
                              <span>BLOCKED</span>
                            </span>
                          )}
                          {row.result === 'success' && (
                            <span className="inline-flex items-center gap-1.5 px-2 py-0.5 rounded text-[10px] font-mono bg-emerald-950/40 border border-emerald-800/70 text-emerald-300">
                              <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 shrink-0 shadow-sm shadow-emerald-400" />
                              <span>SUCCESS</span>
                            </span>
                          )}
                          {row.result === 'failure' && (
                            <span className="inline-flex items-center gap-1.5 px-2 py-0.5 rounded text-[10px] font-mono bg-amber-950/40 border border-amber-800/70 text-amber-300">
                              <span className="w-1.5 h-1.5 rounded-full bg-amber-400 shrink-0 shadow-sm shadow-amber-400" />
                              <span>FAILURE</span>
                            </span>
                          )}
                        </td>

                        {/* Pivot button */}
                        <td className="px-3 py-1.5 text-center">
                          <button
                            onClick={() => {
                              const newIp = isTargetSource ? row.dst_ip : row.src_ip;
                              setTargetIp(newIp);
                              const q = generateSqlQuery(newIp, selectedDays, selectedAction, selectedResult);
                              setSqlQuery(q);
                              executeSearch(newIp, selectedDays, selectedAction, selectedResult, q);
                            }}
                            className="px-2.5 py-0.5 rounded border border-cyan-850/60 hover:border-cyan-400 bg-cyan-950/30 hover:bg-cyan-900/50 text-[10px] text-cyan-300 hover:text-white transition cursor-pointer font-mono"
                            title={`Pivoter consulta analítica hacia ${isTargetSource ? row.dst_ip : row.src_ip}`}
                          >
                            Pivoter
                          </button>
                        </td>
                      </tr>
                    );
                  })
                )}
              </tbody>
            </table>
          </div>
        </div>

        {/* Modal Footer */}
        <div className={`px-5 py-2.5 border-t flex items-center justify-between shrink-0 text-xs ${
          isDark ? 'bg-[#0d0d10] border-neutral-800' : 'bg-slate-100 border-slate-300'
        }`}>
          <div className="text-[11px] text-neutral-400 flex items-center gap-2 font-mono">
            <Terminal className="w-3.5 h-3.5 text-neutral-400" />
            <span>Motor activo: <strong>DuckDB High-Velocity OLAP</strong> | Índices en memoria RAM</span>
          </div>
          <button
            onClick={onClose}
            className="px-4 py-1.5 rounded bg-zinc-800 hover:bg-zinc-700 border border-zinc-700 text-zinc-200 text-xs font-semibold transition cursor-pointer"
          >
            CERRAR CONSOLA
          </button>
        </div>
      </div>
    </div>
  );
};
