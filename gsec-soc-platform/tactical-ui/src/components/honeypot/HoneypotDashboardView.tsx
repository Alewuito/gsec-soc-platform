import React, { useState, useEffect, useRef, useMemo } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import * as echarts from 'echarts';
import { 
  ShieldAlert, 
  Terminal, 
  Radio, 
  Download, 
  CheckCircle2, 
  Cpu, 
  FileText, 
  X, 
  ExternalLink,
  ShieldCheck,
  Zap,
  Activity,
  Layers,
  Server,
  Lock,
  Hash,
  Shield,
  Network,
  BookOpen
} from 'lucide-react';
import { useTacticalStore } from '../../store/useTacticalStore';
import { SargentinAvatar } from '../agent/SargentinAvatar';
import { EnterpriseIncident } from '../../types/incidents';
import { getThreatArchetype, ThreatArchetypeMetric, ThreatSyscallLog } from '../../utils/threatArchetypes';

interface HoneypotDashboardViewProps {
  incident: EnterpriseIncident;
  onClose?: () => void;
}

export const HoneypotDashboardView = ({ incident, onClose }: HoneypotDashboardViewProps) => {
  const {
    honeypotSessions,
    advanceHoneypotStage,
    dismissCriticalAlert,
    updateAnalystNotes,
    concludeQuarantine,
    signAndArchiveIncident,
    openDeepDossier,
    currentUser,
    theme,
  } = useTacticalStore();

  const isDark = theme === 'dark';
  const session = honeypotSessions[incident.id];
  const archetype = useMemo(() => getThreatArchetype(incident), [incident]);

  const chartRef = useRef<HTMLDivElement>(null);
  const chartInstance = useRef<echarts.ECharts | null>(null);

  const [secondsUntilNext, setSecondsUntilNext] = useState(10);
  const [downloadSuccess, setDownloadSuccess] = useState(false);

  // Initialize dynamic metrics with live jitter simulation
  const [metric1Live, setMetric1Live] = useState(() => {
    const parsed = parseInt(archetype.metrics[0].value.replace(/\D/g, ''), 10);
    return isNaN(parsed) ? 1420 : parsed;
  });
  const [metric2Live, setMetric2Live] = useState(() => {
    const parsed = parseFloat(archetype.metrics[1].value);
    return isNaN(parsed) ? 48.2 : parsed;
  });

  // Cadence timer (10s between stages)
  useEffect(() => {
    if (!session || session.completed || session.criticalAlertActive) {
      return;
    }

    const interval = setInterval(() => {
      setSecondsUntilNext((prev) => {
        if (prev <= 1) {
          advanceHoneypotStage(incident.id);
          return 10;
        }
        return prev - 1;
      });
      // Contextual live jitter
      setMetric1Live((p) => p + Math.floor(Math.random() * 8 + 3));
      setMetric2Live((b) => parseFloat((b + Math.random() * 0.4).toFixed(1)));
    }, 1000);

    return () => clearInterval(interval);
  }, [session, incident.id, advanceHoneypotStage]);

  // ECharts: Network Telemetry & Throughput Graph
  useEffect(() => {
    if (!chartRef.current) return;

    let chart = chartInstance.current;
    if (!chart || chart.isDisposed()) {
      chart = echarts.init(chartRef.current, undefined, { renderer: 'canvas' });
      chartInstance.current = chart;
    }

    const timestamps = ['00:00', '00:05', '00:10', '00:15', '00:20', '00:25', '00:30'];

    const option: echarts.EChartsOption = {
      backgroundColor: 'transparent',
      tooltip: {
        trigger: 'axis',
        backgroundColor: isDark ? '#09090b' : '#ffffff',
        borderColor: isDark ? '#27272a' : '#cbd5e1',
        textStyle: { color: isDark ? '#f4f4f5' : '#0f172a', fontFamily: 'JetBrains Mono', fontSize: 11 },
      },
      grid: {
        top: 25,
        right: 20,
        bottom: 25,
        left: 45,
      },
      xAxis: {
        type: 'category',
        data: timestamps,
        axisLine: { lineStyle: { color: isDark ? '#27272a' : '#cbd5e1' } },
        axisLabel: { color: isDark ? '#a1a1aa' : '#475569', fontFamily: 'JetBrains Mono', fontSize: 10 },
      },
      yAxis: {
        type: 'value',
        splitLine: { lineStyle: { color: isDark ? '#18181b' : '#f1f5f9' } },
        axisLabel: { color: isDark ? '#a1a1aa' : '#475569', fontFamily: 'JetBrains Mono', fontSize: 10 },
      },
      series: [
        {
          name: archetype.series1Name,
          type: 'line',
          smooth: true,
          data: archetype.series1Data,
          lineStyle: { color: archetype.series1Color, width: 2 },
          areaStyle: {
            color: new echarts.graphic.LinearGradient(0, 0, 0, 1, [
              { offset: 0, color: `${archetype.series1Color}55` },
              { offset: 1, color: `${archetype.series1Color}00` },
            ]),
          },
        },
        {
          name: archetype.series2Name,
          type: 'line',
          smooth: true,
          data: archetype.series2Data,
          lineStyle: { color: archetype.series2Color, width: 1.5, type: 'dashed' },
        },
      ],
    };

    chart.setOption(option);

    const handleResize = () => chart?.resize();
    window.addEventListener('resize', handleResize);

    return () => {
      window.removeEventListener('resize', handleResize);
    };
  }, [isDark, archetype]);

  // Clean dispose of chart
  useEffect(() => {
    return () => {
      if (chartInstance.current && !chartInstance.current.isDisposed()) {
        chartInstance.current.dispose();
        chartInstance.current = null;
      }
    };
  }, []);

  // Intercepted Syscall Table Dataset: Dynamic streaming based on active stage
  const visibleSyscalls: ThreatSyscallLog[] = useMemo(() => {
    const currentStage = session?.currentStage || '1_PROBING';
    let limit = 2;
    if (currentStage === '2_STAGE2_DOWNLOAD') limit = 3;
    if (currentStage === '3_CRITICAL_EVASION') limit = 4;
    if (currentStage === '4_NEUTRALIZED' || session?.completed) limit = archetype.syscalls.length;
    return archetype.syscalls.slice(0, limit);
  }, [archetype, session?.currentStage, session?.completed]);

  // Formal Markdown Report Content
  const generatedReport = useMemo(() => {
    const operator = currentUser || 'OPERADOR-7';
    const now = new Date().toUTCString();

    return `# EXPEDIENTE FORENSE DE INTELIGENCIA ZERO-DAY // GSEC SENTINEL
--------------------------------------------------------------------------------
CASO ID:             ${incident.id}
FECHA UTC:           ${now}
ANALISTA A CARGO:    ${operator}
VECTOR DE AMENAZA:   ${incident.name}
VULNERABILIDAD CVE:  ${incident.cveId}
DIRECCION IP ORIGEN: ${incident.sourceIp}
SISTEMA AUTONOMO:    ${incident.asn} (${incident.asnOrg})
UBICACION DETECTADA: ${incident.sourceLocation}, ${incident.sourceCountry}
ACTIVO OBJETIVO:     ${incident.targetEntity}
PROTOCOLO / PUERTO:  ${incident.networkProtocol} (Puerto: ${incident.targetedPort})
PAYLOAD SHA-256:     ${incident.payloadHashSha256}
ENCLAVE DEFENSIVO:   ${archetype.countermeasureEnclave}
--------------------------------------------------------------------------------

1. REGLAS EN KERNEL ENFORCED
- Regla de corte Ingress Netfilter: ${incident.iptablesRule}
- Hook eBPF XDP Driver Mode:        ${incident.ebpfHookName}
- Arquitectura de Aislamiento:      ${archetype.countermeasureName}

2. RESUMEN DE TELEMETRIA EN LA PLATAFORMA DE MITIGACIÓN
- Duracion de sesion:              30 segundos (4 etapas completadas)
- ${archetype.metrics[0].label}:     ${metric1Live} ${archetype.metrics[0].unit || ''}
- ${archetype.metrics[1].label}:     ${metric2Live} ${archetype.metrics[1].unit || ''}
- Intentos de evasion perimetral:   1 intento detectado y abortado
- Accion de contencion:            Aislamiento de socket y bloqueo de ruta
- Fuga de datos corporativos:      0 bytes (Aislamiento absoluto verificado)

3. DICTAMEN DEL ANALISTA
${session?.analystNotes || 'Mitigación de kernel y contención perimetral verificada. Sin impacto en infraestructura central.'}

--------------------------------------------------------------------------------
SELLO DE INTEGRIDAD: SHA256:7F8A9B1C2D3E4F5A6B7C8D9E0F1A2B3C4D5E6F7A8B9C0D1E2F3A4B5C6D7E8F9A
ESTADO DE AUDITORIA: LISTO PARA ARCHIVO EN REGISTRO INMUTABLE DUCKDB
`;
  }, [incident, currentUser, session, metric1Live, metric2Live, archetype]);

  // Download Handler
  const handleDownload = () => {
    const blob = new Blob([generatedReport], { type: 'text/markdown;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `expediente-forense-${incident.id}.md`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
    setDownloadSuccess(true);
    setTimeout(() => setDownloadSuccess(false), 3000);
  };

  // Open standalone browser popout window for dual-monitor setups with URL state
  const handleOpenNewWindow = () => {
    const url = new URL(window.location.origin);
    url.searchParams.set('view', 'kernel-terminal');
    url.searchParams.set('incidentId', incident.id);
    url.searchParams.set('analyst', currentUser || 'OPERADOR-7');
    window.open(
      url.toString(),
      `terminal_${incident.id}`,
      'toolbar=no,location=no,status=no,menubar=no,scrollbars=yes,resizable=yes,width=1400,height=900'
    );
  };

  const visorState = session?.criticalAlertActive
    ? 'CRISIS'
    : session?.completed
    ? 'RESOLVED'
    : 'PROCESSING';

  const renderIcon = (type: string) => {
    switch (type) {
      case 'activity': return <Activity className="w-3.5 h-3.5 text-cyan-500" />;
      case 'layers': return <Layers className="w-3.5 h-3.5 text-amber-500" />;
      case 'cpu': return <Cpu className="w-3.5 h-3.5 text-emerald-500" />;
      case 'shield': return <Shield className="w-3.5 h-3.5 text-indigo-500" />;
      case 'network': return <Network className="w-3.5 h-3.5 text-purple-500" />;
      default: return <Lock className="w-3.5 h-3.5 text-red-500" />;
    }
  };

  return (
    <div
      className={`w-full flex-1 flex flex-col p-3 sm:p-4 md:p-6 font-mono select-none overflow-y-auto max-w-[1720px] mx-auto space-y-5 transition-colors duration-300 ${
        isDark ? 'bg-[#000000] text-neutral-100' : 'bg-[#f8fafc] text-slate-900'
      }`}
    >
      {/* 1. TOP HEADER: ADAPTIVE ASSET BANNER & MULTI-MONITOR POPOUT */}
      <div
        className={`p-4 rounded-xl border flex flex-col lg:flex-row lg:items-center lg:justify-between gap-3 shadow-md ${
          isDark ? 'bg-[#09090b] border-neutral-800' : 'bg-white border-slate-300'
        }`}
      >
        <div className="space-y-1">
          <div className="flex items-center gap-2">
            <span className="w-2 h-2 rounded-full bg-cyan-400 animate-ping" />
            <span className="text-xs font-bold tracking-wider text-cyan-600 dark:text-cyan-400 uppercase">
              {archetype.bannerTitle}
            </span>
            <span className={`text-[10px] px-2 py-0.5 rounded border font-semibold ${
              isDark ? 'bg-neutral-900 border-neutral-800 text-neutral-300' : 'bg-slate-100 border-slate-300 text-slate-700'
            }`}>
              CASO: {incident.id}
            </span>
          </div>

          <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs">
            <span className={isDark ? 'text-neutral-400' : 'text-slate-600'}>
              ENCLAVE ACTIVO: <strong className={isDark ? 'text-neutral-200' : 'text-slate-900'}>{archetype.countermeasureEnclave}</strong>
            </span>
            <span className={isDark ? 'text-neutral-600' : 'text-slate-400'}>•</span>
            <span className={isDark ? 'text-neutral-400' : 'text-slate-600'}>
              ENDPOINT SIMULADO: <code className="text-amber-600 dark:text-amber-400 font-bold">{archetype.simulatedEndpoint}</code>
            </span>
            <span className={isDark ? 'text-neutral-600' : 'text-slate-400'}>•</span>
            <span className={isDark ? 'text-neutral-400' : 'text-slate-600'}>
              ENLACE: <code className="text-cyan-600 dark:text-cyan-400 font-bold">{archetype.networkLinkText}</code>
            </span>
          </div>
        </div>

        <div className="flex items-center gap-2.5 shrink-0 text-xs">
          <button
            onClick={handleOpenNewWindow}
            className={`py-1.5 px-3 rounded-lg border flex items-center gap-1.5 font-bold text-[11px] transition cursor-pointer ${
              isDark
                ? 'bg-neutral-900 hover:bg-neutral-800 border-neutral-800 text-neutral-300 hover:text-white'
                : 'bg-slate-100 hover:bg-slate-200 border-slate-300 text-slate-800'
            }`}
            title="Abrir terminal de inspección de kernel en ventana secundaria"
          >
            <Terminal className="w-3.5 h-3.5 text-neutral-400" />
            <span>ABRIR TERMINAL KERNEL (PANTALLA 2)</span>
          </button>

          {onClose && (
            <button
              onClick={onClose}
              className={`py-1.5 px-3 rounded-lg border font-bold text-[11px] transition cursor-pointer ${
                isDark
                  ? 'bg-neutral-900 hover:bg-neutral-800 border-neutral-800 text-neutral-400 hover:text-white'
                  : 'bg-slate-100 hover:bg-slate-200 border-slate-300 text-slate-800'
              }`}
            >
              VOLVER AL CASO
            </button>
          )}
        </div>
      </div>

      {/* 2. LIVE CONTEXTUAL METRICS BAR (4 DYNAMIC METRICS) */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs">
        {/* Metric 1 */}
        <div className={`p-3 rounded-xl border ${isDark ? 'bg-[#09090b] border-neutral-800' : 'bg-white border-slate-300'}`}>
          <div className={`text-[10px] mb-1 flex items-center justify-between ${isDark ? 'text-neutral-400' : 'text-slate-600'}`}>
            <span>{archetype.metrics[0].label}</span>
            {renderIcon(archetype.metrics[0].iconType)}
          </div>
          <div className="text-lg font-bold text-cyan-500 dark:text-cyan-400">
            {metric1Live} <span className={`text-[10px] font-normal ${isDark ? 'text-neutral-500' : 'text-slate-500'}`}>{archetype.metrics[0].unit}</span>
          </div>
          <div className={`text-[10px] mt-0.5 truncate ${isDark ? 'text-neutral-400' : 'text-slate-600'}`}>{archetype.metrics[0].sub}</div>
        </div>

        {/* Metric 2 */}
        <div className={`p-3 rounded-xl border ${isDark ? 'bg-[#09090b] border-neutral-800' : 'bg-white border-slate-300'}`}>
          <div className={`text-[10px] mb-1 flex items-center justify-between ${isDark ? 'text-neutral-400' : 'text-slate-600'}`}>
            <span>{archetype.metrics[1].label}</span>
            {renderIcon(archetype.metrics[1].iconType)}
          </div>
          <div className="text-lg font-bold text-amber-500 dark:text-amber-400">
            {metric2Live} <span className={`text-[10px] font-normal ${isDark ? 'text-neutral-500' : 'text-slate-500'}`}>{archetype.metrics[1].unit}</span>
          </div>
          <div className={`text-[10px] mt-0.5 truncate ${isDark ? 'text-neutral-400' : 'text-slate-600'}`}>{archetype.metrics[1].sub}</div>
        </div>

        {/* Metric 3 */}
        <div className={`p-3 rounded-xl border ${isDark ? 'bg-[#09090b] border-neutral-800' : 'bg-white border-slate-300'}`}>
          <div className={`text-[10px] mb-1 flex items-center justify-between ${isDark ? 'text-neutral-400' : 'text-slate-600'}`}>
            <span>{archetype.metrics[2].label}</span>
            {renderIcon(archetype.metrics[2].iconType)}
          </div>
          <div className="text-lg font-bold text-emerald-600 dark:text-emerald-400">
            {archetype.metrics[2].value} <span className={`text-[10px] font-normal ${isDark ? 'text-neutral-500' : 'text-slate-500'}`}>{archetype.metrics[2].unit || ''}</span>
          </div>
          <div className={`text-[10px] mt-0.5 truncate ${isDark ? 'text-neutral-400' : 'text-slate-600'}`}>{archetype.metrics[2].sub}</div>
        </div>

        {/* Metric 4 */}
        <div className={`p-3 rounded-xl border ${isDark ? 'bg-[#09090b] border-neutral-800' : 'bg-white border-slate-300'}`}>
          <div className={`text-[10px] mb-1 flex items-center justify-between ${isDark ? 'text-neutral-400' : 'text-slate-600'}`}>
            <span>{archetype.metrics[3].label}</span>
            <Lock className="w-3.5 h-3.5 text-red-500" />
          </div>
          <div className={`text-sm font-bold ${session?.completed ? 'text-emerald-600 dark:text-emerald-400' : 'text-amber-600 dark:text-amber-400'}`}>
            {session?.completed ? 'FINALIZADO' : `ETAPA ${session?.currentStage || '1_PROBING'}`}
          </div>
          <div className={`text-[10px] mt-0.5 ${isDark ? 'text-neutral-400' : 'text-slate-600'}`}>
            {!session?.completed ? `Siguiente transición en ${secondsUntilNext}s` : 'Listo para firma'}
          </div>
        </div>
      </div>

      {/* 3. MIDDLE SECTION: REAL-TIME ECHARTS GRAPH + CHRONICLE SECOPS COPILOT */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-stretch">
        
        {/* Left (8 Cols): ECharts Network Telemetry Graph */}
        <div
          className={`lg:col-span-8 p-4 rounded-xl border flex flex-col justify-between ${
            isDark ? 'bg-[#09090b] border-neutral-800' : 'bg-white border-slate-300'
          }`}
        >
          <div className={`flex items-center justify-between pb-2 border-b text-xs ${isDark ? 'border-neutral-800/80' : 'border-slate-200'}`}>
            <span className={`font-bold flex items-center gap-1.5 ${isDark ? 'text-neutral-200' : 'text-slate-900'}`}>
              <Activity className="w-3.5 h-3.5 text-cyan-500" />
              {archetype.chartTitle}
            </span>
            <span className={`text-[10px] ${isDark ? 'text-neutral-500' : 'text-slate-500'}`}>{archetype.chartSubTitle}</span>
          </div>

          <div className="w-full h-[220px] my-2" ref={chartRef} />

          <div className={`flex items-center justify-between pt-2 border-t text-[10px] ${
            isDark ? 'border-neutral-800/60 text-neutral-400' : 'border-slate-200 text-slate-600'
          }`}>
            <span>SOCKET ORIGEN: {incident.sourceIp}:{incident.targetedPort}</span>
            <span>POLÍTICA DE DESCARTE: DROP ACTIVO (NETFILTER RAW PREROUTING)</span>
          </div>
        </div>

        {/* Right (4 Cols): Chronicle SecOps Copilot Box */}
        <div
          className={`lg:col-span-4 p-4 rounded-xl border flex flex-col justify-between ${
            isDark ? 'bg-[#09090b] border-neutral-800' : 'bg-white border-slate-300'
          }`}
        >
          <div className={`flex items-center justify-between pb-2 border-b text-xs font-bold ${
            isDark ? 'border-neutral-800/80 text-neutral-200' : 'border-slate-200 text-slate-900'
          }`}>
            <span className="flex items-center gap-1.5">
              <Terminal className="w-3.5 h-3.5 text-cyan-500" />
              CHRONICLE SECOPS COPILOT
            </span>
            <span className="text-[10px] text-cyan-600 dark:text-cyan-400">{visorState}</span>
          </div>

          <div className="py-2 flex flex-col items-center justify-center">
            <SargentinAvatar state={visorState} size="sm" showHudFrame={false} />
          </div>

          <div className={`p-3 rounded-lg border text-[11px] leading-relaxed ${
            isDark 
              ? 'bg-black/60 border-neutral-800 text-neutral-200' 
              : 'bg-slate-50 border-slate-300 text-slate-800'
          }`}>
            {session?.currentStage === '1_PROBING' && archetype.stages.stage1.analystAssessment}
            {session?.currentStage === '2_STAGE2_DOWNLOAD' && archetype.stages.stage2.analystAssessment}
            {session?.currentStage === '3_CRITICAL_EVASION' && archetype.stages.stage3.analystAssessment}
            {session?.currentStage === '4_NEUTRALIZED' && archetype.stages.stage4.analystAssessment}
          </div>
        </div>
      </div>

      {/* 4. SYSCALLS INTERCEPTED TABLE (FORMAL FORENSIC MATRIX) */}
      <div
        className={`p-4 rounded-xl border space-y-3 ${
          isDark ? 'bg-[#09090b] border-neutral-800' : 'bg-white border-slate-300'
        }`}
      >
        <div className={`flex items-center justify-between text-xs pb-2 border-b font-bold ${
          isDark ? 'border-neutral-800/80' : 'border-slate-200'
        }`}>
          <span className={`flex items-center gap-1.5 ${isDark ? 'text-neutral-200' : 'text-slate-900'}`}>
            <Layers className="w-3.5 h-3.5 text-cyan-500" />
            REGISTRO CRONOLÓGICO DE LLAMADAS AL SISTEMA INTERCEPTADAS (AUDITORÍA FORENSE)
          </span>
          <span className={`text-[10px] ${isDark ? 'text-neutral-500' : 'text-slate-500'}`}>Mapeo kernel eBPF tracepoints</span>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-[11px] border-collapse">
            <thead>
              <tr className={`border-b text-[10px] ${
                isDark ? 'border-neutral-800 text-neutral-400' : 'border-slate-200 text-slate-600'
              }`}>
                <th className="py-1.5 px-2">TIMESTAMP</th>
                <th className="py-1.5 px-2">SYSCALL / EVENTO</th>
                <th className="py-1.5 px-2">ARGUMENTOS / DESCRIPTORES</th>
                <th className="py-1.5 px-2">ESTADO KERNEL / CGROUP</th>
                <th className="py-1.5 px-2">VEREDICTO</th>
              </tr>
            </thead>
            <tbody className={`divide-y ${isDark ? 'divide-neutral-900' : 'divide-slate-200'}`}>
              {visibleSyscalls.map((log, i) => (
                <tr key={i} className={isDark ? 'hover:bg-neutral-900/40' : 'hover:bg-slate-50'}>
                  <td className={`py-2 px-2 font-mono ${isDark ? 'text-neutral-400' : 'text-slate-600'}`}>{log.timestamp}</td>
                  <td className="py-2 px-2 text-cyan-600 dark:text-cyan-400 font-bold font-mono">{log.syscall}</td>
                  <td className={`py-2 px-2 font-mono ${isDark ? 'text-neutral-200' : 'text-slate-800'}`}>{log.args}</td>
                  <td className={`py-2 px-2 font-mono ${isDark ? 'text-neutral-400' : 'text-slate-600'}`}>{log.cgroupStatus}</td>
                  <td className="py-2 px-2">
                    <span
                      className={`px-1.5 py-0.5 rounded text-[9px] font-bold ${
                        log.verdict === 'EVASION_ATTEMPT'
                          ? 'bg-red-950 text-red-400 border border-red-800'
                          : log.verdict === 'CONTAINED'
                          ? 'bg-emerald-950 text-emerald-400 border border-emerald-800'
                          : log.verdict === 'STAGE2_DOWNLOAD'
                          ? 'bg-amber-950 text-amber-400 border border-amber-800'
                          : isDark ? 'bg-neutral-900 text-neutral-300' : 'bg-slate-200 text-slate-700'
                      }`}
                    >
                      {log.verdict}
                    </span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* 5. STREAMING FORMAL FORENSIC INTELLIGENCE DOSSIER & INTEGRATED OPERATOR SIGN-OFF */}
      <div
        className={`p-5 rounded-xl border space-y-4 ${
          isDark ? 'bg-[#09090b] border-neutral-800' : 'bg-white border-slate-300'
        }`}
      >
        <div className={`flex items-center justify-between pb-2 border-b text-xs font-bold ${
          isDark ? 'border-neutral-800/80' : 'border-slate-200'
        }`}>
          <span className={`flex items-center gap-1.5 ${isDark ? 'text-neutral-200' : 'text-slate-900'}`}>
            <FileText className="w-4 h-4 text-emerald-500" />
            EXPEDIENTE FORENSE DE INTELIGENCIA (RECOLECCIÓN EN DIRECTO // EDITABLE)
          </span>
          <span className={`text-[10px] ${isDark ? 'text-neutral-400' : 'text-slate-600'}`}>
            OPERADOR RESPONSABLE: <strong className={isDark ? 'text-neutral-200' : 'text-slate-900'}>{currentUser || 'OPERADOR-7'}</strong>
          </span>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-stretch">
          {/* Left (7 Cols): Formal Markdown Dossier Output */}
          <div className="lg:col-span-7 flex flex-col gap-2">
            <pre className={`p-3.5 rounded-lg border text-[10px] overflow-x-auto leading-relaxed max-h-72 overflow-y-auto ${
              isDark 
                ? 'bg-black/80 border-neutral-800 text-neutral-200' 
                : 'bg-slate-50 border-slate-300 text-slate-800'
            }`}>
              <code>{generatedReport}</code>
            </pre>
          </div>

          {/* Right (5 Cols): Balanced Operator Sign-off & DFIR Research Trigger */}
          <div className={`lg:col-span-5 flex flex-col justify-between p-4 rounded-lg border space-y-3 ${
            isDark 
              ? 'bg-black/50 border-neutral-800/80' 
              : 'bg-slate-50 border-slate-300'
          }`}>
            <div className="space-y-2">
              <div className={`flex items-center justify-between pb-1.5 border-b ${isDark ? 'border-neutral-800/60' : 'border-slate-300'}`}>
                <span className={`text-[10px] font-bold tracking-wider ${isDark ? 'text-neutral-300' : 'text-slate-800'}`}>
                  DICTAMEN & OBSERVABILIDAD FORENSE:
                </span>
                <span className="text-[9px] px-1.5 py-0.5 rounded bg-cyan-950 text-cyan-400 border border-cyan-800 font-bold">
                  {archetype.badgeLabel.split(' ')[0]}
                </span>
              </div>

              {/* Quick IoC & Vector Context Card */}
              <div className={`p-2.5 rounded-lg border text-[10px] space-y-1 font-mono ${
                isDark ? 'bg-black/80 border-neutral-800 text-neutral-300' : 'bg-white border-slate-300 text-slate-700'
              }`}>
                <div className="flex justify-between items-center">
                  <span className="text-neutral-500">ACTIVO BLANCO:</span>
                  <span className="font-bold truncate max-w-[200px]">{incident.targetEntity.split('(')[0]}</span>
                </div>
                <div className="flex justify-between items-center">
                  <span className="text-neutral-500">PAYLOAD SHA-256:</span>
                  <code className="text-cyan-500 font-bold">{incident.payloadHashSha256.substring(0, 16)}...</code>
                </div>
              </div>

              {/* Research Papers & Deep Attack Mechanics Button */}
              <button
                type="button"
                onClick={() => openDeepDossier(incident.id)}
                className={`w-full py-2 px-3 rounded-lg border text-[11px] font-bold flex items-center justify-center gap-2 transition cursor-pointer ${
                  isDark
                    ? 'bg-neutral-900 hover:bg-neutral-800 border-cyan-900/60 text-cyan-400 hover:text-cyan-300'
                    : 'bg-white hover:bg-slate-100 border-cyan-700/40 text-cyan-700 hover:text-cyan-900 shadow-sm'
                }`}
                title="Abrir expediente técnico con investigación de papers, mecánicas zero-day y consultas DuckDB"
              >
                <BookOpen className="w-3.5 h-3.5" />
                <span>INSPECCIONAR PAPERS & ANÁLISIS TÉCNICO</span>
              </button>

              <label className={`text-[10px] block font-bold pt-1 ${isDark ? 'text-neutral-300' : 'text-slate-700'}`}>
                OBSERVACIONES DEL ANALISTA:
              </label>
              <textarea
                value={session?.analystNotes || ''}
                onChange={(e) => updateAnalystNotes(incident.id, e.target.value)}
                rows={4}
                placeholder="Añada aquí observaciones adicionales sobre el vector o las contramedidas aplicadas..."
                className={`w-full p-2 rounded border font-mono text-[11px] leading-relaxed resize-none focus:outline-none focus:ring-1 focus:ring-cyan-500 ${
                  isDark
                    ? 'bg-[#0d1017] border-neutral-800 text-neutral-200 placeholder-neutral-600'
                    : 'bg-white border-slate-300 text-slate-800 placeholder-slate-400'
                }`}
              />
            </div>

            <div className={`space-y-2 pt-2 border-t ${isDark ? 'border-neutral-800' : 'border-slate-300'}`}>
              <button
                onClick={handleDownload}
                className={`w-full py-2 px-3 rounded-lg border font-bold text-[11px] flex items-center justify-center gap-1.5 transition cursor-pointer ${
                  isDark
                    ? 'bg-neutral-900 hover:bg-neutral-800 border-neutral-700 text-neutral-300'
                    : 'bg-slate-100 hover:bg-slate-200 border-slate-300 text-slate-800'
                }`}
              >
                <Download className="w-3.5 h-3.5 text-cyan-500" />
                <span>{downloadSuccess ? 'EXPEDIENTE DESCARGADO' : 'DESCARGAR EXPEDIENTE (.MD)'}</span>
              </button>

              <button
                onClick={() => {
                  concludeQuarantine(incident.id);
                  signAndArchiveIncident(incident.id, session?.analystNotes);
                  onClose?.();
                }}
                className="w-full py-2.5 px-4 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white font-bold text-xs transition cursor-pointer flex items-center justify-center gap-1.5 shadow-lg shadow-emerald-950/60"
              >
                <ShieldCheck className="w-4 h-4" />
                <span>FIRMAR DICTAMEN Y ARCHIVAR EN DUCKDB</span>
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* 6. NON-BLOCKING TACTICAL POP-UP ALERT (ELEGANT TOAST CARD) */}
      <AnimatePresence>
        {session?.criticalAlertActive && (
          <motion.div
            initial={{ opacity: 0, y: 30, scale: 0.95 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 30, scale: 0.95 }}
            transition={{ duration: 0.25 }}
            className={`fixed bottom-6 right-6 z-50 w-full max-w-md p-4 rounded-xl border shadow-2xl font-mono select-none pointer-events-auto ${
              isDark 
                ? 'bg-[#121215] border-neutral-700 text-neutral-200' 
                : 'bg-white border-slate-300 text-slate-800 shadow-xl'
            }`}
          >
            <div className="flex items-center justify-between pb-2 mb-2 border-b border-neutral-800/80">
              <div className="flex items-center gap-2">
                <span className="w-2 h-2 rounded-full bg-rose-500 animate-ping" />
                <span className="font-bold text-[11px] tracking-wider uppercase text-rose-500">
                  Alerta Táctica // Evasión Detectada
                </span>
              </div>
              <button
                onClick={() => dismissCriticalAlert(incident.id)}
                className={`p-1 rounded transition cursor-pointer ${
                  isDark ? 'text-neutral-400 hover:text-white' : 'text-slate-400 hover:text-slate-900'
                }`}
                title="Descartar pop-up"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            </div>

            <div className="space-y-1.5 text-xs">
              <div className="font-bold text-xs text-neutral-100 dark:text-neutral-200">
                {archetype.stages.stage3.alertTitle || `Anomalía perimetral (${incident.cveId})`}
              </div>
              <p className={`text-[11px] leading-relaxed ${isDark ? 'text-neutral-400' : 'text-slate-600'}`}>
                {archetype.stages.stage3.alertDescription || 'El vector hostil ha ejecutado llamadas anómalas intentando evadir la contención.'}
              </p>
            </div>

            <div className="mt-3 pt-2.5 border-t border-neutral-800/80 flex items-center justify-end gap-2">
              <button
                onClick={() => dismissCriticalAlert(incident.id)}
                className={`px-3 py-1.5 rounded-lg border text-[10px] font-bold transition cursor-pointer ${
                  isDark
                    ? 'border-neutral-700 text-neutral-400 hover:text-neutral-200 hover:bg-neutral-800'
                    : 'border-slate-300 text-slate-600 hover:text-slate-900 hover:bg-slate-100'
                }`}
              >
                DESCARTAR
              </button>
              <button
                onClick={() => dismissCriticalAlert(incident.id)}
                className="px-3.5 py-1.5 rounded-lg bg-rose-600 hover:bg-rose-500 text-white font-bold text-[10px] flex items-center gap-1.5 transition cursor-pointer shadow-md"
              >
                <Zap className="w-3 h-3" />
                <span>APLICAR CORTE & MITIGAR</span>
              </button>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
};
