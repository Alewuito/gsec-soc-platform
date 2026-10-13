import { create } from 'zustand';
import { EnterpriseIncident, ENTERPRISE_INCIDENTS } from '../types/incidents';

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
        text: `Comandos del Playbook Zero-Day: Escriba /investigar, /aislar_host, /crear_senuelo o /auditar para ejecutar las compuertas forenses.`,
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

export const useTacticalStore = create<TacticalState>((set, get) => ({
  // Authentication
  isAuthenticated: false,
  currentUser: null,
  login: (analystId: string) => {
    const cleanId = analystId.trim().toUpperCase() || 'OPERADOR-7';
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
    set({
      isAuthenticated: false,
      currentUser: null,
      selectedIncidentId: null,
    });
  },

  // Navigation / Focused incident
  selectedIncidentId: null,
  selectIncident: (id: string | null) => {
    if (id === null) {
      set({ selectedIncidentId: null });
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
      // Step 2: Custom Micro-Segmentation
      const updatedSteps = { ...get().playbookSteps, [incidentId]: 3 as const };
      const updatedIncidents = get().incidents.map((i) =>
        i.id === incidentId ? { ...i, quarantineStatus: 'QUARANTINE_PENDING' as const } : i
      );

      const replyMsg: ChatMessage = {
        sender: 'bot',
        text: `[PASO 2 COMPLETADO] Regla inyectada en kernel: "${inc.iptablesRule}". Trafico marcado en AMBER (Aislamiento en curso). Despliegue un señuelo de distraccion con /crear_senuelo.`,
        time: nowTime,
      };

      set({
        playbookSteps: updatedSteps,
        incidents: updatedIncidents,
        soarStep: 2,
        chatHistories: { ...get().chatHistories, [incidentId]: [...currentChat, replyMsg] },
        terminalLogs: [
          ...get().terminalLogs,
          `[IPTABLES] ${inc.iptablesRule}`,
          `[EBPF] Hook ${inc.ebpfHookName} activo en ingress.`,
        ],
      });
    } else if (action === 'decoy') {
      // Step 3: Decoy Honeypot Deployment
      const updatedSteps = { ...get().playbookSteps, [incidentId]: 4 as const };
      const updatedHoneypots = { ...get().honeypotActive, [incidentId]: true };

      const replyMsg: ChatMessage = {
        sender: 'bot',
        text: `[PASO 3 COMPLETADO] Nodo señuelo (Honeypot Decoy Cowrie-01) desplegado en DMZ. El vector hostil ha sido redirigido para atrapar artefactos secundarios. Todo listo para auditoria final con /auditar.`,
        time: nowTime,
      };

      set({
        playbookSteps: updatedSteps,
        honeypotActive: updatedHoneypots,
        soarStep: 3,
        chatHistories: { ...get().chatHistories, [incidentId]: [...currentChat, replyMsg] },
        terminalLogs: [
          ...get().terminalLogs,
          `[DECOY] Redireccion hacia honeypot dummy (10.0.99.5:443) establecida.`,
          `[DECEPTION] Patron de ataque desarmado sin exposicion de datos reales.`,
        ],
      });
    } else if (action === 'audit') {
      // Step 4: Post-Incident Auditing & Operator Sign-Off
      const auditReport: ForensicAuditReport = {
        incidentId,
        operator,
        timestamp: new Date().toISOString(),
        cveId: inc.cveId,
        iocHashes: [inc.payloadHashSha256],
        rulesEnforced: [inc.iptablesRule, `bpf_hook:${inc.ebpfHookName}`],
        decoyNode: 'Honeypot-Cowrie-UMA-01',
        analystSignOff: customNotes || `Mitigacion zero-day verificada por ${operator}. Perimetro restablecido.`,
      };

      get().resolveIncident(incidentId);
      set({
        auditReports: { ...get().auditReports, [incidentId]: auditReport },
        terminalLogs: [
          ...get().terminalLogs,
          `[AUDIT] Dictamen forense firmado por ${operator} para ${incidentId}.`,
          `[RESOLVE] Caso archivado con exito en registro inmutable DuckDB.`,
        ],
      });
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
