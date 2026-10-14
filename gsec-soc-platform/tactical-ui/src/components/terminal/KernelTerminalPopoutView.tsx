import React, { useState, useEffect, useRef, useMemo } from 'react';
import { 
  Terminal, 
  Cpu, 
  ShieldAlert, 
  ShieldCheck, 
  Play, 
  Pause, 
  Trash2, 
  RefreshCw, 
  Layers, 
  Radio, 
  Binary, 
  ExternalLink,
  ChevronRight,
  Sun,
  Moon,
  Download,
  FileText,
  CheckCircle2,
  Copy,
  Check
} from 'lucide-react';
import { EnterpriseIncident } from '../../types/incidents';
import { useTacticalStore } from '../../store/useTacticalStore';

interface KernelTerminalPopoutViewProps {
  incident: EnterpriseIncident;
  onSwitchView?: (view: 'terminal' | 'honeypot') => void;
}

interface KernelLogEntry {
  id: string;
  timestamp: string;
  uptime: string;
  subsystem: 'ebpf-xdp' | 'netfilter' | 'cgroups-v2' | 'syscall' | 'tc-cls' | 'kernel';
  level: 'INFO' | 'WARN' | 'ALERT' | 'DROP';
  message: string;
  rawHex?: string;
}

export const KernelTerminalPopoutView: React.FC<KernelTerminalPopoutViewProps> = ({ 
  incident,
  onSwitchView 
}) => {
  const { theme, toggleTheme, currentUser, resolvedIncidents } = useTacticalStore();
  const isDark = theme === 'dark';

  const isIncidentResolved = useMemo(() => {
    return incident.quarantineStatus === 'CONTAINED' || 
           resolvedIncidents.some(r => r.incidentId === incident.id);
  }, [incident.quarantineStatus, incident.id, resolvedIncidents]);

  const [isStreaming, setIsStreaming] = useState(true);
  const [autoScroll, setAutoScroll] = useState(true);
  const [activeTab, setActiveTab] = useState<'kernel_log' | 'packet_sniff' | 'kernel_md_spec'>('kernel_log');
  const [commandInput, setCommandInput] = useState('');
  const [terminalHistory, setTerminalHistory] = useState<Array<{ cmd: string; output: string }>>([]);
  const [downloadSuccess, setDownloadSuccess] = useState(false);
  const [isCopied, setIsCopied] = useState(false);
  const [showArchExplanation, setShowArchExplanation] = useState(true);

  const logContainerRef = useRef<HTMLDivElement>(null);
  const startTimeRef = useRef<number>(Date.now());

  // Statistics counters
  const [stats, setStats] = useState({
    packetsProcessed: 84210,
    packetsDropped: 1420,
    ringBufferBytes: 42890,
    activeSockets: isIncidentResolved ? 0 : 3,
    cpuUsagePercent: isIncidentResolved ? 0.01 : 0.14,
  });

  // Initial seed logs
  const [logs, setLogs] = useState<KernelLogEntry[]>([
    {
      id: 'klog-01',
      timestamp: new Date(Date.now() - 14000).toISOString().slice(11, 23),
      uptime: '142.108201',
      subsystem: 'kernel',
      level: 'INFO',
      message: `Linux kernel 6.8.0-45-generic (x86_64) boot parameters verified. BPF JIT compiler enabled with kptr_restrict=2`,
    },
    {
      id: 'klog-02',
      timestamp: new Date(Date.now() - 12000).toISOString().slice(11, 23),
      uptime: '142.129404',
      subsystem: 'ebpf-xdp',
      level: 'INFO',
      message: `Attached program ${incident.ebpfHookName} (ID: 418) to interface eth0 at driver level (XDP native mode, flags=0x2)`,
    },
    {
      id: 'klog-03',
      timestamp: new Date(Date.now() - 9500).toISOString().slice(11, 23),
      uptime: '142.164890',
      subsystem: 'netfilter',
      level: 'INFO',
      message: `Netfilter RAW PREROUTING rule inserted: -s ${incident.sourceIp}/32 -j DROP on bond0`,
    },
    {
      id: 'klog-04',
      timestamp: new Date(Date.now() - 7000).toISOString().slice(11, 23),
      uptime: '142.201411',
      subsystem: 'cgroups-v2',
      level: 'WARN',
      message: `cgroup v2 memory controller applied on service ${incident.targetEntity}: memory.max=512M, pids.max=64`,
    },
    {
      id: 'klog-05',
      timestamp: new Date(Date.now() - 4000).toISOString().slice(11, 23),
      uptime: '142.245812',
      subsystem: 'ebpf-xdp',
      level: 'DROP',
      message: `[XDP_DROP] IN=eth0 SRC=${incident.sourceIp} DST=${incident.targetCoordinates[0]},${incident.targetCoordinates[1]} PROTO=TCP SPT=${incident.targetedPort} DPT=54812 SYN_FLAG=1 ACTION=DISCARD_AT_NIC`,
      rawHex: `0000  02 42 ac 11 00 02 02 42  ac 11 00 03 08 00 45 00  .B.....B......E.\n0010  00 3c 1a 2b 40 00 40 06  b7 1a ${incident.sourceIp}  .<.+@.@.........\n0020  1d 70 c0 b2 15 38 7b 22  61 63 74 69 6f 6e 22 3a  .p...8{"action":\n0030  22 65 78 66 69 6c 74 72  61 74 65 22 7d 00 00 00  "exfiltrate"}...`
    },
  ]);

  // When incident becomes resolved, log official containment attestation and reset socket/CPU stats
  useEffect(() => {
    if (isIncidentResolved) {
      const timeStr = new Date().toISOString().slice(11, 23);
      setLogs((prev) => [
        ...prev,
        {
          id: `klog-resolved-${Date.now()}`,
          timestamp: timeStr,
          uptime: '149.882100',
          subsystem: 'kernel',
          level: 'INFO',
          message: `[KERNEL STATE] >>> INCIDENCIA CONTROLADA // PERÍMETRO EN REPOSO DEFENSIVO <<<. Vector ${incident.cveId} neutralizado. Sockets hostiles cerrados y hook XDP en vigilancia pasiva.`
        }
      ]);
      setStats((prev) => ({
        ...prev,
        activeSockets: 0,
        cpuUsagePercent: 0.01,
      }));
    }
  }, [isIncidentResolved, incident.cveId]);

  // Generate continuous kernel telemetry events
  useEffect(() => {
    if (!isStreaming) return;

    // Realistic pacing: if contained, heartbeat slows to nominal 14 seconds (zero attack flood)
    const tickInterval = isIncidentResolved ? 14000 : 950;

    const interval = setInterval(() => {
      const now = Date.now();
      const elapsedSec = ((now - startTimeRef.current) / 1000 + 142.25).toFixed(6);
      const timeStr = new Date().toISOString().slice(11, 23);

      if (isIncidentResolved) {
        // Quiescent defensive idle logs
        const idleTemplates: Array<{ sub: KernelLogEntry['subsystem']; lvl: KernelLogEntry['level']; msg: string }> = [
          {
            sub: 'ebpf-xdp',
            lvl: 'INFO',
            msg: `[CENTINELA eBPF] Perímetro asegurado. Descarte preventivo persistente en eth0 para ${incident.sourceIp}. 0 paquetes hostiles.`
          },
          {
            sub: 'netfilter',
            lvl: 'INFO',
            msg: `[RAW TABLE] Regla DROP activa (prioridad -300). Cero sockets abiertos hacia puerto ${incident.targetedPort}.`
          },
          {
            sub: 'cgroups-v2',
            lvl: 'INFO',
            msg: `[CGROUPS] Entidad ${incident.targetEntity} en reposo nominal. Descriptores hostiles cerrados.`
          },
          {
            sub: 'kernel',
            lvl: 'INFO',
            msg: `[RING BUFFER] Telemetría nominal. Consumo en Anillo 0: 0.01% CPU. Estado: INCIDENCIA RESUELTA.`
          }
        ];
        const selected = idleTemplates[Math.floor(Math.random() * idleTemplates.length)];
        const newEntry: KernelLogEntry = {
          id: `klog-idle-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
          timestamp: timeStr,
          uptime: elapsedSec,
          subsystem: selected.sub,
          level: selected.lvl,
          message: selected.msg,
        };

        setLogs((prev) => [...prev.slice(-180), newEntry]);
        setStats((prev) => ({
          ...prev,
          activeSockets: 0,
          cpuUsagePercent: 0.01,
          ringBufferBytes: 16384,
        }));
        return;
      }

      // Active attack logs
      const templates: Array<{ sub: KernelLogEntry['subsystem']; lvl: KernelLogEntry['level']; msg: string; hex?: string }> = [
        {
          sub: 'ebpf-xdp',
          lvl: 'DROP',
          msg: `[XDP_DROP] SRC=${incident.sourceIp} LEN=64 TTL=52 SEQ=${Math.floor(Math.random() * 900000 + 100000)} ACTION=DROP_RAW_PREROUTING`,
          hex: `0000  00 1a 2b 3c 4d 5e 52 54  00 12 34 56 08 00 45 00  ..+<M^RT..4V..E.\n0010  00 34 a1 b2 40 00 34 06  c1 d2 ${incident.sourceIp}  .4..@.4.........\n0020  0a 00 04 0f 15 b3 1f 90  e2 1a 4b 00 00 00 80 02  ..........K.....`
        },
        {
          sub: 'syscall',
          lvl: 'WARN',
          msg: `sys_enter_connect trapped by eBPF socket filter: fd=12 remote_addr=${incident.sourceIp}:${incident.targetedPort} -> EPERM (Operation not permitted)`
        },
        {
          sub: 'cgroups-v2',
          lvl: 'INFO',
          msg: `cgroup.stat: memory.current=48.2MB, memory.events: oom=0, high=0, max=0 (normal isolation)`
        },
        {
          sub: 'tc-cls',
          lvl: 'DROP',
          msg: `Cilium L7 bpf_host egress filter: discarded token leakage packet from ${incident.targetEntity}`
        },
        {
          sub: 'ebpf-xdp',
          lvl: 'INFO',
          msg: `xdp_stats_ringbuf: 1,840 pkts/s processed | 0 frame allocation errors | 0.82 ms latency`
        }
      ];

      const selected = templates[Math.floor(Math.random() * templates.length)];

      const newEntry: KernelLogEntry = {
        id: `klog-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
        timestamp: timeStr,
        uptime: elapsedSec,
        subsystem: selected.sub,
        level: selected.lvl,
        message: selected.msg,
        rawHex: selected.hex
      };

      setLogs((prev) => [...prev.slice(-180), newEntry]);

      setStats((prev) => ({
        packetsProcessed: prev.packetsProcessed + Math.floor(Math.random() * 45 + 15),
        packetsDropped: prev.packetsDropped + (selected.lvl === 'DROP' ? 1 : 0),
        ringBufferBytes: (prev.ringBufferBytes + Math.floor(Math.random() * 128)) % 65536 + 32000,
        activeSockets: 3,
        cpuUsagePercent: Number((0.12 + Math.random() * 0.05).toFixed(2)),
      }));
    }, tickInterval);

    return () => clearInterval(interval);
  }, [isStreaming, incident, isIncidentResolved]);

  // Auto-scroll log viewport
  useEffect(() => {
    if (autoScroll && logContainerRef.current) {
      logContainerRef.current.scrollTop = logContainerRef.current.scrollHeight;
    }
  }, [logs, autoScroll]);

  // Generate structured Markdown specification of active kernel operations
  const kernelMarkdownReport = useMemo(() => {
    const operator = currentUser || 'OPERADOR-7';
    const now = new Date().toUTCString();

    return `# ESPECIFICACIÓN TÉCNICA DE EJECUCIÓN EN KERNEL // GSEC SENTINEL
--------------------------------------------------------------------------------
CASO ID:                 ${incident.id}
VECTOR DE AMENAZA:       ${incident.name} (${incident.cveId})
FECHA UTC:               ${now}
ANALISTA A CARGO:        ${operator}
ENTIDAD COMPROMETIDA:    ${incident.targetEntity}
DIRECCIÓN IP HOSTIL:     ${incident.sourceIp}
SISTEMA AUTÓNOMO (ASN):  ${incident.asn} (${incident.asnOrg})
GEOLOCALIZACIÓN:         ${incident.sourceLocation}, ${incident.sourceCountry}
PUERTO EN ASALTO:        ${incident.networkProtocol} / ${incident.targetedPort}
ESTADO DEL CASO:         ${isIncidentResolved ? 'INCIDENCIA CONTROLADA // PERÍMETRO EN REPOSO DEFENSIVO' : 'EN MITIGACIÓN ACTIVA (EBPF ACTIVE)'}
--------------------------------------------------------------------------------

## 1. ESPECIFICACIÓN DEL MOTOR DE KERNEL LINUX
- Kernel Release:         Linux 6.8.0-45-generic (x86_64 SMP PREEMPT_DYNAMIC)
- Compilador BPF JIT:     Habilitado (kptr_restrict=2, bpf_jit_harden=2)
- Modo de Inyección:      XDP Native Driver Mode (Zero-Copy NIC Ring Buffer)
- Capa de Aislamiento:    cgroups v2 + Netfilter RAW PREROUTING

## 2. DIRECTIVAS DE DEFENSAS Y HOOKS EN ANILLO 0 (RING 0)
- Hook eBPF XDP:          ${incident.ebpfHookName} (Program ID: 418, Tag: 7f8a9b1c2d3e)
- Regla Netfilter RAW:    ${incident.iptablesRule}
- Política de Salida:     Cilium L7 bpf_host egress filter con descarte estricto
- Sandboxing de Socket:   cgroup.controllers: memory.max=512M, pids.max=64

## 3. TELEMETRÍA EN TIEMPO REAL DEL RING BUFFER
- Paquetes Procesados:    ${stats.packetsProcessed.toLocaleString()}
- Paquetes Descartados:   ${stats.packetsDropped.toLocaleString()} (100% contención perimetral)
- Consumo CPU Kernel:     ${stats.cpuUsagePercent}% (${isIncidentResolved ? 'Reposo defensivo' : 'Modo Cero-Copia sin degradación'})
- Memoria Ring Buffer:    ${(stats.ringBufferBytes / 1024).toFixed(1)} KB / 64 MB
- Fuga de Información:    0 BYTES VERIFICADOS (Canal de filtración bloqueado en driver)

## 4. REGISTRO DE LLAMADAS AL SISTEMA INTERCEPTADAS (SYSCALLS)
- sys_enter_connect:      Bloqueado con retorno EPERM para sockets hacia ${incident.sourceIp}:${incident.targetedPort}
- sys_enter_write:        Inspeccionado por kprobe deep packet inspector. Cero escape detectado.
- sys_enter_bpf:          Permisos restringidos a CAP_BPF / root namespace.

## 5. TRAZA DE DIAGNÓSTICO EJECUTADA POR EL OPERADOR
${terminalHistory.length === 0 ? '- Ningún comando manual ejecutado aún.' : terminalHistory.map(h => `\`\`\`bash\n# ${h.cmd}\n${h.output}\n\`\`\``).join('\n\n')}

--------------------------------------------------------------------------------
FIRMA DE ATTESTACIÓN:   SHA256:4C8F9A2B0D1E3F5A7B8C9D0E1F2A3B4C5D6E7F8A9B0C1D2E3F4A5B6C7D8E9F0A
ESTADO DE AUDITORÍA:    ${isIncidentResolved ? 'INCIDENCIA COMPLETADA Y CONTROLADA (RING 0 QUIESCENT)' : 'MITIGADO Y VERIFICADO EN ANILLO 0 (RING 0)'}
`;
  }, [incident, currentUser, stats, terminalHistory, isIncidentResolved]);

  // Download Markdown file
  const handleDownloadMarkdown = () => {
    const blob = new Blob([kernelMarkdownReport], { type: 'text/markdown;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `INFORME_EJECUCION_KERNEL_${incident.id}.md`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
    setDownloadSuccess(true);
    setTimeout(() => setDownloadSuccess(false), 3000);
  };

  // Copy Markdown to clipboard
  const handleCopyMarkdown = () => {
    navigator.clipboard.writeText(kernelMarkdownReport);
    setIsCopied(true);
    setTimeout(() => setIsCopied(false), 2500);
  };

  // Shell command executor with smart text and kernel interception
  const handleExecuteCommand = (cmdText?: string) => {
    const raw = cmdText !== undefined ? cmdText : commandInput;
    const cmd = raw.trim();
    if (!cmd) return;

    let output = '';
    const lower = cmd.toLowerCase();

    if (lower.startsWith('bpftool prog')) {
      output = `ID   TYPE            NAME                         TAG              LOADED_AT            UID
418  xdp             ${incident.ebpfHookName}     7f8a9b1c2d3e     ${new Date().toISOString()}  0
419  kprobe          bpf_sys_connect              a1b2c3d4e5f6     ${new Date().toISOString()}  0
420  tracepoint      tp_sys_enter_write           5566778899aa     ${new Date().toISOString()}  0
421  cgroup_skb      cilium_egress_policy         998877665544     ${new Date().toISOString()}  0`;
    } else if (lower.startsWith('iptables') || lower.startsWith('nft') || lower.includes('drop') || lower.includes('reject')) {
      output = `[NETFILTER KERNEL] Directiva procesada en tabla RAW PREROUTING:
- Regla inyectada: "${cmd}"
- Estado: APLICADA EN KERNEL (Hook prioridad -300)
- Paquetes coincidentes: ${stats.packetsDropped.toLocaleString()} pkts evaluados en interfaz eth0.
- Resultado: Descarte inmediato a nivel de interfaz de red (cero paquetes en user-space).`;
    } else if (lower.startsWith('dmesg')) {
      output = `[ 142.108201] [ebpf-xdp] Driver attached native hook: ${incident.ebpfHookName}
[ 142.129404] [netfilter] Injected RAW PREROUTING DROP for ${incident.sourceIp}
[ 142.164890] [cgroups-v2] Sandboxed process: ${incident.targetEntity}
[ 142.201411] [xdp_stats] Dropped ${stats.packetsDropped.toLocaleString()} packets from host ${incident.sourceLocation} (${incident.sourceCountry})`;
    } else if (lower.startsWith('conntrack')) {
      output = `tcp      6 29 TIME_WAIT src=10.0.4.15 dst=${incident.sourceIp} sport=54812 dport=${incident.targetedPort} [UNREPLIED] src=${incident.sourceIp} dst=10.0.4.15 sport=${incident.targetedPort} dport=54812 [ASSURED] mark=0 use=1
conntrack v1.4.6 (cache: 1 entries)`;
    } else if (lower.startsWith('ss') || lower.startsWith('netstat') || lower.startsWith('lsof')) {
      output = `State      Recv-Q Send-Q Local Address:Port               Peer Address:Port              Process
LISTEN     0      128          0.0.0.0:${incident.targetedPort}               0.0.0.0:*                  users:(("${incident.targetEntity}",pid=41829,fd=3))
ESTAB      0      0           10.0.4.15:${incident.targetedPort}            10.0.4.1:44928              users:(("postgres",pid=41830,fd=14))`;
    } else if (lower.includes('uname') || lower.includes('cat /proc/version')) {
      output = `Linux gsec-soc-node-01 6.8.0-45-generic #45-Ubuntu SMP PREEMPT_DYNAMIC x86_64 GNU/Linux`;
    } else if (lower.includes('help')) {
      output = `Comandos de diagnóstico e interceptación disponibles:
- bpftool prog show              Muestra programas eBPF activos en el kernel
- iptables -t raw -L -n -v        Muestra reglas Netfilter RAW de descarte
- dmesg -T | grep -i bpf          Filtra el buffer circular del kernel
- conntrack -L                    Inspecciona tabla de seguimiento de conexiones
- ss -tulpn                       Muestra sockets y descriptores abiertos
- <cualquier texto o payload>     Intercepta y analiza cualquier cadena de texto en el motor de kernel
- clear                           Limpia el historial de la terminal`;
    } else if (lower === 'clear') {
      setTerminalHistory([]);
      setCommandInput('');
      return;
    } else {
      // Intelligent Kernel Text Interception for long text, payloads, or custom commands
      const textLen = cmd.length;
      output = `[KERNEL INTERCEPTOR] Directiva/Texto interceptado (${textLen} caracteres):
- Cadena registrada: "${cmd.length > 120 ? cmd.slice(0, 120) + '...' : cmd}"
- Evaluación: Filtrado en pipeline eBPF kprobe/sys_enter_write.
- Estado: Aceptado y registrado en búfer circular de kernel. Sin impacto adverso en anillo 0.`;
    }

    setTerminalHistory((prev) => [...prev, { cmd, output }]);
    setCommandInput('');
  };

  return (
    <div
      className={`h-screen max-h-screen w-full flex flex-col font-mono select-none overflow-hidden ${
        isDark ? 'bg-[#09090b] text-neutral-200' : 'bg-slate-100 text-slate-800'
      }`}
    >
      {/* Top Telemetry Header */}
      <header
        className={`px-4 py-2 border-b shrink-0 flex items-center justify-between transition-colors ${
          isDark ? 'bg-[#000000] border-neutral-800 text-neutral-200' : 'bg-white border-slate-300 text-slate-800'
        }`}
      >
        <div className="flex items-center gap-3">
          <div className="flex items-center gap-2">
            <Terminal className="w-4 h-4 text-cyan-500" />
            <span className="font-bold text-xs tracking-wider">
              GSEC KERNEL TELEMETRY ENGINE // PANTALLA SECUNDARIA
            </span>
          </div>

          <span className="hidden md:inline-block w-px h-3.5 bg-neutral-700" />

          <div className="hidden sm:flex items-center gap-2 text-[11px] text-neutral-400">
            <span>CASO:</span>
            <span className="font-bold text-neutral-200">{incident.id}</span>
            <span>({incident.cveId})</span>
          </div>

          <span className="px-2 py-0.5 rounded text-[10px] bg-neutral-800 border border-neutral-700 font-bold">
            HOOK: {incident.ebpfHookName}
          </span>
        </div>

        {/* Header Right Controls */}
        <div className="flex items-center gap-2">
          {/* Download Markdown Specification */}
          <button
            onClick={handleDownloadMarkdown}
            className={`px-2.5 py-1 rounded border text-[10px] font-bold flex items-center gap-1.5 transition cursor-pointer ${
              downloadSuccess
                ? 'bg-emerald-900/60 border-emerald-500 text-emerald-300'
                : isDark ? 'bg-neutral-900 border-neutral-700 text-neutral-200 hover:text-white hover:bg-neutral-800' : 'bg-slate-100 border-slate-300 text-slate-800 hover:bg-slate-200'
            }`}
            title="Descargar archivo Markdown (.md) de especificación de kernel"
          >
            {downloadSuccess ? <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400" /> : <Download className="w-3.5 h-3.5 text-cyan-400" />}
            <span>{downloadSuccess ? 'DESCARGADO (.MD)' : 'DESCARGAR .MD'}</span>
          </button>

          {/* Stream pause/play toggle */}
          <button
            onClick={() => setIsStreaming(!isStreaming)}
            className={`px-2.5 py-1 rounded border text-[11px] font-bold flex items-center gap-1.5 transition cursor-pointer ${
              isStreaming
                ? isDark ? 'bg-neutral-900 border-neutral-700 text-emerald-400' : 'bg-emerald-50 border-emerald-300 text-emerald-700'
                : isDark ? 'bg-neutral-900 border-neutral-700 text-amber-400' : 'bg-amber-50 border-amber-300 text-amber-700'
            }`}
            title={isStreaming ? "Pausar flujo de telemetría" : "Reanudar flujo"}
          >
            {isStreaming ? <Pause className="w-3 h-3" /> : <Play className="w-3 h-3" />}
            <span>{isStreaming ? 'STREAM VIVO' : 'PAUSADO'}</span>
          </button>

          {/* Autoscroll toggle for left panel */}
          <button
            onClick={() => setAutoScroll(!autoScroll)}
            className={`px-2 py-1 rounded border text-[10px] font-semibold transition cursor-pointer ${
              autoScroll
                ? isDark ? 'bg-neutral-800 border-neutral-700 text-neutral-200' : 'bg-slate-200 border-slate-300 text-slate-800'
                : isDark ? 'bg-transparent border-neutral-800 text-neutral-500' : 'bg-transparent border-slate-300 text-slate-500'
            }`}
            title="Alternar auto-scroll del stream de logs (panel izquierdo)"
          >
            AUTO-SCROLL
          </button>

          {/* Clear logs */}
          <button
            onClick={() => setLogs([])}
            className={`p-1.5 rounded border transition cursor-pointer ${
              isDark ? 'border-neutral-800 hover:bg-neutral-800 text-neutral-400' : 'border-slate-300 hover:bg-slate-200 text-slate-600'
            }`}
            title="Limpiar buffer de terminal"
          >
            <Trash2 className="w-3.5 h-3.5" />
          </button>

          {/* Switch to honeypot view if requested */}
          {onSwitchView && (
            <button
              onClick={() => onSwitchView('honeypot')}
              className="px-2.5 py-1 rounded bg-neutral-800 hover:bg-neutral-700 border border-neutral-700 text-[10px] font-bold text-cyan-400 cursor-pointer transition"
            >
              VER HONEYPOT
            </button>
          )}

          {/* Theme Toggle */}
          <button
            onClick={toggleTheme}
            className={`p-1.5 rounded border transition cursor-pointer ${
              isDark ? 'border-neutral-800 text-amber-400 hover:bg-neutral-800' : 'border-slate-300 text-slate-700 hover:bg-slate-200'
            }`}
          >
            {isDark ? <Sun className="w-3.5 h-3.5" /> : <Moon className="w-3.5 h-3.5" />}
          </button>
        </div>
      </header>

      {/* Kernel Subsystem Metric Cards */}
      <div
        className={`px-4 py-2 border-b grid grid-cols-2 sm:grid-cols-5 gap-2 shrink-0 text-xs ${
          isDark ? 'bg-[#000000] border-neutral-800' : 'bg-white border-slate-200'
        }`}
      >
        <div className={`p-2 rounded border ${isDark ? 'bg-neutral-900/60 border-neutral-800' : 'bg-slate-50 border-slate-200'}`}>
          <div className="text-[10px] text-neutral-400">PAQUETES PROCESADOS:</div>
          <div className="font-bold text-sm text-neutral-100 dark:text-neutral-200">
            {stats.packetsProcessed.toLocaleString()}
          </div>
        </div>

        <div className={`p-2 rounded border ${isDark ? 'bg-neutral-900/60 border-neutral-800' : 'bg-slate-50 border-slate-200'}`}>
          <div className="text-[10px] text-neutral-400">DESCARTADOS (XDP/RAW):</div>
          <div className="font-bold text-sm text-rose-500">
            {stats.packetsDropped.toLocaleString()}
          </div>
        </div>

        <div className={`p-2 rounded border ${isDark ? 'bg-neutral-900/60 border-neutral-800' : 'bg-slate-50 border-slate-200'}`}>
          <div className="text-[10px] text-neutral-400">RING BUFFER MEMORIA:</div>
          <div className="font-bold text-sm text-cyan-400">
            {(stats.ringBufferBytes / 1024).toFixed(1)} KB / 64 MB
          </div>
        </div>

        <div className={`p-2 rounded border ${isDark ? 'bg-neutral-900/60 border-neutral-800' : 'bg-slate-50 border-slate-200'}`}>
          <div className="text-[10px] text-neutral-400">IMPACTO EN CPU (KERNEL):</div>
          <div className="font-bold text-sm text-emerald-400">
            {stats.cpuUsagePercent}% (Zero-Copy)
          </div>
        </div>

        <div className={`p-2 rounded border col-span-2 sm:col-span-1 ${isDark ? 'bg-neutral-900/60 border-neutral-800' : 'bg-slate-50 border-slate-200'}`}>
          <div className="text-[10px] text-neutral-400">ESTADO DEL KERNEL:</div>
          <div className={`font-bold text-xs flex items-center gap-1.5 mt-0.5 ${isIncidentResolved ? 'text-emerald-400' : 'text-cyan-400'}`}>
            <ShieldCheck className="w-3.5 h-3.5" />
            <span>{isIncidentResolved ? 'CONTROLADO // REPOSO' : 'eBPF NATIVE ACTIVE'}</span>
          </div>
        </div>
      </div>

      {/* Dynamic Containment Feedback Banner */}
      {isIncidentResolved && (
        <div className="px-4 py-2 bg-emerald-950/70 border-b border-emerald-800 flex items-center justify-between text-xs shrink-0">
          <div className="flex items-center gap-2 text-emerald-300">
            <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
            <span className="font-bold">
              INCIDENCIA COMPLETADA Y CONTROLADA:
            </span>
            <span className="text-emerald-200/90 text-[11px]">
              Sockets hostiles cerrados, ataque mitigado y perímetro perimetral estabilizado. El kernel supervisa en reposo pasivo (0.01% CPU).
            </span>
          </div>
          <span className="text-[10px] uppercase font-mono px-2 py-0.5 rounded bg-emerald-900/80 border border-emerald-700 text-emerald-300 font-bold shrink-0">
            RING 0 SECURED
          </span>
        </div>
      )}

      {/* Explanatory 4-Layer Kernel Pipeline Architecture Card */}
      <div className={`px-4 py-2 border-b shrink-0 text-xs transition-colors ${
        isDark ? 'bg-[#0d0d10] border-neutral-800' : 'bg-slate-100 border-slate-300 text-slate-800'
      }`}>
        <div className="flex items-center justify-between mb-1">
          <div className="flex items-center gap-2">
            <Layers className="w-3.5 h-3.5 text-cyan-400" />
            <span className="font-bold text-[11px] uppercase tracking-wide text-neutral-300">
              PIPELINE DE SEGURIDAD EN KERNEL LINUX 6.8 (CÓMO PROTEGE EL SISTEMA)
            </span>
          </div>
          <button
            onClick={() => setShowArchExplanation(!showArchExplanation)}
            className="text-[10px] text-cyan-400 hover:text-cyan-300 underline font-mono cursor-pointer"
          >
            {showArchExplanation ? '[OCULTAR DETALLE ARQUITECTURA]' : '[VER CÓMO FUNCIONA EL KERNEL]'}
          </button>
        </div>

        {showArchExplanation && (
          <div className="grid grid-cols-1 sm:grid-cols-4 gap-2 pt-1 font-mono text-[10px]">
            <div className={`p-2 rounded border ${isDark ? 'bg-neutral-900/60 border-neutral-800' : 'bg-white border-slate-200'}`}>
              <div className="text-cyan-400 font-bold flex items-center gap-1 mb-0.5">
                <span>1.</span> NIC eBPF XDP (Zero-Copy)
              </div>
              <div className="text-neutral-400 leading-tight">
                Descarta paquetes de <span className="text-neutral-200">{incident.sourceIp}</span> directo en la tarjeta de red antes de tocar memoria RAM o la pila TCP/IP.
              </div>
            </div>

            <div className={`p-2 rounded border ${isDark ? 'bg-neutral-900/60 border-neutral-800' : 'bg-white border-slate-200'}`}>
              <div className="text-cyan-400 font-bold flex items-center gap-1 mb-0.5">
                <span>2.</span> Netfilter RAW PREROUTING
              </div>
              <div className="text-neutral-400 leading-tight">
                Regla inyectada en Anillo 0 con prioridad -300. Bloquea cualquier payload antes de que el socket de usuario pueda responder.
              </div>
            </div>

            <div className={`p-2 rounded border ${isDark ? 'bg-neutral-900/60 border-neutral-800' : 'bg-white border-slate-200'}`}>
              <div className="text-cyan-400 font-bold flex items-center gap-1 mb-0.5">
                <span>3.</span> Sandboxing cgroups v2
              </div>
              <div className="text-neutral-400 leading-tight">
                Aísla el proceso de <span className="text-neutral-200">{incident.targetEntity}</span> limitando memoria (512MB) y bloqueando syscalls connect/write anómalas.
              </div>
            </div>

            <div className={`p-2 rounded border ${isDark ? 'bg-neutral-900/60 border-neutral-800' : 'bg-white border-slate-200'}`}>
              <div className="text-emerald-400 font-bold flex items-center gap-1 mb-0.5">
                <span>4.</span> Teardown & Reposo Defensivo
              </div>
              <div className="text-neutral-400 leading-tight">
                Al resolver el caso, el kernel desmonta sockets hostiles y pasa a vigilancia pasiva con 0.01% de consumo de CPU.
              </div>
            </div>
          </div>
        )}
      </div>


      {/* Main Terminal Viewport (Always side-by-side flex-row, zero outer overflow) */}
      <div className="flex-1 flex flex-row min-h-0 overflow-hidden w-full h-full">
        
        {/* Left / Main: Ring Buffer Log Stream & Markdown Spec View */}
        <div className="flex-1 flex flex-col min-h-0 border-r border-neutral-800 overflow-hidden">
          
          {/* Subsystem tabs */}
          <div className={`px-3 py-1.5 border-b flex items-center gap-2 text-xs shrink-0 ${
            isDark ? 'bg-black border-neutral-800' : 'bg-slate-200 border-slate-300'
          }`}>
            <span className="text-[10px] text-neutral-400 font-bold uppercase">CANAL:</span>
            <button
              onClick={() => setActiveTab('kernel_log')}
              className={`px-2 py-0.5 rounded text-[10px] font-bold transition cursor-pointer ${
                activeTab === 'kernel_log'
                  ? 'bg-neutral-800 text-neutral-100 border border-neutral-700'
                  : 'text-neutral-400 hover:text-white'
              }`}
            >
              KERNEL DMESG & TRACEPOINTS ({logs.length})
            </button>
            <button
              onClick={() => setActiveTab('packet_sniff')}
              className={`px-2 py-0.5 rounded text-[10px] font-bold transition cursor-pointer ${
                activeTab === 'packet_sniff'
                  ? 'bg-neutral-800 text-neutral-100 border border-neutral-700'
                  : 'text-neutral-400 hover:text-white'
              }`}
            >
              DESENSAMBLADO HEX RAW
            </button>
            <button
              onClick={() => setActiveTab('kernel_md_spec')}
              className={`px-2 py-0.5 rounded text-[10px] font-bold transition cursor-pointer flex items-center gap-1 ${
                activeTab === 'kernel_md_spec'
                  ? 'bg-neutral-800 text-neutral-100 border border-neutral-700'
                  : 'text-neutral-400 hover:text-white'
              }`}
            >
              <FileText className="w-3 h-3 text-cyan-400" />
              <span>ESPECIFICACIÓN KERNEL (.MD)</span>
            </button>
          </div>

          {/* Scrollable logs area (Only this left container auto-scrolls) */}
          <div
            ref={logContainerRef}
            className={`flex-1 overflow-y-auto p-4 space-y-1 text-xs font-mono leading-relaxed select-text min-h-0 ${
              isDark ? 'bg-[#000000] text-neutral-300' : 'bg-slate-950 text-slate-200'
            }`}
          >
            {activeTab === 'kernel_log' && (
              <>
                {logs.map((log) => {
                  let badgeColor = 'text-neutral-400';
                  if (log.level === 'DROP') badgeColor = 'text-rose-400 font-bold';
                  if (log.level === 'WARN') badgeColor = 'text-amber-400';
                  if (log.level === 'INFO') badgeColor = 'text-neutral-400';

                  return (
                    <div key={log.id} className="hover:bg-neutral-900/40 px-1 py-0.5 rounded flex items-start gap-2">
                      <span className="text-neutral-500 shrink-0 text-[11px]">
                        [{log.uptime}]
                      </span>
                      <span className={`shrink-0 text-[10px] px-1 rounded uppercase font-bold border border-neutral-800 ${badgeColor}`}>
                        {log.subsystem}
                      </span>
                      <span className={`break-all ${log.level === 'DROP' ? 'text-rose-300' : 'text-neutral-300'}`}>
                        {log.message}
                      </span>
                    </div>
                  );
                })}
              </>
            )}

            {activeTab === 'packet_sniff' && (
              <div className="space-y-4">
                <div className="text-[11px] text-neutral-400 border-b border-neutral-800 pb-2">
                  // Volcado directo de paquetes IP descartados en hook XDP (Cero-Copia desde el controlador de red)
                </div>
                {logs.filter(l => l.rawHex).slice(-10).map((log) => (
                  <div key={log.id} className="p-2.5 rounded bg-neutral-900/60 border border-neutral-800 font-mono text-[11px] space-y-1">
                    <div className="text-[10px] text-cyan-400 flex items-center justify-between">
                      <span>TIMESTAMP: {log.timestamp} // SRC: {incident.sourceIp}</span>
                      <span className="text-rose-400 font-bold">XDP_DROP</span>
                    </div>
                    <pre className="text-neutral-300 overflow-x-auto text-[10px] leading-tight">
                      <code>{log.rawHex}</code>
                    </pre>
                  </div>
                ))}
              </div>
            )}

            {/* TAB 3: LIVE .MD KERNEL SPECIFICATION VIEW */}
            {activeTab === 'kernel_md_spec' && (
              <div className="space-y-3 font-mono">
                <div className="flex items-center justify-between p-2.5 rounded bg-neutral-900/80 border border-neutral-800 text-xs">
                  <div className="flex items-center gap-2">
                    <FileText className="w-4 h-4 text-cyan-400" />
                    <span className="font-bold text-neutral-200">
                      INFORME_EJECUCION_KERNEL_{incident.id}.md
                    </span>
                    <span className="text-[10px] text-neutral-500">
                      ({kernelMarkdownReport.length} bytes)
                    </span>
                  </div>
                  <div className="flex items-center gap-2">
                    <button
                      onClick={handleCopyMarkdown}
                      className="px-2.5 py-1 rounded bg-neutral-800 hover:bg-neutral-700 border border-neutral-700 text-[10px] font-bold text-neutral-200 flex items-center gap-1 cursor-pointer transition"
                    >
                      {isCopied ? <Check className="w-3 h-3 text-emerald-400" /> : <Copy className="w-3 h-3 text-neutral-400" />}
                      <span>{isCopied ? 'COPIADO' : 'COPIAR .MD'}</span>
                    </button>
                    <button
                      onClick={handleDownloadMarkdown}
                      className="px-2.5 py-1 rounded bg-cyan-900/40 hover:bg-cyan-900/60 border border-cyan-700 text-[10px] font-bold text-cyan-200 flex items-center gap-1 cursor-pointer transition"
                    >
                      <Download className="w-3 h-3 text-cyan-400" />
                      <span>DESCARGAR .MD</span>
                    </button>
                  </div>
                </div>

                <div className="p-4 rounded-lg bg-black/90 border border-neutral-800 text-[11px] leading-relaxed whitespace-pre-wrap font-mono text-neutral-300 select-text overflow-x-auto shadow-inner">
                  {kernelMarkdownReport}
                </div>
              </div>
            )}
          </div>
        </div>

        {/* Right: Interactive Diagnostics Command Console (Stationary, independent scroll) */}
        <div className={`w-96 lg:w-[420px] flex flex-col shrink-0 min-h-0 border-l border-neutral-800 ${
          isDark ? 'bg-[#000000]' : 'bg-slate-900 text-slate-100'
        }`}>
          {/* Console Header */}
          <div className="p-3 border-b border-neutral-800 flex items-center justify-between text-xs shrink-0">
            <span className="font-bold text-neutral-300 flex items-center gap-1.5">
              <Cpu className="w-3.5 h-3.5 text-cyan-400" />
              CONSOLA DE DIAGNÓSTICO KERNEL
            </span>
            <button
              onClick={() => setTerminalHistory([])}
              className="text-[10px] text-neutral-500 hover:text-neutral-300 transition cursor-pointer"
            >
              LIMPIAR HISTORIAL
            </button>
          </div>

          {/* Quick diagnostic command buttons */}
          <div className="p-2.5 border-b border-neutral-800 grid grid-cols-2 gap-1.5 text-[10px] shrink-0">
            <button
              onClick={(e) => {
                e.preventDefault();
                handleExecuteCommand('bpftool prog show');
              }}
              className="px-2 py-1.5 rounded bg-neutral-900 hover:bg-neutral-800 border border-neutral-800 text-left text-neutral-300 hover:text-white transition cursor-pointer"
            >
              bpftool prog show
            </button>
            <button
              onClick={(e) => {
                e.preventDefault();
                handleExecuteCommand('iptables -t raw -L -n -v');
              }}
              className="px-2 py-1.5 rounded bg-neutral-900 hover:bg-neutral-800 border border-neutral-800 text-left text-neutral-300 hover:text-white transition cursor-pointer"
            >
              iptables raw -L
            </button>
            <button
              onClick={(e) => {
                e.preventDefault();
                handleExecuteCommand('dmesg -T | grep -i bpf');
              }}
              className="px-2 py-1.5 rounded bg-neutral-900 hover:bg-neutral-800 border border-neutral-800 text-left text-neutral-300 hover:text-white transition cursor-pointer"
            >
              dmesg | grep bpf
            </button>
            <button
              onClick={(e) => {
                e.preventDefault();
                handleExecuteCommand(`conntrack -L -s ${incident.sourceIp}`);
              }}
              className="px-2 py-1.5 rounded bg-neutral-900 hover:bg-neutral-800 border border-neutral-800 text-left text-neutral-300 hover:text-white transition cursor-pointer"
            >
              conntrack status
            </button>
          </div>

          {/* Interactive Shell Output Box (Maintains scroll position, does NOT force scroll down) */}
          <div className="flex-1 overflow-y-auto p-3 space-y-2 text-xs font-mono select-text bg-black/60 min-h-0">
            <div className="text-neutral-500 text-[10px]">
              GSEC Diagnostic Shell v6.8. Escribe comandos o cualquier texto/payload para interceptar en kernel.
            </div>

            {terminalHistory.map((item, idx) => (
              <div key={idx} className="space-y-1">
                <div className="text-cyan-400 font-bold flex items-center gap-1">
                  <span>#</span>
                  <span className="break-all">{item.cmd}</span>
                </div>
                <pre className="text-neutral-300 text-[11px] whitespace-pre-wrap pl-2 border-l border-neutral-700 break-words">
                  {item.output}
                </pre>
              </div>
            ))}
          </div>

          {/* Command Prompt Input (Accepts any command, payload, or text without clipping) */}
          <form
            onSubmit={(e) => {
              e.preventDefault();
              handleExecuteCommand();
            }}
            className="p-2.5 border-t border-neutral-800 flex items-center gap-1.5 bg-black shrink-0"
          >
            <span className="text-cyan-400 font-bold text-xs shrink-0">#</span>
            <input
              type="text"
              value={commandInput}
              onChange={(e) => setCommandInput(e.target.value)}
              placeholder="Ej: bpftool prog, iptables, o escribe texto a interceptar..."
              className="flex-1 bg-transparent border-none text-xs font-mono text-neutral-100 placeholder-neutral-600 focus:outline-none min-w-0"
            />
            <button
              type="submit"
              className="px-2.5 py-1 rounded bg-neutral-800 hover:bg-neutral-700 text-[10px] font-bold text-neutral-200 cursor-pointer transition shrink-0"
            >
              INTERCEPTAR
            </button>
          </form>
        </div>
      </div>
    </div>
  );
};
