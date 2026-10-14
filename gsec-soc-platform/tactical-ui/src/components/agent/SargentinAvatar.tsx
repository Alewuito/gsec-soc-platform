import { useMemo } from 'react';
import { useTacticalStore } from '../../store/useTacticalStore';

export type VisorState = 'NOMINAL' | 'CRISIS' | 'PROCESSING' | 'RESOLVED';

interface SargentinAvatarProps {
  state?: VisorState;
  size?: 'sm' | 'md' | 'lg';
  showHudFrame?: boolean;
}

export const SargentinAvatar = ({
  state,
  size = 'md',
  showHudFrame = true,
}: SargentinAvatarProps) => {
  const { theme, selectedIncidentId, incidents, soarStep } = useTacticalStore();
  const isDark = theme === 'dark';

  // Compute dynamic state if not explicitly provided
  const computedState: VisorState = useMemo(() => {
    if (state) return state;
    if (soarStep > 0 && soarStep < 4) return 'PROCESSING';
    if (selectedIncidentId) {
      const inc = incidents.find((i) => i.id === selectedIncidentId);
      if (inc?.quarantineStatus === 'CONTAINED') return 'RESOLVED';
      return 'CRISIS';
    }
    return 'NOMINAL';
  }, [state, soarStep, selectedIncidentId, incidents]);

  // Dimensions
  const dims = {
    sm: { w: 140, h: 140, scale: 0.55 },
    md: { w: 220, h: 200, scale: 0.85 },
    lg: { w: 320, h: 280, scale: 1.15 },
  }[size];

  // Visor styling and path based on state
  const visorConfig = useMemo(() => {
    switch (computedState) {
      case 'CRISIS':
        return {
          glowColor: '#ef4444',
          fillColor: '#dc2626',
          label: 'ESTADO: ALERTA // WARNING',
          statusText: 'CRISIS DETECTADA',
          // Angled, narrower aggressive visor
          d: 'M 72 136 L 110 142 L 148 136 L 144 154 L 110 156 L 76 154 Z',
          pulseClass: 'animate-pulse',
        };
      case 'PROCESSING':
        return {
          glowColor: '#f97316',
          fillColor: '#ea580c',
          label: 'ESTADO: MITIGANDO // PROCESSING',
          statusText: 'PROCESO ACTIVO KERNEL',
          // Active straight visor with waveform
          d: 'M 70 134 L 110 137 L 150 134 L 145 156 L 110 156 L 75 156 Z',
          pulseClass: 'animate-ping',
        };
      case 'RESOLVED':
        return {
          glowColor: '#22c55e',
          fillColor: '#16a34a',
          label: 'ESTADO: EXITO // SOLVED',
          statusText: 'PERIMETRO ASEGURADO',
          // Soft relaxed curved visor
          d: 'M 72 136 C 90 139, 130 139, 148 136 L 143 154 C 130 157, 90 157, 77 154 Z',
          pulseClass: '',
        };
      case 'NOMINAL':
      default:
        return {
          glowColor: '#f97316',
          fillColor: '#fb923c',
          label: 'ESTADO: NOMINAL // CALM',
          statusText: 'STANDBY OPERATIVO',
          // Straight steady visor
          d: 'M 72 135 L 110 138 L 148 135 L 144 154 L 110 156 L 76 154 Z',
          pulseClass: '',
        };
    }
  }, [computedState]);

  return (
    <div
      className={`relative flex flex-col items-center justify-center select-none font-mono ${
        showHudFrame
          ? isDark
            ? 'p-2.5 rounded-xl bg-[#09090b]/80 border border-neutral-800/80 shadow-lg'
            : 'p-2.5 rounded-xl bg-slate-50 border border-slate-300 shadow-sm'
          : ''
      }`}
    >
      {/* HUD Header if framed */}
      {showHudFrame && (
        <div className={`w-full flex items-center justify-between pb-1.5 mb-1 border-b text-[9px] ${isDark ? 'border-neutral-800/60' : 'border-slate-300'}`}>
          <span className={isDark ? 'text-neutral-400 font-semibold' : 'text-slate-700 font-semibold'}>
            CHRONICLE SECOPS COPILOT [GSEC-AI]
          </span>
          <span
            className="font-bold tracking-wider"
            style={{ color: visorConfig.glowColor }}
          >
            {computedState}
          </span>
        </div>
      )}

      {/* SVG Canvas for Sargentin */}
      <svg
        viewBox="0 0 220 220"
        width={dims.w}
        height={dims.h}
        className="overflow-visible"
      >
        <defs>
          {/* Visor Glow Filter */}
          <filter id={`visor-glow-${computedState}`} x="-30%" y="-30%" width="160%" height="160%">
            <feGaussianBlur stdDeviation="3.5" result="blur" />
            <feMerge>
              <feMergeNode in="blur" />
              <feMergeNode in="SourceGraphic" />
            </feMerge>
          </filter>

          {/* Holographic Wireframe Pattern */}
          <pattern id="beret-mesh" width="8" height="8" patternUnits="userSpaceOnUse">
            <path
              d="M 0 0 L 8 8 M 8 0 L 0 8"
              fill="none"
              stroke="#22c55e"
              strokeWidth="0.6"
              strokeOpacity="0.45"
            />
          </pattern>
        </defs>

        {/* HUD Crosshairs & Grid Reticle */}
        {showHudFrame && (
          <g stroke={isDark ? '#27272a' : '#cbd5e1'} strokeWidth="0.75" strokeDasharray="3 3">
            <line x1="10" y1="110" x2="210" y2="110" />
            <line x1="110" y1="10" x2="110" y2="210" />
            {/* Corner brackets */}
            <path d="M 15 25 L 15 15 L 25 15" fill="none" strokeWidth="1.2" stroke={visorConfig.glowColor} strokeDasharray="none" />
            <path d="M 205 25 L 205 15 L 195 15" fill="none" strokeWidth="1.2" stroke={visorConfig.glowColor} strokeDasharray="none" />
            <path d="M 15 195 L 15 205 L 25 205" fill="none" strokeWidth="1.2" stroke={visorConfig.glowColor} strokeDasharray="none" />
            <path d="M 205 195 L 205 205 L 195 205" fill="none" strokeWidth="1.2" stroke={visorConfig.glowColor} strokeDasharray="none" />
          </g>
        )}

        {/* BASE HEAD ROBOTIC ARMOR */}
        <g id="sargentin-head-armor">
          {/* Neck / Base Bracket */}
          <path
            d="M 85 195 L 135 195 L 140 210 L 80 210 Z"
            fill={isDark ? '#141716' : '#94a3b8'}
            stroke={isDark ? '#272d28' : '#64748b'}
            strokeWidth="1.5"
          />

          {/* Main Skull Cube Armor Plate */}
          <path
            d="M 60 90 L 160 90 L 165 185 L 145 200 L 75 200 L 55 185 Z"
            fill={isDark ? '#1a221c' : '#cbd5e1'}
            stroke={isDark ? '#2f3b33' : '#64748b'}
            strokeWidth="2"
          />

          {/* Forehead Armor Plate */}
          <path
            d="M 70 94 L 150 94 L 152 118 L 68 118 Z"
            fill={isDark ? '#232d26' : '#e2e8f0'}
            stroke={isDark ? '#3b4a40' : '#94a3b8'}
            strokeWidth="1.5"
          />

          {/* Forehead Rivets */}
          <circle cx="75" cy="106" r="1.5" fill={isDark ? '#4b5548' : '#64748b'} />
          <circle cx="145" cy="106" r="1.5" fill={isDark ? '#4b5548' : '#64748b'} />

          {/* Ear Modules (Left & Right) */}
          <path
            d="M 47 125 L 56 125 L 56 160 L 47 155 Z"
            fill={isDark ? '#202922' : '#94a3b8'}
            stroke={isDark ? '#38473c' : '#64748b'}
            strokeWidth="1.5"
          />
          <path
            d="M 173 125 L 164 125 L 164 160 L 173 155 Z"
            fill={isDark ? '#202922' : '#94a3b8'}
            stroke={isDark ? '#38473c' : '#64748b'}
            strokeWidth="1.5"
          />

          {/* Ear slits */}
          <line x1="51" y1="135" x2="51" y2="150" stroke={isDark ? '#111613' : '#475569'} strokeWidth="1.5" />
          <line x1="169" y1="135" x2="169" y2="150" stroke={isDark ? '#111613' : '#475569'} strokeWidth="1.5" />

          {/* Jaw & Chin Guard Plate */}
          <path
            d="M 75 168 L 145 168 L 140 198 L 80 198 Z"
            fill={isDark ? '#161c17' : '#94a3b8'}
            stroke={isDark ? '#2f3b33' : '#64748b'}
            strokeWidth="1.8"
          />
          {/* Chin Rivets */}
          <circle cx="88" cy="176" r="1.5" fill={isDark ? '#4b5548' : '#cbd5e1'} />
          <circle cx="132" cy="176" r="1.5" fill={isDark ? '#4b5548' : '#cbd5e1'} />
        </g>

        {/* VISOR SOCKET & THE EYE GLOW */}
        <g id="sargentin-visor-system">
          {/* Outer Black Visor Cavity */}
          <path
            d="M 64 128 L 156 128 L 152 162 L 110 165 L 68 162 Z"
            fill="#050706"
            stroke={isDark ? '#272d28' : '#475569'}
            strokeWidth="1.5"
          />

          {/* Glowing Visor Housing */}
          <path
            d={visorConfig.d}
            fill={visorConfig.fillColor}
            filter={`url(#visor-glow-${computedState})`}
            opacity="0.95"
          />

          {/* Visor Core Highlight Line */}
          <path
            d={visorConfig.d}
            fill="none"
            stroke="#ffffff"
            strokeWidth="1.2"
            opacity="0.8"
          />

          {/* PROCESSING STATE: Audio Waveform / Radar Scanning Line */}
          {computedState === 'PROCESSING' && (
            <g>
              {/* Animated waveform trace */}
              <path
                d="M 76 145 Q 86 138, 96 146 T 116 144 T 136 147 L 144 145"
                fill="none"
                stroke="#ffffff"
                strokeWidth="1.5"
                className="animate-pulse"
              />
              {/* Frequency tick marks */}
              <line x1="68" y1="138" x2="68" y2="152" stroke="#ffffff" strokeWidth="1.2" />
              <line x1="152" y1="138" x2="152" y2="152" stroke="#ffffff" strokeWidth="1.2" />
            </g>
          )}

          {/* RESOLVED STATE: Smooth Horizon Line */}
          {computedState === 'RESOLVED' && (
            <path
              d="M 78 145 C 95 148, 125 148, 142 145"
              fill="none"
              stroke="#86efac"
              strokeWidth="1.5"
              opacity="0.9"
            />
          )}
        </g>

        {/* MILITARY FACETED WIREFRAME BERET (THE SIGNATURE ASSET) */}
        <g id="sargentin-military-beret">
          {/* Main beret volume */}
          <path
            d="M 52 100 C 40 70, 75 42, 130 38 C 175 35, 188 65, 165 92 C 145 96, 75 106, 52 100 Z"
            fill="#14532d"
            stroke="#22c55e"
            strokeWidth="1.5"
          />

          {/* Faceted wireframe triangle lines (matching reference drawing) */}
          <g stroke="#4ade80" strokeWidth="0.85" opacity="0.65" fill="none">
            {/* Top crest facets */}
            <path d="M 68 76 L 105 48 L 138 46 L 166 65" />
            <path d="M 105 48 L 120 72 L 138 46" />
            <path d="M 68 76 L 95 82 L 120 72" />
            <path d="M 120 72 L 150 78 L 166 65" />
            <path d="M 95 82 L 130 86 L 150 78" />
            <path d="M 55 96 L 95 82 L 80 98" />
            <path d="M 130 86 L 162 90 L 150 78" />
          </g>

          {/* Lower beret headband / rim */}
          <path
            d="M 52 100 C 80 106, 140 102, 168 91 L 164 96 C 138 108, 78 112, 50 105 Z"
            fill="#052e16"
            stroke="#16a34a"
            strokeWidth="1"
          />

          {/* RED MILITARY STAR EMBLEM ON BERET FRONT-RIGHT */}
          <g transform="translate(152, 70)">
            <polygon
              points="0,-6 1.8,-1.8 6.3,-1.8 2.7,0.9 4.1,5.4 0,2.7 -4.1,5.4 -2.7,0.9 -6.3,-1.8 -1.8,-1.8"
              fill="#ef4444"
              stroke="#fca5a5"
              strokeWidth="0.6"
            />
          </g>
        </g>
      </svg>

      {/* Visor State Badge Footer */}
      {showHudFrame && (
        <div className="mt-1 flex items-center justify-between w-full px-1 text-[9px] font-mono">
          <span className={isDark ? 'text-neutral-500' : 'text-slate-500'}>
            MITIGATION // CO-PILOT
          </span>
          <span
            className="font-bold flex items-center gap-1"
            style={{ color: visorConfig.glowColor }}
          >
            <span
              className="w-1.5 h-1.5 rounded-full inline-block"
              style={{ backgroundColor: visorConfig.glowColor }}
            />
            {visorConfig.statusText}
          </span>
        </div>
      )}
    </div>
  );
};
