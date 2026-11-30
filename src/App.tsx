import React, { Suspense, lazy, useEffect, useState } from 'react';
import { Cpu, LogOut, Loader2, CheckCircle2, ArrowLeft } from 'lucide-react';
import { COMPETITIONS, Registration, User } from './types.ts';
import { AuthView } from './components/AuthView.tsx';
import { RegistrationForm } from './components/RegistrationForm.tsx';
import { ConfirmationView } from './components/ConfirmationView.tsx';

const OrganizerView = lazy(() =>
  import('./components/OrganizerView.tsx').then((m) => ({ default: m.OrganizerView }))
);

const ALL_EVENT_IDS = COMPETITIONS.map((comp) => comp.id as string);

export function App() {
  const [user, setUser] = useState<User | null>(null);
  const [registrations, setRegistrations] = useState<Registration[]>([]);
  const [registeredEvents, setRegisteredEvents] = useState<string[]>([]);
  const [addingMore, setAddingMore] = useState(false);
  const [maxTeamSize, setMaxTeamSize] = useState(4);
  const [loading, setLoading] = useState(true);
  const [justSubmitted, setJustSubmitted] = useState(false);

  const loadUserRegistration = async () => {
    try {
      const res = await fetch('/api/registrations/me', { credentials: 'include' });
      if (res.ok) {
        const data = await res.json();
        const list: Registration[] = Array.isArray(data.registrations)
          ? data.registrations
          : data.registration
            ? [data.registration]
            : [];
        setRegistrations(list);

        const events: string[] = Array.isArray(data.registeredEvents)
          ? data.registeredEvents
          : [...new Set(list.flatMap((r) => r.selectedCompetitions))];
        setRegisteredEvents(events);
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

  const handleRegistered = (reg: Registration) => {
    setRegistrations((prev) => [...prev, reg]);
    setRegisteredEvents((prev) => [
      ...new Set([...prev, ...reg.selectedCompetitions]),
    ]);
    setAddingMore(false);
    setJustSubmitted(true);
    window.setTimeout(() => setJustSubmitted(false), 6000);
  };

  const handleLogout = async () => {
    await fetch('/api/auth/logout', { method: 'POST', credentials: 'include' });
    setUser(null);
    setRegistrations([]);
    setRegisteredEvents([]);
    setAddingMore(false);
    setJustSubmitted(false);
  };

  return (
    <div className="min-h-screen cyber-grid flex flex-col">
      <header className="sticky top-0 z-30 border-b border-zinc-800 bg-black/90 backdrop-blur-xl">
        <div className="mx-auto max-w-5xl px-4 sm:px-6 h-16 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="h-9 w-9 rounded-xl bg-white text-black flex items-center justify-center shadow-sm animate-float">
              <Cpu className="w-5 h-5" />
            </div>
            <div>
              <div className="text-base font-extrabold tracking-tight text-white">
                TECHNOHOLIC <span className="text-zinc-400">6.0</span>
              </div>
              <div className="text-[11px] text-zinc-500">
                College Tech Event Registration
              </div>
            </div>
          </div>

          {user && (
            <div className="flex items-center gap-3">
              <div className="hidden sm:block text-right">
                <div className="text-xs font-medium text-white">{user.fullName}</div>
                <div className="text-[11px] text-zinc-400">{user.email}</div>
              </div>
              <button
                onClick={handleLogout}
                className="inline-flex items-center gap-1.5 rounded-xl border border-zinc-800 bg-zinc-950 px-3 py-2 text-xs font-medium text-zinc-300 hover:text-white hover:border-zinc-600 transition-all"
              >
                <LogOut className="w-3.5 h-3.5" />
                <span>Log Out</span>
              </button>
            </div>
          )}
        </div>
      </header>

      <main className="flex-1 mx-auto max-w-5xl w-full px-4 sm:px-6 py-10 flex flex-col items-center justify-center">
        {window.location.pathname === '/organizer' ? (
          <Suspense
            fallback={
              <div className="flex flex-col items-center gap-3 text-zinc-400 animate-fade-in">
                <Loader2 className="w-7 h-7 animate-spin text-white" />
                <span className="text-sm">Loading organizer tools...</span>
              </div>
            }
          >
            <OrganizerView />
          </Suspense>
        ) : loading ? (
          <div className="flex flex-col items-center gap-3 text-zinc-400 animate-fade-in">
            <Loader2 className="w-7 h-7 animate-spin text-white" />
            <span className="text-sm">Loading Technoholic 6.0...</span>
          </div>
        ) : !user ? (
          <div className="w-full space-y-8">
            <div className="text-center max-w-xl mx-auto space-y-2">
              <h1 className="text-3xl sm:text-4xl font-extrabold tracking-tight text-white animate-fade-up">
                Register for Technoholic 6.0
              </h1>
              <p className="text-sm text-zinc-400 animate-fade-up stagger-1">
                Compete in Project Expo, Agent Making, Prompt Engineering, and Reel Making.
              </p>
            </div>
            <div className="animate-fade-up stagger-2">
              <AuthView onSuccess={handleAuthSuccess} />
            </div>
          </div>
        ) : registrations.length > 0 && !addingMore ? (
          <div className="w-full space-y-6 animate-fade-up">
            {justSubmitted && (
              <div className="mx-auto max-w-3xl rounded-2xl border border-zinc-700 bg-zinc-950 p-6 text-center space-y-2 shadow-2xl animate-scale-in">
                <CheckCircle2 className="w-10 h-10 text-white mx-auto" />
                <h2 className="text-xl font-bold text-white">Registration Submitted!</h2>
                <p className="text-xs text-zinc-400">
                  Your submission has been recorded. This notice will disappear in a few seconds.
                </p>
              </div>
            )}
            <ConfirmationView
              registrations={registrations}
              remainingCount={
                ALL_EVENT_IDS.filter((id) => !registeredEvents.includes(id)).length
              }
              onAddMore={() => setAddingMore(true)}
            />
          </div>
        ) : (
          <div className="w-full space-y-6">
            {addingMore && (
              <div className="mx-auto max-w-3xl">
                <button
                  onClick={() => setAddingMore(false)}
                  className="inline-flex items-center gap-1.5 text-xs font-medium text-zinc-400 hover:text-white transition-colors"
                >
                  <ArrowLeft className="w-3.5 h-3.5" />
                  Back to my registrations
                </button>
              </div>
            )}
            <div className="mx-auto max-w-3xl">
              <h1 className="text-2xl sm:text-3xl font-extrabold text-white tracking-tight">
                {addingMore ? 'Register for More Events' : 'Competition Registration'}
              </h1>
              <p className="text-sm text-zinc-400 mt-1">
                {addingMore
                  ? 'Pick from the events you have not registered for yet. Each account can participate in each event only once.'
                  : 'Complete your details and select your competitions below. Each account can participate in each event only once.'}
              </p>
            </div>
            <RegistrationForm
              user={user}
              maxTeamSize={maxTeamSize}
              onRegistered={handleRegistered}
              alreadyRegisteredEvents={registeredEvents}
              onEventsAlreadyRegistered={(events) =>
                setRegisteredEvents((prev) => [...new Set([...prev, ...events])])
              }
              prefill={
                registrations.length > 0
                  ? {
                      contactNumber:
                        registrations[registrations.length - 1].contactNumber,
                      collegeName:
                        registrations[registrations.length - 1].collegeName,
                    }
                  : undefined
              }
            />
          </div>
        )}
      </main>
    </div>
  );
}

export default App;
