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

  // Visor styling and path based on state using Google Internal SecOps semantic tokens
  const visorConfig = useMemo(() => {
    switch (computedState) {
      case 'CRISIS':
        return {
          glowColor: '#f28b82',
          fillColor: '#f28b82',
          label: 'ESTADO: ALERTA // WARNING',
          statusText: 'CRISIS DETECTADA',
          // Angled, narrower aggressive visor
          d: 'M 72 136 L 110 142 L 148 136 L 144 154 L 110 156 L 76 154 Z',
          pulseClass: 'animate-pulse',
        };
      case 'PROCESSING':
        return {
          glowColor: '#fdd663',
          fillColor: '#fdd663',
          label: 'ESTADO: MITIGANDO // PROCESSING',
          statusText: 'PROCESO ACTIVO KERNEL',
          // Active straight visor with waveform
          d: 'M 70 134 L 110 137 L 150 134 L 145 156 L 110 156 L 75 156 Z',
          pulseClass: 'animate-pulse',
        };
      case 'RESOLVED':
        return {
          glowColor: '#81c995',
          fillColor: '#81c995',
          label: 'ESTADO: EXITO // SOLVED',
          statusText: 'PERIMETRO ASEGURADO',
          // Soft relaxed curved visor
          d: 'M 72 136 C 90 139, 130 139, 148 136 L 143 154 C 130 157, 90 157, 77 154 Z',
          pulseClass: '',
        };
      case 'NOMINAL':
      default:
        return {
          glowColor: '#8ab4f8',
          fillColor: '#8ab4f8',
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
            ? 'p-2.5 rounded-md bg-[#1e1f20] border border-[#3c4043]'
            : 'p-2.5 rounded-md bg-[#ffffff] border border-[#dadce0]'
          : ''
      }`}
    >
      {/* HUD Header if framed */}
      {showHudFrame && (
        <div className={`w-full flex items-center justify-between pb-1.5 mb-1 border-b text-[10px] ${isDark ? 'border-[#3c4043]' : 'border-[#dadce0]'}`}>
          <span className={isDark ? 'text-[#9aa0a6] font-medium' : 'text-[#5f6368] font-medium'}>
            GSEC COPILOT [AGENT-0]
          </span>
          <span
            className="font-mono font-bold tracking-wider px-1.5 py-0.2 rounded text-[9px]"
            style={{ color: visorConfig.glowColor, backgroundColor: `${visorConfig.glowColor}18` }}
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
          {/* Holographic Wireframe Pattern */}
          <pattern id="beret-mesh" width="8" height="8" patternUnits="userSpaceOnUse">
            <path
              d="M 0 0 L 8 8 M 8 0 L 0 8"
              fill="none"
              stroke="#81c995"
              strokeWidth="0.6"
              strokeOpacity="0.45"
            />
          </pattern>
        </defs>

        {/* HUD Crosshairs & Grid Reticle */}
        {showHudFrame && (
          <g stroke={isDark ? '#3c4043' : '#dadce0'} strokeWidth="0.75" strokeDasharray="3 3">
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
            stroke={isDark ? '#3c4043' : '#64748b'}
            strokeWidth="1.5"
          />

          {/* Main Skull Cube Armor Plate */}
          <path
            d="M 60 90 L 160 90 L 165 185 L 145 200 L 75 200 L 55 185 Z"
            fill={isDark ? '#1e1f20' : '#cbd5e1'}
            stroke={isDark ? '#3c4043' : '#64748b'}
            strokeWidth="2"
          />

          {/* Forehead Armor Plate */}
          <path
            d="M 70 94 L 150 94 L 152 118 L 68 118 Z"
            fill={isDark ? '#282a2c' : '#e2e8f0'}
            stroke={isDark ? '#3c4043' : '#94a3b8'}
            strokeWidth="1.5"
          />

          {/* Forehead Rivets */}
          <circle cx="75" cy="106" r="1.5" fill={isDark ? '#5f6368' : '#64748b'} />
          <circle cx="145" cy="106" r="1.5" fill={isDark ? '#5f6368' : '#64748b'} />

          {/* Ear Modules (Left & Right) */}
          <path
            d="M 47 125 L 56 125 L 56 160 L 47 155 Z"
            fill={isDark ? '#282a2c' : '#94a3b8'}
            stroke={isDark ? '#3c4043' : '#64748b'}
            strokeWidth="1.5"
          />
          <path
            d="M 173 125 L 164 125 L 164 160 L 173 155 Z"
            fill={isDark ? '#282a2c' : '#94a3b8'}
            stroke={isDark ? '#3c4043' : '#64748b'}
            strokeWidth="1.5"
          />

          {/* Ear slits */}
          <line x1="51" y1="135" x2="51" y2="150" stroke={isDark ? '#131314' : '#475569'} strokeWidth="1.5" />
          <line x1="169" y1="135" x2="169" y2="150" stroke={isDark ? '#131314' : '#475569'} strokeWidth="1.5" />

          {/* Jaw & Chin Guard Plate */}
          <path
            d="M 75 168 L 145 168 L 140 198 L 80 198 Z"
            fill={isDark ? '#1e1f20' : '#94a3b8'}
            stroke={isDark ? '#3c4043' : '#64748b'}
            strokeWidth="1.8"
          />
          {/* Chin Rivets */}
          <circle cx="88" cy="176" r="1.5" fill={isDark ? '#5f6368' : '#cbd5e1'} />
          <circle cx="132" cy="176" r="1.5" fill={isDark ? '#5f6368' : '#cbd5e1'} />
        </g>

        {/* VISOR SOCKET & THE EYE GLOW */}
        <g id="sargentin-visor-system">
          {/* Outer Black Visor Cavity */}
          <path
            d="M 64 128 L 156 128 L 152 162 L 110 165 L 68 162 Z"
            fill={isDark ? '#131314' : '#202124'}
            stroke={isDark ? '#3c4043' : '#475569'}
            strokeWidth="1.5"
          />

          {/* Visor Housing */}
          <path
            d={visorConfig.d}
            fill={visorConfig.fillColor}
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
              <path
                d="M 76 145 Q 86 138, 96 146 T 116 144 T 136 147 L 144 145"
                fill="none"
                stroke="#ffffff"
                strokeWidth="1.5"
                className="animate-pulse"
              />
              <line x1="68" y1="138" x2="68" y2="152" stroke="#ffffff" strokeWidth="1.2" />
              <line x1="152" y1="138" x2="152" y2="152" stroke="#ffffff" strokeWidth="1.2" />
            </g>
          )}

          {/* RESOLVED STATE: Smooth Horizon Line */}
          {computedState === 'RESOLVED' && (
            <path
              d="M 78 145 C 95 148, 125 148, 142 145"
              fill="none"
              stroke="#e8eaed"
              strokeWidth="1.5"
              opacity="0.9"
            />
          )}
        </g>

        {/* MILITARY FACETED WIREFRAME BERET */}
        <g id="sargentin-military-beret">
          {/* Main beret volume */}
          <path
            d="M 52 100 C 40 70, 75 42, 130 38 C 175 35, 188 65, 165 92 C 145 96, 75 106, 52 100 Z"
            fill="#133824"
            stroke="#81c995"
            strokeWidth="1.5"
          />

          {/* Faceted wireframe triangle lines */}
          <g stroke="#81c995" strokeWidth="0.85" opacity="0.65" fill="none">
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
            fill="#092014"
            stroke="#81c995"
            strokeWidth="1"
          />

          {/* RED MILITARY STAR EMBLEM ON BERET FRONT-RIGHT */}
          <g transform="translate(152, 70)">
            <polygon
              points="0,-6 1.8,-1.8 6.3,-1.8 2.7,0.9 4.1,5.4 0,2.7 -4.1,5.4 -2.7,0.9 -6.3,-1.8 -1.8,-1.8"
              fill="#f28b82"
              stroke="#ffffff"
              strokeWidth="0.6"
            />
          </g>
        </g>
      </svg>

      {/* Visor State Badge Footer */}
      {showHudFrame && (
        <div className="mt-1 flex items-center justify-between w-full px-1 text-[10px] font-mono">
          <span className={isDark ? 'text-[#9aa0a6]' : 'text-[#5f6368]'}>
            SECOPS // COPILOT
          </span>
          <span
            className="font-bold flex items-center gap-1.5"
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
