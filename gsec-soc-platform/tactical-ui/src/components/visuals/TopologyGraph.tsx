import { useState, useEffect } from 'react';
import { Database, Shield, Activity, Server, Radio } from 'lucide-react';
import { useTacticalStore } from '../../store/useTacticalStore';
import { fetchTopology, TopologyResponse } from '../../services/api';

export const TopologyGraph = () => {
  const { selectedIncidentId, incidents, theme } = useTacticalStore();
  const [selectedNode, setSelectedNode] = useState<'edge' | 'core' | 'target'>('core');
  const [backendTopology, setBackendTopology] = useState<TopologyResponse | null>(null);

  const isDark = theme === 'dark';
  const activeIncident = incidents.find((i) => i.id === selectedIncidentId);
  const isContained = activeIncident?.quarantineStatus === 'CONTAINED';

  useEffect(() => {
    let isMounted = true;
    const day = activeIncident?.dayDetected || 15;
    fetchTopology(day)
      .then((data) => {
        if (isMounted) setBackendTopology(data);
      })
      .catch((err) => {
        console.warn('[Topology] Backend offline, using local visual fallback:', err);
      });
    return () => {
      isMounted = false;
    };
  }, [activeIncident?.dayDetected]);

  return (
    <div
      className={`p-4 rounded-xl border flex flex-col justify-between h-[340px] relative overflow-hidden select-none font-sans transition-colors duration-300 ${
        isDark ? 'bg-[#09090b] border-neutral-800 text-neutral-100' : 'bg-white border-slate-200 text-slate-900 shadow-md'
      }`}
    >
      {/* 1. Header & Boundary Legend */}
      <div
        className={`flex items-center justify-between border-b pb-2.5 z-10 ${
          isDark ? 'border-neutral-800/80' : 'border-slate-200'
        }`}
      >
        <div className="flex items-center gap-2">
          <Activity className={`w-4 h-4 ${isDark ? 'text-neutral-400' : 'text-slate-600'}`} />
          <span className="text-xs font-mono font-bold uppercase tracking-wider">
            Topologia de Red // Vector {activeIncident?.id || 'FORENSE'}
          </span>
        </div>
        <div className="flex items-center gap-3 text-[10px] font-mono">
          <span className="flex items-center gap-1.5">
            <span className="w-2 h-2 rounded-full bg-[#22c55e]" /> PERIMETRO DEFENDIDO
          </span>
          <span className="flex items-center gap-1.5">
            <span className={`w-2 h-2 rounded-full ${isDark ? 'bg-neutral-600' : 'bg-slate-400'}`} /> CLUSTER K8s
          </span>
          <span className="flex items-center gap-1.5">
            <span className="w-2 h-2 rounded-full bg-[#ef4444]" /> VECTOR HOSTIL
          </span>
        </div>
      </div>

      {/* 2. SVG Flow Layer */}
      <svg className="absolute inset-0 w-full h-full pointer-events-none z-0">
        <line
          x1="66%"
          y1="12%"
          x2="66%"
          y2="88%"
          stroke={isDark ? '#27272a' : '#cbd5e1'}
          strokeWidth="1"
          strokeDasharray="4 4"
        />
        <line
          x1="24%"
          y1="50%"
          x2="48%"
          y2="50%"
          stroke={isDark ? '#52525b' : '#94a3b8'}
          strokeWidth="1.5"
        />
        <line
          x1="52%"
          y1="50%"
          x2="80%"
          y2="50%"
          stroke={isContained ? '#22c55e' : '#ef4444'}
          strokeWidth={isContained ? '1.5' : '2'}
          strokeDasharray={isContained ? '4 4' : 'none'}
        />
      </svg>

      {/* Boundary Watermark Text */}
      <div
        className={`absolute top-11 left-[67%] text-[9px] font-mono uppercase tracking-widest pointer-events-none ${
          isDark ? 'text-neutral-600' : 'text-slate-400'
        }`}
      >
        ← RED INTERNA // WAN EXTERNA →
      </div>

      {/* 3. Interactive Nodes */}
      <div className="relative z-10 flex items-center justify-around my-auto px-4">
        {/* Node 1: Internal Defended Core */}
        <div
          onClick={() => setSelectedNode('edge')}
          className={`w-44 p-3 rounded-xl border transition-all cursor-pointer ${
            isDark
              ? `bg-[#0e1015] border-neutral-800 hover:border-neutral-700 ${selectedNode === 'edge' ? 'ring-1 ring-neutral-500' : ''}`
              : `bg-slate-50 border-slate-200 hover:border-slate-300 ${selectedNode === 'edge' ? 'ring-1 ring-slate-400' : ''}`
          }`}
        >
          <div className="flex items-center justify-between text-xs mb-1">
            <span className="font-mono font-bold">SEDE CENTRAL</span>
            <Shield className="w-3.5 h-3.5 text-[#22c55e]" />
          </div>
          <div className={`text-[10px] font-mono ${isDark ? 'text-neutral-500' : 'text-slate-500'}`}>10.0.4.0/24</div>
          <div className="text-[9px] font-mono text-[#22c55e] mt-1.5 flex items-center gap-1">
            <span className="w-1.5 h-1.5 rounded-full bg-[#22c55e]" />
            <span>ENCLAVE SEGURO</span>
          </div>
        </div>

        {/* Node 2: Compromised or Targeted Entity */}
        <div
          onClick={() => setSelectedNode('core')}
          className={`w-48 p-3 rounded-xl border transition-all cursor-pointer ${
            !isContained
              ? isDark ? 'border-red-900/80 bg-red-950/20' : 'border-red-300 bg-red-50'
              : isDark ? 'border-emerald-900/80 bg-emerald-950/20' : 'border-emerald-300 bg-emerald-50'
          } ${selectedNode === 'core' ? (isDark ? 'ring-1 ring-neutral-500' : 'ring-1 ring-slate-400') : ''}`}
        >
          <div className="flex items-center justify-between text-xs mb-1">
            <span className="font-mono font-bold truncate max-w-[130px]">
              {activeIncident?.targetEntity.split('(')[0] || 'RECURSO AFECTADO'}
            </span>
            <Server className={`w-3.5 h-3.5 ${!isContained ? 'text-[#ef4444]' : 'text-[#22c55e]'}`} />
          </div>
          <div className={`text-[10px] font-mono ${isDark ? 'text-neutral-500' : 'text-slate-500'}`}>
            {activeIncident?.domainTld.split(' ')[0] || '10.0.1.1'}
          </div>
          <div
            className={`text-[9px] font-mono mt-1.5 flex items-center gap-1 ${
              !isContained ? 'text-[#ef4444]' : 'text-[#22c55e]'
            }`}
          >
            <span className={`w-1.5 h-1.5 rounded-full ${!isContained ? 'bg-[#ef4444]' : 'bg-[#22c55e]'}`} />
            <span>{!isContained ? 'VECTOR DIRIGIDO' : 'AISLADO'}</span>
          </div>
        </div>

        {/* Node 3: External Threat Actor C2 */}
        <div
          onClick={() => setSelectedNode('target')}
          className={`w-44 p-3 rounded-xl border transition-all cursor-pointer ${
            isDark
              ? `bg-[#0e1015] border-neutral-800 hover:border-neutral-700 ${selectedNode === 'target' ? 'ring-1 ring-neutral-500' : ''}`
              : `bg-slate-50 border-slate-200 hover:border-slate-300 ${selectedNode === 'target' ? 'ring-1 ring-slate-400' : ''}`
          }`}
        >
          <div className="flex items-center justify-between text-xs mb-1">
            <span className="font-mono font-bold truncate">
              {activeIncident?.sourceCountry.toUpperCase() || 'EXTERNO'}
            </span>
            <Radio className={`w-3.5 h-3.5 ${!isContained ? 'text-[#ef4444]' : (isDark ? 'text-neutral-500' : 'text-slate-400')}`} />
          </div>
          <div className={`text-[10px] font-mono ${isDark ? 'text-neutral-400' : 'text-slate-600'}`}>
            {activeIncident?.sourceIp || '0.0.0.0'}
          </div>
          <div className={`text-[9px] font-mono mt-1.5 truncate ${isDark ? 'text-neutral-500' : 'text-slate-500'}`}>
            {activeIncident?.asn.split('(')[0] || 'ASN'}
          </div>
        </div>
      </div>

      {/* 4. Technical telemetry footer */}
      <div
        className={`p-2 rounded-lg border flex items-center justify-between text-[10px] font-mono ${
          isDark ? 'bg-[#000000] border-neutral-900 text-neutral-400' : 'bg-slate-100 border-slate-200 text-slate-600'
        }`}
      >
        <span>
          ESTADO:{' '}
          <strong className={!isContained ? 'text-[#ef4444]' : 'text-[#22c55e]'}>
            {!isContained ? 'TRAFICO HOSTIL ACTIVO' : 'CUARENTENA IPTABLES ACTIVA'}
          </strong>
        </span>
        <div className="flex items-center gap-3">
          {backendTopology && (
            <span className="flex items-center gap-1 text-cyan-500 font-bold">
              <span className="w-1.5 h-1.5 rounded-full bg-cyan-400 animate-pulse" />
              <span>GOLANG BACKEND // DÍA {backendTopology.day} SYNC</span>
            </span>
          )}
          <span>LATENCIA: 0.8ms (FIBER REST API)</span>
        </div>
      </div>
    </div>
  );
};
