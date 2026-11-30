import React from 'react';
import {
  CheckCircle2,
  Sparkles,
  Users,
  User as UserIcon,
  Mail,
  Phone,
  Building2,
  Trophy,
  BadgeCheck,
  Plus,
  PartyPopper,
} from 'lucide-react';
import { Registration } from '../types.ts';

interface ConfirmationViewProps {
  registrations: Registration[];
  remainingCount: number;
  onAddMore: () => void;
}

const formatDateTime = (iso: string) => {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return iso;
  return date.toLocaleString('en-IN', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
    hour: 'numeric',
    minute: '2-digit',
  });
};

export const ConfirmationView: React.FC<ConfirmationViewProps> = ({
  registrations,
  remainingCount,
  onAddMore,
}) => {
  const registeredEventCount = new Set(
    registrations.flatMap((r) => r.selectedCompetitions)
  ).size;
  const allRegistered = remainingCount <= 0;

  return (
    <div className="mx-auto max-w-3xl w-full space-y-6">
      {/* Overview header */}
      <div className="rounded-2xl border border-zinc-800 bg-zinc-950 p-6 sm:p-8 animate-fade-up">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="flex items-start gap-4">
            <div className="h-12 w-12 rounded-xl bg-white text-black flex items-center justify-center shrink-0 animate-scale-in">
              <CheckCircle2 className="w-6 h-6" />
            </div>
            <div>
              <span className="inline-flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-widest text-zinc-400">
                <BadgeCheck className="w-3.5 h-3.5 text-emerald-400" />
                Saved to Your Account
              </span>
              <h2 className="text-2xl font-bold text-white mt-1 tracking-tight">
                My Registrations
              </h2>
              <p className="text-sm text-zinc-400 mt-0.5">
                Registered for{' '}
                <span className="text-white font-semibold">
                  {registeredEventCount} event{registeredEventCount === 1 ? '' : 's'}
                </span>{' '}
                across{' '}
                <span className="text-white font-semibold">
                  {registrations.length} submission{registrations.length === 1 ? '' : 's'}
                </span>
              </p>
            </div>
          </div>
        </div>

        <div className="mt-6 pt-6 border-t border-zinc-800 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          {allRegistered ? (
            <div className="flex items-center gap-2.5 rounded-xl border border-emerald-500/30 bg-emerald-500/10 px-4 py-3 text-sm text-emerald-300">
              <PartyPopper className="w-5 h-5 shrink-0" />
              <span>
                You are registered for all Technoholic 6.0 events. See you at the venue!
              </span>
            </div>
          ) : (
            <>
              <p className="text-xs text-zinc-400 max-w-[280px]">
                You can still join{' '}
                <span className="text-white font-semibold">
                  {remainingCount} more event{remainingCount === 1 ? '' : 's'}
                </span>
                . Each account can participate in each event only once.
              </p>
              <button
                onClick={onAddMore}
                className="group inline-flex items-center justify-center gap-2 rounded-xl bg-white px-5 py-3 text-sm font-semibold text-black hover:bg-zinc-200 focus:outline-none focus:ring-2 focus:ring-white/40 transition-all duration-200 hover:-translate-y-0.5 active:translate-y-0 shrink-0"
              >
                <Plus className="w-4 h-4 transition-transform duration-200 group-hover:rotate-90" />
                Register for More Events
              </button>
            </>
          )}
        </div>
      </div>

      {/* One card per submission, oldest first */}
      {registrations.map((registration, index) => {
        const hasProjectExpo = registration.selectedCompetitions.includes('Project Expo');
        return (
          <div
            key={registration.registrationId}
            className="rounded-2xl border border-zinc-800 bg-zinc-950 p-6 sm:p-7 animate-fade-up"
            style={{ animationDelay: `${0.08 + index * 0.08}s` }}
          >
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-5 border-b border-zinc-800">
              <div>
                <div className="flex flex-wrap items-center gap-2">
                  <span className="rounded-full border border-zinc-700 bg-zinc-900 px-3 py-0.5 text-[11px] font-semibold uppercase tracking-widest text-zinc-400">
                    Submission #{index + 1}
                  </span>
                  <span className="rounded-full border border-emerald-500/30 bg-emerald-500/10 px-3 py-0.5 text-[11px] font-semibold uppercase tracking-widest text-emerald-300">
                    {registration.registrationStatus}
                  </span>
                </div>
                <p className="text-xs text-zinc-500 mt-2">
                  {formatDateTime(registration.registrationDateTime)} · Reg ID:{' '}
                  <span className="font-mono text-zinc-300">
                    {registration.registrationId}
                  </span>
                </p>
              </div>

              {hasProjectExpo && registration.projectExpoSlotId && (
                <div className="rounded-xl border border-white/20 bg-black px-5 py-3 text-center sm:text-right shrink-0">
                  <div className="text-[10px] font-semibold uppercase tracking-widest text-zinc-400 flex items-center justify-center sm:justify-end gap-1">
                    <Sparkles className="w-3 h-3 text-white" />
                    Project Expo Slot ID
                  </div>
                  <div className="text-2xl font-mono font-bold text-white tracking-wider mt-0.5 animate-pop-in">
                    {registration.projectExpoSlotId}
                  </div>
                </div>
              )}
            </div>

            <div className="flex flex-wrap items-center gap-x-5 gap-y-1.5 py-4 border-b border-zinc-800/80 text-xs text-zinc-400">
              <span className="inline-flex items-center gap-1.5">
                <UserIcon className="w-3.5 h-3.5 text-zinc-500" />
                {registration.fullName}
              </span>
              <span className="inline-flex items-center gap-1.5">
                <Mail className="w-3.5 h-3.5 text-zinc-500" />
                {registration.email}
              </span>
              <span className="inline-flex items-center gap-1.5 font-mono">
                <Phone className="w-3.5 h-3.5 text-zinc-500" />
                {registration.contactNumber}
              </span>
              <span className="inline-flex items-center gap-1.5">
                <Building2 className="w-3.5 h-3.5 text-zinc-500" />
                {registration.collegeName}
              </span>
            </div>

            <div className="pt-4">
              <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-slate-400 mb-3">
                <Trophy className="w-4 h-4 text-violet-400" />
                Selected Competitions
              </div>
              <div className="flex flex-wrap gap-2">
                {registration.selectedCompetitions.map((comp) => (
                  <span
                    key={comp}
                    className="inline-flex items-center rounded-lg border border-violet-500/30 bg-violet-500/10 px-3 py-1.5 text-xs font-medium text-violet-200"
                  >
                    {comp}
                  </span>
                ))}
              </div>
            </div>

            {hasProjectExpo && (
              <div className="pt-4 space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-slate-400">
                    <Users className="w-4 h-4 text-cyan-400" />
                    Project Expo Details
                  </div>
                  <span className="rounded-full border border-cyan-500/30 bg-cyan-500/10 px-3 py-0.5 text-xs font-medium text-cyan-300">
                    {registration.participationType} Participation
                  </span>
                </div>

                {registration.participationType === 'Team' && (
                  <div className="rounded-xl border border-slate-800 bg-slate-900/50 p-4 space-y-3">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div>
                        <div className="text-xs text-slate-400">Team Name</div>
                        <div className="text-base font-semibold text-white">
                          {registration.teamName}
                        </div>
                      </div>
                      <div className="text-right">
                        <div className="text-xs text-slate-400">Team Leader</div>
                        <div className="text-sm font-medium text-cyan-300">
                          {registration.teamLeader}
                        </div>
                      </div>
                    </div>

                    {registration.teamMembers.length > 0 && (
                      <div className="pt-3 border-t border-slate-800/80">
                        <div className="text-xs font-medium text-slate-400 mb-2">
                          Additional Team Members ({registration.teamMembers.length})
                        </div>
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                          {registration.teamMembers.map((member, i) => (
                            <div
                              key={i}
                              className="rounded-lg border border-slate-800 bg-[#0D111C] p-3 text-xs space-y-1"
                            >
                              <div className="font-semibold text-white">{member.fullName}</div>
                              <div className="text-slate-400">{member.email}</div>
                              <div className="text-slate-400 font-mono">{member.contactNumber}</div>
                              <div className="text-slate-500">{member.collegeName}</div>
                            </div>
                          ))}
                        </div>
                      </div>
                    )}
                  </div>
                )}
              </div>
            )}
          </div>
        );
      })}
    </div>
  );
};
