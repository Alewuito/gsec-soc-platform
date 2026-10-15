import React from 'react';
import { Radio, BookOpen, Terminal, Database } from 'lucide-react';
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
      className={`h-full rounded-md border flex flex-col justify-between overflow-hidden font-mono text-xs transition-colors ${
        isDark ? 'bg-[#1e1f20] border-[#3c4043] text-[#e8eaed]' : 'bg-[#ffffff] border-[#dadce0] text-[#202124]'
      }`}
    >
      {/* Panel Header */}
      <div
        className={`p-3 border-b flex items-center justify-between shrink-0 ${
          isDark ? 'border-[#3c4043] bg-[#282a2c]' : 'border-[#dadce0] bg-[#f8f9fa]'
        }`}
      >
        <div className="flex items-center gap-2">
          <Radio className={`w-3.5 h-3.5 ${isDark ? 'text-[#8ab4f8]' : 'text-[#1a73e8]'}`} />
          <span className="font-bold text-[11px] tracking-wider uppercase text-[#e8eaed]">
            Radio de Afectación & DFIR
          </span>
        </div>
        <span className="px-2 py-0.5 rounded text-[10px] font-mono border border-[#3c4043] bg-[#1e1f20] text-[#9aa0a6]">
          {incident.targetScope}
        </span>
      </div>

      {/* Main Content Area */}
      <div className="p-3 flex-1 overflow-y-auto space-y-2.5 leading-relaxed">
        {/* Target Entity Box */}
        <div className={`p-2.5 rounded border ${isDark ? 'bg-[#131314] border-[#3c4043]' : 'bg-[#f8f9fa] border-[#dadce0]'}`}>
          <div className="text-[10px] text-[#9aa0a6] font-bold uppercase">Activo Bajo Asedio:</div>
          <div className="font-bold text-xs text-[#e8eaed] mt-0.5">
            {incident.targetEntity}
          </div>
          <div className="text-[10px] text-[#9aa0a6] mt-0.5">
            {incident.affectedRegion}
          </div>
        </div>

        {/* Metrics Grid */}
        <div className="grid grid-cols-2 gap-2">
          <div className={`p-2 rounded border ${isDark ? 'bg-[#131314] border-[#3c4043]' : 'bg-[#f8f9fa] border-[#dadce0]'}`}>
            <div className="text-[9px] text-[#9aa0a6] font-semibold uppercase">Radio de Impacto:</div>
            <div className="font-bold text-sm text-[#e8eaed] mt-0.5">
              ~{incident.blastRadiusKm} km
            </div>
          </div>
          <div className={`p-2 rounded border ${isDark ? 'bg-[#131314] border-[#3c4043]' : 'bg-[#f8f9fa] border-[#dadce0]'}`}>
            <div className="text-[9px] text-[#9aa0a6] font-semibold uppercase">Activos en Riesgo:</div>
            <div className="font-bold text-sm text-[#e8eaed] mt-0.5">
              {incident.affectedAssetCount} endpoints
            </div>
          </div>
        </div>

        {/* Monitored Subnets */}
        <div className="space-y-1">
          <div className="text-[10px] text-[#9aa0a6] font-bold uppercase">Subredes Bajo Afectación:</div>
          <div className="text-[11px] text-[#e8eaed] font-semibold break-all">
            {incident.blastRadiusSubnets.join(', ')}
          </div>
        </div>

        {/* Operational Description */}
        <div className={`p-2.5 rounded border text-[11px] leading-relaxed ${
          isDark ? 'bg-[#282a2c]/60 border-[#3c4043] text-[#e8eaed]' : 'bg-[#f8f9fa] border-[#dadce0] text-[#202124]'
        }`}>
          {incident.blastRadiusDescription}
        </div>

        {/* DFIR Living-off-the-Land summary */}
        <div className={`p-2.5 rounded border space-y-1 ${
          isDark ? 'bg-[#131314] border-[#3c4043]' : 'bg-[#f8f9fa] border-[#dadce0]'
        }`}>
          <div className="text-[10px] text-[#9aa0a6] font-bold uppercase flex items-center justify-between">
            <span>Mecánica Evasiva:</span>
            <span className="text-[9px] text-[#8ab4f8] font-mono">0/72 VirusTotal</span>
          </div>
          <p className="text-[10px] text-[#9aa0a6] leading-normal">
            Tráfico encubierto sobre protocolo de aplicación. Mitigación mediante eBPF XDP en Netfilter RAW.
          </p>
        </div>
      </div>

      {/* Action Buttons Footer */}
      <div className={`p-2.5 border-t shrink-0 space-y-1.5 ${isDark ? 'border-[#3c4043] bg-[#282a2c]' : 'border-[#dadce0] bg-[#f8f9fa]'}`}>
        <button
          onClick={() => openDeepDossier(incident.id)}
          className={`w-full py-1.5 px-3 rounded border font-mono text-[11px] flex items-center justify-center gap-1.5 transition cursor-pointer ${
            isDark
              ? 'bg-[#1e1f20] hover:bg-[#3c4043] border-[#3c4043] text-[#e8eaed]'
              : 'bg-[#ffffff] hover:bg-[#f8f9fa] border-[#dadce0] text-[#202124]'
          }`}
        >
          <BookOpen className="w-3.5 h-3.5 text-[#9aa0a6]" />
          <span>EXPEDIENTE FORENSE & PAPERS</span>
        </button>

        {onOpenHunting && (
          <button
            onClick={() => onOpenHunting(incident.sourceIp)}
            className={`w-full py-1.5 px-3 rounded border font-mono text-[10px] flex items-center justify-center gap-1.5 transition cursor-pointer ${
              isDark
                ? 'bg-[#8ab4f8]/10 hover:bg-[#8ab4f8]/20 border-[#8ab4f8]/30 text-[#8ab4f8]'
                : 'bg-[#1a73e8]/10 hover:bg-[#1a73e8]/20 border-[#1a73e8]/30 text-[#1a73e8]'
            }`}
            title={`Correlacionar telemetría e histórico de ${incident.sourceIp} en DuckDB`}
          >
            <Database className="w-3.5 h-3.5 text-[#8ab4f8]" />
            <span>CORRELACIONAR IP ({incident.sourceIp})</span>
          </button>
        )}

        <button
          onClick={handleOpenTerminalPopout}
          className={`w-full py-1.5 px-3 rounded border font-mono text-[10px] flex items-center justify-center gap-1.5 transition cursor-pointer ${
            isDark
              ? 'bg-[#1e1f20] hover:bg-[#282a2c] border-[#3c4043] text-[#9aa0a6]'
              : 'bg-[#ffffff] hover:bg-[#f8f9fa] border-[#dadce0] text-[#5f6368]'
          }`}
          title="Abrir terminal de kernel eBPF en ventana independiente (Monitor 2)"
        >
          <Terminal className="w-3.5 h-3.5 text-[#9aa0a6]" />
          <span>TERMINAL KERNEL (PANTALLA 2)</span>
        </button>
      </div>
    </div>
  );
};
