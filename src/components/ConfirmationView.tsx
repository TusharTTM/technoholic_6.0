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
  FileSpreadsheet,
} from 'lucide-react';
import { Registration } from '../types.ts';

interface ConfirmationViewProps {
  registration: Registration;
}

export const ConfirmationView: React.FC<ConfirmationViewProps> = ({ registration }) => {
  const hasProjectExpo = registration.selectedCompetitions.includes('Project Expo');

  return (
    <div className="mx-auto max-w-3xl w-full space-y-6">
      <div className="rounded-2xl border border-emerald-500/30 bg-gradient-to-br from-emerald-950/30 via-[#0D111C] to-[#0D111C] p-6 sm:p-8 shadow-2xl">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-6 border-b border-slate-800/80">
          <div className="flex items-start gap-4">
            <div className="h-12 w-12 rounded-2xl bg-emerald-500/15 border border-emerald-500/30 flex items-center justify-center text-emerald-400 shrink-0">
              <CheckCircle2 className="w-6 h-6" />
            </div>
            <div>
              <span className="inline-flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-emerald-400">
                <FileSpreadsheet className="w-3.5 h-3.5" />
                Saved to Centralized Excel Workbook
              </span>
              <h2 className="text-2xl font-bold text-white mt-1">
                Registration Confirmed!
              </h2>
              <p className="text-sm text-slate-400 mt-0.5">
                Registration ID:{' '}
                <span className="font-mono text-slate-200">{registration.registrationId}</span>
              </p>
            </div>
          </div>

          {hasProjectExpo && registration.projectExpoSlotId && (
            <div className="rounded-xl border border-cyan-500/40 bg-cyan-500/10 px-5 py-3 text-center sm:text-right shrink-0">
              <div className="text-[11px] font-semibold uppercase tracking-wider text-cyan-300 flex items-center justify-center sm:justify-end gap-1">
                <Sparkles className="w-3.5 h-3.5" />
                Project Expo Slot ID
              </div>
              <div className="text-2xl font-mono font-bold text-white tracking-wider mt-0.5">
                {registration.projectExpoSlotId}
              </div>
            </div>
          )}
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 py-6 border-b border-slate-800/80">
          <div className="flex items-start gap-3">
            <UserIcon className="w-4 h-4 text-cyan-400 mt-1 shrink-0" />
            <div>
              <div className="text-xs text-slate-400">Participant Name</div>
              <div className="text-sm font-medium text-white">{registration.fullName}</div>
            </div>
          </div>
          <div className="flex items-start gap-3">
            <Mail className="w-4 h-4 text-cyan-400 mt-1 shrink-0" />
            <div>
              <div className="text-xs text-slate-400">Email Address</div>
              <div className="text-sm font-medium text-white">{registration.email}</div>
            </div>
          </div>
          <div className="flex items-start gap-3">
            <Phone className="w-4 h-4 text-cyan-400 mt-1 shrink-0" />
            <div>
              <div className="text-xs text-slate-400">Contact Number</div>
              <div className="text-sm font-medium text-white font-mono">
                {registration.contactNumber}
              </div>
            </div>
          </div>
          <div className="flex items-start gap-3">
            <Building2 className="w-4 h-4 text-cyan-400 mt-1 shrink-0" />
            <div>
              <div className="text-xs text-slate-400">College Name</div>
              <div className="text-sm font-medium text-white">{registration.collegeName}</div>
            </div>
          </div>
        </div>

        <div className="py-6 border-b border-slate-800/80">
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
          <div className="pt-6 space-y-4">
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
    </div>
  );
};
