import React from 'react';
import { Radio, BookOpen, Terminal, Layers, ShieldCheck, ExternalLink, Cpu, Database } from 'lucide-react';
import { EnterpriseIncident } from '../../types/incidents';
import { useTacticalStore } from '../../store/useTacticalStore';

interface IncidentScopePanelProps {
  incident: EnterpriseIncident;
  onOpenHunting?: (ip: string) => void;
}

export const IncidentScopePanel: React.FC<IncidentScopePanelProps> = ({ incident, onOpenHunting }) => {
  const { theme, openDeepDossier, currentUser } = useTacticalStore();
  const isDark = theme === 'dark';

  const handleOpenTerminalPopout = () => {
    const operator = currentUser || 'OPERADOR-7';
    const url = new URL(window.location.origin);
    url.searchParams.set('view', 'kernel-terminal');
    url.searchParams.set('incidentId', incident.id);
    url.searchParams.set('analyst', operator);
    window.open(
      url.toString(),
      `terminal_${incident.id}`,
      'toolbar=no,location=no,status=no,menubar=no,scrollbars=yes,resizable=yes,width=1400,height=900'
    );
  };

  return (
    <div
      className={`h-full rounded-xl border flex flex-col justify-between overflow-hidden font-mono text-xs transition-colors shadow-lg ${
        isDark ? 'bg-[#09090b] border-neutral-800 text-neutral-200' : 'bg-white border-slate-200 text-slate-800'
      }`}
    >
      {/* Panel Header */}
      <div
        className={`p-3 border-b flex items-center justify-between shrink-0 ${
          isDark ? 'border-neutral-800/80 bg-[#0d1015]' : 'border-slate-200 bg-slate-50'
        }`}
      >
        <div className="flex items-center gap-2">
          <Radio className="w-3.5 h-3.5 text-neutral-400" />
          <span className="font-bold text-[11px] tracking-wider uppercase text-neutral-100 dark:text-neutral-200">
            Radio de Afectación & DFIR
          </span>
        </div>
        <span className="px-2 py-0.5 rounded text-[9px] bg-neutral-800 text-neutral-300 border border-neutral-700 font-bold">
          {incident.targetScope}
        </span>
      </div>

      {/* Main Content Area */}
      <div className="p-3.5 flex-1 overflow-y-auto space-y-3.5 leading-relaxed">
        {/* Target Entity Box */}
        <div className={`p-2.5 rounded-lg border ${isDark ? 'bg-black/30 border-neutral-800/90' : 'bg-slate-50 border-slate-200'}`}>
          <div className="text-[10px] text-neutral-400 font-bold uppercase">Activo Bajo Asedio:</div>
          <div className="font-bold text-xs text-neutral-100 dark:text-neutral-100 mt-0.5">
            {incident.targetEntity}
          </div>
          <div className="text-[10px] text-neutral-400 mt-0.5">
            {incident.affectedRegion}
          </div>
        </div>

        {/* Metrics Grid */}
        <div className="grid grid-cols-2 gap-2">
          <div className={`p-2 rounded-lg border ${isDark ? 'bg-black/20 border-neutral-800' : 'bg-slate-50 border-slate-200'}`}>
            <div className="text-[9px] text-neutral-400 font-semibold uppercase">Radio de Impacto:</div>
            <div className="font-bold text-sm text-neutral-200 dark:text-neutral-100 mt-0.5">
              ~{incident.blastRadiusKm} km
            </div>
          </div>
          <div className={`p-2 rounded-lg border ${isDark ? 'bg-black/20 border-neutral-800' : 'bg-slate-50 border-slate-200'}`}>
            <div className="text-[9px] text-neutral-400 font-semibold uppercase">Activos en Riesgo:</div>
            <div className="font-bold text-sm text-neutral-200 dark:text-neutral-100 mt-0.5">
              {incident.affectedAssetCount} endpoints
            </div>
          </div>
        </div>

        {/* Monitored Subnets */}
        <div className="space-y-1">
          <div className="text-[10px] text-neutral-400 font-bold uppercase">Subredes Bajo Afectación:</div>
          <div className="text-[11px] text-neutral-300 dark:text-neutral-200 font-semibold break-all">
            {incident.blastRadiusSubnets.join(', ')}
          </div>
        </div>

        {/* Operational Description */}
        <div className={`p-2.5 rounded-lg border text-[11px] leading-relaxed ${
          isDark ? 'bg-neutral-900/30 border-neutral-800 text-neutral-300' : 'bg-slate-50 border-slate-200 text-slate-700'
        }`}>
          {incident.blastRadiusDescription}
        </div>

        {/* DFIR Living-off-the-Land summary */}
        <div className={`p-2.5 rounded-lg border space-y-1 ${
          isDark ? 'bg-black/20 border-neutral-800' : 'bg-slate-50 border-slate-200'
        }`}>
          <div className="text-[10px] text-neutral-400 font-bold uppercase flex items-center justify-between">
            <span>Mecánica Evasiva:</span>
            <span className="text-[9px] text-neutral-400 font-mono">0/72 VirusTotal</span>
          </div>
          <p className="text-[10px] text-neutral-400 leading-normal">
            Tráfico encubierto sobre protocolo de aplicación. Mitigación mediante eBPF XDP en Netfilter RAW.
          </p>
        </div>
      </div>

      {/* Action Buttons Footer */}
      <div className={`p-3 border-t shrink-0 space-y-2 ${isDark ? 'border-neutral-800 bg-[#0d1015]' : 'border-slate-200 bg-slate-50'}`}>
        <button
          onClick={() => openDeepDossier(incident.id)}
          className={`w-full py-2 px-3 rounded-lg border font-bold text-[11px] flex items-center justify-center gap-1.5 transition cursor-pointer ${
            isDark
              ? 'bg-neutral-800 hover:bg-neutral-700 border-neutral-700 text-neutral-100'
              : 'bg-slate-900 hover:bg-slate-800 border-slate-900 text-white shadow-sm'
          }`}
        >
          <BookOpen className="w-3.5 h-3.5 text-neutral-400" />
          <span>EXPEDIENTE FORENSE & PAPERS</span>
        </button>

        {onOpenHunting && (
          <button
            onClick={() => onOpenHunting(incident.sourceIp)}
            className={`w-full py-1.5 px-3 rounded-lg border font-bold text-[10px] flex items-center justify-center gap-1.5 transition cursor-pointer ${
              isDark
                ? 'bg-cyan-950/40 hover:bg-cyan-900/60 border-cyan-800/80 text-cyan-300'
                : 'bg-cyan-50 hover:bg-cyan-100 border-cyan-300 text-cyan-800 shadow-sm'
            }`}
            title={`Correlacionar telemetría e histórico de ${incident.sourceIp} en DuckDB`}
          >
            <Database className="w-3.5 h-3.5 text-cyan-400" />
            <span>CORRELACIONAR IP ({incident.sourceIp})</span>
          </button>
        )}

        <button
          onClick={handleOpenTerminalPopout}
          className={`w-full py-1.5 px-3 rounded-lg border font-semibold text-[10px] flex items-center justify-center gap-1.5 transition cursor-pointer ${
            isDark
              ? 'bg-neutral-900 hover:bg-neutral-800 border-neutral-800 text-neutral-300'
              : 'bg-white hover:bg-slate-100 border-slate-300 text-slate-700 shadow-sm'
          }`}
          title="Abrir terminal de kernel eBPF en ventana independiente (Monitor 2)"
        >
          <Terminal className="w-3.5 h-3.5 text-neutral-400" />
          <span>TERMINAL KERNEL (PANTALLA 2)</span>
        </button>
      </div>
    </div>
  );
};
