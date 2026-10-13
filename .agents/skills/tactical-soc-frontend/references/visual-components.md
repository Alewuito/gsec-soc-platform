# Visual Components Reference & Patterns

## 1. Glassmorphism & Cyber Card Styling
```tsx
export const CyberCard = ({ children, className = '' }: { children: React.ReactNode; className?: string }) => (
  <div className={`relative bg-[#0B0F17]/80 backdrop-blur-md border border-cyan-500/20 rounded-lg p-4 shadow-[0_4px_20px_rgba(0,0,0,0.5)] ${className}`}>
    <div className="absolute top-0 left-0 w-2 h-2 border-t border-l border-cyan-400" />
    <div className="absolute top-0 right-0 w-2 h-2 border-t border-r border-cyan-400" />
    <div className="absolute bottom-0 left-0 w-2 h-2 border-b border-l border-cyan-400" />
    <div className="absolute bottom-0 right-0 w-2 h-2 border-b border-r border-cyan-400" />
    {children}
  </div>
);
```

## 2. MITRE ATT&CK Pill Badge
```tsx
interface MitreBadgeProps {
  tactic: string;
  technique?: string;
  variant?: 'danger' | 'warning' | 'stealth' | 'nominal';
}

export const MitreBadge = ({ tactic, technique, variant = 'danger' }: MitreBadgeProps) => {
  const styles = {
    danger: 'bg-red-950/40 text-red-400 border-red-500/50 shadow-[0_0_10px_rgba(239,68,68,0.2)]',
    warning: 'bg-amber-950/40 text-amber-400 border-amber-500/50 shadow-[0_0_10px_rgba(245,158,11,0.2)]',
    stealth: 'bg-purple-950/40 text-purple-400 border-purple-500/50 shadow-[0_0_10px_rgba(168,85,247,0.2)]',
    nominal: 'bg-cyan-950/40 text-cyan-400 border-cyan-500/50 shadow-[0_0_10px_rgba(6,182,212,0.2)]',
  };

  return (
    <span className={`inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-xs font-mono font-medium border uppercase tracking-wider ${styles[variant]}`}>
      <span className="w-1.5 h-1.5 rounded-full bg-current animate-pulse" />
      <span>{tactic}</span>
      {technique && <span className="opacity-70">| {technique}</span>}
    </span>
  );
};
```

## 3. React Flow Custom Glowing Node
```tsx
import { Handle, Position } from '@xyflow/react';

export const CyberNode = ({ data }: { data: { label: string; ip: string; status: 'secure' | 'compromised' | 'hostile' } }) => {
  const isCompromised = data.status === 'compromised';
  const isHostile = data.status === 'hostile';

  const glowClass = isCompromised
    ? 'border-red-500 shadow-[0_0_20px_rgba(239,68,68,0.7)] animate-pulse'
    : isHostile
    ? 'border-purple-500 shadow-[0_0_20px_rgba(168,85,247,0.7)]'
    : 'border-cyan-500/40 shadow-[0_0_12px_rgba(6,182,212,0.2)]';

  return (
    <div className={`px-4 py-2.5 rounded-md bg-[#070A0F] border text-white font-mono text-xs ${glowClass}`}>
      <Handle type="target" position={Position.Left} className="!bg-cyan-400" />
      <div className="font-bold text-gray-200">{data.label}</div>
      <div className="text-[10px] text-gray-400 mt-0.5">{data.ip}</div>
      <Handle type="source" position={Position.Right} className="!bg-cyan-400" />
    </div>
  );
};
```

## 4. Covert CISO Smartwatch Mockup Component
```tsx
import { motion } from 'framer-motion';

export const CovertSmartwatchAlert = ({ onDismiss }: { onDismiss: () => void }) => {
  return (
    <motion.div
      drag="x"
      dragConstraints={{ left: 0, right: 300 }}
      onDragEnd={(_, info) => { if (info.offset.x > 120) onDismiss(); }}
      initial={{ opacity: 0, y: 50, scale: 0.9 }}
      animate={{ 
        opacity: 1, 
        y: 0, 
        scale: 1,
        x: [-1, 1, -1, 1, 0] // Subtle haptic vibration
      }}
      transition={{ 
        type: 'spring', 
        stiffness: 400, 
        damping: 25,
        x: { repeat: Infinity, duration: 0.2, repeatDelay: 4 }
      }}
      className="fixed bottom-24 right-8 z-50 w-72 rounded-2xl bg-[#090D14] border-2 border-purple-500/60 p-4 shadow-[0_0_30px_rgba(168,85,247,0.4)] cursor-grab active:cursor-grabbing"
    >
      <div className="flex items-center justify-between border-b border-purple-900/50 pb-2 mb-2">
        <div className="flex items-center gap-2">
          <div className="w-2.5 h-2.5 rounded-full bg-purple-400 animate-ping" />
          <span className="text-[11px] font-mono tracking-widest text-purple-300 font-bold">TACTICAL OS // SYNC</span>
        </div>
        <span className="text-[10px] text-gray-500 font-mono">10:42 UTC</span>
      </div>
      <div className="text-xs font-mono text-purple-200 font-semibold">
        DIAGNOSTIC PROTOCOL: CODE OMEGA-77
      </div>
      <div className="text-[10px] text-gray-400 mt-1 font-mono">
        Active channel encrypted. Exfiltration pattern flagged.
      </div>
      <div className="mt-3 text-center text-[9px] text-purple-400/60 uppercase tracking-widest">
        &rarr; Swipe right to dismiss &rarr;
      </div>
    </motion.div>
  );
};
```
