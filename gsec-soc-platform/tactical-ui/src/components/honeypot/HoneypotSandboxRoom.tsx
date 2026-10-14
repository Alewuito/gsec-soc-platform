import React, { useState, useEffect, useMemo } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { 
  ShieldAlert, 
  Terminal, 
  Radio, 
  Download, 
  CheckCircle2, 
  AlertTriangle, 
  Cpu, 
  FileText, 
  X, 
  Play, 
  Pause, 
  Lock, 
  Zap, 
  ChevronRight,
  ShieldCheck,
  Flame
} from 'lucide-react';
import { useTacticalStore } from '../../store/useTacticalStore';
import { SargentinAvatar } from '../agent/SargentinAvatar';
import { EnterpriseIncident } from '../../types/incidents';

interface HoneypotSandboxRoomProps {
  incident: EnterpriseIncident;
  onClose?: () => void;
}

export const HoneypotSandboxRoom = ({ incident, onClose }: HoneypotSandboxRoomProps) => {
  const {
    honeypotSessions,
    advanceHoneypotStage,
    dismissCriticalAlert,
    updateAnalystNotes,
    concludeQuarantine,
    currentUser,
    theme,
  } = useTacticalStore();

  const isDark = theme === 'dark';
  const session = honeypotSessions[incident.id];

  const [isAutoPacing, setIsAutoPacing] = useState(true);
  const [secondsUntilNext, setSecondsUntilNext] = useState(10);
  const [copiedNotification, setCopiedNotification] = useState(false);

  // Auto-pace timer for 10-second cadence
  useEffect(() => {
    if (!isAutoPacing || !session || session.completed || session.criticalAlertActive) {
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
    }, 1000);

    return () => clearInterval(interval);
  }, [isAutoPacing, session, incident.id, advanceHoneypotStage]);

  // Current Visor state for Sargentin
  const visorState = useMemo(() => {
    if (session?.criticalAlertActive) return 'CRISIS';
    if (session?.completed) return 'RESOLVED';
    if (session?.currentStage === '1_PROBING' || session?.currentStage === '2_STAGE2_DOWNLOAD') return 'PROCESSING';
    return 'NOMINAL';
  }, [session?.criticalAlertActive, session?.completed, session?.currentStage]);

  // Generate markdown report content
  const generatedReportContent = useMemo(() => {
    const operator = currentUser || 'OPERADOR-7';
    const now = new Date().toISOString();
    const eventsList = (session?.events || [])
      .map(
        (ev, i) =>
          `### Evento ${i + 1} [T+${ev.secondsElapsed}s]: ${ev.title}\n- **Táctica MITRE**: ${ev.mitreTactic}\n- **Comando / Socket**: \`${ev.commandSnippet}\`\n- **Artefacto Capturado**: ${ev.capturedArtifact}\n- **Análisis Sargentin**: ${ev.sargentinAnalysis}\n`
      )
      .join('\n');

    return `# INFORME FORENSE DE CUARENTENA ZERO-DAY // GSEC SENTINEL
**Caso**: ${incident.id} - ${incident.name}
**Fecha de Mitigación**: ${now}
**Analista Operativo**: ${operator}
**Vector Origen**: ${incident.sourceIp} (${incident.sourceLocation}, ${incident.sourceCountry})
**ASN**: ${incident.asn} - ${incident.asnOrg}
**CVE Asociado**: ${incident.cveId}
**Hash SHA-256 (Payload)**: \`${incident.payloadHashSha256}\`
**Puerto / Protocolo**: ${incident.targetedPort} (${incident.networkProtocol})
**Regla de Kernel Enforced**: \`${incident.iptablesRule}\`
**Hook eBPF Ingress**: \`${incident.ebpfHookName}\`

---

## 1. Cronología de Telemetría en Honeypot (Cowrie DMZ)
${eventsList}

---

## 2. Dictamen y Observaciones del Analista
${session?.analystNotes || 'Sin notas registradas.'}

---

**ESTADO**: CUARENTENA SATISFACTORIA // ARTEFACTOS ASEGURADOS
**CERTIFICACIÓN GSEC SOC UMA**: DICTAMEN LISTO PARA FIRMA DE AUDITORÍA
`;
  }, [session, incident, currentUser]);

  // Download handler
  const handleDownloadReport = () => {
    const blob = new Blob([generatedReportContent], { type: 'text/markdown;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `informe-cuarentena-${incident.id}.md`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
    setCopiedNotification(true);
    setTimeout(() => setCopiedNotification(false), 3000);
  };

  const currentEvents = session?.events || [];
  const latestEvent = currentEvents[currentEvents.length - 1];

  return (
    <div
      className={`w-full h-full flex flex-col rounded-xl border overflow-hidden relative font-sans shadow-2xl transition-colors duration-300 ${
        isDark ? 'bg-[#09090b] border-neutral-800 text-neutral-100' : 'bg-white border-slate-300 text-slate-900'
      }`}
    >
      {/* 1. Header: Honeypot Tactical Status */}
      <div
        className={`px-4 py-3 border-b flex items-center justify-between shrink-0 font-mono text-xs ${
          isDark ? 'border-neutral-800 bg-[#0d1017]' : 'border-slate-200 bg-slate-50'
        }`}
      >
        <div className="flex items-center gap-2.5">
          <span className="relative flex h-2.5 w-2.5">
            <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-cyan-400 opacity-75" />
            <span className="relative inline-flex rounded-full h-2.5 w-2.5 bg-cyan-500" />
          </span>
          <span className="font-bold tracking-wider text-cyan-400 flex items-center gap-1.5">
            <Radio className="w-3.5 h-3.5 text-cyan-400" />
            HONEYPOT SANDBOX DMZ // COWRIE-01
          </span>
          <span className={`text-[10px] px-2 py-0.5 rounded border ${isDark ? 'bg-neutral-900 border-neutral-700 text-neutral-400' : 'bg-white border-slate-300 text-slate-600'}`}>
            CANAL: {incident.id}
          </span>
        </div>

        <div className="flex items-center gap-3">
          {/* Cadence Countdown */}
          {!session?.completed && (
            <div className="flex items-center gap-1.5 text-[11px]">
              <span className={isDark ? 'text-neutral-500' : 'text-slate-500'}>SIGUIENTE EVENTO:</span>
              <span className="font-bold text-amber-400 w-6 text-center">{secondsUntilNext}s</span>
              <button
                onClick={() => setIsAutoPacing(!isAutoPacing)}
                className={`p-1 rounded border text-[10px] transition cursor-pointer ${
                  isDark ? 'hover:bg-neutral-800 border-neutral-700 text-neutral-300' : 'hover:bg-slate-200 border-slate-300 text-slate-700'
                }`}
                title={isAutoPacing ? 'Pausar cadencia automática' : 'Reanudar cadencia'}
              >
                {isAutoPacing ? <Pause className="w-3 h-3" /> : <Play className="w-3 h-3 text-emerald-400" />}
              </button>
            </div>
          )}

          {session?.completed && (
            <span className="px-2 py-0.5 rounded text-[10px] bg-emerald-950 text-emerald-400 border border-emerald-800 font-bold flex items-center gap-1">
              <CheckCircle2 className="w-3 h-3" />
              TELEMETRÍA COMPLETADA
            </span>
          )}

          {onClose && (
            <button
              onClick={onClose}
              className={`p-1 rounded text-neutral-400 hover:text-white transition cursor-pointer ${
                isDark ? 'hover:bg-neutral-800' : 'hover:bg-slate-200'
              }`}
              title="Cerrar visor"
            >
              <X className="w-4 h-4" />
            </button>
          )}
        </div>
      </div>

      {/* 2. Main Content Split: Event Feed & Sargentin Narration */}
      <div className="flex-1 overflow-y-auto p-4 flex flex-col gap-4">
        
        {/* Top: Sargentin Live Guidance Panel */}
        <div
          className={`p-3.5 rounded-xl border flex flex-col sm:flex-row items-center gap-4 ${
            isDark ? 'bg-[#000000] border-neutral-800' : 'bg-slate-50 border-slate-200'
          }`}
        >
          <div className="shrink-0">
            <SargentinAvatar state={visorState} size="sm" showHudFrame={true} />
          </div>

          <div className="flex-1 flex flex-col gap-1.5 font-mono text-xs">
            <div className="flex items-center justify-between">
              <span className="font-bold text-[11px] text-cyan-400 flex items-center gap-1.5">
                <Terminal className="w-3.5 h-3.5" />
                SARGENTIN // ANALISIS TÁCTICO EN VIVO
              </span>
              <span className={`text-[10px] ${isDark ? 'text-neutral-500' : 'text-slate-500'}`}>
                ETAPA: {session?.currentStage || '1_PROBING'}
              </span>
            </div>

            <p className={`text-[11px] leading-relaxed ${isDark ? 'text-neutral-200' : 'text-slate-800'}`}>
              {latestEvent?.sargentinAnalysis || 'Inicializando receptores del señuelo Cowrie...'}
            </p>

            <div className="flex items-center gap-2 pt-1">
              <span className={`text-[10px] ${isDark ? 'text-neutral-500' : 'text-slate-500'}`}>
                RECOMENDACIÓN:
              </span>
              <span className="text-[10px] text-amber-400 font-bold">
                {session?.currentStage === '1_PROBING' && 'Mantener trampa abierta y registrar firmas BGP.'}
                {session?.currentStage === '2_STAGE2_DOWNLOAD' && 'Interceptar binario ELF sin confirmar checksum.'}
                {session?.currentStage === '3_CRITICAL_EVASION' && '¡Evasión inminente! Congelar cgroup de inmediato.'}
                {session?.currentStage === '4_NEUTRALIZED' && 'Proceso asegurado. Descargue el informe para auditar.'}
              </span>
            </div>
          </div>
        </div>

        {/* Middle: Live Adversary Timeline */}
        <div className="space-y-2 font-mono">
          <div className="flex items-center justify-between text-xs text-neutral-400">
            <span className="flex items-center gap-1.5 font-bold">
              <Flame className="w-3.5 h-3.5 text-orange-500" />
              REGISTRO DE INTRUSIÓN DEL ATACANTE (TTPs)
            </span>
            <span className="text-[10px] text-neutral-500">
              {currentEvents.length} de 4 eventos recolectados
            </span>
          </div>

          <div className="space-y-2">
            {currentEvents.map((ev, index) => (
              <motion.div
                key={ev.id}
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                className={`p-3 rounded-lg border text-xs flex flex-col gap-1.5 ${
                  ev.isCriticalAlert
                    ? 'bg-red-950/20 border-red-800/80 text-red-200'
                    : isDark
                    ? 'bg-[#0d1017] border-neutral-800/80 text-neutral-300'
                    : 'bg-slate-50 border-slate-200 text-slate-800'
                }`}
              >
                <div className="flex items-center justify-between text-[11px]">
                  <span className="font-bold flex items-center gap-1.5 text-cyan-400">
                    <ChevronRight className="w-3 h-3 text-cyan-500" />
                    Paso {index + 1}: {ev.title}
                  </span>
                  <span className={`text-[10px] ${isDark ? 'text-neutral-500' : 'text-slate-500'}`}>
                    T+{ev.secondsElapsed}s • {ev.mitreTactic}
                  </span>
                </div>

                <div className="p-2 rounded bg-black/60 border border-neutral-800 font-mono text-[10px] text-emerald-400 overflow-x-auto">
                  <code>$ {ev.commandSnippet}</code>
                </div>

                <div className="text-[10px] text-neutral-400">
                  <strong className="text-neutral-300">Evidencia capturada:</strong> {ev.capturedArtifact}
                </div>
              </motion.div>
            ))}
          </div>
        </div>

        {/* Bottom: Real-Time Editable Forensic Intelligence Report */}
        <div className="space-y-2 font-mono mt-2">
          <div className="flex items-center justify-between text-xs">
            <span className="font-bold flex items-center gap-1.5 text-amber-400">
              <FileText className="w-3.5 h-3.5 text-amber-500" />
              INFORME DE INTELIGENCIA ZERO-DAY (EN VIVO // EDITABLE)
            </span>
            <span className="text-[10px] text-neutral-500">
              Modificable por el analista
            </span>
          </div>

          <div
            className={`p-3 rounded-xl border space-y-2.5 ${
              isDark ? 'bg-[#000000] border-neutral-800' : 'bg-slate-50 border-slate-200'
            }`}
          >
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 text-[10px]">
              <div>
                <span className="text-neutral-500 block">CVE:</span>
                <span className="font-bold text-red-400">{incident.cveId}</span>
              </div>
              <div>
                <span className="text-neutral-500 block">HOSTIL IP:</span>
                <span className="font-bold text-neutral-300">{incident.sourceIp}</span>
              </div>
              <div>
                <span className="text-neutral-500 block">PUERTO TRAMPA:</span>
                <span className="font-bold text-neutral-300">{incident.targetedPort}</span>
              </div>
              <div>
                <span className="text-neutral-500 block">ESTADO SEÑUELO:</span>
                <span className="font-bold text-cyan-400">DMZ ISOLATED</span>
              </div>
            </div>

            <div>
              <label className="text-[10px] text-neutral-400 block mb-1">
                DICTAMEN Y CONCLUSIONES DEL OPERADOR ({currentUser || 'OPERADOR-7'}):
              </label>
              <textarea
                value={session?.analystNotes || ''}
                onChange={(e) => updateAnalystNotes(incident.id, e.target.value)}
                rows={3}
                placeholder="Escriba aquí los detalles del dictamen o hallazgos adicionales observados en el honeypot..."
                className={`w-full p-2.5 rounded-lg border font-mono text-[11px] leading-relaxed resize-none focus:outline-none focus:ring-1 focus:ring-cyan-500 ${
                  isDark
                    ? 'bg-[#0d1017] border-neutral-800 text-neutral-200 placeholder-neutral-600'
                    : 'bg-white border-slate-300 text-slate-800 placeholder-slate-400'
                }`}
              />
            </div>
          </div>
        </div>
      </div>

      {/* 3. Footer Actions: Download & Conclude Quarantine */}
      <div
        className={`p-3.5 border-t shrink-0 flex flex-wrap items-center justify-between gap-3 font-mono text-xs ${
          isDark ? 'border-neutral-800 bg-[#0d1017]' : 'border-slate-200 bg-slate-50'
        }`}
      >
        <button
          onClick={handleDownloadReport}
          className={`py-1.5 px-3 rounded-lg border font-bold text-[11px] flex items-center gap-1.5 transition cursor-pointer ${
            isDark
              ? 'bg-neutral-800 hover:bg-neutral-700 border-neutral-700 text-neutral-200'
              : 'bg-slate-100 hover:bg-slate-200 border-slate-300 text-slate-800'
          }`}
        >
          <Download className="w-3.5 h-3.5 text-cyan-400" />
          <span>{copiedNotification ? '¡DESCARGADO CON ÉXITO!' : 'Descargar Informe (.md)'}</span>
        </button>

        <div className="flex items-center gap-2">
          {session?.currentStage !== '4_NEUTRALIZED' && !session?.completed && (
            <button
              onClick={() => advanceHoneypotStage(incident.id)}
              className="py-1.5 px-3 rounded-lg bg-neutral-800 hover:bg-neutral-700 border border-neutral-700 text-neutral-200 text-[11px] font-bold transition cursor-pointer"
            >
              Avanzar Paso ({session?.currentStage || '1'})
            </button>
          )}

          <button
            onClick={() => concludeQuarantine(incident.id)}
            className="py-1.5 px-4 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white font-bold text-[11px] transition cursor-pointer flex items-center gap-1.5 shadow-lg shadow-emerald-950/40"
          >
            <ShieldCheck className="w-3.5 h-3.5" />
            <span>Concluir Cuarentena y Auditar</span>
          </button>
        </div>
      </div>

      {/* 4. CRITICAL ANOMALY POP-UP MODAL (SANDBOX ESCAPE ATTEMPT) */}
      <AnimatePresence>
        {session?.criticalAlertActive && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="absolute inset-0 z-50 flex items-center justify-center p-4 bg-black/85 backdrop-blur-md"
          >
            <motion.div
              initial={{ scale: 0.9, y: 20 }}
              animate={{ scale: 1, y: 0 }}
              exit={{ scale: 0.9, y: 20 }}
              className="w-full max-w-lg p-5 rounded-2xl border border-red-500 bg-[#0d0404] text-white shadow-[0_0_60px_rgba(239,68,68,0.5)] font-mono flex flex-col gap-4 select-none"
            >
              <div className="flex items-center justify-between border-b border-red-900/80 pb-3">
                <div className="flex items-center gap-2 text-red-500">
                  <ShieldAlert className="w-5 h-5 animate-pulse" />
                  <span className="font-bold text-xs tracking-wider">
                    ALERTA DE SEGURIDAD OPERATIVA // PRIORIDAD 1
                  </span>
                </div>
                <span className="px-2 py-0.5 rounded text-[9px] bg-red-950 text-red-400 border border-red-800 font-bold animate-ping">
                  CRÍTICO
                </span>
              </div>

              <div className="space-y-2">
                <h3 className="font-bold text-sm text-red-400">
                  INTENTO DE ESCAPE DE SANDBOX DETECTADO ({incident.cveId})
                </h3>
                <p className="text-xs text-neutral-300 leading-relaxed">
                  El vector zero-day activo ha invocado la llamada a sistema <code className="text-red-400 bg-black/60 px-1 py-0.5 rounded">sys_bpf(BPF_PROG_LOAD)</code> y manipulado descriptores de socket para vulnerar el aislamiento cgroup v2 del honeypot Cowrie.
                </p>
                <div className="p-2.5 rounded bg-black/80 border border-red-900 text-[10px] text-red-300">
                  <strong>Objetivo Hostil:</strong> Acceso root al namespace del kernel anfitrión (Host Escape).
                </div>
              </div>

              <div className="p-3 rounded-lg bg-red-950/40 border border-red-800/80 flex items-center gap-3">
                <SargentinAvatar state="CRISIS" size="sm" showHudFrame={false} />
                <div className="text-[11px] text-red-200">
                  <strong className="block text-red-400">SARGENTIN:</strong>
                  &quot;¡Comandante! El adversario intenta evadir la trampa. Autorice la congelación del cgroup para capturar el payload antes de que se autodestruya.&quot;
                </div>
              </div>

              <button
                onClick={() => dismissCriticalAlert(incident.id)}
                className="w-full py-2.5 px-4 rounded-xl bg-red-600 hover:bg-red-500 text-white font-bold text-xs transition cursor-pointer flex items-center justify-center gap-2 shadow-lg shadow-red-900/60"
              >
                <Zap className="w-4 h-4" />
                <span>AUTORIZAR CONGELACIÓN INMEDIATA (KILL -9 & CGROUP FREEZE)</span>
              </button>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
};
