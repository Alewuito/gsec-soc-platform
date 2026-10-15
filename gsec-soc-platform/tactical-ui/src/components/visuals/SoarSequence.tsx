import { 
  Terminal, 
  CheckCircle2, 
  ShieldAlert, 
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

export const SoarSequence = ({ onResolve: _onResolve }: SoarSequenceProps) => {
  const { 
    selectedIncidentId, 
    incidents, 
    playbookSteps, 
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
      className={`p-3.5 rounded-md border transition-colors font-sans flex flex-col gap-3 select-none ${
        isDark ? 'bg-[#1e1f20] border-[#3c4043] text-[#e8eaed]' : 'bg-[#ffffff] border-[#dadce0] text-[#202124]'
      }`}
    >
      {/* Playbook Header */}
      <div
        className={`flex items-center justify-between border-b pb-2 ${
          isDark ? 'border-[#3c4043]' : 'border-[#dadce0]'
        }`}
      >
        <div className="flex items-center gap-2">
          <Terminal className={`w-3.5 h-3.5 ${isDark ? 'text-[#8ab4f8]' : 'text-[#1a73e8]'}`} />
          <span className="text-xs font-bold font-mono tracking-wider uppercase text-[#e8eaed]">
            Protocolo Forense // Mitigación Táctica por Etapas
          </span>
        </div>
        <div className="text-[10px] font-mono flex items-center gap-2">
          <span className={isDark ? 'text-[#9aa0a6]' : 'text-[#5f6368]'}>ESTADO:</span>
          <span
            className={`font-mono text-[10px] px-2 py-0.5 rounded border ${
              isContained
                ? 'border-[#81c995]/40 bg-[#81c995]/10 text-[#81c995]'
                : currentStep === 2
                ? 'border-[#fdd663]/40 bg-[#fdd663]/10 text-[#fdd663]'
                : 'border-[#f28b82]/40 bg-[#f28b82]/10 text-[#f28b82]'
            }`}
          >
            {isContained ? '[RESUELTO & ARCHIVADO]' : `[PASO ${currentStep} / 4 REQUERIDO]`}
          </span>
        </div>
      </div>

      {/* Forensic Intelligence Cards */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-2 text-xs font-mono">
        <div className={`p-2 rounded border ${isDark ? 'bg-[#131314] border-[#3c4043]' : 'bg-[#f8f9fa] border-[#dadce0]'}`}>
          <div className={`flex items-center gap-1 text-[10px] mb-1 ${isDark ? 'text-[#9aa0a6]' : 'text-[#5f6368]'}`}>
            <Network className="w-3 h-3 text-[#8ab4f8]" />
            <span>SISTEMA AUTÓNOMO</span>
          </div>
          <div className="font-bold text-[#f28b82]">{activeIncident.asn}</div>
          <div className={`text-[10px] truncate mt-0.5 ${isDark ? 'text-[#9aa0a6]' : 'text-[#5f6368]'}`}>{activeIncident.asnOrg}</div>
        </div>

        <div className={`p-2 rounded border ${isDark ? 'bg-[#131314] border-[#3c4043]' : 'bg-[#f8f9fa] border-[#dadce0]'}`}>
          <div className={`flex items-center gap-1 text-[10px] mb-1 ${isDark ? 'text-[#9aa0a6]' : 'text-[#5f6368]'}`}>
            <FileCode className="w-3 h-3 text-[#fdd663]" />
            <span>HASH SHA-256 (PAYLOAD)</span>
          </div>
          <div className={`font-bold truncate text-[11px] ${isDark ? 'text-[#e8eaed]' : 'text-[#202124]'}`}>{activeIncident.payloadHashSha256}</div>
          <div className={`text-[10px] mt-0.5 ${isDark ? 'text-[#9aa0a6]' : 'text-[#5f6368]'}`}>{activeIncident.cveId}</div>
        </div>

        <div className={`p-2 rounded border ${isDark ? 'bg-[#131314] border-[#3c4043]' : 'bg-[#f8f9fa] border-[#dadce0]'}`}>
          <div className={`flex items-center gap-1 text-[10px] mb-1 ${isDark ? 'text-[#9aa0a6]' : 'text-[#5f6368]'}`}>
            <Lock className="w-3 h-3 text-[#8ab4f8]" />
            <span>PUERTO & PROTOCOLO</span>
          </div>
          <div className={`font-bold ${isDark ? 'text-[#e8eaed]' : 'text-[#202124]'}`}>{activeIncident.networkProtocol}</div>
          <div className={`text-[10px] mt-0.5 ${isDark ? 'text-[#9aa0a6]' : 'text-[#5f6368]'}`}>Puerto: {activeIncident.targetedPort}</div>
        </div>

        <div className={`p-2 rounded border ${isDark ? 'bg-[#131314] border-[#3c4043]' : 'bg-[#f8f9fa] border-[#dadce0]'}`}>
          <div className={`flex items-center gap-1 text-[10px] mb-1 ${isDark ? 'text-[#9aa0a6]' : 'text-[#5f6368]'}`}>
            <Cpu className="w-3 h-3 text-[#81c995]" />
            <span>TAXONOMÍA MITRE</span>
          </div>
          <div className="font-bold text-[#81c995]">{activeIncident.mitreTacticId}</div>
          <div className={`text-[10px] truncate mt-0.5 ${isDark ? 'text-[#9aa0a6]' : 'text-[#5f6368]'}`}>{activeIncident.mitreTacticName}</div>
        </div>
      </div>

      {/* 4 MANDATORY PLAYBOOK GATES (PIPELINE CARDS) */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-2 text-xs font-mono">
        {/* Step 1: Investigation & Payload Capture */}
        <div
          className={`p-2.5 rounded border transition-all ${
            currentStep > 1 || isContained
              ? 'bg-[#131314] border-[#81c995]/40 text-[#81c995]'
              : currentStep === 1
              ? 'bg-[#282a2c] border-[#f28b82] text-[#f28b82]'
              : 'bg-[#131314] border-[#3c4043] text-[#5f6368]'
          }`}
        >
          <div className="flex justify-between items-center text-[10px] mb-1">
            <span className="font-bold flex items-center gap-1">
              <span className="w-4 h-4 rounded-full border border-current flex items-center justify-center text-[9px]">1</span>
              <span>CAPTURA</span>
            </span>
            {currentStep > 1 || isContained ? <CheckCircle2 className="w-3.5 h-3.5 text-[#81c995]" /> : <Eye className="w-3.5 h-3.5 text-[#f28b82]" />}
          </div>
          <div className={`font-bold ${isDark ? 'text-[#e8eaed]' : 'text-[#202124]'}`}>INVESTIGACIÓN IoC</div>
          <div className={`text-[10px] mt-0.5 ${isDark ? 'text-[#9aa0a6]' : 'text-[#5f6368]'}`}>Memoria volátil dump</div>
          {!isContained && currentStep === 1 && (
            <button
              onClick={handleStep1}
              className="mt-2 w-full py-1.5 px-2 rounded bg-[#f28b82] text-[#131314] font-bold text-[10px] transition cursor-pointer hover:opacity-90"
            >
              Extraer IoCs (/investigar)
            </button>
          )}
        </div>

        {/* Step 2: Micro-segmentation & IP Drop */}
        <div
          className={`p-2.5 rounded border transition-all ${
            currentStep > 2 || isContained
              ? 'bg-[#131314] border-[#81c995]/40 text-[#81c995]'
              : currentStep === 2
              ? isIsolating
                ? 'bg-[#282a2c] border-[#fdd663] text-[#fdd663]'
                : 'bg-[#282a2c] border-[#fdd663]/60 text-[#fdd663]'
              : 'bg-[#131314] border-[#3c4043] text-[#5f6368]'
          }`}
        >
          <div className="flex justify-between items-center text-[10px] mb-1">
            <span className="font-bold flex items-center gap-1">
              <span className="w-4 h-4 rounded-full border border-current flex items-center justify-center text-[9px]">2</span>
              <span>AISLAMIENTO</span>
            </span>
            {currentStep > 2 || isContained ? (
              <CheckCircle2 className="w-3.5 h-3.5 text-[#81c995]" />
            ) : isIsolating ? (
              <Cpu className="w-3.5 h-3.5 text-[#fdd663] animate-spin" />
            ) : (
              <ShieldAlert className="w-3.5 h-3.5" />
            )}
          </div>
          <div className={`font-bold ${isDark ? 'text-[#e8eaed]' : 'text-[#202124]'}`}>MICRO-SEGMENTACIÓN</div>
          <div className={`text-[10px] mt-0.5 ${isDark ? 'text-[#9aa0a6]' : 'text-[#5f6368]'}`}>eBPF XDP Ingress Hook</div>

          {/* Progressive Kernel Injection Animation */}
          {isIsolating && (
            <div className="mt-2 space-y-1.5">
              <div className="w-full bg-[#131314] rounded-full h-1.5 overflow-hidden border border-[#3c4043]">
                <div
                  className="h-full bg-[#fdd663] transition-all duration-700 ease-out"
                  style={{
                    width: currentIsoStep === 1 ? '33%' : currentIsoStep === 2 ? '66%' : '100%',
                  }}
                />
              </div>
              <div className="text-[9px] font-mono text-[#fdd663] flex items-center gap-1.5 animate-pulse truncate font-bold">
                <span className="w-1.5 h-1.5 rounded-full bg-[#fdd663] animate-ping" />
                {currentIsoStep === 1 && 'Compilando eBPF Hook XDP...'}
                {currentIsoStep === 2 && 'Inyectando regla RAW iptables...'}
                {currentIsoStep >= 3 && 'Verificando corte TCP SYN...'}
              </div>
            </div>
          )}

          {!isContained && currentStep === 2 && !isIsolating && (
            <button
              onClick={handleStep2}
              className="mt-2 w-full py-1.5 px-2 rounded bg-[#fdd663] text-[#131314] font-bold text-[10px] transition cursor-pointer flex items-center justify-center gap-1 hover:opacity-90"
            >
              <Zap className="w-3 h-3" />
              <span>Aplicar DROP (/aislar_host)</span>
            </button>
          )}
        </div>

        {/* Step 3: Decoy Deployment */}
        <div
          className={`p-2.5 rounded border transition-all ${
            currentStep > 3 || isContained
              ? 'bg-[#131314] border-[#81c995]/40 text-[#81c995]'
              : currentStep === 3
              ? 'bg-[#282a2c] border-[#8ab4f8] text-[#8ab4f8]'
              : 'bg-[#131314] border-[#3c4043] text-[#5f6368]'
          }`}
        >
          <div className="flex justify-between items-center text-[10px] mb-1">
            <span className="font-bold flex items-center gap-1">
              <span className="w-4 h-4 rounded-full border border-current flex items-center justify-center text-[9px]">3</span>
              <span>ENCLAVE</span>
            </span>
            {currentStep > 3 || isContained ? <CheckCircle2 className="w-3.5 h-3.5 text-[#81c995]" /> : <Radio className="w-3.5 h-3.5 text-[#8ab4f8]" />}
          </div>
          <div className={`font-bold ${isDark ? 'text-[#e8eaed]' : 'text-[#202124]'}`}>{archetype.badgeLabel.split(' ')[0]}</div>
          <div className={`text-[10px] mt-0.5 truncate ${isDark ? 'text-[#9aa0a6]' : 'text-[#5f6368]'}`}>{archetype.countermeasureName}</div>
          {!isContained && currentStep === 3 && (
            <button
              onClick={handleStep3}
              className="mt-2 w-full py-1.5 px-2 rounded bg-[#8ab4f8] text-[#131314] font-bold text-[10px] transition cursor-pointer hover:opacity-90"
            >
              Abrir Cuarentena (/crear_senuelo)
            </button>
          )}
        </div>

        {/* Step 4: Post-Incident Auditing & Operator Sign-off */}
        <div
          className={`p-2.5 rounded border transition-all ${
            isContained
              ? 'bg-[#131314] border-[#81c995]/40 text-[#81c995]'
              : currentStep === 4
              ? 'bg-[#282a2c] border-[#81c995] text-[#81c995]'
              : 'bg-[#131314] border-[#3c4043] text-[#5f6368]'
          }`}
        >
          <div className="flex justify-between items-center text-[10px] mb-1">
            <span className="font-bold flex items-center gap-1">
              <span className="w-4 h-4 rounded-full border border-current flex items-center justify-center text-[9px]">4</span>
              <span>AUDITORÍA</span>
            </span>
            {isContained ? <CheckCircle2 className="w-3.5 h-3.5 text-[#81c995]" /> : <FileCheck className="w-3.5 h-3.5 text-[#81c995]" />}
          </div>
          <div className={`font-bold ${isDark ? 'text-[#e8eaed]' : 'text-[#202124]'}`}>FIRMA DE DICTAMEN</div>
          <div className={`text-[10px] mt-0.5 ${isDark ? 'text-[#9aa0a6]' : 'text-[#5f6368]'}`}>Validación: {currentUser}</div>
          {!isContained && currentStep === 4 && (
            <button
              onClick={handleStep4}
              className="mt-2 w-full py-1.5 px-2 rounded bg-[#81c995] text-[#131314] font-bold text-[10px] transition cursor-pointer hover:opacity-90"
            >
              Firmar y Resolver (/auditar)
            </button>
          )}
        </div>
      </div>

      {/* Terminal Kernel Log Snapshot */}
      <div
        className={`p-2.5 rounded border font-mono text-[11px] max-h-24 overflow-y-auto space-y-1 ${
          isDark
            ? 'bg-[#131314] border-[#3c4043] text-[#9aa0a6]'
            : 'bg-[#f8f9fa] border-[#dadce0] text-[#5f6368]'
        }`}
      >
        <div className="text-[10px] text-[#5f6368] font-semibold">LIVE KERNEL MITIGATION STREAM:</div>
        {terminalLogs.slice(-3).map((log, idx) => (
          <div key={idx} className="truncate hover:text-[#e8eaed]">{log}</div>
        ))}
      </div>

      {/* Footer Navigation Bar */}
      <div
        className={`flex items-center justify-between pt-1 border-t text-xs font-mono ${
          isDark ? 'border-[#3c4043]' : 'border-[#dadce0]'
        }`}
      >
        <span className={`text-[10px] ${isDark ? 'text-[#9aa0a6]' : 'text-[#5f6368]'}`}>
          OPERADOR: <strong className={isDark ? 'text-[#e8eaed]' : 'text-[#202124]'}>{currentUser}</strong> • CASO: <strong className={isDark ? 'text-[#e8eaed]' : 'text-[#202124]'}>{activeIncident.id}</strong>
        </span>

        <button
          onClick={() => selectIncident(null)}
          className={`py-1 px-2.5 rounded border transition flex items-center gap-1.5 cursor-pointer text-[11px] font-mono ${
            isDark
              ? 'text-[#9aa0a6] hover:text-[#e8eaed] border-[#3c4043] bg-[#282a2c] hover:bg-[#3c4043]'
              : 'text-[#5f6368] hover:text-[#202124] border-[#dadce0] bg-[#f8f9fa] hover:bg-[#dadce0]'
          }`}
        >
          <ArrowLeft className="w-3 h-3" />
          <span>Volver a Vista Global</span>
          <span className="font-mono text-[10px] px-1 py-0.2 rounded border border-[#3c4043] bg-[#1e1f20] text-[#9aa0a6]">[ESC]</span>
        </button>
      </div>
    </div>
  );
};
