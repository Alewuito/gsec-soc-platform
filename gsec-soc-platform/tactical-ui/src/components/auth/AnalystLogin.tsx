import { useState } from 'react';
import { useTacticalStore } from '../../store/useTacticalStore';
import { Lock, ArrowRight, UserCheck, Sun, Moon } from 'lucide-react';

export const AnalystLogin = () => {
  const { login, theme, toggleTheme } = useTacticalStore();
  const [callsign, setCallsign] = useState('');
  const [clearanceRole, setClearanceRole] = useState<'TIER_1' | 'TIER_2' | 'TIER_3'>('TIER_3');
  const isDark = theme === 'dark';

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    login(callsign || 'OPERADOR-7');
  };

  const handleQuickDemo = (roleCallsign: string) => {
    login(roleCallsign);
  };

  return (
    <div
      className={`min-h-screen flex flex-col justify-between p-6 select-none font-sans transition-colors duration-300 ${
        isDark ? 'bg-[#000000] text-neutral-100' : 'bg-[#f8fafc] text-slate-900'
      }`}
    >
      {/* Top minimal bar */}
      <header className="flex items-center justify-between max-w-4xl mx-auto w-full pt-4">
        <div className="flex items-center gap-3">
          <div
            className={`w-8 h-8 rounded-xl font-bold text-xs flex items-center justify-center tracking-wider font-mono ${
              isDark ? 'bg-neutral-100 text-neutral-900' : 'bg-slate-900 text-white'
            }`}
          >
            GS
          </div>
          <div>
            <span className="font-semibold text-xs tracking-wider block font-mono">
              GSEC SENTINEL // SOC v6.2
            </span>
            <span className={`text-[10px] block font-mono ${isDark ? 'text-neutral-500' : 'text-slate-500'}`}>
              Sede Central Malaga (ETSII UMA)
            </span>
          </div>
        </div>

        <div className="flex items-center gap-3">
          <button
            onClick={toggleTheme}
            className={`p-2 rounded-lg border transition cursor-pointer flex items-center gap-1.5 text-xs font-mono ${
              isDark
                ? 'bg-neutral-900 border-neutral-800 text-neutral-300 hover:text-white'
                : 'bg-white border-slate-300 text-slate-700 hover:text-slate-950 shadow-sm'
            }`}
            title="Cambiar tema"
          >
            {isDark ? <Sun className="w-3.5 h-3.5 text-amber-400" /> : <Moon className="w-3.5 h-3.5 text-slate-600" />}
            <span>{isDark ? 'MODO CLARO' : 'MODO OSCURO'}</span>
          </button>
        </div>
      </header>

      {/* Centered minimalist card */}
      <main className="max-w-md w-full mx-auto my-auto py-8">
        <div
          className={`border rounded-2xl p-7 shadow-2xl space-y-5 transition-colors duration-300 ${
            isDark ? 'bg-[#09090b] border-neutral-800' : 'bg-white border-slate-200'
          }`}
        >
          <div className="space-y-1.5 text-center">
            <div
              className={`w-10 h-10 mx-auto rounded-xl border flex items-center justify-center ${
                isDark ? 'bg-neutral-800/80 border-neutral-700/60' : 'bg-slate-100 border-slate-200'
              }`}
            >
              <Lock className={`w-4 h-4 ${isDark ? 'text-neutral-300' : 'text-slate-700'}`} />
            </div>
            <h1 className="text-base font-bold tracking-wide">
              Acceso de Analista SOC
            </h1>
            <p className={`text-xs ${isDark ? 'text-neutral-400' : 'text-slate-500'}`}>
              Identificacion requerida para acceder al centro de operaciones.
            </p>
          </div>

          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label className={`block text-[11px] font-mono font-medium mb-1.5 uppercase tracking-wider ${isDark ? 'text-neutral-400' : 'text-slate-600'}`}>
                Callsign / Identificador
              </label>
              <input
                type="text"
                value={callsign}
                onChange={(e) => setCallsign(e.target.value)}
                placeholder="Ej. OPERADOR-7, HUNTER-01"
                className={`w-full px-3.5 py-2.5 rounded-xl border text-xs font-mono transition focus:outline-none ${
                  isDark
                    ? 'bg-[#000000] border-neutral-800 text-neutral-100 placeholder-neutral-600 focus:border-neutral-600'
                    : 'bg-slate-50 border-slate-300 text-slate-900 placeholder-slate-400 focus:border-slate-500'
                }`}
              />
            </div>

            <div>
              <label className={`block text-[11px] font-mono font-medium mb-1.5 uppercase tracking-wider ${isDark ? 'text-neutral-400' : 'text-slate-600'}`}>
                Nivel de Autorizacion
              </label>
              <div className="grid grid-cols-3 gap-1.5 text-xs font-mono">
                {(['TIER_1', 'TIER_2', 'TIER_3'] as const).map((role) => (
                  <button
                    key={role}
                    type="button"
                    onClick={() => setClearanceRole(role)}
                    className={`p-2 rounded-lg border text-center transition cursor-pointer ${
                      clearanceRole === role
                        ? isDark
                          ? 'bg-neutral-800 border-neutral-600 text-neutral-100 font-bold'
                          : 'bg-slate-900 border-slate-900 text-white font-bold'
                        : isDark
                        ? 'bg-[#000000] border-neutral-800 text-neutral-400 hover:text-neutral-200'
                        : 'bg-slate-50 border-slate-200 text-slate-600 hover:text-slate-900'
                    }`}
                  >
                    <span className="block text-[9px] text-neutral-500 font-mono">
                      {role === 'TIER_1' ? 'T1' : role === 'TIER_2' ? 'T2' : 'T3'}
                    </span>
                    {role === 'TIER_1' ? 'Triage' : role === 'TIER_2' ? 'Hunter' : 'Comando'}
                  </button>
                ))}
              </div>
            </div>

            <button
              type="submit"
              className={`w-full py-2.5 px-4 rounded-xl font-mono font-semibold text-xs transition flex items-center justify-center gap-2 cursor-pointer shadow ${
                isDark
                  ? 'bg-neutral-100 hover:bg-white text-neutral-900'
                  : 'bg-slate-900 hover:bg-slate-800 text-white'
              }`}
            >
              <UserCheck className="w-3.5 h-3.5" />
              <span>Ingresar a la Consola</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
          </form>

          {/* Quick Demo Access */}
          <div className={`pt-3 border-t text-center space-y-2 ${isDark ? 'border-neutral-800/80' : 'border-slate-200'}`}>
            <span className={`text-[10px] font-mono block uppercase tracking-wider ${isDark ? 'text-neutral-500' : 'text-slate-500'}`}>
              Acceso rapido demo:
            </span>
            <div className="flex items-center justify-center gap-2">
              <button
                type="button"
                onClick={() => handleQuickDemo('OPERADOR-7')}
                className={`px-2.5 py-1 rounded-lg text-[11px] font-mono transition cursor-pointer border ${
                  isDark
                    ? 'bg-neutral-900 hover:bg-neutral-800 text-neutral-300 border-neutral-700'
                    : 'bg-slate-100 hover:bg-slate-200 text-slate-700 border-slate-300'
                }`}
              >
                OPERADOR-7
              </button>
              <button
                type="button"
                onClick={() => handleQuickDemo('ANALISTA-UMA')}
                className={`px-2.5 py-1 rounded-lg text-[11px] font-mono transition cursor-pointer border ${
                  isDark
                    ? 'bg-neutral-900 hover:bg-neutral-800 text-neutral-300 border-neutral-700'
                    : 'bg-slate-100 hover:bg-slate-200 text-slate-700 border-slate-300'
                }`}
              >
                ANALISTA-UMA
              </button>
            </div>
          </div>
        </div>
      </main>

      <footer className={`text-center text-[10px] font-mono max-w-4xl mx-auto w-full pb-2 ${isDark ? 'text-neutral-600' : 'text-slate-400'}`}>
        <span>KERNEL PROTOCOL // GSEC MALACKATHON UMA 2026</span>
      </footer>
    </div>
  );
};
