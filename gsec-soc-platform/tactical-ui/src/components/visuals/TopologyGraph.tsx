import { useState, useEffect } from 'react';
import { Activity, Server, Radio, Shield } from 'lucide-react';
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
      className={`p-3.5 rounded-md border flex flex-col justify-between h-[330px] relative overflow-hidden select-none font-sans transition-colors ${
        isDark ? 'bg-[#1e1f20] border-[#3c4043] text-[#e8eaed]' : 'bg-[#ffffff] border-[#dadce0] text-[#202124]'
      }`}
    >
      {/* 1. Header & Boundary Legend */}
      <div
        className={`flex items-center justify-between border-b pb-2 z-10 ${
          isDark ? 'border-[#3c4043]' : 'border-[#dadce0]'
        }`}
      >
        <div className="flex items-center gap-2">
          <Activity className={`w-3.5 h-3.5 ${isDark ? 'text-[#8ab4f8]' : 'text-[#1a73e8]'}`} />
          <span className="text-xs font-mono font-bold uppercase tracking-wider text-[#e8eaed]">
            Topología de Red & Flujo Lateral // {activeIncident?.id || 'INC-01'}
          </span>
        </div>
        <div className="flex items-center gap-3 text-[10px] font-mono">
          <span className="flex items-center gap-1.5 text-[#81c995]">
            <span className="w-1.5 h-1.5 rounded-full bg-[#81c995]" /> PERÍMETRO DEFENDIDO
          </span>
          <span className="flex items-center gap-1.5 text-[#9aa0a6]">
            <span className={`w-1.5 h-1.5 rounded-full ${isDark ? 'bg-[#5f6368]' : 'bg-[#dadce0]'}`} /> CLUSTER K8s
          </span>
          <span className="flex items-center gap-1.5 text-[#f28b82]">
            <span className="w-1.5 h-1.5 rounded-full bg-[#f28b82]" /> VECTOR HOSTIL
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
          stroke={isDark ? '#3c4043' : '#dadce0'}
          strokeWidth="1"
          strokeDasharray="4 4"
        />
        <line
          x1="24%"
          y1="50%"
          x2="48%"
          y2="50%"
          stroke={isDark ? '#5f6368' : '#9aa0a6'}
          strokeWidth="1.5"
        />
        <line
          x1="52%"
          y1="50%"
          x2="80%"
          y2="50%"
          stroke={isContained ? '#81c995' : '#f28b82'}
          strokeWidth={isContained ? '1.5' : '2'}
          strokeDasharray={isContained ? '4 4' : 'none'}
        />
      </svg>

      {/* Boundary Watermark Text */}
      <div
        className={`absolute top-10 left-[67%] text-[9px] font-mono uppercase tracking-widest pointer-events-none ${
          isDark ? 'text-[#5f6368]' : 'text-[#9aa0a6]'
        }`}
      >
        ← RED INTERNA GSEC // WAN EXTERNA →
      </div>

      {/* 3. Interactive Nodes */}
      <div className="relative z-10 flex items-center justify-around my-auto px-2">
        {/* Node 1: Internal Defended Core */}
        <div
          onClick={() => setSelectedNode('edge')}
          className={`w-44 p-2.5 rounded-md border transition-all cursor-pointer ${
            isDark
              ? `bg-[#282a2c] border-[#3c4043] hover:border-[#8ab4f8] ${selectedNode === 'edge' ? 'ring-1 ring-[#8ab4f8]' : ''}`
              : `bg-[#f8f9fa] border-[#dadce0] hover:border-[#1a73e8] ${selectedNode === 'edge' ? 'ring-1 ring-[#1a73e8]' : ''}`
          }`}
        >
          <div className="flex items-center justify-between text-xs mb-1">
            <span className="font-mono font-bold text-[#e8eaed]">SEDE CENTRAL</span>
            <Shield className="w-3.5 h-3.5 text-[#81c995]" />
          </div>
          <div className={`text-[10px] font-mono ${isDark ? 'text-[#9aa0a6]' : 'text-[#5f6368]'}`}>10.0.4.0/24 (Málaga)</div>
          <div className="text-[9px] font-mono text-[#81c995] mt-1 flex items-center gap-1">
            <span className="w-1.5 h-1.5 rounded-full bg-[#81c995]" />
            <span>ENCLAVE SEGURO</span>
          </div>
        </div>

        {/* Node 2: Compromised or Targeted Entity */}
        <div
          onClick={() => setSelectedNode('core')}
          className={`w-48 p-2.5 rounded-md border transition-all cursor-pointer ${
            !isContained
              ? 'border-[#f28b82]/40 bg-[#f28b82]/10'
              : 'border-[#81c995]/40 bg-[#81c995]/10'
          } ${selectedNode === 'core' ? (isDark ? 'ring-1 ring-[#8ab4f8]' : 'ring-1 ring-[#1a73e8]') : ''}`}
        >
          <div className="flex items-center justify-between text-xs mb-1">
            <span className="font-mono font-bold truncate max-w-[130px] text-[#e8eaed]">
              {activeIncident?.targetEntity.split('(')[0] || 'RECURSO AFECTADO'}
            </span>
            <Server className={`w-3.5 h-3.5 ${!isContained ? 'text-[#f28b82]' : 'text-[#81c995]'}`} />
          </div>
          <div className={`text-[10px] font-mono ${isDark ? 'text-[#9aa0a6]' : 'text-[#5f6368]'}`}>
            {activeIncident?.domainTld.split(' ')[0] || '10.0.1.1'}
          </div>
          <div
            className={`text-[9px] font-mono mt-1 flex items-center gap-1 ${
              !isContained ? 'text-[#f28b82]' : 'text-[#81c995]'
            }`}
          >
            <span className={`w-1.5 h-1.5 rounded-full ${!isContained ? 'bg-[#f28b82]' : 'bg-[#81c995]'}`} />
            <span>{!isContained ? 'VECTOR DIRIGIDO' : 'AISLADO'}</span>
          </div>
        </div>

        {/* Node 3: External Threat Actor C2 */}
        <div
          onClick={() => setSelectedNode('target')}
          className={`w-44 p-2.5 rounded-md border transition-all cursor-pointer ${
            isDark
              ? `bg-[#282a2c] border-[#3c4043] hover:border-[#8ab4f8] ${selectedNode === 'target' ? 'ring-1 ring-[#8ab4f8]' : ''}`
              : `bg-[#f8f9fa] border-[#dadce0] hover:border-[#1a73e8] ${selectedNode === 'target' ? 'ring-1 ring-[#1a73e8]' : ''}`
          }`}
        >
          <div className="flex items-center justify-between text-xs mb-1">
            <span className="font-mono font-bold truncate text-[#e8eaed]">
              {activeIncident?.sourceCountry.toUpperCase() || 'EXTERNO'}
            </span>
            <Radio className={`w-3.5 h-3.5 ${!isContained ? 'text-[#f28b82]' : 'text-[#9aa0a6]'}`} />
          </div>
          <div className={`text-[10px] font-mono ${isDark ? 'text-[#9aa0a6]' : 'text-[#5f6368]'}`}>
            {activeIncident?.sourceIp || '0.0.0.0'}
          </div>
          <div className={`text-[9px] font-mono mt-1 truncate ${isDark ? 'text-[#5f6368]' : 'text-[#9aa0a6]'}`}>
            {activeIncident?.asn.split('(')[0] || 'ASN'}
          </div>
        </div>
      </div>

      {/* 4. Technical telemetry footer */}
      <div
        className={`p-2 rounded border flex items-center justify-between text-[10px] font-mono ${
          isDark ? 'bg-[#131314] border-[#3c4043] text-[#9aa0a6]' : 'bg-[#f8f9fa] border-[#dadce0] text-[#5f6368]'
        }`}
      >
        <span>
          ESTADO:{' '}
          <strong className={!isContained ? 'text-[#f28b82]' : 'text-[#81c995]'}>
            {!isContained ? 'TRÁFICO HOSTIL ACTIVO' : 'CUARENTENA IPTABLES ACTIVA'}
          </strong>
        </span>
        <div className="flex items-center gap-3">
          {backendTopology && (
            <span className="flex items-center gap-1 text-[#8ab4f8] font-bold">
              <span className="w-1.5 h-1.5 rounded-full bg-[#8ab4f8] animate-pulse" />
              <span>GOLANG BACKEND // DÍA {backendTopology.day} SYNC</span>
            </span>
          )}
          <span>LATENCIA: 0.8ms (PORT 8080)</span>
        </div>
      </div>
    </div>
  );
};
