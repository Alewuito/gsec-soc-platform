import { useState, useEffect, useRef } from 'react';
import { useTacticalStore } from '../../store/useTacticalStore';
import { SargentinAvatar } from './SargentinAvatar';
import { 
  Send, 
  ShieldAlert, 
  Minimize2,
  Maximize2,
  Terminal,
  FileCheck
} from 'lucide-react';

interface ReconBotProps {
  isMissionActive?: boolean;
  targetReached?: boolean;
  onStartMission?: () => void;
  onResetMission?: () => void;
}

export const ReconBot = ({
  isMissionActive = false,
  targetReached = true,
  onStartMission,
  onResetMission,
}: ReconBotProps) => {
  const { 
    selectedIncidentId,
    incidents,
    chatHistories,
    addChatMessage,
    playbookSteps,
    executePlaybookAction,
    theme,
  } = useTacticalStore();

  const isDark = theme === 'dark';
  const [inputMessage, setInputMessage] = useState('');
  const [isBotOpen, setIsBotOpen] = useState(true);
  const toggleBot = () => setIsBotOpen((prev) => !prev);
  const chatContainerRef = useRef<HTMLDivElement>(null);

  const activeIncident = incidents.find((i) => i.id === selectedIncidentId) || incidents[0];
  const currentStep = playbookSteps[activeIncident.id] || 1;
  const isContained = activeIncident.quarantineStatus === 'CONTAINED';
  const messages = chatHistories[activeIncident.id] || [];

  // Compute Sargentin Visor state
  const visorState = isContained
    ? 'RESOLVED'
    : currentStep >= 4
    ? 'NOMINAL' // Decoy active & threat diverted: calm nominal visor
    : currentStep === 2 || currentStep === 3
    ? 'PROCESSING'
    : 'CRISIS';

  // Auto-scroll chat to bottom
  useEffect(() => {
    if (chatContainerRef.current) {
      chatContainerRef.current.scrollTop = chatContainerRef.current.scrollHeight;
    }
  }, [messages.length]);

  const handleSendMessage = (textToSend?: string) => {
    const text = (textToSend || inputMessage).trim();
    if (!text) return;

    const time = new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
    const userMsg = { sender: 'user' as const, text, time };
    addChatMessage(activeIncident.id, userMsg);

    const lower = text.toLowerCase();

    // 4 Slash Commands from the Playbook
    if (lower.startsWith('/investigar') || lower.includes('investigar') || lower.includes('capturar payload')) {
      executePlaybookAction(activeIncident.id, 'investigate');
    } else if (lower.startsWith('/aislar_host') || lower.startsWith('/bloquear_ip') || lower.includes('aislar') || lower.includes('bloquear')) {
      executePlaybookAction(activeIncident.id, 'isolate');
    } else if (lower.startsWith('/crear_senuelo') || lower.includes('senuelo') || lower.includes('señuelo') || lower.includes('honeypot')) {
      executePlaybookAction(activeIncident.id, 'decoy');
    } else if (lower.startsWith('/auditar') || lower.includes('auditar') || lower.includes('firmar')) {
      executePlaybookAction(activeIncident.id, 'audit');
    } else if (lower.includes('origen') || lower.includes('donde') || lower.includes('dónde')) {
      setTimeout(() => {
        const botTime = new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
        addChatMessage(activeIncident.id, {
          sender: 'bot',
          text: `Origen confirmado en ${activeIncident.sourceLocation} (${activeIncident.sourceCountry}). IP: ${activeIncident.sourceIp} en ${activeIncident.asn}. Dominio: ${activeIncident.domainTld}.`,
          time: botTime,
        });
      }, 300);
    } else if (lower.includes('virustotal') || lower.includes('vt') || lower.includes('0/72')) {
      setTimeout(() => {
        const botTime = new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
        addChatMessage(activeIncident.id, {
          sender: 'bot',
          text: `Telemetria VirusTotal: ${activeIncident.vtDetectionRatio}. Al ser un zero-day no catalogado, no existen firmas. Hash: ${activeIncident.payloadHashSha256}.`,
          time: botTime,
        });
      }, 300);
    } else {
      setTimeout(() => {
        const botTime = new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
        addChatMessage(activeIncident.id, {
          sender: 'bot',
          text: `Comando recibido: "${text}". Playbook activo en Paso ${currentStep}. Utilice /investigar, /aislar_host, /crear_senuelo o /auditar.`,
          time: botTime,
        });
      }, 300);
    }

    setInputMessage('');
  };

  // Collapsed View
  if (!isBotOpen) {
    return (
      <div
        className={`w-full border rounded-2xl p-3 flex items-center justify-between select-none font-mono ${
          isDark ? 'bg-[#09090b] border-neutral-800 text-neutral-100' : 'bg-white border-slate-200 text-slate-900 shadow-md'
        }`}
      >
        <div className="flex items-center gap-2.5">
          <SargentinAvatar state={visorState} size="sm" showHudFrame={false} />
          <div>
            <span className="font-semibold text-xs">CHRONICLE SECOPS COPILOT</span>
            <span className={`text-[10px] block ${isDark ? 'text-neutral-500' : 'text-slate-600'}`}>
              Canal: {activeIncident.id} ({activeIncident.sourceCountry})
            </span>
          </div>
        </div>

        <button
          onClick={toggleBot}
          className={`px-2.5 py-1.5 rounded-lg text-xs transition flex items-center gap-1.5 cursor-pointer ${
            isDark ? 'bg-neutral-800 hover:bg-neutral-700 text-neutral-300' : 'bg-slate-100 hover:bg-slate-200 text-slate-800'
          }`}
        >
          <Maximize2 className="w-3 h-3" />
          <span>Desplegar</span>
        </button>
      </div>
    );
  }

  return (
    <div
      className={`w-full flex flex-col h-full border rounded-2xl p-3.5 shadow-xl select-none font-sans transition-colors duration-300 ${
        isDark ? 'bg-[#09090b] border-neutral-800 text-neutral-100' : 'bg-white border-slate-200 text-slate-900 shadow-md'
      }`}
    >
      {/* SARGENTIN DYNAMIC HUD VISOR HEADER */}
      <div className={`flex items-center justify-between pb-2 border-b ${isDark ? 'border-neutral-800' : 'border-slate-200'}`}>
        <div className="flex items-center gap-3">
          <SargentinAvatar state={visorState} size="sm" showHudFrame={false} />
          <div>
            <div className="flex items-center gap-2">
              <span className="font-bold text-xs font-mono">CHRONICLE SECOPS COPILOT</span>
              <span
                className={`px-1.5 py-0.5 rounded text-[9px] font-mono font-bold ${
                  visorState === 'RESOLVED'
                    ? 'bg-emerald-950 text-emerald-400 border border-emerald-800'
                    : visorState === 'PROCESSING'
                    ? 'bg-amber-950 text-amber-400 border border-amber-800'
                    : 'bg-red-950 text-red-400 border border-red-800'
                }`}
              >
                {visorState}
              </span>
            </div>
            <span className={`text-[10px] font-mono block ${isDark ? 'text-neutral-500' : 'text-slate-600'}`}>
              ASISTENTE SOC // CANAL {activeIncident.id}
            </span>
          </div>
        </div>

        <button
          onClick={toggleBot}
          className={`p-1.5 rounded-lg transition cursor-pointer ${
            isDark ? 'hover:bg-neutral-800 text-neutral-500 hover:text-neutral-300' : 'hover:bg-slate-100 text-slate-500 hover:text-slate-800'
          }`}
          title="Minimizar panel"
        >
          <Minimize2 className="w-3.5 h-3.5" />
        </button>
      </div>

      {/* Target Dossier */}
      <div className={`mt-2.5 p-2 rounded-lg border font-mono text-xs ${isDark ? 'bg-[#000000] border-neutral-800' : 'bg-slate-50 border-slate-200'}`}>
        <div className="flex items-center justify-between text-[10px] mb-1">
          <span className={isDark ? 'text-neutral-400' : 'text-slate-600'}>ORIGEN FIJADO: {activeIncident.sourceLocation}</span>
          <span className="text-red-500 font-bold">{activeIncident.sourceIp}</span>
        </div>
        <div className={`flex items-center justify-between text-[10px] ${isDark ? 'text-neutral-500' : 'text-slate-600'}`}>
          <span>CVE: {activeIncident.cveId}</span>
          <span>TLD: {activeIncident.domainTld.split(' ')[0]}</span>
        </div>
      </div>

      {/* Chat Messages Container: flex-1 fills all vertical space without gaps */}
      <div 
        ref={chatContainerRef}
        className="flex-1 min-h-0 overflow-y-auto space-y-2 my-2 pr-1"
      >
        {messages.map((msg, idx) => (
          <div
            key={idx}
            className={`flex flex-col ${
              msg.sender === 'user' ? 'items-end' : 'items-start'
            }`}
          >
            <div
              className={`max-w-[90%] p-2 rounded-xl text-xs font-mono leading-relaxed ${
                msg.sender === 'user'
                  ? isDark ? 'bg-neutral-200 text-neutral-900 font-semibold' : 'bg-slate-900 text-white font-medium'
                  : isDark ? 'bg-neutral-900 text-neutral-200 border border-neutral-800' : 'bg-slate-100 text-slate-800 border border-slate-200'
              }`}
            >
              {msg.text}
            </div>
            <span className={`text-[9px] mt-0.5 px-1 font-mono ${isDark ? 'text-neutral-500' : 'text-slate-400'}`}>
              {msg.time}
            </span>
          </div>
        ))}
      </div>

      {/* Bottom Dock: 4 Action Quick Buttons + Message Input Form (Flush at bottom, zero empty space) */}
      <div className={`mt-auto shrink-0 pt-2 border-t space-y-2 ${isDark ? 'border-neutral-800' : 'border-slate-200'}`}>
        <div className="flex items-center gap-1 overflow-x-auto text-[10px] font-mono">
          <button
            onClick={() => handleSendMessage('/investigar')}
            className={`px-2 py-1 rounded transition cursor-pointer border shrink-0 ${
              currentStep === 1
                ? 'bg-red-900/60 border-red-700 text-red-200 font-bold'
                : isDark ? 'bg-neutral-900 text-neutral-400 border-neutral-800 hover:text-white' : 'bg-slate-100 text-slate-700 border-slate-300'
            }`}
            title="Paso 1: Captura de memoria volátil y extracción de IoCs"
          >
            /investigar
          </button>
          <button
            onClick={() => handleSendMessage('/aislar_host')}
            className={`px-2 py-1 rounded transition cursor-pointer border shrink-0 ${
              currentStep === 2
                ? 'bg-amber-900/60 border-amber-700 text-amber-200 font-bold'
                : isDark ? 'bg-neutral-900 text-neutral-400 border-neutral-800 hover:text-white' : 'bg-slate-100 text-slate-700 border-slate-300'
            }`}
            title="Paso 2: Aplicar regla iptables DROP y micro-segmentación"
          >
            /aislar_host
          </button>
          <button
            onClick={() => handleSendMessage('/crear_senuelo')}
            className={`px-2 py-1 rounded transition cursor-pointer border shrink-0 ${
              currentStep === 3
                ? 'bg-cyan-900/60 border-cyan-700 text-cyan-200 font-bold'
                : isDark ? 'bg-neutral-900 text-neutral-400 border-neutral-800 hover:text-white' : 'bg-slate-100 text-slate-700 border-slate-300'
            }`}
            title="Paso 3: Desplegar honeypot señuelo para capturar exfiltración"
          >
            /crear_senuelo
          </button>
          <button
            onClick={() => handleSendMessage('/auditar')}
            className={`px-2 py-1 rounded transition cursor-pointer border shrink-0 ${
              currentStep === 4
                ? 'bg-emerald-900/60 border-emerald-700 text-emerald-200 font-bold'
                : isDark ? 'bg-neutral-900 text-neutral-400 border-neutral-800 hover:text-white' : 'bg-slate-100 text-slate-700 border-slate-300'
            }`}
            title="Paso 4: Auditoría y firma de dictamen para archivar"
          >
            /auditar
          </button>
        </div>

        <form
          onSubmit={(e) => {
            e.preventDefault();
            handleSendMessage();
          }}
          className="flex items-center gap-2"
        >
          <input
            type="text"
            value={inputMessage}
            onChange={(e) => setInputMessage(e.target.value)}
            placeholder={`Comando para ${activeIncident.id} (/investigar, /aislar...)...`}
            className={`flex-1 px-3 py-2 rounded-lg text-xs font-mono transition focus:outline-none ${
              isDark
                ? 'bg-[#000000] border border-neutral-800 text-neutral-100 placeholder-neutral-600 focus:border-neutral-600'
                : 'bg-slate-50 border border-slate-300 text-slate-900 placeholder-slate-400 focus:border-slate-500'
            }`}
          />
          <button
            type="submit"
            className={`p-2 rounded-lg transition cursor-pointer shrink-0 ${
              isDark ? 'bg-neutral-200 text-neutral-900 hover:bg-white' : 'bg-slate-900 text-white hover:bg-slate-800'
            }`}
            title="Enviar orden"
          >
            <Send className="w-3.5 h-3.5" />
          </button>
        </form>
      </div>
    </div>
  );
};
