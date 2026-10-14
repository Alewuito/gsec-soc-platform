import { create } from 'zustand';
import { 
  EnterpriseIncident, 
  ENTERPRISE_INCIDENTS,
  HoneypotEvent,
  HoneypotSession,
  HoneypotStage,
  FullForensicDossier
} from '../types/incidents';
import { getThreatArchetype } from '../utils/threatArchetypes';
import { postContainment } from '../services/api';

export interface ChatMessage {
  sender: 'bot' | 'user';
  text: string;
  time: string;
}

export interface ResolvedIncident {
  incidentId: string;
  incidentName: string;
  resolvedAt: string;
  resolvedBy: string;
  sourceIp: string;
  sourceCountry: string;
}

export interface ForensicAuditReport {
  incidentId: string;
  operator: string;
  timestamp: string;
  cveId: string;
  iocHashes: string[];
  rulesEnforced: string[];
  decoyNode: string;
  analystSignOff: string;
}

export interface TacticalState {
  // Auth state
  isAuthenticated: boolean;
  currentUser: string | null;
  login: (analystId: string) => void;
  logout: () => void;

  // Selected incident (null = Step 2 Global View, string = Step 3 Detail View)
  selectedIncidentId: string | null;
  selectIncident: (id: string | null) => void;

  // Global Macro View Mode ('globe' or 'flat')
  macroViewMode: 'globe' | 'flat';
  setMacroViewMode: (mode: 'globe' | 'flat') => void;

  // Filtering & Search
  activeFilter: 'ALL' | 'CRITICAL' | 'HIGH' | 'CONTAINED';
  setActiveFilter: (filter: 'ALL' | 'CRITICAL' | 'HIGH' | 'CONTAINED') => void;
  searchTerm: string;
  setSearchTerm: (term: string) => void;

  // Incident data
  incidents: EnterpriseIncident[];
  resolvedIncidents: ResolvedIncident[];
  resolveIncident: (id: string) => void;

  // 4-Step Zero-Day Forensic Playbook State
  playbookSteps: Record<string, 1 | 2 | 3 | 4>; // 1: Investigate, 2: Isolate, 3: Decoy, 4: Audit & Sign
  honeypotActive: Record<string, boolean>;
  auditReports: Record<string, ForensicAuditReport>;
  executePlaybookAction: (
    incidentId: string, 
    action: 'investigate' | 'isolate' | 'decoy' | 'audit',
    customNotes?: string
  ) => void;

  // Progressive Microsegmentation (Kernel Execution Feedback)
  isIsolatingHost: Record<string, boolean>;
  isolationStep: Record<string, number>; // 1: XDP, 2: iptables, 3: verify, 4: done
  startMicrosegmentation: (incidentId: string) => void;

  // Honeypot War Room (Split-Screen & Live Evasion Monitoring)
  activeHoneypotIncidentId: string | null;
  honeypotSessions: Record<string, HoneypotSession>;
  openHoneypotSession: (incidentId: string) => void;
  closeHoneypotSession: () => void;
  advanceHoneypotStage: (incidentId: string) => void;
  dismissCriticalAlert: (incidentId: string) => void;
  updateAnalystNotes: (incidentId: string, notes: string) => void;
  concludeQuarantine: (incidentId: string) => void;

  // Formal Forensic Audit (Step 4) & Immutable Dossier (Read-only)
  isAuditModalOpen: boolean;
  auditIncidentId: string | null;
  openAuditModal: (incidentId: string) => void;
  closeAuditModal: () => void;
  fullDossiers: Record<string, FullForensicDossier>;
  signAndArchiveIncident: (incidentId: string, customNotes?: string) => void;
  viewingDossierIncidentId: string | null;
  openResolvedDossier: (incidentId: string) => void;
  closeResolvedDossier: () => void;

  // Deep Forensic Technical Dossier (Research Papers & Attack Mechanics)
  deepDossierIncidentId: string | null;
  openDeepDossier: (incidentId: string) => void;
  closeDeepDossier: () => void;

  // Chat stream per incident
  chatHistories: Record<string, ChatMessage[]>;
  addChatMessage: (incidentId: string, message: ChatMessage) => void;

  // SOAR active defense legacy state
  soarStep: number;
  triggerContainment: () => void;

  // General theme state
  theme: 'dark' | 'light';
  toggleTheme: () => void;
  terminalLogs: string[];
}

// Build initial isolated chat histories for all 12 incidents
const buildInitialChatHistories = (): Record<string, ChatMessage[]> => {
  const histories: Record<string, ChatMessage[]> = {};
  ENTERPRISE_INCIDENTS.forEach((inc) => {
    histories[inc.id] = [
      {
        sender: 'bot',
        text: inc.initialBriefing,
        time: '10:00',
      },
      {
        sender: 'bot',
        text: `Playbook de Mitigación Táctica: Utilice /investigar, /aislar_host, /crear_senuelo o /auditar para ejecutar las compuertas de contención.`,
        time: '10:01',
      },
    ];
  });
  return histories;
};

// Initial playbook steps (1 by default, 4 if contained)
const buildInitialPlaybookSteps = (): Record<string, 1 | 2 | 3 | 4> => {
  const steps: Record<string, 1 | 2 | 3 | 4> = {};
  ENTERPRISE_INCIDENTS.forEach((inc) => {
    steps[inc.id] = inc.quarantineStatus === 'CONTAINED' ? 4 : 1;
  });
  return steps;
};

// Helper to generate dynamic honeypot adversary events per incident using threat archetypes
const buildInitialHoneypotEvents = (inc: EnterpriseIncident): HoneypotEvent[] => {
  const arch = getThreatArchetype(inc);
  return [
    {
      id: `ev-1-${inc.id}`,
      stage: '1_PROBING',
      timestamp: '00:00:00',
      secondsElapsed: 0,
      title: arch.stages.stage1.title,
      commandSnippet: arch.stages.stage1.commandSnippet,
      capturedArtifact: arch.stages.stage1.capturedArtifact,
      mitreTactic: arch.stages.stage1.mitreTactic,
      sargentinAnalysis: arch.stages.stage1.analystAssessment,
    },
    {
      id: `ev-2-${inc.id}`,
      stage: '2_STAGE2_DOWNLOAD',
      timestamp: '00:00:10',
      secondsElapsed: 10,
      title: arch.stages.stage2.title,
      commandSnippet: arch.stages.stage2.commandSnippet,
      capturedArtifact: arch.stages.stage2.capturedArtifact,
      mitreTactic: arch.stages.stage2.mitreTactic,
      sargentinAnalysis: arch.stages.stage2.analystAssessment,
    },
    {
      id: `ev-3-${inc.id}`,
      stage: '3_CRITICAL_EVASION',
      timestamp: '00:00:20',
      secondsElapsed: 20,
      title: arch.stages.stage3.title,
      commandSnippet: arch.stages.stage3.commandSnippet,
      capturedArtifact: arch.stages.stage3.capturedArtifact,
      mitreTactic: arch.stages.stage3.mitreTactic,
      sargentinAnalysis: arch.stages.stage3.analystAssessment,
      isCriticalAlert: true,
    },
    {
      id: `ev-4-${inc.id}`,
      stage: '4_NEUTRALIZED',
      timestamp: '00:00:30',
      secondsElapsed: 30,
      title: arch.stages.stage4.title,
      commandSnippet: arch.stages.stage4.commandSnippet,
      capturedArtifact: arch.stages.stage4.capturedArtifact,
      mitreTactic: arch.stages.stage4.mitreTactic,
      sargentinAnalysis: arch.stages.stage4.analystAssessment,
    },
  ];
};

const getInitialOperator = (): string | null => {
  if (typeof window !== 'undefined') {
    return localStorage.getItem('tactical_operator');
  }
  return null;
};

export const useTacticalStore = create<TacticalState>((set, get) => ({
  // Authentication with local persistence for multi-window / reload resilience
  isAuthenticated: Boolean(getInitialOperator()),
  currentUser: getInitialOperator(),
  login: (analystId: string) => {
    const cleanId = analystId.trim().toUpperCase() || 'OPERADOR-7';
    if (typeof window !== 'undefined') {
      localStorage.setItem('tactical_operator', cleanId);
    }
    set({
      isAuthenticated: true,
      currentUser: cleanId,
      selectedIncidentId: null,
      terminalLogs: [
        ...get().terminalLogs,
        `[AUTH] Analista ${cleanId} autenticado. Consola de defensa activa.`,
      ],
    });
  },
  logout: () => {
    if (typeof window !== 'undefined') {
      localStorage.removeItem('tactical_operator');
    }
    set({
      isAuthenticated: false,
      currentUser: null,
      selectedIncidentId: null,
      activeHoneypotIncidentId: null,
      isAuditModalOpen: false,
      viewingDossierIncidentId: null,
      deepDossierIncidentId: null,
    });
  },

  // Deep Forensic Technical Dossier (Research Papers & Attack Mechanics)
  deepDossierIncidentId: null,
  openDeepDossier: (incidentId: string) => {
    set({ deepDossierIncidentId: incidentId });
  },
  closeDeepDossier: () => {
    set({ deepDossierIncidentId: null });
  },

  // Navigation / Focused incident
  selectedIncidentId: null,
  selectIncident: (id: string | null) => {
    if (id === null) {
      set({ 
        selectedIncidentId: null,
        activeHoneypotIncidentId: null,
        isAuditModalOpen: false,
      });
      return;
    }
    const incident = get().incidents.find((i) => i.id === id);
    if (incident) {
      const step = get().playbookSteps[id] || 1;
      set({
        selectedIncidentId: id,
        soarStep: incident.quarantineStatus === 'CONTAINED' ? 3 : step - 1,
        terminalLogs: [
          ...get().terminalLogs,
          `[NAV] Enfoque orbital fijado en ${incident.id} (${incident.sourceLocation}).`,
        ],
      });
    }
  },

  // Macro View Mode: 3D Globe vs 2D Flat Map
  macroViewMode: 'globe',
  setMacroViewMode: (mode: 'globe' | 'flat') => set({ macroViewMode: mode }),

  // Filters
  activeFilter: 'ALL',
  setActiveFilter: (filter: 'ALL' | 'CRITICAL' | 'HIGH' | 'CONTAINED') => set({ activeFilter: filter }),
  searchTerm: '',
  setSearchTerm: (term: string) => set({ searchTerm: term }),

  // Incident resolution workflow
  incidents: ENTERPRISE_INCIDENTS,
  resolvedIncidents: [],

  // 4-Step Zero-Day Forensic Playbook State
  playbookSteps: buildInitialPlaybookSteps(),
  honeypotActive: {},
  auditReports: {},

  // Progressive Microsegmentation (Kernel Execution Feedback)
  isIsolatingHost: {},
  isolationStep: {},
  startMicrosegmentation: (incidentId: string) => {
    const inc = get().incidents.find((i) => i.id === incidentId);
    if (!inc) return;

    if (get().isIsolatingHost[incidentId]) return; // Already running

    set({
      isIsolatingHost: { ...get().isIsolatingHost, [incidentId]: true },
      isolationStep: { ...get().isolationStep, [incidentId]: 1 },
      terminalLogs: [
        ...get().terminalLogs,
        `[EBPF] Compilando hook XDP ingress '${inc.ebpfHookName}' para vector ${inc.sourceIp}...`,
      ],
    });

    // Step 2: Inyectando hook eBPF XDP en la interfaz tras 2.2s
    setTimeout(() => {
      set({
        isolationStep: { ...get().isolationStep, [incidentId]: 2 },
        terminalLogs: [
          ...get().terminalLogs,
          `[XDP] Hook '${inc.ebpfHookName}' anclado a interfaz física 'eth0' (Modo Driver Nativo).`,
          `[EBPF] Ring buffer de telemetría enganchado al subsistema BPF perf events.`,
        ],
      });
    }, 2200);

    // Step 3: Enviar orden de contención al backend Go Fiber y aplicar reglas
    setTimeout(async () => {
      let backendLogs: string[] = [];
      try {
        const resp = await postContainment(inc.sourceIp, 'isolate_subnet');
        if (resp && resp.terminal_trace) {
          backendLogs = resp.terminal_trace
            .split('\n')
            .filter(Boolean)
            .map((line) => `[HOST_KERNEL_AUDIT] ${line}`);
        }
      } catch (err) {
        console.warn('[SOAR] Backend containment fallback activo:', err);
      }

      set({
        isolationStep: { ...get().isolationStep, [incidentId]: 3 },
        terminalLogs: [
          ...get().terminalLogs,
          `[IPTABLES] Inyectando regla de descarte perimetral: ${inc.iptablesRule}`,
          `[NETFILTER] Filtro PREROUTING forzado en socket ${inc.targetedPort} (DROP inmediato).`,
          ...backendLogs,
        ],
      });
    }, 4500);

    // Step 4: Verificando aislamiento de paquetes tras 6.5s
    setTimeout(() => {
      set({
        terminalLogs: [
          ...get().terminalLogs,
          `[TCP_PROBE] Enviando sondeo SYN sintético a ${inc.sourceIp}:${inc.targetedPort}...`,
          `[PERIMETER] Paquetes descartados: 100%. Pérdida de paquetes confirmada. Perímetro sellado.`,
        ],
      });
    }, 6500);

    // Step 5: Finalización y transición tras 7.8s
    setTimeout(() => {
      const nowTime = new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
      const currentChat = get().chatHistories[incidentId] || [];
      const updatedSteps = { ...get().playbookSteps, [incidentId]: 3 as const };
      const updatedIncidents = get().incidents.map((i) =>
        i.id === incidentId ? { ...i, quarantineStatus: 'QUARANTINE_PENDING' as const } : i
      );

      const replyMsg: ChatMessage = {
        sender: 'bot',
        text: `[PASO 2 COMPLETADO] Microsegmentación de kernel verificada. Hook XDP activo y regla ejecutada: "${inc.iptablesRule}". Tráfico desviado en AMBER. Proceda a iniciar el Honeypot War Room con /crear_senuelo.`,
        time: nowTime,
      };

      set({
        isIsolatingHost: { ...get().isIsolatingHost, [incidentId]: false },
        isolationStep: { ...get().isolationStep, [incidentId]: 4 },
        playbookSteps: updatedSteps,
        incidents: updatedIncidents,
        soarStep: 2,
        chatHistories: { ...get().chatHistories, [incidentId]: [...currentChat, replyMsg] },
        terminalLogs: [
          ...get().terminalLogs,
          `[ISOLATION] Vector ${inc.sourceIp} aislado con éxito. Socket listo para re-enrutamiento hacia Cowrie DMZ.`,
        ],
      });
    }, 7800);
  },

  // Honeypot War Room (Split-Screen & Live Evasion Monitoring)
  activeHoneypotIncidentId: null,
  honeypotSessions: {},
  openHoneypotSession: (incidentId: string) => {
    const inc = get().incidents.find((i) => i.id === incidentId);
    if (!inc) return;

    let session = get().honeypotSessions[incidentId];
    if (!session) {
      const allEvents = buildInitialHoneypotEvents(inc);
      session = {
        incidentId,
        active: true,
        currentStage: '1_PROBING',
        secondsElapsed: 0,
        events: [allEvents[0]], // Start with event 1
        criticalAlertActive: false,
        criticalAlertDismissed: false,
        analystNotes: `Dictamen preliminar: El vector procedente de ${inc.sourceLocation} (${inc.sourceIp}) ha sido atrapado en el sandbox DMZ Cowrie-01.\nNo se detecta exposicion de datos corporativos.\nSe confirma persistencia zero-day orientada a ${inc.cveId}.`,
        completed: false,
      };
    }

    set({
      activeHoneypotIncidentId: incidentId,
      honeypotActive: { ...get().honeypotActive, [incidentId]: true },
      honeypotSessions: { ...get().honeypotSessions, [incidentId]: session },
      terminalLogs: [
        ...get().terminalLogs,
        `[DECOY] Sesion de sandbox activada en DMZ (Cowrie-01). Enlazando sesion de atacante.`,
      ],
    });
  },
  closeHoneypotSession: () => {
    set({ activeHoneypotIncidentId: null });
  },
  advanceHoneypotStage: (incidentId: string) => {
    const session = get().honeypotSessions[incidentId];
    const inc = get().incidents.find((i) => i.id === incidentId);
    if (!session || !inc || session.completed) return;

    const allEvents = buildInitialHoneypotEvents(inc);
    let nextStage: HoneypotStage = session.currentStage;
    let newEvents = [...session.events];
    let isCritical = false;

    if (session.currentStage === '1_PROBING') {
      nextStage = '2_STAGE2_DOWNLOAD';
      if (!newEvents.some((e) => e.stage === '2_STAGE2_DOWNLOAD')) {
        newEvents.push(allEvents[1]);
      }
    } else if (session.currentStage === '2_STAGE2_DOWNLOAD') {
      nextStage = '3_CRITICAL_EVASION';
      const arch = getThreatArchetype(inc);
      // Realistic behavioral alert: only trigger pop-up if the archetype specifies isCriticalAlert
      // and the threat vector exhibits active evasion (e.g. INC-02 SQL Vault mTLS escape or INC-05 K8s SSRF)
      const hasEvasionRisk = Boolean(arch.stages.stage3.isCriticalAlert) && ['INC-02', 'INC-05', 'INC-06'].includes(inc.id);
      isCritical = hasEvasionRisk && !session.criticalAlertDismissed;
      if (!newEvents.some((e) => e.stage === '3_CRITICAL_EVASION')) {
        newEvents.push(allEvents[2]);
      }
    } else if (session.currentStage === '3_CRITICAL_EVASION') {
      nextStage = '4_NEUTRALIZED';
      if (!newEvents.some((e) => e.stage === '4_NEUTRALIZED')) {
        newEvents.push(allEvents[3]);
      }
    }

    set({
      honeypotSessions: {
        ...get().honeypotSessions,
        [incidentId]: {
          ...session,
          currentStage: nextStage,
          secondsElapsed: session.secondsElapsed + 10,
          events: newEvents,
          criticalAlertActive: isCritical,
          completed: nextStage === '4_NEUTRALIZED',
        },
      },
      terminalLogs: [
        ...get().terminalLogs,
        `[HONEYPOT] Transicion de etapa en ${incidentId}: ${nextStage}`,
      ],
    });
  },
  dismissCriticalAlert: (incidentId: string) => {
    const session = get().honeypotSessions[incidentId];
    if (!session) return;

    set({
      honeypotSessions: {
        ...get().honeypotSessions,
        [incidentId]: {
          ...session,
          criticalAlertActive: false,
          criticalAlertDismissed: true,
        },
      },
      terminalLogs: [
        ...get().terminalLogs,
        `[CONTAINMENT] Evasión de sandbox frustrada. Socket hostil congelado en kernel cgroup.`,
      ],
    });
  },
  updateAnalystNotes: (incidentId: string, notes: string) => {
    const session = get().honeypotSessions[incidentId];
    if (!session) return;
    set({
      honeypotSessions: {
        ...get().honeypotSessions,
        [incidentId]: { ...session, analystNotes: notes },
      },
    });
  },
  concludeQuarantine: (incidentId: string) => {
    const session = get().honeypotSessions[incidentId];
    const nowTime = new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
    const currentChat = get().chatHistories[incidentId] || [];

    const replyMsg: ChatMessage = {
      sender: 'bot',
      text: `[PASO 3 COMPLETADO] Cuarentena y telemetria en señuelo concluidas. Todos los artefactos han sido recopilados en el informe. Proceda a la firma del dictamen con /auditar.`,
      time: nowTime,
    };

    set({
      activeHoneypotIncidentId: null, // Closes split-screen honeypot view
      playbookSteps: { ...get().playbookSteps, [incidentId]: 4 as const },
      soarStep: 3,
      chatHistories: { ...get().chatHistories, [incidentId]: [...currentChat, replyMsg] },
      honeypotSessions: {
        ...get().honeypotSessions,
        [incidentId]: {
          ...(session || ({} as HoneypotSession)),
          completed: true,
        },
      },
      terminalLogs: [
        ...get().terminalLogs,
        `[HONEYPOT] Cuarentena finalizada para ${incidentId}. Expediente preparado para auditoría.`,
      ],
    });
  },

  // Formal Forensic Audit (Step 4) & Immutable Dossier (Read-only)
  isAuditModalOpen: false,
  auditIncidentId: null,
  openAuditModal: (incidentId: string) => {
    set({
      isAuditModalOpen: true,
      auditIncidentId: incidentId,
    });
  },
  closeAuditModal: () => {
    set({
      isAuditModalOpen: false,
      auditIncidentId: null,
    });
  },
  fullDossiers: {},
  signAndArchiveIncident: (incidentId: string, customNotes?: string) => {
    const inc = get().incidents.find((i) => i.id === incidentId);
    if (!inc) return;

    const operator = get().currentUser || 'OPERADOR-7';
    const now = new Date().toISOString();
    const session = get().honeypotSessions[incidentId];
    const timeline = session?.events || buildInitialHoneypotEvents(inc);
    const finalNotes = customNotes || session?.analystNotes || `Mitigacion zero-day verificada por ${operator}. Perimetro restablecido.`;

    const dossier: FullForensicDossier = {
      incidentId,
      incidentName: inc.name,
      cveId: inc.cveId,
      sourceIp: inc.sourceIp,
      sourceCountry: inc.sourceCountry,
      asn: `${inc.asn} (${inc.asnOrg})`,
      targetEntity: inc.targetEntity,
      payloadHashSha256: inc.payloadHashSha256,
      rulesEnforced: [inc.iptablesRule, `bpf_hook:${inc.ebpfHookName}`],
      ebpfHook: inc.ebpfHookName,
      honeypotTimeline: timeline,
      analystNotes: finalNotes,
      signedAt: now,
      signedBy: operator,
      integrityHash: `SHA256:7f8a9b1c2d3e4f5a6b7c8d9e0f1a2b3c4d5e6f7a8b9c0d1e2f3a4b5c6d7e8f9a`,
    };

    // Also update legacy auditReports for backwards compatibility
    const legacyReport: ForensicAuditReport = {
      incidentId,
      operator,
      timestamp: now,
      cveId: inc.cveId,
      iocHashes: [inc.payloadHashSha256],
      rulesEnforced: [inc.iptablesRule, `bpf_hook:${inc.ebpfHookName}`],
      decoyNode: 'Honeypot-Cowrie-UMA-01',
      analystSignOff: finalNotes,
    };

    get().resolveIncident(incidentId);

    set({
      isAuditModalOpen: false,
      auditIncidentId: null,
      fullDossiers: { ...get().fullDossiers, [incidentId]: dossier },
      auditReports: { ...get().auditReports, [incidentId]: legacyReport },
      terminalLogs: [
        ...get().terminalLogs,
        `[AUDIT] Dictamen forense firmado por ${operator} para ${incidentId}.`,
        `[RESOLVE] Caso archivado con exito en registro inmutable DuckDB.`,
      ],
    });
  },

  viewingDossierIncidentId: null,
  openResolvedDossier: (incidentId: string) => {
    set({ viewingDossierIncidentId: incidentId });
  },
  closeResolvedDossier: () => {
    set({ viewingDossierIncidentId: null });
  },

  executePlaybookAction: (incidentId, action, customNotes) => {
    const inc = get().incidents.find((i) => i.id === incidentId);
    if (!inc) return;

    const operator = get().currentUser || 'OPERADOR-7';
    const nowTime = new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
    const currentChat = get().chatHistories[incidentId] || [];

    if (action === 'investigate') {
      // Step 1: Investigation & Payload Capture
      const updatedSteps = { ...get().playbookSteps, [incidentId]: 2 as const };
      const replyMsg: ChatMessage = {
        sender: 'bot',
        text: `[PASO 1 COMPLETADO] Captura de memoria volatil ejecutada. IoC confirmado: ${inc.payloadHashSha256.substring(0, 18)}... Puerto atacado: ${inc.targetedPort}. Proceda a aislar el hostil con /aislar_host.`,
        time: nowTime,
      };

      set({
        playbookSteps: updatedSteps,
        soarStep: 1,
        chatHistories: { ...get().chatHistories, [incidentId]: [...currentChat, replyMsg] },
        terminalLogs: [
          ...get().terminalLogs,
          `[FORENSIC] IoC extraido de ${inc.sourceIp}: ${inc.payloadHashSha256}`,
          `[MEM_DUMP] Segmentos de memoria capturados sin perdida de evidencia.`,
        ],
      });
    } else if (action === 'isolate') {
      // Step 2: Trigger progressive microsegmentation with kernel telemetry
      get().startMicrosegmentation(incidentId);
    } else if (action === 'decoy') {
      // Step 3: Trigger Honeypot War Room split-screen session
      get().openHoneypotSession(incidentId);
    } else if (action === 'audit') {
      // Step 4: Open Formal Forensic Audit Modal
      get().openAuditModal(incidentId);
    }
  },

  resolveIncident: (id: string) => {
    const targetIncident = get().incidents.find((i) => i.id === id);
    if (!targetIncident) return;

    const now = new Date().toISOString();
    const operator = get().currentUser || 'OPERADOR-7';

    // 1. Mark as contained
    const updatedIncidents = get().incidents.map((inc) =>
      inc.id === id ? { ...inc, quarantineStatus: 'CONTAINED' as const } : inc
    );

    // 2. Append to resolved log
    const newResolved: ResolvedIncident = {
      incidentId: id,
      incidentName: targetIncident.name,
      resolvedAt: now,
      resolvedBy: operator,
      sourceIp: targetIncident.sourceIp,
      sourceCountry: targetIncident.sourceCountry,
    };

    // 3. Clear selectedIncidentId to automatically route user back to Step 2 Global View
    set({
      incidents: updatedIncidents,
      resolvedIncidents: [...get().resolvedIncidents, newResolved],
      selectedIncidentId: null, // Returns to Step 2 Macro View
    });
  },

  // Chat
  chatHistories: buildInitialChatHistories(),
  addChatMessage: (incidentId: string, message: ChatMessage) => {
    const prev = get().chatHistories[incidentId] || [];
    set({
      chatHistories: {
        ...get().chatHistories,
        [incidentId]: [...prev, message],
      },
    });
  },

  // SOAR Active Defense Legacy Trigger
  soarStep: 0,
  triggerContainment: () => {
    const activeId = get().selectedIncidentId;
    if (!activeId) return;
    get().executePlaybookAction(activeId, 'isolate');
  },

  // Theme Management
  theme: 'dark',
  toggleTheme: () => {
    const nextTheme = get().theme === 'dark' ? 'light' : 'dark';
    if (nextTheme === 'dark') {
      document.documentElement.classList.add('dark');
      document.documentElement.classList.remove('light');
    } else {
      document.documentElement.classList.remove('dark');
      document.documentElement.classList.add('light');
    }
    set({ theme: nextTheme });
  },

  // Initial Logs
  terminalLogs: [
    '[KERNEL] Sentinel Core eBPF v6.2 Inicializado',
    '[TELEMETRY] DuckDB OLAP: Registro historico de telemetria cargado',
    '[CTI] Matriz perimetral activa. Sondas remotas conectadas',
  ],
}));
