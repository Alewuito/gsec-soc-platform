import { useState } from 'react';
import { 
  Terminal, 
  CheckCircle2, 
  ShieldAlert, 
  ShieldCheck, 
  Zap, 
  ArrowLeft, 
  Network, 
  Lock, 
  FileCode, 
  Cpu, 
  FileCheck,
  Eye,
  Radio
} from 'lucide-react';
import { useTacticalStore } from '../../store/useTacticalStore';
import { getThreatArchetype } from '../../utils/threatArchetypes';

interface SoarSequenceProps {
  onResolve?: () => void;
}

export const SoarSequence = ({ onResolve }: SoarSequenceProps) => {
  const { 
    selectedIncidentId, 
    incidents, 
    playbookSteps, 
    honeypotActive, 
    executePlaybookAction, 
    terminalLogs, 
    theme, 
    currentUser, 
    selectIncident, 
    isIsolatingHost, 
    isolationStep, 
    openAuditModal, 
    openHoneypotSession 
  } = useTacticalStore();

  const isDark = theme === 'dark';

  const activeIncident = incidents.find((i) => i.id === selectedIncidentId);
  if (!activeIncident) return null;

  const archetype = getThreatArchetype(activeIncident);
  const currentStep = playbookSteps[activeIncident.id] || 1;
  const isContained = activeIncident.quarantineStatus === 'CONTAINED';
  const isIsolating = isIsolatingHost[activeIncident.id] || false;
  const currentIsoStep = isolationStep[activeIncident.id] || 0;

  const handleStep1 = () => executePlaybookAction(activeIncident.id, 'investigate');
  const handleStep2 = () => executePlaybookAction(activeIncident.id, 'isolate');
  const handleStep3 = () => openHoneypotSession(activeIncident.id);
  const handleStep4 = () => openAuditModal(activeIncident.id);

  return (
    <div
      className={`p-4 rounded-xl border transition-colors duration-300 font-sans flex flex-col gap-4 select-none ${
        isDark ? 'bg-[#09090b] border-neutral-800 text-neutral-100' : 'bg-white border-slate-300 text-slate-900 shadow-md'
      }`}
    >
      {/* Playbook Header */}
      <div
        className={`flex items-center justify-between border-b pb-2.5 ${
          isDark ? 'border-neutral-800/80' : 'border-slate-200'
        }`}
      >
        <div className="flex items-center gap-2">
          <Terminal className={`w-4 h-4 ${isDark ? 'text-neutral-400' : 'text-slate-600'}`} />
          <span className="text-xs font-bold font-mono tracking-wider uppercase">
            Protocolo Forense // Mitigación Táctica por Etapas
          </span>
        </div>
        <div className="text-[10px] font-mono flex items-center gap-2">
          <span className={isDark ? 'text-neutral-400' : 'text-slate-600'}>ESTADO:</span>
          <span
            className={`font-bold px-2 py-0.5 rounded text-[10px] ${
              isContained
                ? 'bg-emerald-950 text-emerald-400 border border-emerald-800'
                : currentStep === 2
                ? 'bg-amber-950 text-amber-400 border border-amber-800'
                : 'bg-red-950 text-red-400 border border-red-800'
            }`}
          >
            {isContained ? 'RESUELTO & ARCHIVADO' : `PASO ${currentStep} / 4 REQUERIDO`}
          </span>
        </div>
      </div>

      {/* Forensic Intelligence Cards */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-2.5 text-xs font-mono">
        <div className={`p-2.5 rounded-lg border ${isDark ? 'bg-[#000000] border-neutral-800' : 'bg-slate-50 border-slate-300'}`}>
          <div className={`flex items-center gap-1 text-[10px] mb-1 ${isDark ? 'text-neutral-400' : 'text-slate-600'}`}>
            <Network className="w-3 h-3 text-cyan-500" />
            <span>SISTEMA AUTÓNOMO</span>
          </div>
          <div className="font-bold text-red-500">{activeIncident.asn}</div>
          <div className={`text-[10px] truncate mt-0.5 ${isDark ? 'text-neutral-400' : 'text-slate-600'}`}>{activeIncident.asnOrg}</div>
        </div>

        <div className={`p-2.5 rounded-lg border ${isDark ? 'bg-[#000000] border-neutral-800' : 'bg-slate-50 border-slate-300'}`}>
          <div className={`flex items-center gap-1 text-[10px] mb-1 ${isDark ? 'text-neutral-400' : 'text-slate-600'}`}>
            <FileCode className="w-3 h-3 text-amber-500" />
            <span>HASH SHA-256 (PAYLOAD)</span>
          </div>
          <div className={`font-bold truncate text-[11px] ${isDark ? 'text-neutral-200' : 'text-slate-900'}`}>{activeIncident.payloadHashSha256}</div>
          <div className={`text-[10px] mt-0.5 ${isDark ? 'text-neutral-400' : 'text-slate-600'}`}>{activeIncident.cveId}</div>
        </div>

        <div className={`p-2.5 rounded-lg border ${isDark ? 'bg-[#000000] border-neutral-800' : 'bg-slate-50 border-slate-300'}`}>
          <div className={`flex items-center gap-1 text-[10px] mb-1 ${isDark ? 'text-neutral-400' : 'text-slate-600'}`}>
            <Lock className="w-3 h-3 text-indigo-500" />
            <span>PUERTO & PROTOCOLO</span>
          </div>
          <div className={`font-bold ${isDark ? 'text-neutral-200' : 'text-slate-900'}`}>{activeIncident.networkProtocol}</div>
          <div className={`text-[10px] mt-0.5 ${isDark ? 'text-neutral-400' : 'text-slate-600'}`}>Puerto: {activeIncident.targetedPort}</div>
        </div>

        <div className={`p-2.5 rounded-lg border ${isDark ? 'bg-[#000000] border-neutral-800' : 'bg-slate-50 border-slate-300'}`}>
          <div className={`flex items-center gap-1 text-[10px] mb-1 ${isDark ? 'text-neutral-400' : 'text-slate-600'}`}>
            <Cpu className="w-3 h-3 text-emerald-500" />
            <span>TAXONOMÍA MITRE</span>
          </div>
          <div className="font-bold text-emerald-600 dark:text-emerald-500">{activeIncident.mitreTacticId}</div>
          <div className={`text-[10px] truncate mt-0.5 ${isDark ? 'text-neutral-400' : 'text-slate-600'}`}>{activeIncident.mitreTacticName}</div>
        </div>
      </div>

      {/* 4 MANDATORY PLAYBOOK GATES (HUMAN INTERVENTION STEPS) */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-2 text-xs font-mono">
        {/* Step 1: Investigation & Payload Capture */}
        <div
          className={`p-3 rounded-lg border transition-all ${
            currentStep > 1 || isContained
              ? 'bg-emerald-950/20 border-emerald-800/60 text-emerald-500 dark:text-emerald-400'
              : currentStep === 1
              ? 'bg-red-950/20 border-red-800/80 text-red-500 dark:text-red-300 ring-1 ring-red-500'
              : isDark
              ? 'bg-[#0d0f12] border-neutral-800 text-neutral-500'
              : 'bg-slate-100 border-slate-300 text-slate-600'
          }`}
        >
          <div className="flex justify-between items-center text-[10px] mb-1">
            <span className="font-bold">PASO 1: CAPTURA</span>
            {currentStep > 1 || isContained ? <CheckCircle2 className="w-3.5 h-3.5 text-emerald-500" /> : <Eye className="w-3.5 h-3.5 text-red-500" />}
          </div>
          <div className={`font-bold ${isDark ? 'text-neutral-200' : 'text-slate-900'}`}>INVESTIGACIÓN IoC</div>
          <div className={`text-[10px] mt-0.5 ${isDark ? 'text-neutral-400' : 'text-slate-600'}`}>Memoria volátil dump</div>
          {!isContained && currentStep === 1 && (
            <button
              onClick={handleStep1}
              className="mt-2 w-full py-1.5 px-2 rounded bg-red-600 hover:bg-red-500 text-white font-bold text-[10px] transition cursor-pointer"
            >
              Extraer IoCs (/investigar)
            </button>
          )}
        </div>

        {/* Step 2: Micro-segmentation & IP Drop */}
        <div
          className={`p-3 rounded-lg border transition-all ${
            currentStep > 2 || isContained
              ? 'bg-emerald-950/20 border-emerald-800/60 text-emerald-500 dark:text-emerald-400'
              : currentStep === 2
              ? isIsolating
                ? 'bg-amber-950/30 border-amber-600 text-amber-500 dark:text-amber-200 ring-2 ring-amber-500 shadow-lg'
                : 'bg-amber-950/20 border-amber-800/80 text-amber-500 dark:text-amber-300 ring-1 ring-amber-500'
              : isDark
              ? 'bg-[#0d0f12] border-neutral-800 text-neutral-500'
              : 'bg-slate-100 border-slate-300 text-slate-600'
          }`}
        >
          <div className="flex justify-between items-center text-[10px] mb-1">
            <span className="font-bold">PASO 2: AISLAMIENTO</span>
            {currentStep > 2 || isContained ? (
              <CheckCircle2 className="w-3.5 h-3.5 text-emerald-500" />
            ) : isIsolating ? (
              <Cpu className="w-3.5 h-3.5 text-amber-500 animate-spin" />
            ) : (
              <ShieldAlert className="w-3.5 h-3.5" />
            )}
          </div>
          <div className={`font-bold ${isDark ? 'text-neutral-200' : 'text-slate-900'}`}>MICRO-SEGMENTACIÓN</div>
          <div className={`text-[10px] mt-0.5 ${isDark ? 'text-neutral-400' : 'text-slate-600'}`}>eBPF XDP Ingress Hook</div>

          {/* Progressive Kernel Injection Animation */}
          {isIsolating && (
            <div className="mt-2 space-y-1.5">
              <div className="w-full bg-neutral-900 rounded-full h-1.5 overflow-hidden border border-neutral-800">
                <div
                  className="h-full bg-gradient-to-r from-amber-500 via-orange-400 to-emerald-400 transition-all duration-700 ease-out"
                  style={{
                    width: currentIsoStep === 1 ? '33%' : currentIsoStep === 2 ? '66%' : '100%',
                  }}
                />
              </div>
              <div className="text-[9px] font-mono text-amber-500 dark:text-amber-400 flex items-center gap-1.5 animate-pulse truncate font-bold">
                <span className="w-1.5 h-1.5 rounded-full bg-amber-400 animate-ping" />
                {currentIsoStep === 1 && 'Compilando eBPF Hook XDP...'}
                {currentIsoStep === 2 && 'Inyectando regla RAW iptables...'}
                {currentIsoStep >= 3 && 'Verificando corte TCP SYN...'}
              </div>
            </div>
          )}

          {!isContained && currentStep === 2 && !isIsolating && (
            <button
              onClick={handleStep2}
              className="mt-2 w-full py-1.5 px-2 rounded bg-amber-600 hover:bg-amber-500 text-white font-bold text-[10px] transition cursor-pointer flex items-center justify-center gap-1"
            >
              <Zap className="w-3 h-3" />
              <span>Aplicar DROP (/aislar_host)</span>
            </button>
          )}
        </div>

        {/* Step 3: Decoy Deployment */}
        <div
          className={`p-3 rounded-lg border transition-all ${
            currentStep > 3 || isContained
              ? 'bg-emerald-950/20 border-emerald-800/60 text-emerald-500 dark:text-emerald-400'
              : currentStep === 3
              ? 'bg-cyan-950/20 border-cyan-800/80 text-cyan-600 dark:text-cyan-300 ring-1 ring-cyan-500'
              : isDark
              ? 'bg-[#0d0f12] border-neutral-800 text-neutral-500'
              : 'bg-slate-100 border-slate-300 text-slate-600'
          }`}
        >
          <div className="flex justify-between items-center text-[10px] mb-1">
            <span className="font-bold">PASO 3: ENCLAVE</span>
            {currentStep > 3 || isContained ? <CheckCircle2 className="w-3.5 h-3.5 text-emerald-500" /> : <Radio className="w-3.5 h-3.5 text-cyan-500" />}
          </div>
          <div className={`font-bold ${isDark ? 'text-neutral-200' : 'text-slate-900'}`}>{archetype.badgeLabel.split(' ')[0]}</div>
          <div className={`text-[10px] mt-0.5 truncate ${isDark ? 'text-neutral-400' : 'text-slate-600'}`}>{archetype.countermeasureName}</div>
          {!isContained && currentStep === 3 && (
            <button
              onClick={handleStep3}
              className="mt-2 w-full py-1.5 px-2 rounded bg-cyan-600 hover:bg-cyan-500 text-white font-bold text-[10px] transition cursor-pointer"
            >
              Abrir Cuarentena (/crear_senuelo)
            </button>
          )}
        </div>

        {/* Step 4: Post-Incident Auditing & Operator Sign-off */}
        <div
          className={`p-3 rounded-lg border transition-all ${
            isContained
              ? 'bg-emerald-950/20 border-emerald-800/60 text-emerald-500 dark:text-emerald-400'
              : currentStep === 4
              ? 'bg-emerald-950/20 border-emerald-800/80 text-emerald-600 dark:text-emerald-300 ring-1 ring-emerald-500'
              : isDark
              ? 'bg-[#0d0f12] border-neutral-800 text-neutral-500'
              : 'bg-slate-100 border-slate-300 text-slate-600'
          }`}
        >
          <div className="flex justify-between items-center text-[10px] mb-1">
            <span className="font-bold">PASO 4: AUDITORÍA</span>
            {isContained ? <CheckCircle2 className="w-3.5 h-3.5 text-emerald-500" /> : <FileCheck className="w-3.5 h-3.5 text-emerald-500" />}
          </div>
          <div className={`font-bold ${isDark ? 'text-neutral-200' : 'text-slate-900'}`}>FIRMA DE DICTAMEN</div>
          <div className={`text-[10px] mt-0.5 ${isDark ? 'text-neutral-400' : 'text-slate-600'}`}>Validación: {currentUser}</div>
          {!isContained && currentStep === 4 && (
            <button
              onClick={handleStep4}
              className="mt-2 w-full py-1.5 px-2 rounded bg-emerald-600 hover:bg-emerald-500 text-white font-bold text-[10px] transition cursor-pointer"
            >
              Firmar y Resolver (/auditar)
            </button>
          )}
        </div>
      </div>

      {/* Terminal Kernel Log Snapshot */}
      <div
        className={`p-3 rounded-lg border font-mono text-[11px] max-h-24 overflow-y-auto space-y-1 ${
          isDark
            ? 'bg-[#000000] border-neutral-900 text-neutral-300'
            : 'bg-slate-900 border-slate-800 text-slate-200'
        }`}
      >
        <div className="text-[10px] text-neutral-400">LIVE KERNEL MITIGATION STREAM:</div>
        {terminalLogs.slice(-3).map((log, idx) => (
          <div key={idx} className="truncate">{log}</div>
        ))}
      </div>

      {/* Footer Navigation Bar */}
      <div
        className={`flex items-center justify-between pt-1 border-t text-xs font-mono ${
          isDark ? 'border-neutral-800/80' : 'border-slate-300'
        }`}
      >
        <span className={`text-[10px] ${isDark ? 'text-neutral-400' : 'text-slate-600'}`}>
          OPERADOR: <strong className={isDark ? 'text-neutral-200' : 'text-slate-900'}>{currentUser}</strong> • CASO: <strong className={isDark ? 'text-neutral-200' : 'text-slate-900'}>{activeIncident.id}</strong>
        </span>

        <button
          onClick={() => selectIncident(null)}
          className={`py-1.5 px-3 rounded-lg border transition flex items-center gap-1.5 cursor-pointer font-semibold ${
            isDark
              ? 'text-neutral-400 hover:text-white border-neutral-800'
              : 'text-slate-700 hover:text-slate-950 border-slate-300 bg-slate-100 hover:bg-slate-200'
          }`}
        >
          <ArrowLeft className="w-3 h-3" />
          <span>Volver a Vista Global</span>
        </button>
      </div>
    </div>
  );
};
