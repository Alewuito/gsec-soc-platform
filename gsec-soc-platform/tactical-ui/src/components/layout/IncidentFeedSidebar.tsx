import { useState, useMemo } from 'react';
import { useTacticalStore } from '../../store/useTacticalStore';
import { ShieldAlert, ShieldCheck, ChevronRight, Search, Activity, Filter } from 'lucide-react';

interface IncidentFeedSidebarProps {
  width?: number;
}

export const IncidentFeedSidebar = ({ width = 380 }: IncidentFeedSidebarProps) => {
  const { incidents, selectIncident, openResolvedDossier, openDeepDossier, resolvedIncidents, theme } = useTacticalStore();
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
      className={`shrink-0 flex flex-col h-full overflow-hidden select-none z-20 border-l transition-colors duration-300 font-sans ${
        isDark
          ? 'bg-[#09090b]/95 border-neutral-800 text-neutral-100'
          : 'bg-white/95 border-slate-200 text-slate-900 shadow-xl'
      }`}
    >
      {/* Sidebar Header */}
      <div
        className={`p-3.5 border-b flex items-center justify-between ${
          isDark ? 'border-neutral-800' : 'border-slate-200'
        }`}
      >
        <div>
          <span className="font-mono text-xs font-bold tracking-wider uppercase block">
            Incident Feed // Global
          </span>
          <span className={`text-[10px] font-mono ${isDark ? 'text-neutral-500' : 'text-slate-500'}`}>
            {activeCount} activos // {containedCount} en cuarentena
          </span>
        </div>

        <div className="flex items-center gap-1.5 font-mono text-[10px]">
          <span className="w-2 h-2 rounded-full bg-[#ef4444] animate-pulse" />
          <span className={isDark ? 'text-neutral-400' : 'text-slate-600'}>TELEMETRIA VIVA</span>
        </div>
      </div>

      {/* Search & Filter Toolbar */}
      <div className={`p-2.5 border-b space-y-2 ${isDark ? 'border-neutral-800 bg-[#000000]/40' : 'border-slate-200 bg-slate-50'}`}>
        <div className="relative">
          <Search className={`w-3.5 h-3.5 absolute left-2.5 top-2.5 ${isDark ? 'text-neutral-500' : 'text-slate-400'}`} />
          <input
            type="text"
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            placeholder="Buscar por ID, pais o IP..."
            className={`w-full pl-8 pr-3 py-1.5 rounded-lg text-xs font-mono transition focus:outline-none ${
              isDark
                ? 'bg-[#000000] border border-neutral-800 text-neutral-100 placeholder-neutral-600 focus:border-neutral-600'
                : 'bg-white border border-slate-300 text-slate-900 placeholder-slate-400 focus:border-slate-500'
            }`}
          />
        </div>

        {/* Severity Filter Pills */}
        <div className="flex items-center gap-1 text-[10px] font-mono">
          <button
            onClick={() => setFilter('ALL')}
            className={`px-2 py-0.5 rounded cursor-pointer transition ${
              filter === 'ALL'
                ? isDark ? 'bg-neutral-200 text-neutral-900 font-bold' : 'bg-slate-900 text-white font-bold'
                : isDark ? 'bg-neutral-900 text-neutral-400 hover:text-white' : 'bg-slate-200 text-slate-700 hover:bg-slate-300'
            }`}
          >
            TODOS ({incidents.length})
          </button>
          <button
            onClick={() => setFilter('CRITICAL')}
            className={`px-2 py-0.5 rounded cursor-pointer transition ${
              filter === 'CRITICAL'
                ? 'bg-red-900 text-red-200 font-bold'
                : isDark ? 'bg-neutral-900 text-neutral-400 hover:text-red-300' : 'bg-slate-200 text-slate-700 hover:bg-slate-300'
            }`}
          >
            CRITICOS
          </button>
          <button
            onClick={() => setFilter('HIGH')}
            className={`px-2 py-0.5 rounded cursor-pointer transition ${
              filter === 'HIGH'
                ? 'bg-amber-900 text-amber-200 font-bold'
                : isDark ? 'bg-neutral-900 text-neutral-400 hover:text-amber-300' : 'bg-slate-200 text-slate-700 hover:bg-slate-300'
            }`}
          >
            ALTOS
          </button>
          <button
            onClick={() => setFilter('CONTAINED')}
            className={`px-2 py-0.5 rounded cursor-pointer transition ${
              filter === 'CONTAINED'
                ? 'bg-emerald-900 text-emerald-200 font-bold'
                : isDark ? 'bg-neutral-900 text-neutral-400 hover:text-emerald-300' : 'bg-slate-200 text-slate-700 hover:bg-slate-300'
            }`}
          >
            RESUELTOS ({containedCount})
          </button>
        </div>
      </div>

      {/* Incidents Feed List */}
      <div className="flex-1 overflow-y-auto p-2.5 space-y-2">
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
              className={`p-3 rounded-xl border transition cursor-pointer group flex flex-col justify-between space-y-1.5 shadow-sm ${
                isCont
                  ? isDark
                    ? 'bg-[#000000] border-neutral-900 opacity-60 hover:opacity-100 hover:border-neutral-700'
                    : 'bg-slate-50 border-slate-200 opacity-70 hover:opacity-100 hover:border-slate-300'
                  : isDark
                  ? 'bg-[#0e1015] hover:bg-[#14171f] border-neutral-800 hover:border-neutral-700'
                  : 'bg-white hover:bg-slate-50 border-slate-200 hover:border-slate-300'
              }`}
            >
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <span className={`font-mono text-xs font-bold ${isDark ? 'text-neutral-300' : 'text-slate-800'}`}>
                    {incident.id}
                  </span>
                  <span
                    className={`px-1.5 py-0.5 rounded text-[9px] font-mono font-bold tracking-wider uppercase ${
                      isCont
                        ? 'bg-emerald-950/80 text-emerald-400 border border-emerald-800/60'
                        : isCrit
                        ? 'bg-red-950/80 text-[#ef4444] border border-red-800/60'
                        : 'bg-amber-950/80 text-amber-400 border border-amber-800/60'
                    }`}
                  >
                    {isCont ? 'RESUELTO' : incident.severity}
                  </span>
                </div>

                <div className="flex items-center gap-1 text-[10px] font-mono">
                  {isCont ? (
                    <span className="text-emerald-500 flex items-center gap-1">
                      <ShieldCheck className="w-3 h-3" />
                      <span>DROP</span>
                    </span>
                  ) : (
                    <span className="text-red-500 flex items-center gap-1">
                      <ShieldAlert className="w-3 h-3" />
                      <span>ACTIVO</span>
                    </span>
                  )}
                </div>
              </div>

              {/* Title & Scope */}
              <div>
                <h4 className={`text-xs font-semibold line-clamp-1 transition ${isDark ? 'text-neutral-200 group-hover:text-white' : 'text-slate-900 group-hover:text-slate-950'}`}>
                  {incident.name}
                </h4>
                <p className={`text-[11px] font-mono mt-0.5 line-clamp-1 ${isDark ? 'text-neutral-400' : 'text-slate-600'}`}>
                  {incident.sourceLocation} ({incident.sourceCountry}) • {incident.domainTld}
                </p>
              </div>

              {/* Technical Details */}
              <div
                className={`flex items-center justify-between pt-1.5 border-t text-[10px] font-mono ${
                  isDark ? 'border-neutral-900 text-neutral-400' : 'border-slate-200 text-slate-600'
                }`}
              >
                <span>IP: {incident.sourceIp}</span>
                <div className="flex items-center gap-1.5">
                  <button
                    onClick={(e) => {
                      e.stopPropagation();
                      openDeepDossier(incident.id);
                    }}
                    className={`px-1.5 py-0.5 rounded text-[9px] font-bold border transition cursor-pointer flex items-center gap-1 ${
                      isDark
                        ? 'bg-neutral-900 border-neutral-700 text-cyan-400 hover:bg-neutral-800'
                        : 'bg-white border-slate-300 text-cyan-700 hover:bg-slate-100 shadow-sm'
                    }`}
                    title="Ver expediente forense técnico completo (Papers, IoCs y consultas DuckDB)"
                  >
                    Dossier
                  </button>
                  <span className={`flex items-center gap-1 transition ${isDark ? 'group-hover:text-neutral-200 text-neutral-400' : 'group-hover:text-slate-900 text-slate-600'}`}>
                    Inspeccionar
                    <ChevronRight className="w-3 h-3" />
                  </span>
                </div>
              </div>
            </div>
          );
        })}

        {filteredIncidents.length === 0 && (
          <div className={`text-center py-8 font-mono text-xs ${isDark ? 'text-neutral-600' : 'text-slate-600'}`}>
            No se encontraron incidentes con los filtros seleccionados.
          </div>
        )}
      </div>

      {/* Footer Status Bar */}
      <div
        className={`p-3 border-t flex items-center justify-between text-[10px] font-mono ${
          isDark ? 'border-neutral-800 bg-[#000000] text-neutral-400' : 'border-slate-200 bg-slate-100 text-slate-700'
        }`}
      >
        <span>GSEC UMA // NODE 4</span>
        <span className="flex items-center gap-1">
          <Activity className="w-3 h-3 text-emerald-500" />
          <span>TELEMETRIA ACTIVA</span>
        </span>
      </div>
    </aside>
  );
};
