import React, { useState, useMemo, useEffect, Component, ErrorInfo, ReactNode } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { AnalystLogin } from './components/auth/AnalystLogin';
import { TacticalGlobe3D } from './components/globe/TacticalGlobe3D';
import { TacticalFlatMap } from './components/globe/TacticalFlatMap';
import { IncidentFeedSidebar } from './components/layout/IncidentFeedSidebar';
import { TopologyGraph } from './components/visuals/TopologyGraph';
import { SoarSequence } from './components/visuals/SoarSequence';
import { ReconBot } from './components/agent/ReconBot';
import { HoneypotDashboardView } from './components/honeypot/HoneypotDashboardView';
import { KernelTerminalPopoutView } from './components/terminal/KernelTerminalPopoutView';
import { IncidentScopePanel } from './components/incidents/IncidentScopePanel';
import { ForensicAuditModal } from './components/incidents/ForensicAuditModal';
import { ResolvedIncidentDossierModal } from './components/incidents/ResolvedIncidentDossierModal';
import { DeepForensicDossierModal } from './components/incidents/DeepForensicDossierModal';
import { AdvancedThreatHuntingModal } from './components/hunting/AdvancedThreatHuntingModal';
import { useTacticalStore } from './store/useTacticalStore';
import { User, LogOut, ArrowLeft, Sun, Moon, Globe, Map, PanelRightClose, PanelRightOpen, Database } from 'lucide-react';

interface ErrorBoundaryProps {
  children: ReactNode;
}

interface ErrorBoundaryState {
  hasError: boolean;
  error: Error | null;
}

class TacticalErrorBoundary extends Component<ErrorBoundaryProps, ErrorBoundaryState> {
  constructor(props: ErrorBoundaryProps) {
    super(props);
    this.state = { hasError: false, error: null };
  }

  static getDerivedStateFromError(error: Error): ErrorBoundaryState {
    return { hasError: true, error };
  }

  componentDidCatch(error: Error, errorInfo: ErrorInfo) {
    console.error('[TacticalErrorBoundary] Caught telemetry error:', error, errorInfo);
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="w-full h-full flex flex-col items-center justify-center p-6 text-center font-mono space-y-3 bg-black/60">
          <div className="text-red-500 font-bold text-xs tracking-wider">ERROR DE TELEMETRIA CARTOGRAFICA</div>
          <div className="text-[11px] text-neutral-400 max-w-md">
            {this.state.error?.message || 'Fallo inesperado al inicializar la telemetria vectorial.'}
          </div>
          <button
            onClick={() => this.setState({ hasError: false, error: null })}
            className="px-3 py-1 rounded border border-neutral-700 bg-neutral-900 text-neutral-200 text-[11px] hover:bg-neutral-800 cursor-pointer"
          >
            REINICIAR MOTOR CARTOGRAFICO
          </button>
        </div>
      );
    }
    return this.props.children;
  }
}

export function App() {
  const [isSidebarOpen, setIsSidebarOpen] = useState(true);
  const [sidebarWidth, setSidebarWidth] = useState(380);
  const [isResizing, setIsResizing] = useState(false);
  const [isHuntingModalOpen, setIsHuntingModalOpen] = useState(false);
  const [huntingInitialIp, setHuntingInitialIp] = useState('194.26.29.112');

  const startResizing = (e: React.MouseEvent) => {
    e.preventDefault();
    setIsResizing(true);
  };

  useEffect(() => {
    if (!isResizing) return;

    const handleMouseMove = (e: MouseEvent) => {
      const newWidth = window.innerWidth - e.clientX;
      if (newWidth >= 260 && newWidth <= 620) {
        setSidebarWidth(newWidth);
      }
    };

    const handleMouseUp = () => {
      setIsResizing(false);
    };

    window.addEventListener('mousemove', handleMouseMove);
    window.addEventListener('mouseup', handleMouseUp);

    return () => {
      window.removeEventListener('mousemove', handleMouseMove);
      window.removeEventListener('mouseup', handleMouseUp);
    };
  }, [isResizing]);
  const { 
    isAuthenticated, 
    currentUser, 
    login,
    selectedIncidentId, 
    selectIncident, 
    incidents, 
    logout,
    theme,
    toggleTheme,
    macroViewMode,
    setMacroViewMode,
    activeHoneypotIncidentId,
    openHoneypotSession,
    closeHoneypotSession,
    isAuditModalOpen,
    auditIncidentId,
    closeAuditModal,
    viewingDossierIncidentId,
    closeResolvedDossier,
    deepDossierIncidentId,
    closeDeepDossier,
  } = useTacticalStore();

  const isDark = theme === 'dark';

  // Secondary monitor popout mode detection
  const isPopoutMode = useMemo(() => {
    if (typeof window === 'undefined') return false;
    const params = new URLSearchParams(window.location.search);
    const view = params.get('view');
    return view === 'kernel-terminal' || view === 'honeypot';
  }, []);

  // Initialize from URL params if opening in a secondary window
  useEffect(() => {
    if (typeof window === 'undefined') return;
    const params = new URLSearchParams(window.location.search);
    const analystParam = params.get('analyst');
    const incidentParam = params.get('incidentId');
    const viewParam = params.get('view');

    if (analystParam && !currentUser) {
      login(analystParam);
    } else if (isPopoutMode && !currentUser) {
      login('OPERADOR-7');
    }

    if ((viewParam === 'honeypot' || viewParam === 'kernel-terminal') && incidentParam) {
      selectIncident(incidentParam);
      if (viewParam === 'honeypot') {
        openHoneypotSession(incidentParam);
      }
    }
  }, [currentUser, login, selectIncident, openHoneypotSession, isPopoutMode]);

  const selectedIncident = useMemo(
    () => incidents.find((i) => i.id === selectedIncidentId),
    [incidents, selectedIncidentId]
  );

  const auditIncident = useMemo(
    () => incidents.find((i) => i.id === auditIncidentId) || selectedIncident,
    [incidents, auditIncidentId, selectedIncident]
  );

  const dossierIncident = useMemo(
    () => incidents.find((i) => i.id === viewingDossierIncidentId),
    [incidents, viewingDossierIncidentId]
  );

  const deepDossierIncident = useMemo(
    () => incidents.find((i) => i.id === deepDossierIncidentId) || selectedIncident,
    [incidents, deepDossierIncidentId, selectedIncident]
  );

  // Dedicated full-screen popout view for secondary monitor (Zero Auth Interruption)
  if (isPopoutMode) {
    const params = typeof window !== 'undefined' ? new URLSearchParams(window.location.search) : null;
    const requestedView = params?.get('view') || 'kernel-terminal';
    const incidentParam = params?.get('incidentId');
    const popoutIncident = incidents.find((i) => i.id === (incidentParam || activeHoneypotIncidentId || selectedIncidentId)) || incidents[0];

    const handleSwitchView = (newView: 'terminal' | 'honeypot') => {
      if (typeof window === 'undefined') return;
      const url = new URL(window.location.href);
      url.searchParams.set('view', newView === 'terminal' ? 'kernel-terminal' : 'honeypot');
      window.location.href = url.toString();
    };

    return (
      <div className={`min-h-screen flex flex-col font-sans select-none overflow-x-hidden ${isDark ? 'bg-[#000000] text-neutral-100' : 'bg-[#f8fafc] text-slate-900'}`}>
        {requestedView === 'honeypot' ? (
          <HoneypotDashboardView incident={popoutIncident} />
        ) : (
          <KernelTerminalPopoutView 
            incident={popoutIncident}
            onSwitchView={handleSwitchView}
          />
        )}
        {deepDossierIncidentId && deepDossierIncident && (
          <DeepForensicDossierModal
            incident={deepDossierIncident}
            onClose={closeDeepDossier}
          />
        )}
      </div>
    );
  }

  // =========================================================================
  // STEP 1: The Login Screen
  // =========================================================================
  if (!isAuthenticated || !currentUser) {
    return <AnalystLogin />;
  }

  return (
    <div
      className={`min-h-screen flex flex-col font-sans select-none overflow-x-hidden transition-colors duration-300 ${
        isDark ? 'bg-[#000000] text-neutral-100' : 'bg-[#f8fafc] text-slate-900'
      }`}
    >
      
      {/* Universal Tactical Top Bar */}
      <header
        className={`h-12 border-b px-4 flex items-center justify-between z-30 sticky top-0 shrink-0 transition-colors duration-300 ${
          isDark ? 'bg-[#09090b] border-neutral-800' : 'bg-white border-slate-200 shadow-sm'
        }`}
      >
        <div className="flex items-center gap-3">
          <span className="font-mono font-bold text-xs tracking-wider">
            GSEC SENTINEL // SOC v6.2
          </span>
          <span className={`hidden sm:inline-block w-px h-3.5 ${isDark ? 'bg-neutral-800' : 'bg-slate-300'}`} />
          <span className={`hidden sm:inline-block text-[11px] font-mono ${isDark ? 'text-neutral-400' : 'text-slate-500'}`}>
            SEDE CENTRAL MALAGA (ETSII UMA)
          </span>
        </div>

        <div className="flex items-center gap-2.5 font-mono text-xs">
          {/* Sidebar Expand / Collapse Toggle (Macro View) */}
          {!selectedIncidentId && (
            <button
              onClick={() => setIsSidebarOpen(!isSidebarOpen)}
              className={`p-1.5 rounded-md border transition cursor-pointer flex items-center gap-1.5 text-[11px] ${
                isDark
                  ? 'bg-neutral-900 border-neutral-800 text-neutral-300 hover:text-white'
                  : 'bg-slate-100 border-slate-300 text-slate-700 hover:text-slate-950 shadow-sm'
              }`}
              title={isSidebarOpen ? "Ocultar panel lateral (Pantalla Completa)" : "Mostrar panel de incidencias"}
            >
              {isSidebarOpen ? <PanelRightClose className="w-3.5 h-3.5 text-neutral-400" /> : <PanelRightOpen className="w-3.5 h-3.5 text-neutral-400" />}
              <span className="hidden md:inline">{isSidebarOpen ? 'EXPANDIR MAPA' : 'VER FEED'}</span>
            </button>
          )}

          {/* Advanced Threat Hunting & SQL Correlation Button */}
          <button
            onClick={() => {
              setHuntingInitialIp(selectedIncident?.sourceIp || '194.26.29.112');
              setIsHuntingModalOpen(true);
            }}
            className={`p-1.5 px-2.5 rounded-md border transition cursor-pointer flex items-center gap-1.5 text-[11px] font-bold ${
              isDark
                ? 'bg-neutral-900 border-cyan-800 text-cyan-400 hover:bg-neutral-800 hover:text-cyan-300'
                : 'bg-cyan-50 border-cyan-300 text-cyan-800 hover:bg-cyan-100 shadow-sm'
            }`}
            title="Abrir consola de Búsqueda Avanzada y Correlación SQL en DuckDB"
          >
            <Database className="w-3.5 h-3.5 text-cyan-400" />
            <span className="hidden sm:inline">BÚSQUEDA AVANZADA (SQL)</span>
          </button>

          {/* Theme Toggle Button */}
          <button
            onClick={toggleTheme}
            className={`p-1.5 rounded-md border transition cursor-pointer flex items-center gap-1.5 text-[11px] ${
              isDark
                ? 'bg-neutral-900 border-neutral-800 text-neutral-300 hover:text-white'
                : 'bg-slate-100 border-slate-300 text-slate-700 hover:text-slate-950 shadow-sm'
            }`}
            title="Alternar entre modo oscuro y claro"
          >
            {isDark ? <Sun className="w-3.5 h-3.5 text-amber-400" /> : <Moon className="w-3.5 h-3.5 text-slate-700" />}
            <span className="hidden md:inline">{isDark ? 'MODO CLARO' : 'MODO OSCURO'}</span>
          </button>

          {/* Operator Badge */}
          <div
            className={`flex items-center gap-1.5 px-2.5 py-1 rounded-md border ${
              isDark
                ? 'bg-[#000000] border-neutral-800 text-neutral-300'
                : 'bg-slate-100 border-slate-300 text-slate-800'
            }`}
          >
            <User className="w-3 h-3 text-neutral-400" />
            <span className="text-[11px] font-semibold">{currentUser}</span>
          </div>

          {/* Logout */}
          <button
            onClick={logout}
            title="Cerrar sesion"
            className={`p-1 rounded transition cursor-pointer ${
              isDark
                ? 'hover:bg-neutral-800 text-neutral-500 hover:text-neutral-200'
                : 'hover:bg-slate-200 text-slate-500 hover:text-slate-800'
            }`}
          >
            <LogOut className="w-3.5 h-3.5" />
          </button>
        </div>
      </header>

      {/* Main Body with Framer Motion 3-Step Transitions */}
      <main
        className={`flex-1 flex flex-col relative w-full h-[calc(100vh-48px)] ${
          selectedIncidentId ? 'overflow-y-auto' : 'overflow-hidden'
        }`}
      >
        <AnimatePresence mode="wait">
          
          {/* ===================================================================
              STEP 2: The Global View (Macro)
              - Massive, unobstructed 3D Globe OR 2D Flat Map
              - Toggle switch between 3D Globe and 2D Flat Map
              - Floating right sidebar (Incident Feed)
              =================================================================== */}
          {!selectedIncidentId && (
            <motion.div
              key="step-2-global-view"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.3 }}
              className="flex-1 flex w-full h-full relative"
            >
              {/* Massive Map Viewport */}
              <div
                className={`map-viewport-container flex-1 w-full h-full relative overflow-hidden transition-colors duration-300 ${
                  isDark ? 'bg-[#000000]' : 'bg-[#f8fafc]'
                }`}
                style={{ height: 'calc(100vh - 48px)', minHeight: 'calc(100vh - 48px)' }}
              >
                {/* 3D Globe vs 2D Flat Map Render */}
                <TacticalErrorBoundary>
                  {macroViewMode === 'globe' ? (
                    <TacticalGlobe3D isDetailView={false} />
                  ) : (
                    <TacticalFlatMap />
                  )}
                </TacticalErrorBoundary>

                {/* Macro HUD Floating Controls (Top Left) */}
                <div className="absolute top-4 left-4 z-10 flex flex-col gap-2 font-mono text-[11px]">
                  {/* Mode Selector Pill: 3D Globe vs 2D Mapamundi */}
                  <div
                    className={`flex items-center p-1 rounded-lg border backdrop-blur-md shadow-lg ${
                      isDark ? 'bg-[#09090b]/90 border-neutral-800' : 'bg-white/95 border-slate-300'
                    }`}
                  >
                    <button
                      onClick={() => setMacroViewMode('globe')}
                      className={`px-3 py-1 rounded-md text-xs font-semibold flex items-center gap-1.5 transition cursor-pointer ${
                        macroViewMode === 'globe'
                          ? isDark
                            ? 'bg-neutral-800 text-white shadow'
                            : 'bg-slate-900 text-white shadow'
                          : isDark
                          ? 'text-neutral-400 hover:text-white'
                          : 'text-slate-600 hover:text-slate-950'
                      }`}
                    >
                      <Globe className="w-3.5 h-3.5" />
                      <span>Globo 3D</span>
                    </button>

                    <button
                      onClick={() => setMacroViewMode('flat')}
                      className={`px-3 py-1 rounded-md text-xs font-semibold flex items-center gap-1.5 transition cursor-pointer ${
                        macroViewMode === 'flat'
                          ? isDark
                            ? 'bg-neutral-800 text-white shadow'
                            : 'bg-slate-900 text-white shadow'
                          : isDark
                          ? 'text-neutral-400 hover:text-white'
                          : 'text-slate-600 hover:text-slate-950'
                      }`}
                    >
                      <Map className="w-3.5 h-3.5" />
                      <span>Mapamundi 2D</span>
                    </button>
                  </div>

                  <span
                    className={`px-2.5 py-1 rounded border inline-block w-fit text-[10px] ${
                      isDark
                        ? 'bg-[#09090b]/80 border-neutral-800 text-neutral-300'
                        : 'bg-white/90 border-slate-300 text-slate-800'
                    }`}
                  >
                    VISTA GLOBAL // MACRO TELEMETRY
                  </span>
                </div>
              </div>

              {/* Resizable Sidebar & Handle */}
              {isSidebarOpen && (
                <>
                  {/* Draggable Resizer Handle */}
                  <div
                    onMouseDown={startResizing}
                    className={`w-1.5 hover:w-2 transition-all cursor-col-resize z-30 select-none flex items-center justify-center shrink-0 group ${
                      isDark
                        ? 'bg-neutral-800 hover:bg-cyan-500/60'
                        : 'bg-slate-300 hover:bg-cyan-600/60'
                    } ${isResizing ? 'bg-cyan-500 w-2' : ''}`}
                    title="Arrastrar para redimensionar panel de incidencias"
                  >
                    <div className={`w-0.5 h-8 rounded-full ${isDark ? 'bg-neutral-600 group-hover:bg-white' : 'bg-slate-400 group-hover:bg-white'}`} />
                  </div>

                  <IncidentFeedSidebar width={sidebarWidth} />
                </>
              )}
            </motion.div>
          )}

          {/* ===================================================================
              STEP 3: The Detail View (Micro - Focused Incident)
              - Top Section: Focused 3D Globe (Locked to coordinates) + ReconBot
              - Bottom Section: Network Topology Graph + Active Defense Motor
              - Resolution Flow: "Resolve / Check" action returning to STEP 2
              - Natural, smooth scrolling with max-w-7xl layout
              =================================================================== */}
          {selectedIncidentId && selectedIncident && (
            <motion.div
              key="step-3-detail-view"
              initial={{ opacity: 0, y: 15 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -15 }}
              transition={{ duration: 0.3 }}
              className={`w-full flex-1 p-3 sm:p-4 lg:p-6 flex flex-col gap-5 max-w-[1720px] mx-auto pb-24 transition-colors duration-300 ${
                isDark ? 'bg-[#000000]' : 'bg-[#f8fafc]'
              }`}
            >
              {/* Navigation Back Bar */}
              <div
                className={`flex items-center justify-between pb-2 border-b ${
                  isDark ? 'border-neutral-800/80' : 'border-slate-200'
                }`}
              >
                <div className="flex items-center gap-2">
                  <button
                    onClick={() => selectIncident(null)}
                    className={`p-1.5 rounded-lg border transition cursor-pointer flex items-center gap-1.5 font-mono text-xs ${
                      isDark
                        ? 'bg-neutral-900 hover:bg-neutral-800 border-neutral-800 text-neutral-300 hover:text-white'
                        : 'bg-white hover:bg-slate-100 border-slate-300 text-slate-700 hover:text-slate-950 shadow-sm'
                    }`}
                    title="Regresar a la vista global"
                  >
                    <ArrowLeft className="w-3.5 h-3.5" />
                    <span>Volver a Vista Global</span>
                  </button>

                  <span className={`font-mono text-xs ${isDark ? 'text-neutral-600' : 'text-slate-400'}`}>/</span>

                  <span className="font-mono text-xs font-bold">
                    {selectedIncident.id}: {selectedIncident.name}
                  </span>
                </div>

                <div className="flex items-center gap-2 font-mono text-[11px]">
                  <span className={isDark ? 'text-neutral-500' : 'text-slate-500'}>COORDENADAS:</span>
                  <span className={isDark ? 'text-neutral-300 font-bold' : 'text-slate-800 font-bold'}>
                    [{selectedIncident.coordinates[0].toFixed(4)}, {selectedIncident.coordinates[1].toFixed(4)}]
                  </span>
                </div>
              </div>

              {/* Dedicated Full-Screen Honeypot Dashboard vs Standard Incident View */}
              {activeHoneypotIncidentId === selectedIncident.id ? (
                <HoneypotDashboardView
                  incident={selectedIncident}
                  onClose={() => closeHoneypotSession()}
                />
              ) : (
                <>
                  {/* Top Section: Lateral Scope Panel (Left), Unobstructed Orbital Globe (Center), ReconBot (Right) */}
                  <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-stretch h-auto lg:h-[500px]">
                    
                    {/* Col 1 (3 cols): Incident Scope, Blast Radius & Paper triggers */}
                    <div className="lg:col-span-3 h-[440px] lg:h-full min-h-0">
                      <IncidentScopePanel 
                        incident={selectedIncident} 
                        onOpenHunting={(ip) => {
                          setHuntingInitialIp(ip);
                          setIsHuntingModalOpen(true);
                        }}
                      />
                    </div>

                    {/* Col 2 (5 cols): Focused 3D Globe (100% Unobstructed, zero overlay) */}
                    <div
                      className={`lg:col-span-5 h-[380px] lg:h-full rounded-xl border flex flex-col relative overflow-hidden shadow-xl transition-colors duration-300 ${
                        isDark ? 'bg-[#09090b] border-neutral-800' : 'bg-white border-slate-200'
                      }`}
                    >
                      <div
                        className={`p-3 border-b shrink-0 flex items-center justify-between font-mono text-xs ${
                          isDark ? 'border-neutral-800/80 bg-[#0d1015]' : 'border-slate-200 bg-slate-50'
                        }`}
                      >
                        <span className="font-semibold text-neutral-200">
                          ENFOQUE ORBITAL // {selectedIncident.sourceCountry.toUpperCase()}
                        </span>
                        <span className={`text-[10px] ${isDark ? 'text-neutral-500' : 'text-slate-500'}`}>
                          IP: {selectedIncident.sourceIp} ({selectedIncident.asn})
                        </span>
                      </div>

                      <div className="flex-1 w-full h-full min-h-0 relative flex items-center justify-center">
                        <TacticalGlobe3D isDetailView={true} />
                      </div>
                    </div>

                    {/* Col 3 (4 cols): Intel & Incident Chat (ReconBot) */}
                    <div className="lg:col-span-4 h-[460px] lg:h-full flex flex-col min-h-0">
                      <ReconBot
                        isMissionActive={false}
                        targetReached={true}
                        onStartMission={() => {}}
                        onResetMission={() => {}}
                      />
                    </div>
                  </div>

                  {/* Bottom Section: Network Topology & Active Defense Motor */}
                  <div className="space-y-4 pt-2">
                    {/* 1. Network Topology Graph */}
                    <TopologyGraph />

                    {/* 2. Active Defense Switch & Resolution Flow */}
                    <SoarSequence onResolve={() => selectIncident(null)} />
                  </div>
                </>
              )}
            </motion.div>
          )}

        </AnimatePresence>
      </main>

      {/* Step 4 Forensic Audit Modal */}
      <AnimatePresence>
        {isAuditModalOpen && auditIncident && (
          <ForensicAuditModal
            incident={auditIncident}
            onClose={closeAuditModal}
          />
        )}
      </AnimatePresence>

      {/* Immutable Read-Only Dossier Modal for Resolved Incidents */}
      <AnimatePresence>
        {viewingDossierIncidentId && dossierIncident && (
          <ResolvedIncidentDossierModal
            incident={dossierIncident}
            onClose={closeResolvedDossier}
          />
        )}
      </AnimatePresence>

      {/* Deep Technical Forensic Dossier (Research Papers, Attack Mechanics & DuckDB Queries) */}
      <AnimatePresence>
        {deepDossierIncidentId && deepDossierIncident && (
          <DeepForensicDossierModal
            incident={deepDossierIncident}
            onClose={closeDeepDossier}
          />
        )}
      </AnimatePresence>

      {/* Advanced Threat Hunting & SQL Correlation Modal (DuckDB High-Velocity OLAP) */}
      <AdvancedThreatHuntingModal
        isOpen={isHuntingModalOpen}
        onClose={() => setIsHuntingModalOpen(false)}
        initialIp={huntingInitialIp}
      />
    </div>
  );
}
