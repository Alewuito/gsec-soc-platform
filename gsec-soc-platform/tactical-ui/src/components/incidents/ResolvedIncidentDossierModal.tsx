import React, { useMemo } from 'react';
import { motion } from 'framer-motion';
import { 
  CheckCircle2, 
  ShieldCheck, 
  X, 
  Lock, 
  Download, 
  FileText, 
  Cpu, 
  Hash, 
  Terminal, 
  Radio, 
  ShieldAlert,
  Archive
} from 'lucide-react';
import { useTacticalStore } from '../../store/useTacticalStore';
import { EnterpriseIncident } from '../../types/incidents';
import { getThreatArchetype } from '../../utils/threatArchetypes';

interface ResolvedIncidentDossierModalProps {
  incident: EnterpriseIncident;
  onClose: () => void;
}

export const ResolvedIncidentDossierModal = ({ incident, onClose }: ResolvedIncidentDossierModalProps) => {
  const { fullDossiers, resolvedIncidents, theme } = useTacticalStore();
  const isDark = theme === 'dark';
  const archetype = getThreatArchetype(incident);

  const dossier = fullDossiers[incident.id];
  const resolvedInfo = resolvedIncidents.find((r) => r.incidentId === incident.id);

  const signedDate = dossier?.signedAt 
    ? new Date(dossier.signedAt).toUTCString() 
    : resolvedInfo?.resolvedAt 
    ? new Date(resolvedInfo.resolvedAt).toUTCString() 
    : new Date().toUTCString();

  const operator = dossier?.signedBy || resolvedInfo?.resolvedBy || 'OPERADOR-7';

  // Generate downloadable markdown
  const reportMarkdown = useMemo(() => {
    return `# EXPEDIENTE FORENSE INMUTABLE // GSEC SENTINEL
**ID Incidencia**: ${incident.id}
**Nombre**: ${incident.name}
**Estado**: RESUELTO & ARCHIVADO
**Firmado Por**: ${operator}
**Fecha UTC**: ${signedDate}
**CVE**: ${incident.cveId}
**Vector de Ataque**: ${incident.sourceIp} (${incident.sourceLocation}, ${incident.sourceCountry})
**ASN**: ${incident.asn} - ${incident.asnOrg}
**Hash SHA-256 (Payload)**: ${incident.payloadHashSha256}
**Reglas Enforced**: ${incident.iptablesRule} | Hook: ${incident.ebpfHookName}
**Enclave de Mitigación**: ${archetype.countermeasureEnclave}

---

## Dictamen Forense Firmado
${dossier?.analystNotes || 'Mitigación zero-day y contención perimetral verificada y sellada en registro DuckDB.'}

---
SELLO DE INTEGRIDAD: ${dossier?.integrityHash || 'SHA256:7F8A9B1C2D3E4F5A6B7C8D9E0F1A2B3C4D5E6F7A8B9C0D1E2F3A4B5C6D7E8F9A'}
`;
  }, [incident, dossier, operator, signedDate, archetype]);

  const handleDownload = () => {
    const blob = new Blob([reportMarkdown], { type: 'text/markdown;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `expediente-inmutable-${incident.id}.md`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/85 backdrop-blur-md font-mono select-none">
      <motion.div
        initial={{ opacity: 0, scale: 0.95, y: 15 }}
        animate={{ opacity: 1, scale: 1, y: 0 }}
        exit={{ opacity: 0, scale: 0.95, y: 15 }}
        className={`w-full max-w-3xl rounded-2xl border shadow-2xl overflow-hidden flex flex-col max-h-[90vh] ${
          isDark ? 'bg-[#09090b] border-neutral-800 text-neutral-100' : 'bg-white border-slate-300 text-slate-900'
        }`}
      >
        {/* Header */}
        <div
          className={`px-5 py-4 border-b flex items-center justify-between shrink-0 ${
            isDark ? 'border-neutral-800 bg-[#0d1017]' : 'border-slate-200 bg-slate-50'
          }`}
        >
          <div className="flex items-center gap-3">
            <Archive className="w-5 h-5 text-emerald-500" />
            <div>
              <span className="font-bold text-sm tracking-wider flex items-center gap-2">
                EXPEDIENTE DE INCIDENCIA RESUELTA
                <span className="px-2 py-0.5 rounded text-[10px] bg-emerald-950 text-emerald-400 border border-emerald-800 font-bold">
                  REGISTRO INMUTABLE
                </span>
              </span>
              <span className={`text-[10px] ${isDark ? 'text-neutral-400' : 'text-slate-600'}`}>
                CASO: {incident.id} // ARCHIVADO EN DUCKDB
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

        {/* Body */}
        <div className="flex-1 overflow-y-auto p-5 space-y-4 text-xs">
          
          {/* Status Watermark */}
          <div className={`p-3 rounded-xl border flex items-center justify-between ${
            isDark ? 'bg-emerald-950/20 border-emerald-800/80' : 'bg-emerald-50 border-emerald-300'
          }`}>
            <div className="flex items-center gap-2 text-emerald-600 dark:text-emerald-400 font-bold">
              <CheckCircle2 className="w-4 h-4" />
              <span>AMENAZA COMPLETAMENTE MITIGADA Y CONTENIDA</span>
            </div>
            <span className="text-[10px] text-emerald-600 dark:text-emerald-500 font-mono font-bold">
              FIRMA VALIDADA // SOLO LECTURA
            </span>
          </div>

          {/* 4 Completed Steps Visual Indicator */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 text-[10px]">
            <div className={`p-2.5 rounded-lg border flex flex-col gap-1 ${
              isDark ? 'bg-emerald-950/20 border-emerald-800/60 text-emerald-400' : 'bg-emerald-50/70 border-emerald-300 text-emerald-700'
            }`}>
              <div className="flex items-center justify-between">
                <span className="font-bold">PASO 1</span>
                <CheckCircle2 className="w-3.5 h-3.5" />
              </div>
              <div className={`font-bold ${isDark ? 'text-neutral-200' : 'text-slate-900'}`}>CAPTURA IoC</div>
              <div className={`text-[9px] truncate ${isDark ? 'text-neutral-400' : 'text-slate-600'}`}>{incident.payloadHashSha256.substring(0, 14)}...</div>
            </div>

            <div className={`p-2.5 rounded-lg border flex flex-col gap-1 ${
              isDark ? 'bg-emerald-950/20 border-emerald-800/60 text-emerald-400' : 'bg-emerald-50/70 border-emerald-300 text-emerald-700'
            }`}>
              <div className="flex items-center justify-between">
                <span className="font-bold">PASO 2</span>
                <CheckCircle2 className="w-3.5 h-3.5" />
              </div>
              <div className={`font-bold ${isDark ? 'text-neutral-200' : 'text-slate-900'}`}>MICRO-SEGMENTACIÓN</div>
              <div className={`text-[9px] ${isDark ? 'text-neutral-400' : 'text-slate-600'}`}>eBPF XDP DROP</div>
            </div>

            <div className={`p-2.5 rounded-lg border flex flex-col gap-1 ${
              isDark ? 'bg-emerald-950/20 border-emerald-800/60 text-emerald-400' : 'bg-emerald-50/70 border-emerald-300 text-emerald-700'
            }`}>
              <div className="flex items-center justify-between">
                <span className="font-bold">PASO 3</span>
                <CheckCircle2 className="w-3.5 h-3.5" />
              </div>
              <div className={`font-bold truncate ${isDark ? 'text-neutral-200' : 'text-slate-900'}`}>{archetype.badgeLabel.split(' ')[0]}</div>
              <div className={`text-[9px] truncate ${isDark ? 'text-neutral-400' : 'text-slate-600'}`}>{archetype.countermeasureEnclave.split(' ')[0]}</div>
            </div>

            <div className={`p-2.5 rounded-lg border flex flex-col gap-1 ${
              isDark ? 'bg-emerald-950/20 border-emerald-800/60 text-emerald-400' : 'bg-emerald-50/70 border-emerald-300 text-emerald-700'
            }`}>
              <div className="flex items-center justify-between">
                <span className="font-bold">PASO 4</span>
                <CheckCircle2 className="w-3.5 h-3.5" />
              </div>
              <div className={`font-bold ${isDark ? 'text-neutral-200' : 'text-slate-900'}`}>DICTAMEN AUDITORÍA</div>
              <div className={`text-[9px] ${isDark ? 'text-neutral-400' : 'text-slate-600'}`}>Firmado: {operator}</div>
            </div>
          </div>

          {/* Incident Forensic Profile */}
          <div
            className={`p-3.5 rounded-xl border grid grid-cols-2 sm:grid-cols-3 gap-2.5 ${
              isDark ? 'bg-[#000000] border-neutral-800' : 'bg-slate-50 border-slate-300'
            }`}
          >
            <div>
              <span className={`text-[10px] block ${isDark ? 'text-neutral-400' : 'text-slate-600'}`}>INCIDENCIA:</span>
              <span className={`font-bold ${isDark ? 'text-neutral-200' : 'text-slate-900'}`}>{incident.name}</span>
            </div>
            <div>
              <span className={`text-[10px] block ${isDark ? 'text-neutral-400' : 'text-slate-600'}`}>CVE IDENTIFICADO:</span>
              <span className="font-bold text-amber-500">{incident.cveId}</span>
            </div>
            <div>
              <span className={`text-[10px] block ${isDark ? 'text-neutral-400' : 'text-slate-600'}`}>IP ORIGEN:</span>
              <span className={`font-bold ${isDark ? 'text-neutral-300' : 'text-slate-800'}`}>{incident.sourceIp} ({incident.sourceCountry})</span>
            </div>
            <div>
              <span className={`text-[10px] block ${isDark ? 'text-neutral-400' : 'text-slate-600'}`}>SISTEMA AUTÓNOMO:</span>
              <span className={`font-bold ${isDark ? 'text-neutral-300' : 'text-slate-800'}`}>{incident.asn} ({incident.asnOrg})</span>
            </div>
            <div>
              <span className={`text-[10px] block ${isDark ? 'text-neutral-400' : 'text-slate-600'}`}>ENTIDAD OBJETIVO:</span>
              <span className={`font-bold ${isDark ? 'text-neutral-300' : 'text-slate-800'}`}>{incident.targetEntity}</span>
            </div>
            <div>
              <span className={`text-[10px] block ${isDark ? 'text-neutral-400' : 'text-slate-600'}`}>REGLA EN KERNEL:</span>
              <span className="font-bold text-cyan-600 dark:text-cyan-400 truncate block">{incident.iptablesRule}</span>
            </div>
          </div>

          {/* Signed Analyst Conclusions (Read-Only) */}
          <div
            className={`p-3.5 rounded-xl border space-y-2 ${
              isDark ? 'bg-[#0d1017] border-neutral-800' : 'bg-slate-50 border-slate-300'
            }`}
          >
            <div className="flex items-center justify-between text-[11px]">
              <span className="font-bold text-cyan-600 dark:text-cyan-400 flex items-center gap-1.5">
                <FileText className="w-3.5 h-3.5" />
                DICTAMEN FORENSE REGISTRADO (INMUTABLE)
              </span>
              <span className={`text-[10px] ${isDark ? 'text-neutral-400' : 'text-slate-600'}`}>
                Operador: <strong className={isDark ? 'text-neutral-200' : 'text-slate-900'}>{operator}</strong>
              </span>
            </div>

            <div className={`p-3 rounded-lg border text-[11px] leading-relaxed ${
              isDark ? 'bg-black/60 border-neutral-800 text-neutral-200' : 'bg-white border-slate-300 text-slate-800'
            }`}>
              {dossier?.analystNotes || 'Mitigación zero-day y contención perimetral verificada por el operador. Tráfico hostil neutralizado y evidencia capturada sin fugas de datos.'}
            </div>
          </div>

          {/* Cryptographic Integrity Seal */}
          <div
            className={`p-2.5 rounded-lg border flex items-center justify-between text-[10px] ${
              isDark ? 'bg-[#000000] border-neutral-800 text-neutral-400' : 'bg-slate-100 border-slate-300 text-slate-700'
            }`}
          >
            <span className="flex items-center gap-1.5 truncate">
              <Hash className="w-3 h-3 text-emerald-500" />
              INTEGRIDAD DUCKDB: <span className={`truncate font-bold ${isDark ? 'text-neutral-300' : 'text-slate-800'}`}>{dossier?.integrityHash || 'SHA256:7F8A9B1C2D3E4F5A6B7C8D9E0F1A2B3C4D5E6F7A8B9C0D1E2F3A4B5C6D7E8F9A'}</span>
            </span>
            <span className={`shrink-0 font-bold ${isDark ? 'text-neutral-200' : 'text-slate-900'}`}>{signedDate}</span>
          </div>
        </div>

        {/* Footer */}
        <div
          className={`px-5 py-3.5 border-t shrink-0 flex items-center justify-between gap-3 ${
            isDark ? 'border-neutral-800 bg-[#0d1017]' : 'border-slate-200 bg-slate-50'
          }`}
        >
          <button
            onClick={handleDownload}
            className={`py-2 px-4 rounded-lg border font-bold text-xs flex items-center gap-1.5 transition cursor-pointer ${
              isDark
                ? 'bg-neutral-800 hover:bg-neutral-700 border-neutral-700 text-neutral-200'
                : 'bg-slate-100 hover:bg-slate-200 border-slate-300 text-slate-800'
            }`}
          >
            <Download className="w-3.5 h-3.5 text-cyan-500" />
            <span>Descargar Expediente (.md)</span>
          </button>

          <button
            onClick={onClose}
            className={`py-2 px-5 rounded-lg font-bold text-xs transition cursor-pointer ${
              isDark 
                ? 'bg-neutral-800 hover:bg-neutral-700 border border-neutral-700 text-white' 
                : 'bg-slate-900 hover:bg-slate-800 text-white'
            }`}
          >
            Cerrar Expediente
          </button>
        </div>
      </motion.div>
    </div>
  );
};
