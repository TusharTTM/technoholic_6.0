import React, { useEffect, useState } from 'react';
import { Cpu, LogOut, Loader2, FileSpreadsheet } from 'lucide-react';
import { Registration, User } from './types.ts';
import { AuthView } from './components/AuthView.tsx';
import { RegistrationForm } from './components/RegistrationForm.tsx';
import { ConfirmationView } from './components/ConfirmationView.tsx';

export function App() {
  const [user, setUser] = useState<User | null>(null);
  const [registration, setRegistration] = useState<Registration | null>(null);
  const [maxTeamSize, setMaxTeamSize] = useState(4);
  const [loading, setLoading] = useState(true);

  const loadUserRegistration = async () => {
    try {
      const res = await fetch('/api/registrations/me', { credentials: 'include' });
      if (res.ok) {
        const data = await res.json();
        setRegistration(data.registration || null);
      }
    } catch {
      // ignore
    }
  };

  useEffect(() => {
    const init = async () => {
      try {
        const [cfgRes, meRes] = await Promise.all([
          fetch('/api/config'),
          fetch('/api/auth/me', { credentials: 'include' }),
        ]);

        if (cfgRes.ok) {
          const cfg = await cfgRes.json();
          if (cfg.maxTeamSize) setMaxTeamSize(cfg.maxTeamSize);
        }

        if (meRes.ok) {
          const meData = await meRes.json();
          setUser(meData.user);
          await loadUserRegistration();
        }
      } finally {
        setLoading(false);
      }
    };
    init();
  }, []);

  const handleAuthSuccess = async (loggedInUser: User) => {
    setUser(loggedInUser);
    setLoading(true);
    await loadUserRegistration();
    setLoading(false);
  };

  const handleLogout = async () => {
    await fetch('/api/auth/logout', { method: 'POST', credentials: 'include' });
    setUser(null);
    setRegistration(null);
  };

  return (
    <div className="min-h-screen cyber-grid flex flex-col">
      <header className="sticky top-0 z-30 border-b border-slate-800/80 bg-[#06080F]/85 backdrop-blur-xl">
        <div className="mx-auto max-w-5xl px-4 sm:px-6 h-16 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="h-9 w-9 rounded-xl bg-gradient-to-br from-cyan-500 to-violet-600 flex items-center justify-center text-white shadow-lg shadow-cyan-500/20">
              <Cpu className="w-5 h-5" />
            </div>
            <div>
              <div className="text-base font-extrabold tracking-tight text-white">
                TECHNOHOLIC <span className="text-cyan-400">6.0</span>
              </div>
              <div className="text-[11px] text-slate-400">
                College Tech Event Registration
              </div>
            </div>
          </div>

          <div className="flex items-center gap-3">
            <a
              href="/api/organizer/workbook"
              download="technoholic_registrations.xlsx"
              className="inline-flex items-center gap-1.5 rounded-xl border border-emerald-500/30 bg-emerald-500/10 px-3 py-2 text-xs font-medium text-emerald-300 hover:bg-emerald-500/20 transition-all"
            >
              <FileSpreadsheet className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">Download Excel</span>
            </a>

            {user && (
              <>
                <div className="hidden sm:block text-right">
                  <div className="text-xs font-medium text-white">{user.fullName}</div>
                  <div className="text-[11px] text-slate-400">{user.email}</div>
                </div>
                <button
                  onClick={handleLogout}
                  className="inline-flex items-center gap-1.5 rounded-xl border border-slate-800 bg-slate-900/70 px-3 py-2 text-xs font-medium text-slate-300 hover:text-white hover:border-slate-700 transition-all"
                >
                  <LogOut className="w-3.5 h-3.5" />
                  <span>Log Out</span>
                </button>
              </>
            )}
          </div>
        </div>
      </header>

      <main className="flex-1 mx-auto max-w-5xl w-full px-4 sm:px-6 py-10 flex flex-col items-center justify-center">
        {loading ? (
          <div className="flex flex-col items-center gap-3 text-slate-400">
            <Loader2 className="w-7 h-7 animate-spin text-cyan-400" />
            <span className="text-sm">Loading Technoholic 6.0...</span>
          </div>
        ) : !user ? (
          <div className="w-full space-y-8">
            <div className="text-center max-w-xl mx-auto space-y-2">
              <h1 className="text-3xl sm:text-4xl font-extrabold tracking-tight text-white">
                Register for{' '}
                <span className="bg-gradient-to-r from-cyan-400 to-violet-400 bg-clip-text text-transparent">
                  Technoholic 6.0
                </span>
              </h1>
              <p className="text-sm text-slate-400">
                Compete in Project Expo, Agent Making, Prompt Engineering, and Reel Making.
              </p>
            </div>
            <AuthView onSuccess={handleAuthSuccess} />
          </div>
        ) : registration ? (
          <ConfirmationView registration={registration} />
        ) : (
          <div className="w-full space-y-6">
            <div className="mx-auto max-w-3xl">
              <h1 className="text-2xl sm:text-3xl font-extrabold text-white tracking-tight">
                Competition Registration
              </h1>
              <p className="text-sm text-slate-400 mt-1">
                Complete your details and select your competitions below.
              </p>
            </div>
            <RegistrationForm
              user={user}
              maxTeamSize={maxTeamSize}
              onRegistered={(reg) => setRegistration(reg)}
            />
          </div>
        )}
      </main>
    </div>
  );
}

export default App;
