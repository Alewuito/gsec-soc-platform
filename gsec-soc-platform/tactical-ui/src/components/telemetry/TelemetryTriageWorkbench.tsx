import React, { useState, useMemo } from 'react';
import { 
  Filter, Search, AlertTriangle, Shield, CheckCircle2, 
  Clock, User, Server, Database, MessageSquare, Send, 
  Lock, RefreshCw, ChevronLeft, ChevronRight, Download
} from 'lucide-react';
import { useTacticalStore } from '../../store/useTacticalStore';

export interface TelemetryEvent {
  id: string;
  timestamp: string;
  source: 'proxy' | 'edr' | 'winsec' | 'dbaudit' | 'firewall' | 'dns';
  user: string;
  host: string;
  action: string;
  details: string;
  severity: 'CRITICAL' | 'HIGH' | 'MEDIUM' | 'INFO';
}

export interface SecurityAlert {
  id: string;
  title: string;
  status: 'nueva' | 'en_investigacion' | 'cerrada';
  severity: 'CRITICAL' | 'HIGH' | 'MEDIUM';
  timestamp: string;
  host: string;
  user: string;
  notes: Array<{ author: string; timestamp: string; text: string }>;
}

const INITIAL_EVENTS: TelemetryEvent[] = [
  {
    id: 'EVT-1001',
    timestamp: '2026-09-11T07:17:02Z',
    source: 'proxy',
    user: 'lgarcia',
    host: 'ws-mal-017',
    action: 'HTTP_GET_DOWNLOAD',
    details: 'Descarga de PoC_CVE-2026-4418.zip desde research-collab-share.example (203.0.113.88)',
    severity: 'CRITICAL',
  },
  {
    id: 'EVT-1002',
    timestamp: '2026-09-11T07:19:03Z',
    source: 'edr',
    user: 'lgarcia',
    host: 'ws-mal-017',
    action: 'PROCESS_SPAWN',
    details: 'Ejecucion de PoC_CVE-2026-4418.sln.lnk -> powershell.exe descarga wupdsvc.dll',
    severity: 'CRITICAL',
  },
  {
    id: 'EVT-1003',
    timestamp: '2026-09-11T07:20:00Z',
    source: 'proxy',
    user: 'lgarcia',
    host: 'ws-mal-017',
    action: 'BEACONING_POST',
    details: 'POST https://api.telemetry-sync.example/api/v2/telemetry/8c0eca2f0371 (Beacon inicial cada 30m)',
    severity: 'HIGH',
  },
  {
    id: 'EVT-1004',
    timestamp: '2026-09-11T07:35:00Z',
    source: 'edr',
    user: 'lgarcia',
    host: 'ws-mal-017',
    action: 'LSASS_ACCESS',
    details: 'rundll32.exe sobre lsass.exe con mascara GrantedAccess=0x1010 (Extraccion de credenciales adm_lab)',
    severity: 'CRITICAL',
  },
  {
    id: 'EVT-1005',
    timestamp: '2026-09-17T00:45:00Z',
    source: 'winsec',
    user: 'adm_lab',
    host: 'srv-files-01',
    action: 'LOGON_TYPE_3',
    details: 'Event 4624 tipo 3 acceso SMB desde 10.10.21.17 con cuenta privilegiada adm_lab',
    severity: 'CRITICAL',
  },
  {
    id: 'EVT-1006',
    timestamp: '2026-09-17T01:02:35Z',
    source: 'edr',
    user: 'adm_lab',
    host: 'srv-files-01',
    action: 'FILE_READ',
    details: 'notepad.exe abre D:\\Datos\\Plataformas\\scripts\\backup_intel.ps1 (Credenciales de svc_intel_backup)',
    severity: 'CRITICAL',
  },
  {
    id: 'EVT-1007',
    timestamp: '2026-09-21T02:00:00Z',
    source: 'dbaudit',
    user: 'svc_intel_backup',
    host: 'db-intel-01',
    action: 'DB_EXFIL_SELECT',
    details: 'SELECT * FROM intel.case_intel en lotes de 5000 registros (Total: 184.230 registros extraidos)',
    severity: 'CRITICAL',
  },
  {
    id: 'EVT-1008',
    timestamp: '2026-09-21T03:45:00Z',
    source: 'proxy',
    user: 'svc_intel_backup',
    host: 'srv-files-01',
    action: 'HTTP_PUT_EXFIL',
    details: '276 peticiones PUT de 5 MB a files.cloudbox-storage.example/b/gl-cc/crypt_cache.7z (1.38 GB)',
    severity: 'CRITICAL',
  },
  {
    id: 'EVT-1009',
    timestamp: '2026-09-24T14:10:00Z',
    source: 'dbaudit',
    user: 'pnavarrol',
    host: 'ws-int-044',
    action: 'UNASSIGNED_QUERY',
    details: 'Consulta TLP:RED a persona objetivo T-2048771 sin caso asignado (Detectado via VISTA_MUY_INTERESANTE)',
    severity: 'MEDIUM',
  },
  {
    id: 'EVT-1010',
    timestamp: '2026-10-05T02:30:00Z',
    source: 'edr',
    user: 'adm_lab',
    host: 'srv-files-01',
    action: 'SERVICE_INSTALL',
    details: 'Event 7045 servicio MalakaSvc instalando C:\\Windows\\malaka_svc.exe (Ransomware en 25 hosts)',
    severity: 'CRITICAL',
  },
  {
    id: 'EVT-1011',
    timestamp: '2026-10-05T02:58:00Z',
    source: 'firewall',
    user: 'adm_lab',
    host: 'fw-core-01',
    action: 'NETWORK_QUARANTINE',
    details: 'Regla Deny-Quarantine-VLAN21-22 bloquea propagacion lateral hacia srv-portal-01',
    severity: 'HIGH',
  },
];

const INITIAL_ALERTS: SecurityAlert[] = [
  {
    id: 'ALERT-01',
    title: 'Exfiltración Masiva de Inteligencia TLP:RED (1.38 GB)',
    status: 'en_investigacion',
    severity: 'CRITICAL',
    timestamp: '2026-09-21T03:45:00Z',
    host: 'srv-files-01',
    user: 'svc_intel_backup',
    notes: [
      { author: 'analista', timestamp: '2026-10-15T09:10:00Z', text: 'Se confirman 276 lotes PUT hacia files.cloudbox-storage.example.' },
      { author: 'responsable', timestamp: '2026-10-15T09:45:00Z', text: 'Notificacion preliminar AEPD redactada bajo Art. 33 RGPD.' }
    ]
  },
  {
    id: 'ALERT-02',
    title: 'Compromiso Inicial Paciente Cero // Spear-Phishing CVE-2026-4418',
    status: 'nueva',
    severity: 'CRITICAL',
    timestamp: '2026-09-11T07:17:02Z',
    host: 'ws-mal-017',
    user: 'lgarcia',
    notes: [
      { author: 'analista', timestamp: '2026-10-15T08:30:00Z', text: 'PoC malicioso descargado por investigadora Lucia Garcia.' }
    ]
  },
  {
    id: 'ALERT-03',
    title: 'Volcado de Proceso LSASS y Robo de adm_lab',
    status: 'en_investigacion',
    severity: 'CRITICAL',
    timestamp: '2026-09-11T07:35:00Z',
    host: 'ws-mal-017',
    user: 'adm_lab',
    notes: []
  },
  {
    id: 'ALERT-04',
    title: 'Propagación de Ransomware Malaka Locker (25 hosts)',
    status: 'en_investigacion',
    severity: 'CRITICAL',
    timestamp: '2026-10-05T02:30:00Z',
    host: 'srv-files-01',
    user: 'adm_lab',
    notes: [
      { author: 'responsable', timestamp: '2026-10-15T10:00:00Z', text: 'VLAN 21 y 22 aisladas. Reinstalacion de 25 estaciones en curso.' }
    ]
  },
  {
    id: 'ALERT-05',
    title: 'Acceso no asignado a Inteligencia TLP:RED (VISTA_MUY_INTERESANTE)',
    status: 'nueva',
    severity: 'MEDIUM',
    timestamp: '2026-09-24T14:10:00Z',
    host: 'ws-int-044',
    user: 'pnavarrol',
    notes: []
  }
];

export const TelemetryTriageWorkbench: React.FC = () => {
  const { currentUser } = useTacticalStore();
  
  // Detect role robustly (handles 'analista', 'ANALISTA', 'responsable', 'RESPONSABLE')
  const userRole: 'analista' | 'responsable' = useMemo(() => {
    const clean = (currentUser || '').trim().toLowerCase();
    return clean === 'responsable' ? 'responsable' : 'analista';
  }, [currentUser]);

  // 4 Filters State (Enunciado Reto 2)
  const [filterUser, setFilterUser] = useState<string>('');
  const [filterHost, setFilterHost] = useState<string>('');
  const [filterSource, setFilterSource] = useState<string>('ALL');
  const [filterFrom, setFilterFrom] = useState<string>('2026-09-11');
  const [filterTo, setFilterTo] = useState<string>('2026-10-06');

  // Search & Pagination State
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [currentPage, setCurrentPage] = useState<number>(1);
  const itemsPerPage = 8;

  // Alerts & Triage State
  const [alerts, setAlerts] = useState<SecurityAlert[]>(INITIAL_ALERTS);
  const [selectedAlertId, setSelectedAlertId] = useState<string>('ALERT-01');
  const [newNoteText, setNewNoteText] = useState<string>('');

  const selectedAlert = useMemo(
    () => alerts.find((a) => a.id === selectedAlertId) || alerts[0],
    [alerts, selectedAlertId]
  );

  // Filtered Telemetry Events
  const filteredEvents = useMemo(() => {
    return INITIAL_EVENTS.filter((evt) => {
      if (filterUser && !evt.user.toLowerCase().includes(filterUser.toLowerCase())) return false;
      if (filterHost && !evt.host.toLowerCase().includes(filterHost.toLowerCase())) return false;
      if (filterSource !== 'ALL' && evt.source !== filterSource) return false;
      if (filterFrom && evt.timestamp.substring(0, 10) < filterFrom) return false;
      if (filterTo && evt.timestamp.substring(0, 10) > filterTo) return false;
      if (searchQuery) {
        const q = searchQuery.toLowerCase();
        const matches = 
          evt.details.toLowerCase().includes(q) ||
          evt.action.toLowerCase().includes(q) ||
          evt.id.toLowerCase().includes(q);
        if (!matches) return false;
      }
      return true;
    });
  }, [filterUser, filterHost, filterSource, filterFrom, filterTo, searchQuery]);

  // Pagination calculation
  const totalPages = Math.ceil(filteredEvents.length / itemsPerPage) || 1;
  const paginatedEvents = useMemo(() => {
    const start = (currentPage - 1) * itemsPerPage;
    return filteredEvents.slice(start, start + itemsPerPage);
  }, [filteredEvents, currentPage]);

  // Handle Alert Status Change with Strict RBAC
  const handleStatusChange = (alertId: string, newStatus: 'nueva' | 'en_investigacion' | 'cerrada') => {
    if (newStatus === 'cerrada' && userRole !== 'responsable') {
      alert('Accion denegada: El cierre formal de incidentes requiere aprobacion del Responsable de Guardia.');
      return;
    }

    setAlerts((prev) =>
      prev.map((a) => {
        if (a.id === alertId) {
          return { ...a, status: newStatus };
        }
        return a;
      })
    );
  };

  // Add Case Note
  const handleAddNote = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newNoteText.trim()) return;

    const note = {
      author: userRole,
      timestamp: new Date().toISOString(),
      text: newNoteText.trim(),
    };

    setAlerts((prev) =>
      prev.map((a) => {
        if (a.id === selectedAlertId) {
          return { ...a, notes: [...a.notes, note] };
        }
        return a;
      })
    );
    setNewNoteText('');
  };

  // Reset Filters
  const handleResetFilters = () => {
    setFilterUser('');
    setFilterHost('');
    setFilterSource('ALL');
    setFilterFrom('2026-09-11');
    setFilterTo('2026-10-06');
    setSearchQuery('');
    setCurrentPage(1);
  };

  return (
    <div className="w-full flex-1 p-3 lg:p-4 flex flex-col gap-3 font-sans max-w-[1720px] mx-auto select-none">
      
      {/* Top Banner: Status & Context */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between pb-2 border-b border-[#3c4043] gap-2">
        <div className="flex items-center gap-2">
          <div className="w-2.5 h-2.5 rounded-full bg-[#8ab4f8] animate-pulse" />
          <h2 className="text-xs font-mono font-bold uppercase tracking-wider text-[#e8eaed]">
            Consola Operativa // Telemetria, Triaje & Notas de Caso (Reto 2)
          </h2>
          <span className="text-[10px] font-mono px-2 py-0.5 rounded border border-[#3c4043] bg-[#282a2c] text-[#9aa0a6]">
            [9.15M EVENTOS INDEXADOS]
          </span>
        </div>

        <div className="flex items-center gap-2 font-mono text-[11px]">
          <span className="text-[#9aa0a6]">ROL ACTIVO:</span>
          <span className={`px-2 py-0.5 rounded font-bold border ${
            userRole === 'responsable' 
              ? 'bg-[#81c995]/10 border-[#81c995]/40 text-[#81c995]' 
              : 'bg-[#8ab4f8]/10 border-[#8ab4f8]/40 text-[#8ab4f8]'
          }`}>
            {userRole === 'responsable' ? 'RESPONSABLE (LEAD)' : 'ANALISTA SOC (TIER-2)'}
          </span>
        </div>
      </div>

      {/* Main Grid: Telemetry Explorer (Left 8 cols) + Alert Triage & Notes (Right 4 cols) */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-3 items-stretch min-h-[640px]">
        
        {/* ===================================================================
            COLUMNA IZQUIERDA (8 COLS): EXPLORADOR CON 4 FILTROS Y TABLA
            =================================================================== */}
        <div className="lg:col-span-8 flex flex-col gap-2.5 rounded-md border border-[#3c4043] bg-[#1e1f20] p-3">
          
          {/* Header & Global Search */}
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <Filter className="w-4 h-4 text-[#8ab4f8]" />
              <span className="font-mono text-xs font-bold text-[#e8eaed] uppercase tracking-wider">
                Filtros de Telemetria Forense
              </span>
            </div>

            <div className="flex items-center gap-2">
              <div className="relative">
                <Search className="w-3.5 h-3.5 absolute left-2 top-2 text-[#9aa0a6]" />
                <input
                  type="text"
                  placeholder="Buscar texto en eventos..."
                  value={searchQuery}
                  onChange={(e) => {
                    setSearchQuery(e.target.value);
                    setCurrentPage(1);
                  }}
                  className="pl-7 pr-2 py-1 text-[11px] font-mono rounded border border-[#3c4043] bg-[#131314] text-[#e8eaed] focus:outline-none focus:border-[#8ab4f8] w-48 sm:w-64"
                />
              </div>

              <button
                onClick={handleResetFilters}
                className="px-2 py-1 rounded border border-[#3c4043] bg-[#282a2c] text-[#9aa0a6] hover:text-[#e8eaed] hover:bg-[#3c4043] font-mono text-[11px] flex items-center gap-1 cursor-pointer"
                title="Reiniciar todos los filtros"
              >
                <RefreshCw className="w-3 h-3" />
                <span className="hidden sm:inline">LIMPIAR</span>
              </button>
            </div>
          </div>

          {/* 4 FILTROS OBLIGATORIOS (user, host, source, from/to) */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 p-2.5 rounded border border-[#3c4043] bg-[#131314]/80">
            {/* 1. Filtro Usuario */}
            <div>
              <label className="block text-[10px] font-mono text-[#9aa0a6] uppercase mb-1 flex items-center gap-1">
                <User className="w-3 h-3 text-[#8ab4f8]" /> Usuario (user)
              </label>
              <input
                type="text"
                placeholder="ej. lgarcia, adm_lab"
                value={filterUser}
                onChange={(e) => {
                  setFilterUser(e.target.value);
                  setCurrentPage(1);
                }}
                className="w-full px-2 py-1 text-[11px] font-mono rounded border border-[#3c4043] bg-[#1e1f20] text-[#e8eaed] focus:outline-none focus:border-[#8ab4f8]"
              />
            </div>

            {/* 2. Filtro Equipo / Host */}
            <div>
              <label className="block text-[10px] font-mono text-[#9aa0a6] uppercase mb-1 flex items-center gap-1">
                <Server className="w-3 h-3 text-[#8ab4f8]" /> Equipo (host)
              </label>
              <input
                type="text"
                placeholder="ej. ws-mal-017, srv-files-01"
                value={filterHost}
                onChange={(e) => {
                  setFilterHost(e.target.value);
                  setCurrentPage(1);
                }}
                className="w-full px-2 py-1 text-[11px] font-mono rounded border border-[#3c4043] bg-[#1e1f20] text-[#e8eaed] focus:outline-none focus:border-[#8ab4f8]"
              />
            </div>

            {/* 3. Filtro Origen / Source */}
            <div>
              <label className="block text-[10px] font-mono text-[#9aa0a6] uppercase mb-1 flex items-center gap-1">
                <Database className="w-3 h-3 text-[#8ab4f8]" /> Origen (source)
              </label>
              <select
                value={filterSource}
                onChange={(e) => {
                  setFilterSource(e.target.value);
                  setCurrentPage(1);
                }}
                className="w-full px-2 py-1 text-[11px] font-mono rounded border border-[#3c4043] bg-[#1e1f20] text-[#e8eaed] focus:outline-none focus:border-[#8ab4f8] cursor-pointer"
              >
                <option value="ALL">TODOS LOS ORIGENES</option>
                <option value="proxy">proxy (Web & C2)</option>
                <option value="edr">edr (Procesos & EDR)</option>
                <option value="winsec">winsec (Eventos 4624/7045)</option>
                <option value="dbaudit">dbaudit (DuckDB Audit)</option>
                <option value="firewall">firewall (Trafico de Red)</option>
              </select>
            </div>

            {/* 4. Filtro Rango Temporal (from / to) */}
            <div>
              <label className="block text-[10px] font-mono text-[#9aa0a6] uppercase mb-1 flex items-center gap-1">
                <Clock className="w-3 h-3 text-[#8ab4f8]" /> Rango Temporal (from/to)
              </label>
              <div className="flex items-center gap-1">
                <input
                  type="date"
                  value={filterFrom}
                  onChange={(e) => {
                    setFilterFrom(e.target.value);
                    setCurrentPage(1);
                  }}
                  className="w-1/2 px-1 py-1 text-[10px] font-mono rounded border border-[#3c4043] bg-[#1e1f20] text-[#e8eaed] focus:outline-none focus:border-[#8ab4f8]"
                />
                <span className="text-[#9aa0a6] font-mono text-xs">-</span>
                <input
                  type="date"
                  value={filterTo}
                  onChange={(e) => {
                    setFilterTo(e.target.value);
                    setCurrentPage(1);
                  }}
                  className="w-1/2 px-1 py-1 text-[10px] font-mono rounded border border-[#3c4043] bg-[#1e1f20] text-[#e8eaed] focus:outline-none focus:border-[#8ab4f8]"
                />
              </div>
            </div>
          </div>

          {/* TABLA DE EVENTOS DE TELEMETRÍA (Anti-XSS: escapado nativo en JSX) */}
          <div className="flex-1 overflow-x-auto border border-[#3c4043] rounded bg-[#131314] min-h-[360px]">
            <table className="w-full text-left font-mono text-[11px] border-collapse">
              <thead>
                <tr className="border-b border-[#3c4043] bg-[#282a2c] text-[#9aa0a6] text-[10px] uppercase">
                  <th className="p-2">Timestamp (UTC)</th>
                  <th className="p-2">Fuente</th>
                  <th className="p-2">Usuario</th>
                  <th className="p-2">Host</th>
                  <th className="p-2">Acción</th>
                  <th className="p-2">Detalles Forenses</th>
                  <th className="p-2 text-right">Severidad</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#3c4043]/40">
                {paginatedEvents.length > 0 ? (
                  paginatedEvents.map((evt) => (
                    <tr key={evt.id} className="hover:bg-[#1e1f20] transition-colors">
                      <td className="p-2 whitespace-nowrap text-[#9aa0a6]">{evt.timestamp}</td>
                      <td className="p-2 whitespace-nowrap">
                        <span className="px-1.5 py-0.2 rounded text-[9px] border border-[#3c4043] bg-[#282a2c] text-[#8ab4f8]">
                          {evt.source}
                        </span>
                      </td>
                      <td className="p-2 whitespace-nowrap font-semibold text-[#e8eaed]">{evt.user}</td>
                      <td className="p-2 whitespace-nowrap text-[#9aa0a6]">{evt.host}</td>
                      <td className="p-2 whitespace-nowrap text-[#8ab4f8] font-bold text-[10px]">{evt.action}</td>
                      <td className="p-2 text-[#e8eaed] max-w-md truncate" title={evt.details}>
                        {/* Blindaje Anti-XSS garantizado: nunca dangerouslySetInnerHTML */}
                        {evt.details}
                      </td>
                      <td className="p-2 whitespace-nowrap text-right">
                        <span className={`px-1.5 py-0.2 rounded text-[9px] font-bold border ${
                          evt.severity === 'CRITICAL'
                            ? 'bg-[#f28b82]/10 border-[#f28b82]/40 text-[#f28b82]'
                            : evt.severity === 'HIGH'
                            ? 'bg-[#fdd663]/10 border-[#fdd663]/40 text-[#fdd663]'
                            : 'bg-[#8ab4f8]/10 border-[#8ab4f8]/40 text-[#8ab4f8]'
                        }`}>
                          {evt.severity}
                        </span>
                      </td>
                    </tr>
                  ))
                ) : (
                  <tr>
                    <td colSpan={7} className="p-8 text-center text-[#9aa0a6] font-mono text-xs">
                      No se encontraron eventos coincidentes con los filtros seleccionados.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>

          {/* Paginación y Contador */}
          <div className="flex items-center justify-between text-[11px] font-mono text-[#9aa0a6] pt-1">
            <span>
              Mostrando {filteredEvents.length > 0 ? (currentPage - 1) * itemsPerPage + 1 : 0} -{' '}
              {Math.min(currentPage * itemsPerPage, filteredEvents.length)} de {filteredEvents.length} eventos
            </span>

            <div className="flex items-center gap-1.5">
              <button
                disabled={currentPage <= 1}
                onClick={() => setCurrentPage((p) => Math.max(1, p - 1))}
                className="p-1 px-2 rounded border border-[#3c4043] bg-[#282a2c] text-[#e8eaed] disabled:opacity-30 disabled:cursor-not-allowed hover:bg-[#3c4043] cursor-pointer"
              >
                <ChevronLeft className="w-3.5 h-3.5" />
              </button>
              <span>Página {currentPage} de {totalPages}</span>
              <button
                disabled={currentPage >= totalPages}
                onClick={() => setCurrentPage((p) => Math.min(totalPages, p + 1))}
                className="p-1 px-2 rounded border border-[#3c4043] bg-[#282a2c] text-[#e8eaed] disabled:opacity-30 disabled:cursor-not-allowed hover:bg-[#3c4043] cursor-pointer"
              >
                <ChevronRight className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>
        </div>

        {/* ===================================================================
            COLUMNA DERECHA (4 COLS): TRIAJE DE ALERTAS Y NOTAS DE CASO
            =================================================================== */}
        <div className="lg:col-span-4 flex flex-col gap-2.5 rounded-md border border-[#3c4043] bg-[#1e1f20] p-3">
          
          <div className="flex items-center justify-between pb-1 border-b border-[#3c4043]">
            <div className="flex items-center gap-2">
              <AlertTriangle className="w-4 h-4 text-[#fdd663]" />
              <span className="font-mono text-xs font-bold text-[#e8eaed] uppercase tracking-wider">
                Bandeja de Alertas & Triaje
              </span>
            </div>
            <span className="text-[10px] font-mono text-[#9aa0a6]">
              {alerts.length} ALERTAS
            </span>
          </div>

          {/* Lista de Alertas */}
          <div className="space-y-1.5 max-h-56 overflow-y-auto pr-1">
            {alerts.map((al) => {
              const isSelected = al.id === selectedAlertId;
              return (
                <div
                  key={al.id}
                  onClick={() => setSelectedAlertId(al.id)}
                  className={`p-2 rounded border transition cursor-pointer text-[11px] font-mono ${
                    isSelected
                      ? 'border-[#8ab4f8] bg-[#282a2c]'
                      : 'border-[#3c4043] bg-[#131314] hover:border-[#5f6368]'
                  }`}
                >
                  <div className="flex items-center justify-between mb-1">
                    <span className="font-bold text-[#e8eaed]">{al.id}</span>
                    <span className={`px-1.5 py-0.2 rounded text-[9px] uppercase font-bold border ${
                      al.status === 'cerrada'
                        ? 'border-[#81c995]/40 bg-[#81c995]/10 text-[#81c995]'
                        : al.status === 'en_investigacion'
                        ? 'border-[#8ab4f8]/40 bg-[#8ab4f8]/10 text-[#8ab4f8]'
                        : 'border-[#fdd663]/40 bg-[#fdd663]/10 text-[#fdd663]'
                    }`}>
                      {al.status}
                    </span>
                  </div>
                  <div className="text-[11px] text-[#e8eaed] line-clamp-1 mb-1 font-sans">
                    {al.title}
                  </div>
                  <div className="flex items-center justify-between text-[10px] text-[#9aa0a6]">
                    <span>{al.host} ({al.user})</span>
                    <span>{al.notes.length} notas</span>
                  </div>
                </div>
              );
            })}
          </div>

          {/* Triaje Selector para la alerta seleccionada (RBAC Enforcement) */}
          {selectedAlert && (
            <div className="p-2.5 rounded border border-[#3c4043] bg-[#131314] space-y-2 mt-1">
              <div className="flex items-center justify-between text-[11px] font-mono">
                <span className="text-[#9aa0a6]">Estado de Triaje:</span>
                <span className="font-bold text-[#e8eaed]">{selectedAlert.id}</span>
              </div>

              {/* Selector de 3 Estados (nueva, en_investigacion, cerrada) */}
              <div className="grid grid-cols-3 gap-1.5 font-mono text-[10px]">
                <button
                  type="button"
                  onClick={() => handleStatusChange(selectedAlert.id, 'nueva')}
                  className={`p-1.5 rounded border text-center transition cursor-pointer ${
                    selectedAlert.status === 'nueva'
                      ? 'border-[#fdd663] bg-[#fdd663]/10 text-[#fdd663] font-bold'
                      : 'border-[#3c4043] bg-[#1e1f20] text-[#9aa0a6] hover:text-[#e8eaed]'
                  }`}
                >
                  NUEVA
                </button>

                <button
                  type="button"
                  onClick={() => handleStatusChange(selectedAlert.id, 'en_investigacion')}
                  className={`p-1.5 rounded border text-center transition cursor-pointer ${
                    selectedAlert.status === 'en_investigacion'
                      ? 'border-[#8ab4f8] bg-[#8ab4f8]/10 text-[#8ab4f8] font-bold'
                      : 'border-[#3c4043] bg-[#1e1f20] text-[#9aa0a6] hover:text-[#e8eaed]'
                  }`}
                >
                  EN TRIAJE
                </button>

                {/* BOTÓN CERRADA: DENEGADO PARA ANALISTA */}
                <button
                  type="button"
                  disabled={userRole !== 'responsable'}
                  onClick={() => handleStatusChange(selectedAlert.id, 'cerrada')}
                  className={`p-1.5 rounded border text-center transition flex items-center justify-center gap-1 ${
                    selectedAlert.status === 'cerrada'
                      ? 'border-[#81c995] bg-[#81c995]/10 text-[#81c995] font-bold'
                      : userRole === 'responsable'
                      ? 'border-[#3c4043] bg-[#1e1f20] text-[#9aa0a6] hover:text-[#e8eaed] cursor-pointer'
                      : 'border-[#3c4043]/40 bg-[#1e1f20]/40 text-[#5f6368] cursor-not-allowed'
                  }`}
                  title={userRole !== 'responsable' ? 'El cierre de alertas requiere rol de Responsable de Guardia' : 'Cerrar alerta'}
                >
                  {userRole !== 'responsable' && <Lock className="w-2.5 h-2.5 text-[#5f6368]" />}
                  <span>CERRADA</span>
                </button>
              </div>

              {userRole !== 'responsable' && (
                <div className="text-[10px] font-mono text-[#5f6368] flex items-center gap-1">
                  <Lock className="w-3 h-3 text-[#5f6368]" />
                  <span>Cierre restringido: Solo el Responsable puede cerrar casos.</span>
                </div>
              )}
            </div>
          )}

          {/* NOTAS DE CASO FORENSE */}
          <div className="flex-1 flex flex-col gap-2 border border-[#3c4043] rounded bg-[#131314] p-2 min-h-[220px]">
            <div className="flex items-center justify-between text-[10px] font-mono border-b border-[#3c4043] pb-1 text-[#9aa0a6]">
              <span className="flex items-center gap-1">
                <MessageSquare className="w-3 h-3 text-[#8ab4f8]" /> Notas del Caso ({selectedAlert?.notes.length || 0})
              </span>
              <span>{selectedAlert?.id}</span>
            </div>

            {/* Listado de Notas */}
            <div className="flex-1 space-y-1.5 overflow-y-auto max-h-48 text-[11px] font-mono pr-1">
              {selectedAlert && selectedAlert.notes.length > 0 ? (
                selectedAlert.notes.map((n, idx) => (
                  <div key={idx} className="p-1.5 rounded border border-[#3c4043] bg-[#1e1f20] space-y-0.5">
                    <div className="flex items-center justify-between text-[9px] text-[#9aa0a6]">
                      <span className="font-bold text-[#8ab4f8]">@{n.author.toUpperCase()}</span>
                      <span>{n.timestamp.substring(11, 19)} UTC</span>
                    </div>
                    <div className="text-[#e8eaed] font-sans text-xs">{n.text}</div>
                  </div>
                ))
              ) : (
                <div className="text-center py-6 text-[#5f6368] text-[11px] font-mono">
                  Sin notas añadidas todavía para esta alerta.
                </div>
              )}
            </div>

            {/* Formulario Añadir Nota */}
            <form onSubmit={handleAddNote} className="flex gap-1.5 pt-1 border-t border-[#3c4043]">
              <input
                type="text"
                placeholder="Añadir nota forense de caso..."
                value={newNoteText}
                onChange={(e) => setNewNoteText(e.target.value)}
                className="flex-1 px-2 py-1 text-[11px] font-mono rounded border border-[#3c4043] bg-[#1e1f20] text-[#e8eaed] focus:outline-none focus:border-[#8ab4f8]"
              />
              <button
                type="submit"
                className="px-2.5 py-1 rounded bg-[#8ab4f8] text-[#131314] font-mono text-[11px] font-bold hover:bg-[#8ab4f8]/90 flex items-center gap-1 cursor-pointer"
              >
                <Send className="w-3 h-3" />
                <span className="hidden sm:inline">GUARDAR</span>
              </button>
            </form>
          </div>

        </div>

      </div>
    </div>
  );
};
