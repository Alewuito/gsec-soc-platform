import { useState } from 'react';
import { useTacticalStore } from '../../store/useTacticalStore';
import { Lock, ArrowRight, UserCheck, Sun, Moon, Shield } from 'lucide-react';

export const AnalystLogin = () => {
  const { login, theme, toggleTheme } = useTacticalStore();
  const [username, setUsername] = useState('analista');
  const [password, setPassword] = useState('Analista_GSEC.2026');
  const [selectedRole, setSelectedRole] = useState<'analista' | 'responsable'>('analista');
  const isDark = theme === 'dark';

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    login(username || 'analista');
  };

  const handleSelectRole = (role: 'analista' | 'responsable') => {
    setSelectedRole(role);
    if (role === 'analista') {
      setUsername('analista');
      setPassword('Analista_GSEC.2026');
    } else {
      setUsername('responsable');
      setPassword('Lead_GSEC.2026');
    }
  };

  return (
    <div
      className={`min-h-screen flex flex-col justify-between p-6 select-none font-sans transition-colors ${
        isDark ? 'bg-[#131314] text-[#e8eaed]' : 'bg-[#f8f9fa] text-[#202124]'
      }`}
    >
      {/* Top minimal bar */}
      <header className="flex items-center justify-between max-w-4xl mx-auto w-full pt-4">
        <div className="flex items-center gap-3">
          <div
            className={`w-7 h-7 rounded font-bold text-xs flex items-center justify-center font-mono ${
              isDark ? 'bg-[#8ab4f8] text-[#131314]' : 'bg-[#1a73e8] text-white'
            }`}
          >
            G
          </div>
          <div>
            <span className="font-semibold text-xs tracking-wider block font-mono text-[#e8eaed]">
              Google SecOps // Incident Console v6.2
            </span>
            <span className={`text-[10px] block font-mono ${isDark ? 'text-[#9aa0a6]' : 'text-[#5f6368]'}`}>
              GSEC Málaga (ETSII UMA // Malackathon 2026)
            </span>
          </div>
        </div>

        <div className="flex items-center gap-3">
          <button
            onClick={toggleTheme}
            className={`p-1.5 px-2.5 rounded border transition cursor-pointer flex items-center gap-1.5 text-xs font-mono ${
              isDark
                ? 'bg-[#1e1f20] border-[#3c4043] text-[#9aa0a6] hover:text-[#e8eaed]'
                : 'bg-white border-[#dadce0] text-[#5f6368] hover:text-[#202124] shadow-sm'
            }`}
            title="Cambiar tema"
          >
            {isDark ? <Sun className="w-3.5 h-3.5 text-[#fdd663]" /> : <Moon className="w-3.5 h-3.5 text-[#5f6368]" />}
            <span>{isDark ? 'MODO CLARO' : 'MODO OSCURO'}</span>
          </button>
        </div>
      </header>

      {/* Centered minimalist card */}
      <main className="max-w-md w-full mx-auto my-auto py-8">
        <div
          className={`border rounded-md p-6 space-y-4 transition-colors ${
            isDark ? 'bg-[#1e1f20] border-[#3c4043]' : 'bg-white border-[#dadce0] shadow-sm'
          }`}
        >
          <div className="space-y-1 text-center">
            <div
              className={`w-9 h-9 mx-auto rounded border flex items-center justify-center ${
                isDark ? 'bg-[#282a2c] border-[#3c4043]' : 'bg-[#f8f9fa] border-[#dadce0]'
              }`}
            >
              <Lock className={`w-4 h-4 ${isDark ? 'text-[#8ab4f8]' : 'text-[#1a73e8]'}`} />
            </div>
            <h1 className="text-base font-bold tracking-wide text-[#e8eaed]">
              Acceso a Consola SOC
            </h1>
            <p className={`text-xs ${isDark ? 'text-[#9aa0a6]' : 'text-[#5f6368]'}`}>
              Autenticación requerida para acceder al centro de operaciones.
            </p>
          </div>

          {/* Role selector pill */}
          <div>
            <label className={`block text-[11px] font-mono font-medium mb-1.5 uppercase tracking-wider ${isDark ? 'text-[#9aa0a6]' : 'text-[#5f6368]'}`}>
              Seleccionar Rol Operativo
            </label>
            <div className="grid grid-cols-2 gap-2 text-xs font-mono">
              <button
                type="button"
                onClick={() => handleSelectRole('analista')}
                className={`p-2 rounded border text-left transition cursor-pointer flex items-center justify-between ${
                  selectedRole === 'analista'
                    ? isDark
                      ? 'border-[#8ab4f8] bg-[#8ab4f8]/10 text-[#8ab4f8] font-bold'
                      : 'border-[#1a73e8] bg-[#1a73e8]/10 text-[#1a73e8] font-bold'
                    : isDark
                    ? 'border-[#3c4043] bg-[#282a2c] text-[#9aa0a6] hover:text-[#e8eaed]'
                    : 'border-[#dadce0] bg-[#f8f9fa] text-[#5f6368] hover:text-[#202124]'
                }`}
              >
                <div>
                  <div className="font-bold text-[11px]">Analista SOC</div>
                  <div className="text-[9px] opacity-80">Triaje y Telemetría</div>
                </div>
                <span className="text-[10px]">[1]</span>
              </button>

              <button
                type="button"
                onClick={() => handleSelectRole('responsable')}
                className={`p-2 rounded border text-left transition cursor-pointer flex items-center justify-between ${
                  selectedRole === 'responsable'
                    ? isDark
                      ? 'border-[#81c995] bg-[#81c995]/10 text-[#81c995] font-bold'
                      : 'border-[#1e8e3e] bg-[#1e8e3e]/10 text-[#1e8e3e] font-bold'
                    : isDark
                    ? 'border-[#3c4043] bg-[#282a2c] text-[#9aa0a6] hover:text-[#e8eaed]'
                    : 'border-[#dadce0] bg-[#f8f9fa] text-[#5f6368] hover:text-[#202124]'
                }`}
              >
                <div>
                  <div className="font-bold text-[11px]">Responsable</div>
                  <div className="text-[9px] opacity-80">Cierre y SOAR</div>
                </div>
                <span className="text-[10px]">[2]</span>
              </button>
            </div>
          </div>

          <form onSubmit={handleSubmit} className="space-y-3">
            <div>
              <label className={`block text-[11px] font-mono font-medium mb-1 uppercase tracking-wider ${isDark ? 'text-[#9aa0a6]' : 'text-[#5f6368]'}`}>
                Usuario
              </label>
              <input
                type="text"
                value={username}
                onChange={(e) => setUsername(e.target.value)}
                className={`w-full px-3 py-2 rounded border text-xs font-mono transition focus:outline-none ${
                  isDark
                    ? 'bg-[#131314] border-[#3c4043] text-[#e8eaed] focus:border-[#8ab4f8]'
                    : 'bg-[#ffffff] border-[#dadce0] text-[#202124] focus:border-[#1a73e8]'
                }`}
              />
            </div>

            <div>
              <label className={`block text-[11px] font-mono font-medium mb-1 uppercase tracking-wider ${isDark ? 'text-[#9aa0a6]' : 'text-[#5f6368]'}`}>
                Contraseña
              </label>
              <input
                type="password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className={`w-full px-3 py-2 rounded border text-xs font-mono transition focus:outline-none ${
                  isDark
                    ? 'bg-[#131314] border-[#3c4043] text-[#e8eaed] focus:border-[#8ab4f8]'
                    : 'bg-[#ffffff] border-[#dadce0] text-[#202124] focus:border-[#1a73e8]'
                }`}
              />
            </div>

            <button
              type="submit"
              className={`w-full py-2 px-3 rounded font-mono font-semibold text-xs transition flex items-center justify-center gap-2 cursor-pointer ${
                isDark
                  ? 'bg-[#8ab4f8] hover:bg-[#8ab4f8]/90 text-[#131314]'
                  : 'bg-[#1a73e8] hover:bg-[#1a73e8]/90 text-white'
              }`}
            >
              <UserCheck className="w-3.5 h-3.5" />
              <span>Acceder a la Consola</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
          </form>

          {/* Quick Demo Credentials */}
          <div className={`pt-2.5 border-t text-center space-y-1.5 ${isDark ? 'border-[#3c4043]' : 'border-[#dadce0]'}`}>
            <span className={`text-[10px] font-mono block uppercase tracking-wider ${isDark ? 'text-[#5f6368]' : 'text-[#9aa0a6]'}`}>
              Credenciales oficiales Malackathon:
            </span>
            <div className="flex items-center justify-center gap-2">
              <button
                type="button"
                onClick={() => {
                  handleSelectRole('analista');
                  login('analista');
                }}
                className={`px-2 py-0.5 rounded text-[10px] font-mono transition cursor-pointer border ${
                  isDark
                    ? 'bg-[#282a2c] hover:bg-[#3c4043] text-[#8ab4f8] border-[#3c4043]'
                    : 'bg-[#f8f9fa] hover:bg-[#dadce0] text-[#1a73e8] border-[#dadce0]'
                }`}
              >
                analista / Analista_GSEC.2026
              </button>
              <button
                type="button"
                onClick={() => {
                  handleSelectRole('responsable');
                  login('responsable');
                }}
                className={`px-2 py-0.5 rounded text-[10px] font-mono transition cursor-pointer border ${
                  isDark
                    ? 'bg-[#282a2c] hover:bg-[#3c4043] text-[#81c995] border-[#3c4043]'
                    : 'bg-[#f8f9fa] hover:bg-[#dadce0] text-[#1e8e3e] border-[#dadce0]'
                }`}
              >
                responsable / Lead_GSEC.2026
              </button>
            </div>
          </div>
        </div>
      </main>

      <footer className={`text-center text-[10px] font-mono max-w-4xl mx-auto w-full pb-2 ${isDark ? 'text-[#5f6368]' : 'text-[#9aa0a6]'}`}>
        <span>GOOGLE SAFETY ENGINEERING CENTER (GSEC) // MALACKATHON 2026</span>
      </footer>
    </div>
  );
};
