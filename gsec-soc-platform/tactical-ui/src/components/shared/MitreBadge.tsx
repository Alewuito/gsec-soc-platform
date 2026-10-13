interface MitreBadgeProps {
  tactic: string;
  technique?: string;
  severity?: 'LOW' | 'MEDIUM' | 'HIGH' | 'CRITICAL';
}

export const MitreBadge = ({ tactic, technique, severity = 'CRITICAL' }: MitreBadgeProps) => {
  const isSevere = severity === 'CRITICAL' || severity === 'HIGH';

  return (
    <span
      className={`inline-flex items-center gap-1.5 px-2 py-0.5 rounded-none text-[10px] font-mono font-medium tracking-tight border ${
        isSevere
          ? 'bg-red-950/30 text-red-400 border-red-500/50'
          : 'bg-dark-800 text-dark-300 border-dark-700'
      }`}
    >
      <span className={`w-1.5 h-1.5 rounded-none ${isSevere ? 'bg-red-500 animate-pulse' : 'bg-dark-500'}`} />
      <span className="font-bold">{tactic}</span>
      {technique && <span className="opacity-70 text-[9px]">// {technique}</span>}
    </span>
  );
};
