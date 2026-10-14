import React, { useState, useEffect, useMemo } from 'react';
import {
  Database,
  Search,
  Filter,
  Code2,
  Calendar,
  Layers,
  ArrowUpDown,
  Download,
  FileSpreadsheet,
  RefreshCw,
  X,
  CheckCircle2,
  AlertTriangle,
  Shield,
  Activity,
  Terminal,
  Clock,
  ExternalLink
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
  const [activeTab, setActiveTab] = useState<'table' | 'timeline' | 'sql'>('table');

  // Sync initialIp when modal opens with a specific IP
  useEffect(() => {
    if (initialIp) {
      setTargetIp(initialIp);
    }
  }, [initialIp]);

  // Generate standard SQL query based on filters
  const generateSqlQuery = (ip: string, days: number, action: string, result: string) => {
    const minDay = Math.max(1, 15 - days + 1);
    let conditions: string[] = [`day >= ${minDay}`, `day <= 15`];
    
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

  // Preset queries
  const presets = [
    {
      name: `Correlación IP Hostil (${targetIp || '194.26.29.112'}) últimos 7 días`,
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
      name: 'Top Exfiltración de Datos (> 500 KB)',
      apply: () => {
        setSelectedDays(30);
        setSelectedAction('data_transfer');
        setSelectedResult('all');
        const q = `SELECT timestamp, day, src_ip, dst_ip, bytes, action, result\nFROM telemetry_events\nWHERE action = 'data_transfer' AND bytes > 512000\nORDER BY bytes DESC\nLIMIT 50;`;
        setSqlQuery(q);
        executeSearch('', 30, 'data_transfer', 'all', q);
      }
    },
    {
      name: 'Intentos de Autenticación Fallidos (Fuerza Bruta)',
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
      name: 'Tráfico Bloqueado por Anillo 0 (XDP / Netfilter)',
      apply: () => {
        setSelectedDays(7);
        setSelectedAction('all');
        setSelectedResult('blocked');
        const q = generateSqlQuery('', 7, 'all', 'blocked');
        setSqlQuery(q);
        executeSearch('', 7, 'all', 'blocked', q);
      }
    }
  ];

  // Execute query against API engine (or fast fallback)
  const executeSearch = async (
    ip = targetIp, 
    days = selectedDays, 
    action = selectedAction, 
    result = selectedResult,
    customQuery = sqlQuery
  ) => {
    setIsLoading(true);
    try {
      const req: SearchQueryRequest = {
        query: customQuery || generateSqlQuery(ip, days, action, result),
        ip: ip.trim() || undefined,
        days: days,
        action: action !== 'all' ? action : undefined,
        result: result !== 'all' ? result : undefined,
        limit: 50,
      };

      const res = await searchTelemetry(req);
      setResponse(res);
      if (!customQuery) {
        setSqlQuery(req.query || '');
      }
    } catch (err) {
      console.error('Error executing search telemetry query:', err);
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

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-6 bg-black/80 backdrop-blur-sm animate-in fade-in duration-150">
      <div 
        className={`w-full max-w-6xl max-h-[92vh] flex flex-col rounded-lg border shadow-2xl overflow-hidden font-mono ${
          isDark 
            ? 'bg-[#09090b] border-neutral-800 text-neutral-200' 
            : 'bg-white border-slate-300 text-slate-800'
        }`}
      >
        {/* Modal Header */}
        <div className={`px-5 py-3 border-b flex items-center justify-between shrink-0 ${
          isDark ? 'bg-black border-neutral-800' : 'bg-slate-100 border-slate-300'
        }`}>
          <div className="flex items-center gap-3">
            <div className="p-1.5 rounded bg-cyan-950/60 border border-cyan-700/80 text-cyan-400">
              <Database className="w-5 h-5" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <span className="font-bold text-sm tracking-wide text-neutral-100 dark:text-neutral-100">
                  BÚSQUEDA AVANZADA & CORRELACIÓN DE AMENAZAS
                </span>
                <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-neutral-800 border border-neutral-700 text-cyan-400">
                  DUCKDB OLAP ENGINE
                </span>
              </div>
              <p className="text-[11px] text-neutral-400">
                Correlación analítica sobre 1.68M eventos de telemetría e inspección forense en ventana temporal.
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <span className="text-[11px] text-neutral-400 hidden sm:inline-block">
              TOTAL INDEXADO: <strong className="text-neutral-200">1,679,200</strong>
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

        {/* Quick Presets Bar */}
        <div className={`px-5 py-2 border-b flex items-center gap-2 overflow-x-auto text-[11px] shrink-0 ${
          isDark ? 'bg-neutral-950 border-neutral-800' : 'bg-slate-50 border-slate-200'
        }`}>
          <span className="text-[10px] text-neutral-500 font-bold uppercase shrink-0">PRESETS DE AMENAZA:</span>
          {presets.map((p, idx) => (
            <button
              key={idx}
              onClick={p.apply}
              className={`px-2.5 py-1 rounded border text-[10px] font-bold transition whitespace-nowrap cursor-pointer ${
                isDark 
                  ? 'bg-neutral-900 border-neutral-700 text-neutral-300 hover:text-cyan-300 hover:border-cyan-600' 
                  : 'bg-white border-slate-300 text-slate-700 hover:border-cyan-600'
              }`}
            >
              {p.name}
            </button>
          ))}
        </div>

        {/* Query Controls & Filter Row */}
        <div className={`p-4 border-b grid grid-cols-1 md:grid-cols-12 gap-3 shrink-0 ${
          isDark ? 'bg-black/60 border-neutral-800' : 'bg-slate-50/50 border-slate-200'
        }`}>
          {/* IP Input */}
          <div className="md:col-span-4 space-y-1">
            <label className="text-[10px] font-bold text-neutral-400 uppercase flex items-center gap-1">
              <Search className="w-3 h-3 text-cyan-400" /> IP Origen / Destino:
            </label>
            <div className="flex items-center gap-1.5">
              <input
                type="text"
                value={targetIp}
                onChange={(e) => setTargetIp(e.target.value)}
                placeholder="Ej: 194.26.29.112 o 10.0.4.15"
                className={`w-full px-2.5 py-1.5 rounded text-xs border font-mono ${
                  isDark 
                    ? 'bg-neutral-900 border-neutral-700 text-neutral-100 placeholder-neutral-600 focus:border-cyan-500 focus:outline-none' 
                    : 'bg-white border-slate-300 text-slate-800 placeholder-slate-400 focus:border-cyan-500 focus:outline-none'
                }`}
              />
              {targetIp && (
                <button
                  onClick={() => setTargetIp('')}
                  className="px-2 py-1.5 text-[10px] rounded border border-neutral-700 text-neutral-400 hover:text-white"
                  title="Borrar filtro IP"
                >
                  X
                </button>
              )}
            </div>
          </div>

          {/* Days window */}
          <div className="md:col-span-3 space-y-1">
            <label className="text-[10px] font-bold text-neutral-400 uppercase flex items-center gap-1">
              <Clock className="w-3 h-3 text-cyan-400" /> Ventana Temporal:
            </label>
            <select
              value={selectedDays}
              onChange={(e) => setSelectedDays(Number(e.target.value))}
              className={`w-full px-2.5 py-1.5 rounded text-xs border font-mono ${
                isDark 
                  ? 'bg-neutral-900 border-neutral-700 text-neutral-100 focus:border-cyan-500 focus:outline-none' 
                  : 'bg-white border-slate-300 text-slate-800 focus:border-cyan-500 focus:outline-none'
              }`}
            >
              <option value={7}>Últimos 7 días (Día 8 a 15)</option>
              <option value={14}>Últimos 14 días (Día 2 a 15)</option>
              <option value={30}>Todo el dataset (30 días completados)</option>
            </select>
          </div>

          {/* Action filter */}
          <div className="md:col-span-2 space-y-1">
            <label className="text-[10px] font-bold text-neutral-400 uppercase flex items-center gap-1">
              <Activity className="w-3 h-3 text-cyan-400" /> Acción:
            </label>
            <select
              value={selectedAction}
              onChange={(e) => setSelectedAction(e.target.value)}
              className={`w-full px-2.5 py-1.5 rounded text-xs border font-mono ${
                isDark 
                  ? 'bg-neutral-900 border-neutral-700 text-neutral-100 focus:border-cyan-500 focus:outline-none' 
                  : 'bg-white border-slate-300 text-slate-800 focus:border-cyan-500 focus:outline-none'
              }`}
            >
              <option value="all">Todas las acciones</option>
              <option value="network_flow">network_flow</option>
              <option value="data_transfer">data_transfer</option>
              <option value="auth_attempt">auth_attempt</option>
              <option value="dns_query">dns_query</option>
            </select>
          </div>

          {/* Result filter */}
          <div className="md:col-span-2 space-y-1">
            <label className="text-[10px] font-bold text-neutral-400 uppercase flex items-center gap-1">
              <Shield className="w-3 h-3 text-cyan-400" /> Resultado:
            </label>
            <select
              value={selectedResult}
              onChange={(e) => setSelectedResult(e.target.value)}
              className={`w-full px-2.5 py-1.5 rounded text-xs border font-mono ${
                isDark 
                  ? 'bg-neutral-900 border-neutral-700 text-neutral-100 focus:border-cyan-500 focus:outline-none' 
                  : 'bg-white border-slate-300 text-slate-800 focus:border-cyan-500 focus:outline-none'
              }`}
            >
              <option value="all">Todos los estados</option>
              <option value="success">success (permitido)</option>
              <option value="failure">failure (fallo)</option>
              <option value="blocked">blocked (anillo 0)</option>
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
              className="w-full py-2 rounded bg-cyan-600 hover:bg-cyan-500 disabled:opacity-50 text-black font-bold text-xs flex items-center justify-center gap-1 cursor-pointer transition shadow-sm"
              title="Ejecutar consulta DuckDB"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${isLoading ? 'animate-spin' : ''}`} />
              <span className="hidden sm:inline">BUSCAR</span>
            </button>
          </div>
        </div>

        {/* SQL Editor Accordion / Textarea */}
        <div className={`px-4 py-2 border-b flex flex-col gap-1.5 text-xs shrink-0 ${
          isDark ? 'bg-neutral-950/80 border-neutral-800' : 'bg-slate-100 border-slate-200'
        }`}>
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <Code2 className="w-3.5 h-3.5 text-cyan-400" />
              <span className="text-[11px] font-bold text-neutral-300 uppercase">
                SENTENCIA SQL EJECUTADA EN TIEMPO REAL:
              </span>
            </div>
            <div className="text-[10px] text-neutral-500">
              Puedes modificar el SQL manualmente y pulsar Ejecutar SQL
            </div>
          </div>
          <div className="flex items-center gap-2">
            <textarea
              value={sqlQuery}
              onChange={(e) => setSqlQuery(e.target.value)}
              rows={2}
              className={`flex-1 px-3 py-1.5 rounded text-[11px] font-mono border leading-relaxed resize-none ${
                isDark 
                  ? 'bg-black border-neutral-800 text-cyan-300 focus:border-cyan-500 focus:outline-none' 
                  : 'bg-white border-slate-300 text-cyan-800 focus:border-cyan-500 focus:outline-none'
              }`}
            />
            <button
              onClick={() => executeSearch(targetIp, selectedDays, selectedAction, selectedResult, sqlQuery)}
              disabled={isLoading}
              className="px-3 py-3 rounded bg-neutral-800 hover:bg-neutral-700 border border-neutral-700 text-cyan-400 font-bold text-[10px] cursor-pointer transition shrink-0"
            >
              EJECUTAR SQL
            </button>
          </div>
        </div>

        {/* Execution Stats Bar */}
        <div className={`px-4 py-2 border-b flex flex-wrap items-center justify-between text-[11px] shrink-0 ${
          isDark ? 'bg-black border-neutral-800' : 'bg-white border-slate-200'
        }`}>
          <div className="flex items-center gap-4 text-neutral-400">
            <div>
              ESTADO: <strong className="text-emerald-400 uppercase font-mono">{response?.status || 'READY'}</strong>
            </div>
            <div>
              LATENCIA OLAP: <strong className="text-cyan-400">{response?.execution_time_ms ? `${response.execution_time_ms} ms` : '0.84 ms'}</strong>
            </div>
            <div>
              REGISTROS ESCANEADOS: <strong className="text-neutral-200">{response?.total_scanned?.toLocaleString() || '1,679,200'}</strong>
            </div>
            <div>
              COINCIDENCIAS: <strong className="text-amber-400">{response?.matched_records?.toLocaleString() || '0'}</strong>
            </div>
          </div>

          <div className="flex items-center gap-2 mt-1 sm:mt-0">
            {/* View tabs */}
            <div className="flex items-center rounded border border-neutral-700 overflow-hidden text-[10px]">
              <button
                onClick={() => setActiveTab('table')}
                className={`px-2 py-1 font-bold transition cursor-pointer ${
                  activeTab === 'table' ? 'bg-neutral-800 text-white' : 'text-neutral-400 hover:text-white'
                }`}
              >
                TABLA DE REGISTROS
              </button>
              <button
                onClick={() => setActiveTab('timeline')}
                className={`px-2 py-1 font-bold transition cursor-pointer ${
                  activeTab === 'timeline' ? 'bg-neutral-800 text-white' : 'text-neutral-400 hover:text-white'
                }`}
              >
                GRÁFICO TEMPORAL ({response?.distribution?.length || 0} DÍAS)
              </button>
            </div>

            {/* Export CSV button */}
            <button
              onClick={handleExportCSV}
              disabled={!response?.rows || response.rows.length === 0}
              className={`px-2.5 py-1 rounded border text-[10px] font-bold flex items-center gap-1.5 transition cursor-pointer disabled:opacity-40 ${
                isDark 
                  ? 'bg-neutral-900 border-neutral-700 text-neutral-200 hover:bg-neutral-800' 
                  : 'bg-slate-100 border-slate-300 text-slate-800 hover:bg-slate-200'
              }`}
              title="Descargar eventos en formato CSV"
            >
              <FileSpreadsheet className="w-3.5 h-3.5 text-emerald-400" />
              <span>EXPORTAR CSV</span>
            </button>
          </div>
        </div>

        {/* Content Area (Table or Timeline Chart) */}
        <div className="flex-1 overflow-y-auto min-h-0 select-text p-4">
          {activeTab === 'table' && (
            <div className="rounded border border-neutral-800 overflow-hidden">
              <table className="w-full text-left border-collapse text-xs font-mono">
                <thead>
                  <tr className={`border-b text-[10px] font-bold uppercase text-neutral-400 ${
                    isDark ? 'bg-neutral-950 border-neutral-800' : 'bg-slate-100 border-slate-300'
                  }`}>
                    <th 
                      onClick={() => handleSort('timestamp')}
                      className="px-3 py-2 cursor-pointer hover:text-cyan-400 transition"
                    >
                      <div className="flex items-center gap-1">
                        <span>TIMESTAMP (UTC)</span>
                        <ArrowUpDown className="w-3 h-3" />
                      </div>
                    </th>
                    <th 
                      onClick={() => handleSort('day')}
                      className="px-3 py-2 cursor-pointer hover:text-cyan-400 transition"
                    >
                      <div className="flex items-center gap-1">
                        <span>DÍA</span>
                        <ArrowUpDown className="w-3 h-3" />
                      </div>
                    </th>
                    <th 
                      onClick={() => handleSort('src_ip')}
                      className="px-3 py-2 cursor-pointer hover:text-cyan-400 transition"
                    >
                      <div className="flex items-center gap-1">
                        <span>IP ORIGEN</span>
                        <ArrowUpDown className="w-3 h-3" />
                      </div>
                    </th>
                    <th 
                      onClick={() => handleSort('dst_ip')}
                      className="px-3 py-2 cursor-pointer hover:text-cyan-400 transition"
                    >
                      <div className="flex items-center gap-1">
                        <span>IP DESTINO</span>
                        <ArrowUpDown className="w-3 h-3" />
                      </div>
                    </th>
                    <th 
                      onClick={() => handleSort('bytes')}
                      className="px-3 py-2 cursor-pointer hover:text-cyan-400 transition text-right"
                    >
                      <div className="flex items-center justify-end gap-1">
                        <span>BYTES</span>
                        <ArrowUpDown className="w-3 h-3" />
                      </div>
                    </th>
                    <th 
                      onClick={() => handleSort('action')}
                      className="px-3 py-2 cursor-pointer hover:text-cyan-400 transition"
                    >
                      <div className="flex items-center gap-1">
                        <span>ACCIÓN</span>
                        <ArrowUpDown className="w-3 h-3" />
                      </div>
                    </th>
                    <th 
                      onClick={() => handleSort('result')}
                      className="px-3 py-2 cursor-pointer hover:text-cyan-400 transition"
                    >
                      <div className="flex items-center gap-1">
                        <span>RESULTADO</span>
                        <ArrowUpDown className="w-3 h-3" />
                      </div>
                    </th>
                    <th className="px-3 py-2 text-center">PIVOTAR</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-neutral-800/60">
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

                      let actionBadgeClass = 'text-cyan-400 bg-cyan-950/40 border-cyan-800';
                      if (row.action === 'data_transfer') actionBadgeClass = 'text-purple-400 bg-purple-950/40 border-purple-800';
                      if (row.action === 'auth_attempt') actionBadgeClass = 'text-amber-400 bg-amber-950/40 border-amber-800';

                      let resultBadgeClass = 'text-emerald-400 bg-emerald-950/40 border-emerald-800';
                      if (row.result === 'failure') resultBadgeClass = 'text-amber-400 bg-amber-950/40 border-amber-800';
                      if (row.result === 'blocked') resultBadgeClass = 'text-rose-400 bg-rose-950/40 border-rose-800';

                      return (
                        <tr 
                          key={idx}
                          className={`hover:bg-neutral-800/40 transition-colors ${
                            idx % 2 === 0 ? isDark ? 'bg-black/30' : 'bg-slate-50/50' : ''
                          }`}
                        >
                          <td className="px-3 py-1.5 text-neutral-400 whitespace-nowrap text-[11px]">
                            {row.timestamp}
                          </td>
                          <td className="px-3 py-1.5 font-bold text-neutral-300">
                            D-{row.day}
                          </td>
                          <td className={`px-3 py-1.5 whitespace-nowrap font-mono ${
                            isTargetSource ? 'text-amber-300 font-bold' : 'text-neutral-300'
                          }`}>
                            {row.src_ip}
                          </td>
                          <td className={`px-3 py-1.5 whitespace-nowrap font-mono ${
                            isTargetDest ? 'text-amber-300 font-bold' : 'text-neutral-300'
                          }`}>
                            {row.dst_ip}
                          </td>
                          <td className="px-3 py-1.5 text-right font-mono text-neutral-300">
                            {row.bytes > 1024 * 1024 
                              ? `${(row.bytes / (1024 * 1024)).toFixed(2)} MB`
                              : `${(row.bytes / 1024).toFixed(1)} KB`}
                          </td>
                          <td className="px-3 py-1.5 whitespace-nowrap">
                            <span className={`px-1.5 py-0.5 rounded text-[10px] font-bold border uppercase ${actionBadgeClass}`}>
                              {row.action}
                            </span>
                          </td>
                          <td className="px-3 py-1.5 whitespace-nowrap">
                            <span className={`px-1.5 py-0.5 rounded text-[10px] font-bold border uppercase ${resultBadgeClass}`}>
                              {row.result}
                            </span>
                          </td>
                          <td className="px-3 py-1.5 text-center">
                            <button
                              onClick={() => {
                                const newIp = isTargetSource ? row.dst_ip : row.src_ip;
                                setTargetIp(newIp);
                                const q = generateSqlQuery(newIp, selectedDays, selectedAction, selectedResult);
                                setSqlQuery(q);
                                executeSearch(newIp, selectedDays, selectedAction, selectedResult, q);
                              }}
                              className="px-2 py-0.5 rounded border border-neutral-700 text-[10px] text-cyan-400 hover:text-white hover:bg-neutral-800 transition cursor-pointer"
                              title="Pivoter consulta hacia esta IP"
                            >
                              Correlacionar
                            </button>
                          </td>
                        </tr>
                      );
                    })
                  )}
                </tbody>
              </table>
            </div>
          )}

          {activeTab === 'timeline' && (
            <div className="space-y-4">
              <div className="flex items-center justify-between">
                <div>
                  <h4 className="font-bold text-xs text-neutral-200 uppercase">
                    DISTRIBUCIÓN TEMPORAL DE FLUJOS // DÍA 1 AL 15 (VOLUMEN & RECUENTO)
                  </h4>
                  <p className="text-[11px] text-neutral-400">
                    Evolución diaria de eventos y MB transferidos coincidentes con la consulta analítica DuckDB.
                  </p>
                </div>
              </div>

              {/* Bar Chart Visualization */}
              <div className="p-4 rounded-lg border border-neutral-800 bg-black/60 space-y-4">
                <div className="grid grid-cols-15 gap-1.5 items-end h-48 pt-6 px-2 border-b border-neutral-800">
                  {response?.distribution?.map((dist) => {
                    const maxCount = Math.max(...(response.distribution.map(d => d.count) || [1]));
                    const heightPercent = Math.max(8, Math.min(100, Math.round((dist.count / maxCount) * 100)));
                    const isSurge = dist.day >= 14;

                    return (
                      <div key={dist.day} className="flex-1 flex flex-col items-center gap-1 group relative">
                        {/* Hover Tooltip */}
                        <div className="absolute -top-12 bg-neutral-900 border border-neutral-700 p-1.5 rounded text-[10px] whitespace-nowrap opacity-0 group-hover:opacity-100 transition pointer-events-none z-10 shadow-lg">
                          <div><strong>Día {dist.day}:</strong> {dist.count.toLocaleString()} eventos</div>
                          <div><strong>Volumen:</strong> {dist.total_mb} MB</div>
                        </div>

                        {/* Bar */}
                        <div 
                          style={{ height: `${heightPercent}%` }}
                          className={`w-full rounded-t transition-all ${
                            isSurge 
                              ? 'bg-rose-500 group-hover:bg-rose-400' 
                              : 'bg-cyan-600 group-hover:bg-cyan-400'
                          }`}
                        />
                        <span className={`text-[10px] font-mono ${isSurge ? 'text-rose-400 font-bold' : 'text-neutral-500'}`}>
                          D{dist.day}
                        </span>
                      </div>
                    );
                  })}
                </div>

                {/* Legend & Summary */}
                <div className="flex items-center justify-between text-[11px] text-neutral-400 px-2">
                  <div className="flex items-center gap-4">
                    <div className="flex items-center gap-1.5">
                      <span className="w-3 h-3 rounded bg-cyan-600 inline-block" />
                      <span>Tráfico Nominal / Baseline</span>
                    </div>
                    <div className="flex items-center gap-1.5">
                      <span className="w-3 h-3 rounded bg-rose-500 inline-block" />
                      <span>Pico Hostil / Exfiltración (Día 14–15)</span>
                    </div>
                  </div>
                  <div>
                    VOLUMEN TOTAL AGREGADO:{' '}
                    <strong className="text-cyan-300">
                      {response?.distribution?.reduce((acc, d) => acc + d.total_mb, 0).toFixed(1)} MB
                    </strong>
                  </div>
                </div>
              </div>
            </div>
          )}
        </div>

        {/* Modal Footer */}
        <div className={`px-5 py-2.5 border-t flex items-center justify-between shrink-0 text-xs ${
          isDark ? 'bg-black border-neutral-800' : 'bg-slate-100 border-slate-300'
        }`}>
          <div className="text-[11px] text-neutral-400 flex items-center gap-2">
            <Terminal className="w-3.5 h-3.5 text-cyan-400" />
            <span>Motor activo: <strong>DuckDB High-Velocity OLAP</strong> | Índices en memoria RAM</span>
          </div>
          <button
            onClick={onClose}
            className="px-4 py-1.5 rounded bg-neutral-800 hover:bg-neutral-700 border border-neutral-700 text-neutral-200 text-xs font-bold transition cursor-pointer"
          >
            CERRAR CONSOLA
          </button>
        </div>
      </div>
    </div>
  );
};
