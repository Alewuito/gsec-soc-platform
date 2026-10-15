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
import { TelemetryTriageWorkbench } from './components/telemetry/TelemetryTriageWorkbench';
import { useTacticalStore } from './store/useTacticalStore';
import { User, LogOut, ArrowLeft, Sun, Moon, Globe, Map, PanelRightClose, PanelRightOpen, Database, Activity } from 'lucide-react';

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
        <div className="w-full h-full flex flex-col items-center justify-center p-6 text-center font-mono space-y-3 bg-[#131314]/90 border border-[#3c4043]">
          <div className="text-[#f28b82] font-bold text-xs tracking-wider">ERROR DE TELEMETRÍA CARTOGRÁFICA</div>
          <div className="text-[11px] text-[#9aa0a6] max-w-md">
            {this.state.error?.message || 'Fallo al inicializar la telemetría vectorial.'}
          </div>
          <button
            onClick={() => this.setState({ hasError: false, error: null })}
            className="px-3 py-1 rounded border border-[#3c4043] bg-[#282a2c] text-[#e8eaed] text-[11px] hover:bg-[#3c4043] cursor-pointer"
          >
            REINICIAR MOTOR CARTOGRÁFICO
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

  // Navigation Tabs: 'triage' (Analyst Workbench) vs 'map' (Macro 3D Command & Micro Detail)
  const isResponsable = useMemo(() => {
    return (currentUser || '').trim().toLowerCase() === 'responsable';
  }, [currentUser]);

  const [activeTab, setActiveTab] = useState<'triage' | 'map'>('map');

  // Automatic default landing view per RBAC role: analista -> triage, responsable -> map
  useEffect(() => {
    if (currentUser) {
      const isLead = (currentUser || '').trim().toLowerCase() === 'responsable';
      setActiveTab(isLead ? 'map' : 'triage');
    }
  }, [currentUser]);

  // Global Keyboard Shortcuts for Security Operations ([ESC], [M], [S])
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement;
      if (target && (target.tagName === 'INPUT' || target.tagName === 'TEXTAREA')) {
        return;
      }

      if (e.key === 'Escape' && selectedIncidentId) {
        e.preventDefault();
        selectIncident(null);
      } else if ((e.key === 'm' || e.key === 'M') && !selectedIncidentId) {
        e.preventDefault();
        setIsSidebarOpen((prev) => !prev);
      } else if (e.key === 's' || e.key === 'S') {
        e.preventDefault();
        setIsHuntingModalOpen((prev) => !prev);
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [selectedIncidentId, selectIncident]);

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
      <div className={`min-h-screen flex flex-col font-sans select-none overflow-x-hidden ${isDark ? 'bg-[#131314] text-[#e8eaed]' : 'bg-[#f8f9fa] text-[#202124]'}`}>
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
      className={`min-h-screen flex flex-col font-sans select-none overflow-x-hidden transition-colors ${
        isDark ? 'bg-[#131314] text-[#e8eaed]' : 'bg-[#f8f9fa] text-[#202124]'
      }`}
    >
      
      {/* Google Cloud / SecOps Enterprise Top Bar */}
      <header
        className={`h-11 border-b px-3 flex items-center justify-between z-30 sticky top-0 shrink-0 transition-colors ${
          isDark ? 'bg-[#1e1f20] border-[#3c4043]' : 'bg-white border-[#dadce0] shadow-sm'
        }`}
      >
        <div className="flex items-center gap-2.5">
          {/* Google GSEC Emblem */}
          <div
            className={`w-5 h-5 rounded flex items-center justify-center font-bold text-[10px] font-mono ${
              isDark ? 'bg-[#8ab4f8] text-[#131314]' : 'bg-[#1a73e8] text-white'
            }`}
          >
            G
          </div>

          <div className="flex items-center gap-2">
            <span className="font-mono font-bold text-xs tracking-wider text-[#e8eaed]">
              Google SecOps // Incident Console v6.2
            </span>
            <span className={`hidden sm:inline-block w-px h-3.5 ${isDark ? 'bg-[#3c4043]' : 'bg-[#dadce0]'}`} />
            
            {/* Active Project Picker */}
            <div className={`hidden md:flex items-center gap-1.5 px-2 py-0.5 rounded border text-[11px] font-mono ${
              isDark ? 'bg-[#282a2c] border-[#3c4043] text-[#e8eaed]' : 'bg-[#f8f9fa] border-[#dadce0] text-[#202124]'
            }`}>
              <span className={isDark ? 'text-[#9aa0a6]' : 'text-[#5f6368]'}>project:</span>
              <span className="font-semibold text-[#8ab4f8]">gsec-soc-core-prod</span>
              <span className="font-mono text-[9px] px-1 py-0.2 rounded border border-[#3c4043] bg-[#1e1f20] text-[#9aa0a6]">[⌘K]</span>
            </div>

            {/* Environment Status Chip */}
            {/* Environment Status Chip */}
            <span className="hidden xl:inline-flex items-center gap-1 px-1.5 py-0.5 rounded text-[10px] font-mono border border-[#81c995]/40 bg-[#81c995]/10 text-[#81c995]">
              <span className="w-1.5 h-1.5 rounded-full bg-[#81c995]" />
              [HEALTHY]
            </span>

            <span className={`hidden md:inline-block w-px h-3.5 ${isDark ? 'bg-[#3c4043]' : 'bg-[#dadce0]'}`} />

            {/* Main Operational View Switcher Tabs (RBAC Optimized) */}
            <div className={`flex items-center p-0.5 rounded border text-xs font-mono ${
              isDark ? 'bg-[#282a2c] border-[#3c4043]' : 'bg-[#f8f9fa] border-[#dadce0]'
            }`}>
              <button
                onClick={() => {
                  selectIncident(null);
                  setActiveTab('triage');
                }}
                className={`px-2.5 py-0.5 rounded text-[11px] font-semibold flex items-center gap-1.5 transition cursor-pointer ${
                  activeTab === 'triage'
                    ? isDark
                      ? 'bg-[#1e1f20] text-[#8ab4f8] border border-[#3c4043] shadow-sm'
                      : 'bg-white text-[#1a73e8] border border-[#dadce0] shadow-sm'
                    : isDark
                    ? 'text-[#9aa0a6] hover:text-[#e8eaed]'
                    : 'text-[#5f6368] hover:text-[#202124]'
                }`}
                title="Consola de Telemetría 9.15M de eventos y Triaje de Alertas [1]"
              >
                <Activity className="w-3 h-3 text-[#8ab4f8]" />
                <span className="hidden sm:inline">1. TELEMETRÍA & TRIAJE</span>
                <span className="sm:hidden">TRIAJE</span>
              </button>

              <button
                onClick={() => setActiveTab('map')}
                className={`px-2.5 py-0.5 rounded text-[11px] font-semibold flex items-center gap-1.5 transition cursor-pointer ${
                  activeTab === 'map'
                    ? isDark
                      ? 'bg-[#1e1f20] text-[#81c995] border border-[#3c4043] shadow-sm'
                      : 'bg-white text-[#1e8e3e] border border-[#dadce0] shadow-sm'
                    : isDark
                    ? 'text-[#9aa0a6] hover:text-[#e8eaed]'
                    : 'text-[#5f6368] hover:text-[#202124]'
                }`}
                title="Centro de Mando Global 3D y Playbooks de Respuesta [2]"
              >
                <Globe className="w-3 h-3 text-[#81c995]" />
                <span className="hidden sm:inline">2. MANDO GLOBAL 3D</span>
                <span className="sm:hidden">MANDO 3D</span>
              </button>
            </div>
          </div>
        </div>

        <div className="flex items-center gap-2 font-mono text-xs">
          {/* Sidebar Expand / Collapse Toggle (Macro View) */}
          {!selectedIncidentId && activeTab === 'map' && (
            <button
              onClick={() => setIsSidebarOpen(!isSidebarOpen)}
              className={`p-1 px-2 rounded border transition cursor-pointer flex items-center gap-1.5 text-[11px] ${
                isDark
                  ? 'bg-[#282a2c] border-[#3c4043] text-[#9aa0a6] hover:text-[#e8eaed] hover:bg-[#3c4043]'
                  : 'bg-white border-[#dadce0] text-[#5f6368] hover:text-[#202124] shadow-sm'
              }`}
              title={isSidebarOpen ? "Ocultar panel lateral [M]" : "Mostrar panel de incidencias [M]"}
            >
              {isSidebarOpen ? <PanelRightClose className="w-3.5 h-3.5 text-[#9aa0a6]" /> : <PanelRightOpen className="w-3.5 h-3.5 text-[#9aa0a6]" />}
              <span className="hidden md:inline">{isSidebarOpen ? 'EXPANDIR MAPA' : 'VER FEED'}</span>
              <span className="font-mono text-[9px] px-1 py-0.2 rounded border border-[#3c4043] bg-[#1e1f20] text-[#9aa0a6]">[M]</span>
            </button>
          )}

          {/* Advanced Threat Hunting & SQL Correlation Button */}
          <button
            onClick={() => {
              setHuntingInitialIp(selectedIncident?.sourceIp || '194.26.29.112');
              setIsHuntingModalOpen(true);
            }}
            className={`p-1 px-2 rounded border transition cursor-pointer flex items-center gap-1.5 text-[11px] font-medium ${
              isDark
                ? 'bg-[#8ab4f8]/10 border-[#8ab4f8]/40 text-[#8ab4f8] hover:bg-[#8ab4f8]/20'
                : 'bg-[#1a73e8]/10 border-[#1a73e8]/40 text-[#1a73e8] hover:bg-[#1a73e8]/20 shadow-sm'
            }`}
            title="Abrir consola de Búsqueda Avanzada y Correlación SQL en DuckDB [S]"
          >
            <Database className="w-3.5 h-3.5 text-[#8ab4f8]" />
            <span className="hidden sm:inline">HUNTING SQL</span>
            <span className="font-mono text-[9px] px-1 py-0.2 rounded border border-[#8ab4f8]/40 bg-[#1e1f20] text-[#8ab4f8]">[S]</span>
          </button>

          {/* Theme Toggle Button */}
          <button
            onClick={toggleTheme}
            className={`p-1 px-2 rounded border transition cursor-pointer flex items-center gap-1 text-[11px] ${
              isDark
                ? 'bg-[#282a2c] border-[#3c4043] text-[#9aa0a6] hover:text-[#e8eaed]'
                : 'bg-white border-[#dadce0] text-[#5f6368] hover:text-[#202124] shadow-sm'
            }`}
            title="Alternar entre modo oscuro y claro"
          >
            {isDark ? <Sun className="w-3.5 h-3.5 text-[#fdd663]" /> : <Moon className="w-3.5 h-3.5 text-[#5f6368]" />}
            <span className="hidden md:inline">{isDark ? 'CLARO' : 'OSCURO'}</span>
          </button>

          {/* Operator Badge */}
          <div
            className={`flex items-center gap-1.5 px-2 py-0.5 rounded border ${
              isDark
                ? 'bg-[#131314] border-[#3c4043] text-[#e8eaed]'
                : 'bg-[#f8f9fa] border-[#dadce0] text-[#202124]'
            }`}
          >
            <User className="w-3 h-3 text-[#9aa0a6]" />
            <span className="text-[11px] font-medium font-mono">{currentUser}</span>
            <span className={`text-[9px] px-1 py-0.2 rounded border font-mono ${
              isResponsable
                ? 'border-[#81c995]/40 bg-[#81c995]/10 text-[#81c995]'
                : 'border-[#8ab4f8]/40 bg-[#8ab4f8]/10 text-[#8ab4f8]'
            }`}>
              {isResponsable ? '[LEAD]' : '[ANALYST]'}
            </span>
          </div>

          {/* Logout */}
          <button
            onClick={logout}
            title="Cerrar sesión"
            className={`p-1 rounded transition cursor-pointer ${
              isDark
                ? 'hover:bg-[#282a2c] text-[#9aa0a6] hover:text-[#e8eaed]'
                : 'hover:bg-[#f8f9fa] text-[#5f6368] hover:text-[#202124]'
            }`}
          >
            <LogOut className="w-3.5 h-3.5" />
          </button>
        </div>
      </header>

      {/* Main Body with Framer Motion 3-Step Transitions or Telemetry Workbench */}
      <main
        className={`flex-1 flex flex-col relative w-full h-[calc(100vh-44px)] ${
          activeTab === 'triage' || selectedIncidentId ? 'overflow-y-auto' : 'overflow-hidden'
        }`}
      >
        {activeTab === 'triage' ? (
          <div className="flex-1 w-full h-full overflow-y-auto">
            <TelemetryTriageWorkbench />
          </div>
        ) : (
          <AnimatePresence mode="wait">
          
          {/* ===================================================================
              STEP 2: The Global View (Macro)
              - Unobstructed 3D Globe OR 2D Flat Map
              - Toggle switch between 3D Globe and 2D Flat Map
              - Floating right sidebar (Incident Feed)
              =================================================================== */}
          {!selectedIncidentId && (
            <motion.div
              key="step-2-global-view"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.2 }}
              className="flex-1 flex w-full h-full relative"
            >
              {/* Map Viewport Container */}
              <div
                className={`map-viewport-container flex-1 w-full h-full relative overflow-hidden transition-colors ${
                  isDark ? 'bg-[#131314]' : 'bg-[#f8f9fa]'
                }`}
                style={{ height: 'calc(100vh - 44px)', minHeight: 'calc(100vh - 44px)' }}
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
                <div className="absolute top-3 left-3 z-10 flex flex-col gap-1.5 font-mono text-[11px]">
                  {/* Mode Selector Pill: 3D Globe vs 2D Mapamundi */}
                  <div
                    className={`flex items-center p-0.5 rounded border shadow-sm ${
                      isDark ? 'bg-[#1e1f20] border-[#3c4043]' : 'bg-white border-[#dadce0]'
                    }`}
                  >
                    <button
                      onClick={() => setMacroViewMode('globe')}
                      className={`px-2.5 py-1 rounded text-xs font-semibold flex items-center gap-1.5 transition cursor-pointer ${
                        macroViewMode === 'globe'
                          ? isDark
                            ? 'bg-[#282a2c] text-[#8ab4f8] border border-[#3c4043]'
                            : 'bg-[#f8f9fa] text-[#1a73e8] border border-[#dadce0]'
                          : isDark
                          ? 'text-[#9aa0a6] hover:text-[#e8eaed]'
                          : 'text-[#5f6368] hover:text-[#202124]'
                      }`}
                    >
                      <Globe className="w-3.5 h-3.5" />
                      <span>Globo 3D</span>
                    </button>

                    <button
                      onClick={() => setMacroViewMode('flat')}
                      className={`px-2.5 py-1 rounded text-xs font-semibold flex items-center gap-1.5 transition cursor-pointer ${
                        macroViewMode === 'flat'
                          ? isDark
                            ? 'bg-[#282a2c] text-[#8ab4f8] border border-[#3c4043]'
                            : 'bg-[#f8f9fa] text-[#1a73e8] border border-[#dadce0]'
                          : isDark
                          ? 'text-[#9aa0a6] hover:text-[#e8eaed]'
                          : 'text-[#5f6368] hover:text-[#202124]'
                      }`}
                    >
                      <Map className="w-3.5 h-3.5" />
                      <span>Mapamundi 2D</span>
                    </button>
                  </div>

                  <span
                    className={`px-2 py-0.5 rounded border inline-block w-fit text-[10px] ${
                      isDark
                        ? 'bg-[#1e1f20]/90 border-[#3c4043] text-[#9aa0a6]'
                        : 'bg-white/95 border-[#dadce0] text-[#5f6368]'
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
                    className={`w-1 hover:w-1.5 transition-all cursor-col-resize z-30 select-none flex items-center justify-center shrink-0 group ${
                      isDark
                        ? 'bg-[#3c4043] hover:bg-[#8ab4f8]'
                        : 'bg-[#dadce0] hover:bg-[#1a73e8]'
                    } ${isResizing ? 'bg-[#8ab4f8] w-1.5' : ''}`}
                    title="Arrastrar para redimensionar panel de incidencias"
                  >
                    <div className={`w-0.5 h-6 rounded-full ${isDark ? 'bg-[#5f6368]' : 'bg-[#9aa0a6]'}`} />
                  </div>

                  <IncidentFeedSidebar width={sidebarWidth} />
                </>
              )}
            </motion.div>
          )}

          {/* ===================================================================
              STEP 3: The Detail View (Micro - Focused Incident)
              - Top Section: Focused 3D Globe + Scope Panel + ReconBot
              - Bottom Section: Network Topology Graph + Active Defense Motor
              - Resolution Flow: "Resolve / Check" action returning to STEP 2
              =================================================================== */}
          {selectedIncidentId && selectedIncident && (
            <motion.div
              key="step-3-detail-view"
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -10 }}
              transition={{ duration: 0.2 }}
              className={`w-full flex-1 p-3 lg:p-4 flex flex-col gap-3 max-w-[1720px] mx-auto pb-16 transition-colors ${
                isDark ? 'bg-[#131314]' : 'bg-[#f8f9fa]'
              }`}
            >
              {/* Navigation Back Bar */}
              <div
                className={`flex items-center justify-between pb-2 border-b ${
                  isDark ? 'border-[#3c4043]' : 'border-[#dadce0]'
                }`}
              >
                <div className="flex items-center gap-2">
                  <button
                    onClick={() => selectIncident(null)}
                    className={`p-1 px-2 rounded border transition cursor-pointer flex items-center gap-1.5 font-mono text-xs ${
                      isDark
                        ? 'bg-[#1e1f20] hover:bg-[#282a2c] border-[#3c4043] text-[#e8eaed]'
                        : 'bg-white hover:bg-[#f8f9fa] border-[#dadce0] text-[#202124] shadow-sm'
                    }`}
                    title="Regresar a la vista global [ESC]"
                  >
                    <ArrowLeft className="w-3.5 h-3.5" />
                    <span>Volver a Vista Global</span>
                    <span className="font-mono text-[9px] px-1 py-0.2 rounded border border-[#3c4043] bg-[#282a2c] text-[#9aa0a6]">[ESC]</span>
                  </button>

                  <span className={`font-mono text-xs ${isDark ? 'text-[#5f6368]' : 'text-[#9aa0a6]'}`}>/</span>

                  <span className="font-mono text-xs font-bold text-[#e8eaed]">
                    {selectedIncident.id}: {selectedIncident.name}
                  </span>
                </div>

                <div className="flex items-center gap-2 font-mono text-[11px]">
                  <span className={isDark ? 'text-[#9aa0a6]' : 'text-[#5f6368]'}>COORDENADAS:</span>
                  <span className={isDark ? 'text-[#e8eaed] font-bold' : 'text-[#202124] font-bold'}>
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
                  <div className="grid grid-cols-1 lg:grid-cols-12 gap-3 items-stretch h-auto lg:h-[480px]">
                    
                    {/* Col 1 (3 cols): Incident Scope, Blast Radius & Paper triggers */}
                    <div className="lg:col-span-3 h-[420px] lg:h-full min-h-0">
                      <IncidentScopePanel 
                        incident={selectedIncident} 
                        onOpenHunting={(ip) => {
                          setHuntingInitialIp(ip);
                          setIsHuntingModalOpen(true);
                        }}
                      />
                    </div>

                    {/* Col 2 (5 cols): Focused 3D Globe */}
                    <div
                      className={`lg:col-span-5 h-[360px] lg:h-full rounded-md border flex flex-col relative overflow-hidden transition-colors ${
                        isDark ? 'bg-[#1e1f20] border-[#3c4043]' : 'bg-white border-[#dadce0]'
                      }`}
                    >
                      <div
                        className={`p-2.5 border-b shrink-0 flex items-center justify-between font-mono text-xs ${
                          isDark ? 'border-[#3c4043] bg-[#282a2c]' : 'border-[#dadce0] bg-[#f8f9fa]'
                        }`}
                      >
                        <span className="font-semibold text-[#e8eaed]">
                          ENFOQUE ORBITAL // {selectedIncident.sourceCountry.toUpperCase()}
                        </span>
                        <span className={`text-[10px] ${isDark ? 'text-[#9aa0a6]' : 'text-[#5f6368]'}`}>
                          IP: {selectedIncident.sourceIp} ({selectedIncident.asn})
                        </span>
                      </div>

                      <div className="flex-1 w-full h-full min-h-0 relative flex items-center justify-center">
                        <TacticalGlobe3D isDetailView={true} />
                      </div>
                    </div>

                    {/* Col 3 (4 cols): Intel & Incident Chat (ReconBot) */}
                    <div className="lg:col-span-4 h-[440px] lg:h-full flex flex-col min-h-0">
                      <ReconBot
                        isMissionActive={false}
                        targetReached={true}
                        onStartMission={() => {}}
                        onResetMission={() => {}}
                      />
                    </div>
                  </div>

                  {/* Bottom Section: Network Topology & Active Defense Motor */}
                  <div className="space-y-3 pt-1">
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
        )}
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
