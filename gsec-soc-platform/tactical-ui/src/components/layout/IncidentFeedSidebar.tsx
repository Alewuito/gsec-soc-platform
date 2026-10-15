import { useState, useMemo } from 'react';
import { useTacticalStore } from '../../store/useTacticalStore';
import { ShieldAlert, ShieldCheck, ChevronRight, Search, Activity } from 'lucide-react';

interface IncidentFeedSidebarProps {
  width?: number;
}

export const IncidentFeedSidebar = ({ width = 380 }: IncidentFeedSidebarProps) => {
  const { incidents, selectIncident, openResolvedDossier, openDeepDossier, theme } = useTacticalStore();
  const isDark = theme === 'dark';

  const [filter, setFilter] = useState<'ALL' | 'CRITICAL' | 'HIGH' | 'CONTAINED'>('ALL');
  const [searchTerm, setSearchTerm] = useState('');

  const filteredIncidents = useMemo(() => {
    return incidents.filter((inc) => {
      const matchesSearch =
        inc.id.toLowerCase().includes(searchTerm.toLowerCase()) ||
        inc.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
        inc.sourceCountry.toLowerCase().includes(searchTerm.toLowerCase()) ||
        inc.sourceIp.includes(searchTerm);

      if (!matchesSearch) return false;

      if (filter === 'CRITICAL') return inc.severity === 'CRITICAL' && inc.quarantineStatus !== 'CONTAINED';
      if (filter === 'HIGH') return inc.severity === 'HIGH' && inc.quarantineStatus !== 'CONTAINED';
      if (filter === 'CONTAINED') return inc.quarantineStatus === 'CONTAINED';
      return true;
    });
  }, [incidents, filter, searchTerm]);

  const activeCount = incidents.filter((i) => i.quarantineStatus !== 'CONTAINED').length;
  const containedCount = incidents.filter((i) => i.quarantineStatus === 'CONTAINED').length;

  return (
    <aside
      style={{ width: `${width}px` }}
      className={`shrink-0 flex flex-col h-full overflow-hidden select-none z-20 border-l transition-colors font-sans ${
        isDark
          ? 'bg-[#1e1f20] border-[#3c4043] text-[#e8eaed]'
          : 'bg-[#ffffff] border-[#dadce0] text-[#202124]'
      }`}
    >
      {/* Sidebar Header */}
      <div
        className={`p-3 border-b flex items-center justify-between ${
          isDark ? 'border-[#3c4043]' : 'border-[#dadce0]'
        }`}
      >
        <div>
          <span className="font-mono text-xs font-bold tracking-wider uppercase block text-[#e8eaed]">
            Incident Feed // Global
          </span>
          <span className={`text-[10px] font-mono ${isDark ? 'text-[#9aa0a6]' : 'text-[#5f6368]'}`}>
            {activeCount} activos // {containedCount} en cuarentena
          </span>
        </div>

        <div className="flex items-center gap-1.5 font-mono text-[10px]">
          <span className="w-2 h-2 rounded-full bg-[#f28b82] animate-pulse" />
          <span className={isDark ? 'text-[#9aa0a6]' : 'text-[#5f6368]'}>TELEMETRÍA VIVA</span>
        </div>
      </div>

      {/* Search & Filter Toolbar */}
      <div className={`p-2.5 border-b space-y-2 ${isDark ? 'border-[#3c4043] bg-[#282a2c]/50' : 'border-[#dadce0] bg-[#f8f9fa]'}`}>
        <div className="relative">
          <Search className={`w-3.5 h-3.5 absolute left-2.5 top-2.5 ${isDark ? 'text-[#9aa0a6]' : 'text-[#5f6368]'}`} />
          <input
            type="text"
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            placeholder="Buscar por ID, país o IP..."
            className={`w-full pl-8 pr-3 py-1.5 rounded text-xs font-mono transition focus:outline-none ${
              isDark
                ? 'bg-[#131314] border border-[#3c4043] text-[#e8eaed] placeholder-[#5f6368] focus:border-[#8ab4f8]'
                : 'bg-[#ffffff] border border-[#dadce0] text-[#202124] placeholder-[#9aa0a6] focus:border-[#1a73e8]'
            }`}
          />
        </div>

        {/* Severity Filter Badges */}
        <div className="flex items-center gap-1 text-[10px] font-mono">
          <button
            onClick={() => setFilter('ALL')}
            className={`px-2 py-0.5 rounded cursor-pointer transition border ${
              filter === 'ALL'
                ? isDark
                  ? 'border-[#8ab4f8] bg-[#8ab4f8]/10 text-[#8ab4f8] font-bold'
                  : 'border-[#1a73e8] bg-[#1a73e8]/10 text-[#1a73e8] font-bold'
                : isDark
                ? 'border-[#3c4043] bg-[#282a2c] text-[#9aa0a6] hover:text-[#e8eaed]'
                : 'border-[#dadce0] bg-[#ffffff] text-[#5f6368] hover:text-[#202124]'
            }`}
          >
            TODOS ({incidents.length})
          </button>
          <button
            onClick={() => setFilter('CRITICAL')}
            className={`px-2 py-0.5 rounded cursor-pointer transition border ${
              filter === 'CRITICAL'
                ? 'border-[#f28b82] bg-[#f28b82]/10 text-[#f28b82] font-bold'
                : isDark
                ? 'border-[#3c4043] bg-[#282a2c] text-[#9aa0a6] hover:text-[#f28b82]'
                : 'border-[#dadce0] bg-[#ffffff] text-[#5f6368] hover:text-[#d93025]'
            }`}
          >
            CRÍTICOS
          </button>
          <button
            onClick={() => setFilter('HIGH')}
            className={`px-2 py-0.5 rounded cursor-pointer transition border ${
              filter === 'HIGH'
                ? 'border-[#fdd663] bg-[#fdd663]/10 text-[#fdd663] font-bold'
                : isDark
                ? 'border-[#3c4043] bg-[#282a2c] text-[#9aa0a6] hover:text-[#fdd663]'
                : 'border-[#dadce0] bg-[#ffffff] text-[#5f6368] hover:text-[#f29900]'
            }`}
          >
            ALTOS
          </button>
          <button
            onClick={() => setFilter('CONTAINED')}
            className={`px-2 py-0.5 rounded cursor-pointer transition border ${
              filter === 'CONTAINED'
                ? 'border-[#81c995] bg-[#81c995]/10 text-[#81c995] font-bold'
                : isDark
                ? 'border-[#3c4043] bg-[#282a2c] text-[#9aa0a6] hover:text-[#81c995]'
                : 'border-[#dadce0] bg-[#ffffff] text-[#5f6368] hover:text-[#1e8e3e]'
            }`}
          >
            RESUELTOS ({containedCount})
          </button>
        </div>
      </div>

      {/* Incidents Feed List */}
      <div className="flex-1 overflow-y-auto p-2 space-y-2">
        {filteredIncidents.map((incident) => {
          const isCont = incident.quarantineStatus === 'CONTAINED';
          const isCrit = incident.severity === 'CRITICAL';

          return (
            <div
              key={incident.id}
              onClick={() => {
                if (isCont) {
                  openResolvedDossier(incident.id);
                } else {
                  selectIncident(incident.id);
                }
              }}
              className={`p-2.5 rounded-md border transition cursor-pointer group flex flex-col justify-between space-y-1.5 ${
                isCont
                  ? isDark
                    ? 'bg-[#131314] border-[#3c4043] opacity-60 hover:opacity-100 hover:border-[#81c995]'
                    : 'bg-[#f8f9fa] border-[#dadce0] opacity-70 hover:opacity-100 hover:border-[#1e8e3e]'
                  : isDark
                  ? 'bg-[#282a2c] hover:bg-[#3c4043]/60 border-[#3c4043] hover:border-[#8ab4f8]'
                  : 'bg-[#ffffff] hover:bg-[#f8f9fa] border-[#dadce0] hover:border-[#1a73e8]'
              }`}
            >
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <span className={`font-mono text-xs font-bold ${isDark ? 'text-[#e8eaed]' : 'text-[#202124]'}`}>
                    {incident.id}
                  </span>
                  <span
                    className={`px-1.5 py-0.5 rounded text-[9px] font-mono font-bold tracking-wider uppercase border ${
                      isCont
                        ? 'border-[#81c995]/30 bg-[#81c995]/10 text-[#81c995]'
                        : isCrit
                        ? 'border-[#f28b82]/30 bg-[#f28b82]/10 text-[#f28b82]'
                        : 'border-[#fdd663]/30 bg-[#fdd663]/10 text-[#fdd663]'
                    }`}
                  >
                    {isCont ? 'RESUELTO' : incident.severity}
                  </span>
                </div>

                <div className="flex items-center gap-1 text-[10px] font-mono">
                  {isCont ? (
                    <span className="text-[#81c995] flex items-center gap-1">
                      <ShieldCheck className="w-3 h-3" />
                      <span>DROP</span>
                    </span>
                  ) : (
                    <span className="text-[#f28b82] flex items-center gap-1">
                      <ShieldAlert className="w-3 h-3" />
                      <span>ACTIVO</span>
                    </span>
                  )}
                </div>
              </div>

              {/* Title & Scope */}
              <div>
                <h4 className={`text-xs font-medium line-clamp-1 transition ${isDark ? 'text-[#e8eaed] group-hover:text-[#8ab4f8]' : 'text-[#202124] group-hover:text-[#1a73e8]'}`}>
                  {incident.name}
                </h4>
                <p className={`text-[11px] font-mono mt-0.5 line-clamp-1 ${isDark ? 'text-[#9aa0a6]' : 'text-[#5f6368]'}`}>
                  {incident.sourceLocation} ({incident.sourceCountry}) • {incident.domainTld}
                </p>
              </div>

              {/* Technical Details */}
              <div
                className={`flex items-center justify-between pt-1.5 border-t text-[10px] font-mono ${
                  isDark ? 'border-[#3c4043] text-[#9aa0a6]' : 'border-[#dadce0] text-[#5f6368]'
                }`}
              >
                <span>IP: {incident.sourceIp}</span>
                <div className="flex items-center gap-1.5">
                  <button
                    onClick={(e) => {
                      e.stopPropagation();
                      openDeepDossier(incident.id);
                    }}
                    className={`px-1.5 py-0.5 rounded text-[9px] font-mono border transition cursor-pointer flex items-center gap-1 ${
                      isDark
                        ? 'bg-[#1e1f20] border-[#3c4043] text-[#8ab4f8] hover:bg-[#3c4043]'
                        : 'bg-[#ffffff] border-[#dadce0] text-[#1a73e8] hover:bg-[#f8f9fa]'
                    }`}
                    title="Ver expediente forense técnico completo (Papers, IoCs y consultas DuckDB)"
                  >
                    Dossier
                  </button>
                  <span className={`flex items-center gap-1 transition ${isDark ? 'group-hover:text-[#e8eaed] text-[#9aa0a6]' : 'group-hover:text-[#202124] text-[#5f6368]'}`}>
                    Inspeccionar
                    <ChevronRight className="w-3 h-3" />
                  </span>
                </div>
              </div>
            </div>
          );
        })}

        {filteredIncidents.length === 0 && (
          <div className={`text-center py-8 font-mono text-xs ${isDark ? 'text-[#5f6368]' : 'text-[#9aa0a6]'}`}>
            No se encontraron incidentes con los filtros seleccionados.
          </div>
        )}
      </div>

      {/* Footer Status Bar */}
      <div
        className={`p-2.5 border-t flex items-center justify-between text-[10px] font-mono ${
          isDark ? 'border-[#3c4043] bg-[#131314] text-[#9aa0a6]' : 'border-[#dadce0] bg-[#f8f9fa] text-[#5f6368]'
        }`}
      >
        <span>GSEC UMA // NODE 4</span>
        <span className="flex items-center gap-1">
          <Activity className="w-3 h-3 text-[#81c995]" />
          <span>TELEMETRÍA ACTIVA</span>
        </span>
      </div>
    </aside>
  );
};
