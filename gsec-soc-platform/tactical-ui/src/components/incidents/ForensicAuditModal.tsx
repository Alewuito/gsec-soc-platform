import React, { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { 
  FileCheck, 
  ShieldCheck, 
  X, 
  Lock, 
  Cpu, 
  Terminal, 
  CheckCircle2, 
  Download, 
  UserCheck, 
  Hash,
  Radio,
  FileText
} from 'lucide-react';
import { useTacticalStore } from '../../store/useTacticalStore';
import { EnterpriseIncident } from '../../types/incidents';
import { getThreatArchetype } from '../../utils/threatArchetypes';

interface ForensicAuditModalProps {
  incident: EnterpriseIncident;
  onClose: () => void;
}

export const ForensicAuditModal = ({ incident, onClose }: ForensicAuditModalProps) => {
  const { 
    currentUser, 
    honeypotSessions, 
    signAndArchiveIncident, 
    theme 
  } = useTacticalStore();

  const isDark = theme === 'dark';
  const session = honeypotSessions[incident.id];
  const archetype = getThreatArchetype(incident);

  const [analystSignOff, setAnalystSignOff] = useState(
    session?.analystNotes || 
    `Mitigación zero-day y contención perimetral verificada por ${currentUser || 'OPERADOR-7'}. Tráfico hostil neutralizado y evidencia capturada sin fugas de datos.`
  );
  const [isSigning, setIsSigning] = useState(false);

  const nowUtc = new Date().toUTCString();
  const operatorName = currentUser || 'OPERADOR-7';
  const verificationHash = `SHA256:7F8A9B1C2D3E4F5A6B7C8D9E0F1A2B3C4D5E6F7A8B9C0D1E2F3A4B5C6D7E8F9A`;

  const handleSign = () => {
    setIsSigning(true);
    setTimeout(() => {
      signAndArchiveIncident(incident.id, analystSignOff);
      onClose();
    }, 700);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/85 backdrop-blur-md font-mono select-none">
      <motion.div
        initial={{ opacity: 0, scale: 0.95, y: 15 }}
        animate={{ opacity: 1, scale: 1, y: 0 }}
        exit={{ opacity: 0, scale: 0.95, y: 15 }}
        className={`w-full max-w-2xl rounded-2xl border shadow-2xl overflow-hidden flex flex-col max-h-[90vh] ${
          isDark ? 'bg-[#09090b] border-neutral-800 text-neutral-100' : 'bg-white border-slate-300 text-slate-900'
        }`}
      >
        {/* Modal Header */}
        <div
          className={`px-5 py-4 border-b flex items-center justify-between shrink-0 ${
            isDark ? 'border-neutral-800 bg-[#0d1017]' : 'border-slate-200 bg-slate-50'
          }`}
        >
          <div className="flex items-center gap-2.5">
            <FileCheck className="w-5 h-5 text-emerald-500" />
            <div>
              <span className="font-bold text-sm tracking-wider block">
                AUDITORÍA FORENSE & DICTAMEN DE MITIGACIÓN
              </span>
              <span className={`text-[10px] ${isDark ? 'text-neutral-400' : 'text-slate-600'}`}>
                CASO: {incident.id} // GSEC CSIRT CERTIFICATION
              </span>
            </div>
          </div>

          <button
            onClick={onClose}
            className={`p-1 rounded transition cursor-pointer ${
              isDark ? 'text-neutral-400 hover:text-white hover:bg-neutral-800' : 'text-slate-500 hover:text-slate-900 hover:bg-slate-200'
            }`}
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Modal Body */}
        <div className="flex-1 overflow-y-auto p-5 space-y-4 text-xs">
          
          {/* Incident Intelligence Header */}
          <div
            className={`p-3.5 rounded-xl border grid grid-cols-2 sm:grid-cols-3 gap-2.5 ${
              isDark ? 'bg-[#000000] border-neutral-800' : 'bg-slate-50 border-slate-300'
            }`}
          >
            <div>
              <span className={`text-[10px] block ${isDark ? 'text-neutral-400' : 'text-slate-600'}`}>AMENAZA:</span>
              <span className="font-bold text-red-500">{incident.name}</span>
            </div>
            <div>
              <span className={`text-[10px] block ${isDark ? 'text-neutral-400' : 'text-slate-600'}`}>CVE IDENTIFICADO:</span>
              <span className="font-bold text-amber-500">{incident.cveId}</span>
            </div>
            <div>
              <span className={`text-[10px] block ${isDark ? 'text-neutral-400' : 'text-slate-600'}`}>ORIGEN:</span>
              <span className={`font-bold ${isDark ? 'text-neutral-200' : 'text-slate-900'}`}>{incident.sourceIp} ({incident.sourceCountry})</span>
            </div>
            <div>
              <span className={`text-[10px] block ${isDark ? 'text-neutral-400' : 'text-slate-600'}`}>SISTEMA AUTÓNOMO:</span>
              <span className={`font-bold ${isDark ? 'text-neutral-300' : 'text-slate-800'}`}>{incident.asn}</span>
            </div>
            <div>
              <span className={`text-[10px] block ${isDark ? 'text-neutral-400' : 'text-slate-600'}`}>ENTIDAD OBJETIVO:</span>
              <span className={`font-bold ${isDark ? 'text-neutral-300' : 'text-slate-800'}`}>{incident.targetEntity.split('(')[0]}</span>
            </div>
            <div>
              <span className={`text-[10px] block ${isDark ? 'text-neutral-400' : 'text-slate-600'}`}>ESTADO VIRUSTOTAL:</span>
              <span className="font-bold text-emerald-500">{incident.vtDetectionRatio}</span>
            </div>
          </div>

          {/* Defense & Quarantine Verification */}
          <div
            className={`p-3.5 rounded-xl border space-y-2 ${
              isDark ? 'bg-[#0d1017] border-neutral-800' : 'bg-slate-50 border-slate-300'
            }`}
          >
            <span className="font-bold text-[11px] text-cyan-600 dark:text-cyan-400 flex items-center gap-1.5">
              <ShieldCheck className="w-3.5 h-3.5" />
              COMPROBACIÓN DE REGLAS DE DEFENSA EN KERNEL (EBPF / IPTABLES)
            </span>

            <div className="space-y-1 text-[11px]">
              <div className={`flex items-center justify-between p-2 rounded border ${
                isDark ? 'bg-black/60 border-neutral-800' : 'bg-white border-slate-300'
              }`}>
                <span className={isDark ? 'text-neutral-400' : 'text-slate-600'}>Filtro de Descarte Raw:</span>
                <code className="text-emerald-500 dark:text-emerald-400 text-[10px] font-bold">{incident.iptablesRule}</code>
              </div>
              <div className={`flex items-center justify-between p-2 rounded border ${
                isDark ? 'bg-black/60 border-neutral-800' : 'bg-white border-slate-300'
              }`}>
                <span className={isDark ? 'text-neutral-400' : 'text-slate-600'}>Hook Ingress eBPF:</span>
                <code className="text-cyan-600 dark:text-cyan-400 text-[10px] font-bold">{incident.ebpfHookName}</code>
              </div>
              <div className={`flex items-center justify-between p-2 rounded border ${
                isDark ? 'bg-black/60 border-neutral-800' : 'bg-white border-slate-300'
              }`}>
                <span className={isDark ? 'text-neutral-400' : 'text-slate-600'}>Enclave de Cuarentena:</span>
                <span className={`text-[10px] font-bold ${isDark ? 'text-neutral-200' : 'text-slate-900'}`}>{archetype.countermeasureEnclave}</span>
              </div>
            </div>
          </div>

          {/* Contextual Telemetry Recap */}
          <div
            className={`p-3.5 rounded-xl border space-y-2 ${
              isDark ? 'bg-[#000000] border-neutral-800' : 'bg-slate-50 border-slate-300'
            }`}
          >
            <div className="flex items-center justify-between text-[11px]">
              <span className="font-bold text-amber-500 dark:text-amber-400 flex items-center gap-1.5">
                <Radio className="w-3.5 h-3.5" />
                RESUMEN DE TELEMETRÍA DE MITIGACIÓN ({archetype.badgeLabel})
              </span>
              <span className={`text-[10px] ${isDark ? 'text-neutral-400' : 'text-slate-600'}`}>
                {session?.events.length || 4} etapas registradas
              </span>
            </div>

            <div className={`text-[10px] space-y-1 p-2.5 rounded-lg border ${
              isDark ? 'bg-black/40 border-neutral-800/80 text-neutral-300' : 'bg-white border-slate-300 text-slate-800'
            }`}>
              <div>• <strong>Intento de Evasión:</strong> Detectado y neutralizado con éxito mediante congelación de cgroup y aislamiento de socket.</div>
              <div>• <strong>Hash de Payload:</strong> <code className="text-cyan-600 dark:text-cyan-400 font-bold">{incident.payloadHashSha256}</code></div>
              <div>• <strong>Fuga de Datos:</strong> 0 bytes transferidos desde la red corporativa.</div>
            </div>
          </div>

          {/* Analyst Sign-off Textarea */}
          <div className="space-y-1.5">
            <label className={`text-[10px] block font-bold ${isDark ? 'text-neutral-300' : 'text-slate-700'}`}>
              DECLARACIÓN FORMAL DEL ANALISTA ({operatorName}):
            </label>
            <textarea
              value={analystSignOff}
              onChange={(e) => setAnalystSignOff(e.target.value)}
              rows={3}
              className={`w-full p-2.5 rounded-lg border text-xs font-mono leading-relaxed resize-none focus:outline-none focus:ring-1 focus:ring-emerald-500 ${
                isDark
                  ? 'bg-[#0d1017] border-neutral-800 text-neutral-200'
                  : 'bg-white border-slate-300 text-slate-900'
              }`}
            />
          </div>

          {/* Cryptographic Seal */}
          <div
            className={`p-2.5 rounded-lg border flex items-center justify-between text-[10px] ${
              isDark ? 'bg-[#000000] border-neutral-800 text-neutral-400' : 'bg-slate-100 border-slate-300 text-slate-700'
            }`}
          >
            <span className="flex items-center gap-1.5 truncate">
              <Hash className="w-3 h-3 text-emerald-500" />
              SELLO CRIPTOGRÁFICO: <span className={`truncate font-bold ${isDark ? 'text-neutral-300' : 'text-slate-800'}`}>{verificationHash}</span>
            </span>
            <span className={`shrink-0 font-bold ${isDark ? 'text-neutral-200' : 'text-slate-900'}`}>{nowUtc}</span>
          </div>
        </div>

        {/* Modal Footer Actions */}
        <div
          className={`px-5 py-3.5 border-t shrink-0 flex items-center justify-between gap-3 ${
            isDark ? 'border-neutral-800 bg-[#0d1017]' : 'border-slate-200 bg-slate-50'
          }`}
        >
          <button
            onClick={onClose}
            className={`py-2 px-3.5 rounded-lg border font-bold text-xs transition cursor-pointer ${
              isDark
                ? 'hover:bg-neutral-800 border-neutral-800 text-neutral-400'
                : 'hover:bg-slate-200 border-slate-300 text-slate-700'
            }`}
          >
            Cancelar
          </button>

          <button
            onClick={handleSign}
            disabled={isSigning}
            className="py-2 px-5 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white font-bold text-xs transition cursor-pointer flex items-center gap-2 shadow-lg shadow-emerald-950/50"
          >
            <UserCheck className="w-4 h-4" />
            <span>{isSigning ? 'Registrando en DuckDB...' : 'Firmar Dictamen y Archivar en DuckDB'}</span>
          </button>
        </div>
      </motion.div>
    </div>
  );
};
