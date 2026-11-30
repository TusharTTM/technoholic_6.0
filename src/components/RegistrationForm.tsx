import React, { useState } from 'react';
import {
  User as UserIcon,
  Mail,
  Phone,
  Building2,
  Trophy,
  Users,
  Plus,
  Trash2,
  AlertCircle,
  Check,
  Lock,
  Sparkles,
  Loader2,
} from 'lucide-react';
import { COMPETITIONS, Registration, TeamMember, User } from '../types.ts';
import {
  validateCollegeName,
  validateContactNumber,
  validateEmail,
  validateForm,
  validateFullName,
} from '../validation.ts';

interface RegistrationFormProps {
  user: User;
  maxTeamSize: number;
  onRegistered: (registration: Registration) => void;
  alreadyRegisteredEvents?: string[];
  prefill?: { contactNumber?: string; collegeName?: string };
  onEventsAlreadyRegistered?: (events: string[]) => void;
}

export const RegistrationForm: React.FC<RegistrationFormProps> = ({
  user,
  maxTeamSize,
  onRegistered,
  alreadyRegisteredEvents = [],
  prefill,
  onEventsAlreadyRegistered,
}) => {
  const [fullName, setFullName] = useState(user.fullName);
  const [email, setEmail] = useState(user.email);
  const [contactNumber, setContactNumber] = useState(prefill?.contactNumber ?? '');
  const [collegeName, setCollegeName] = useState(prefill?.collegeName ?? '');
  const [competitions, setCompetitions] = useState<string[]>([]);
  const [participationType, setParticipationType] = useState<'Solo' | 'Team' | ''>('');
  const [teamName, setTeamName] = useState('');
  const [teamMembers, setTeamMembers] = useState<TeamMember[]>([]);

  const [errors, setErrors] = useState<Record<string, string>>({});
  const [serverError, setServerError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const hasProjectExpo = competitions.includes('Project Expo');
  const maxAdditionalMembers = maxTeamSize - 1;
  const totalTeamCount = 1 + teamMembers.length;
  const lockedEvents = new Set(alreadyRegisteredEvents);
  const remainingCompetitions = COMPETITIONS.filter((comp) => !lockedEvents.has(comp.id));

  const clearError = (key: string) => {
    setErrors((prev) => {
      if (!prev[key]) return prev;
      const next = { ...prev };
      delete next[key];
      return next;
    });
  };

  const toggleCompetition = (compId: string) => {
    if (lockedEvents.has(compId)) return; // Event already registered by this account
    setCompetitions((prev) => {
      const exists = prev.includes(compId);
      const next = exists ? prev.filter((c) => c !== compId) : [...prev, compId];
      if (!next.includes('Project Expo')) {
        setParticipationType('');
        setTeamName('');
        setTeamMembers([]);
        clearError('participationType');
        clearError('teamName');
      }
      if (next.length > 0) clearError('competitions');
      return next;
    });
  };

  const addTeamMember = () => {
    if (teamMembers.length >= maxAdditionalMembers) return;
    setTeamMembers((prev) => [
      ...prev,
      { fullName: '', email: '', contactNumber: '', collegeName: '' },
    ]);
  };

  const removeTeamMember = (idx: number) => {
    setTeamMembers((prev) => prev.filter((_, i) => i !== idx));
    setErrors((prev) => {
      const next: Record<string, string> = {};
      for (const [k, v] of Object.entries(prev)) {
        if (!k.startsWith('teamMembers.')) next[k] = v;
      }
      return next;
    });
  };

  const updateTeamMember = (idx: number, field: keyof TeamMember, value: string) => {
    setTeamMembers((prev) =>
      prev.map((m, i) => (i === idx ? { ...m, [field]: value } : m))
    );
    clearError(`teamMembers.${idx}.${field}`);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setServerError('');

    const validationErrors = validateForm({
      fullName,
      email,
      contactNumber,
      collegeName,
      competitions,
      participationType,
      teamName,
      teamMembers,
      maxTeamSize,
    });

    if (Object.keys(validationErrors).length > 0) {
      setErrors(validationErrors);
      return;
    }

    setSubmitting(true);
    try {
      const res = await fetch('/api/registrations', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'include',
        body: JSON.stringify({
          fullName,
          email,
          contactNumber,
          collegeName,
          competitions,
          participationType: hasProjectExpo ? participationType : '',
          teamName: hasProjectExpo && participationType === 'Team' ? teamName : '',
          teamMembers:
            hasProjectExpo && participationType === 'Team' ? teamMembers : [],
        }),
      });

      const data = await res.json();
      if (!res.ok) {
        if (res.status === 409 && Array.isArray(data.events) && data.events.length > 0) {
          // Lock the events the server says this account already joined
          setCompetitions((prev) => prev.filter((c) => !data.events.includes(c)));
          setErrors((prev) => ({ ...prev, competitions: data.error }));
          onEventsAlreadyRegistered?.(data.events);
        } else {
          if (data.errors) setErrors(data.errors);
          setServerError(data.error || 'Registration failed. Please check your inputs.');
        }
        return;
      }

      onRegistered(data.registration);
    } catch {
      setServerError('Network error while submitting your registration. Please try again.');
    } finally {
      setSubmitting(false);
    }
  };

  if (remainingCompetitions.length === 0) {
    return (
      <div className="mx-auto max-w-3xl w-full rounded-2xl border border-emerald-500/30 bg-emerald-500/10 p-8 text-center space-y-3">
        <Check className="w-8 h-8 text-emerald-400 mx-auto" />
        <h2 className="text-lg font-bold text-emerald-300">All Events Registered</h2>
        <p className="text-sm text-emerald-200/80">
          This account has already participated in every Technoholic 6.0 event. Each account
          can participate in each event only once.
        </p>
      </div>
    );
  }

  return (
    <form onSubmit={handleSubmit} className="mx-auto max-w-3xl w-full space-y-6" noValidate>
      {serverError && (
        <div className="flex items-start gap-3 rounded-xl border border-rose-500/40 bg-rose-500/10 p-4 text-sm text-rose-300 animate-fade-in">
          <AlertCircle className="w-5 h-5 mt-0.5 shrink-0" />
          <span>{serverError}</span>
        </div>
      )}

      {/* Section 1: Participant Details */}
      <section className="rounded-2xl border border-slate-800/80 bg-[#0D111C]/90 p-6 sm:p-8 shadow-xl animate-fade-up stagger-1">
        <div className="flex items-center gap-3 mb-6">
          <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-cyan-500/15 border border-cyan-500/30 text-xs font-bold text-cyan-300">
            1
          </span>
          <div>
            <h2 className="text-lg font-bold text-white">Participant Details</h2>
            <p className="text-xs text-slate-400">
              Prefilled from your account — you may edit if needed.
            </p>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
          <div>
            <label className="block text-xs font-medium text-slate-300 mb-1.5">
              Full Name <span className="text-rose-400">*</span>
            </label>
            <div className="relative">
              <UserIcon className="w-4 h-4 text-slate-500 absolute left-3.5 top-3" />
              <input
                type="text"
                value={fullName}
                onChange={(e) => {
                  setFullName(e.target.value);
                  if (errors.fullName) {
                    const err = validateFullName(e.target.value);
                    if (!err) clearError('fullName');
                    else setErrors((p) => ({ ...p, fullName: err }));
                  }
                }}
                placeholder="Your name"
                className={`w-full rounded-xl bg-slate-900/70 border pl-10 pr-4 py-2.5 text-sm text-white placeholder-slate-500 focus:outline-none focus:ring-2 transition-all ${
                  errors.fullName
                    ? 'border-rose-500/70 focus:ring-rose-500/30'
                    : 'border-slate-800 focus:border-cyan-500/60 focus:ring-cyan-500/20'
                }`}
              />
            </div>
            {errors.fullName && (
              <p className="mt-1.5 text-xs text-rose-400">{errors.fullName}</p>
            )}
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-300 mb-1.5">
              Email Address <span className="text-rose-400">*</span>
            </label>
            <div className="relative">
              <Mail className="w-4 h-4 text-slate-500 absolute left-3.5 top-3" />
              <input
                type="email"
                value={email}
                onChange={(e) => {
                  setEmail(e.target.value);
                  if (errors.email) {
                    const err = validateEmail(e.target.value);
                    if (!err) clearError('email');
                    else setErrors((p) => ({ ...p, email: err }));
                  }
                }}
                placeholder="something@gmail.com"
                className={`w-full rounded-xl bg-slate-900/70 border pl-10 pr-4 py-2.5 text-sm text-white placeholder-slate-500 focus:outline-none focus:ring-2 transition-all ${
                  errors.email
                    ? 'border-rose-500/70 focus:ring-rose-500/30'
                    : 'border-slate-800 focus:border-cyan-500/60 focus:ring-cyan-500/20'
                }`}
              />
            </div>
            {errors.email && (
              <p className="mt-1.5 text-xs text-rose-400">{errors.email}</p>
            )}
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-300 mb-1.5">
              Contact Number (India) <span className="text-rose-400">*</span>
            </label>
            <div className="relative">
              <Phone className="w-4 h-4 text-slate-500 absolute left-3.5 top-3" />
              <input
                type="tel"
                value={contactNumber}
                onChange={(e) => {
                  setContactNumber(e.target.value);
                  if (errors.contactNumber) {
                    const err = validateContactNumber(e.target.value);
                    if (!err) clearError('contactNumber');
                    else setErrors((p) => ({ ...p, contactNumber: err }));
                  }
                }}
                placeholder="Your contact number"
                className={`w-full rounded-xl bg-slate-900/70 border pl-10 pr-4 py-2.5 text-sm text-white placeholder-slate-500 focus:outline-none focus:ring-2 transition-all ${
                  errors.contactNumber
                    ? 'border-rose-500/70 focus:ring-rose-500/30'
                    : 'border-slate-800 focus:border-cyan-500/60 focus:ring-cyan-500/20'
                }`}
              />
            </div>
            {errors.contactNumber && (
              <p className="mt-1.5 text-xs text-rose-400">{errors.contactNumber}</p>
            )}
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-300 mb-1.5">
              College / Institution Name <span className="text-rose-400">*</span>
            </label>
            <div className="relative">
              <Building2 className="w-4 h-4 text-slate-500 absolute left-3.5 top-3" />
              <input
                type="text"
                value={collegeName}
                onChange={(e) => {
                  setCollegeName(e.target.value);
                  if (errors.collegeName) {
                    const err = validateCollegeName(e.target.value);
                    if (!err) clearError('collegeName');
                    else setErrors((p) => ({ ...p, collegeName: err }));
                  }
                }}
                placeholder="Your college name"
                className={`w-full rounded-xl bg-slate-900/70 border pl-10 pr-4 py-2.5 text-sm text-white placeholder-slate-500 focus:outline-none focus:ring-2 transition-all ${
                  errors.collegeName
                    ? 'border-rose-500/70 focus:ring-rose-500/30'
                    : 'border-slate-800 focus:border-cyan-500/60 focus:ring-cyan-500/20'
                }`}
              />
            </div>
            {errors.collegeName && (
              <p className="mt-1.5 text-xs text-rose-400">{errors.collegeName}</p>
            )}
          </div>
        </div>
      </section>

      {/* Section 2: Competition Selection */}
      <section className="rounded-2xl border border-slate-800/80 bg-[#0D111C]/90 p-6 sm:p-8 shadow-xl animate-fade-up stagger-2">
        <div className="flex items-center justify-between gap-3 mb-6">
          <div className="flex items-center gap-3">
            <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-violet-500/15 border border-violet-500/30 text-xs font-bold text-violet-300">
              2
            </span>
            <div>
              <h2 className="text-lg font-bold text-white flex items-center gap-2">
                Competition Selection
                <Trophy className="w-4 h-4 text-violet-400" />
              </h2>
              <p className="text-xs text-slate-400">
                Select one or multiple competitions to participate in.
              </p>
            </div>
          </div>
          {competitions.length > 0 && (
            <span className="rounded-full bg-violet-500/15 border border-violet-500/30 px-3 py-1 text-xs font-medium text-violet-300">
              {competitions.length} selected
            </span>
          )}
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
          {COMPETITIONS.map((comp) => {
            const selected = competitions.includes(comp.id);
            const locked = lockedEvents.has(comp.id);
            return (
              <button
                key={comp.id}
                type="button"
                disabled={locked}
                aria-disabled={locked}
                onClick={() => toggleCompetition(comp.id)}
                className={`text-left rounded-xl border p-4 transition-all duration-200 flex items-start justify-between gap-3 hover:-translate-y-0.5 ${
                  locked
                    ? 'border-slate-800/70 bg-slate-900/30 opacity-60 cursor-not-allowed hover:translate-y-0'
                    : selected
                      ? 'border-cyan-500/60 bg-cyan-500/10 shadow-lg shadow-cyan-950/30'
                      : 'border-slate-800 bg-slate-900/50 hover:border-slate-700'
                }`}
              >
                <div>
                  <div className="flex items-center gap-2">
                    <span className="font-semibold text-sm text-white">{comp.title}</span>
                    {locked ? (
                      <span className="inline-flex items-center gap-1 text-[10px] font-semibold uppercase tracking-wider px-2 py-0.5 rounded-full bg-emerald-500/15 text-emerald-300 border border-emerald-500/30">
                        <Lock className="w-3 h-3" />
                        Already Registered
                      </span>
                    ) : (
                      <span
                        className={`text-[10px] font-semibold uppercase tracking-wider px-2 py-0.5 rounded-full ${
                          comp.id === 'Project Expo'
                            ? 'bg-cyan-500/15 text-cyan-300 border border-cyan-500/30'
                            : 'bg-slate-800 text-slate-400'
                        }`}
                      >
                        {comp.badge}
                      </span>
                    )}
                  </div>
                  <p className="text-xs text-slate-400 mt-1">{comp.subtitle}</p>
                  <p className="text-[11px] text-slate-500 mt-1.5">{comp.mode}</p>
                </div>

                <div
                  className={`h-5 w-5 rounded-md border flex items-center justify-center shrink-0 mt-0.5 transition-all ${
                    locked
                      ? 'border-emerald-500/40 bg-emerald-500/10 text-emerald-400'
                      : selected
                        ? 'bg-cyan-500 border-cyan-400 text-slate-950'
                        : 'border-slate-700 bg-slate-900'
                  }`}
                >
                  {locked ? (
                    <Lock className="w-3 h-3 animate-pop-in" />
                  ) : (
                    selected && <Check className="w-3.5 h-3.5 stroke-[3] animate-pop-in" />
                  )}
                </div>
              </button>
            );
          })}
        </div>
        {errors.competitions && (
          <p className="mt-3 text-xs text-rose-400">{errors.competitions}</p>
        )}
      </section>

      {/* Section 3: Dynamic Project Expo Options */}
      {hasProjectExpo && (
        <section className="rounded-2xl border border-cyan-500/30 bg-gradient-to-br from-cyan-950/20 via-[#0D111C] to-[#0D111C] p-6 sm:p-8 shadow-xl space-y-6 animate-fade-up stagger-3">
          <div className="flex items-center justify-between gap-3">
            <div className="flex items-center gap-3">
              <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-cyan-500/20 border border-cyan-500/40 text-xs font-bold text-cyan-300">
                3
              </span>
              <div>
                <h2 className="text-lg font-bold text-white flex items-center gap-2">
                  Project Expo Configuration
                  <Sparkles className="w-4 h-4 text-cyan-400" />
                </h2>
                <p className="text-xs text-slate-400">
                  A unique sequential Slot ID (e.g. T6001) will be assigned upon confirmation.
                </p>
              </div>
            </div>
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-300 mb-2.5">
              Participation Mode <span className="text-rose-400">*</span>
            </label>
            <div className="grid grid-cols-2 gap-3">
              {(['Solo', 'Team'] as const).map((mode) => (
                <button
                  key={mode}
                  type="button"
                  onClick={() => {
                    setParticipationType(mode);
                    clearError('participationType');
                    if (mode === 'Solo') {
                      setTeamName('');
                      setTeamMembers([]);
                      clearError('teamName');
                    }
                  }}
                  className={`rounded-xl border py-3 px-4 text-sm font-medium transition-all flex items-center justify-center gap-2 ${
                    participationType === mode
                      ? 'border-cyan-500/60 bg-cyan-500/15 text-cyan-200'
                      : 'border-slate-800 bg-slate-900/60 text-slate-400 hover:border-slate-700'
                  }`}
                >
                  {mode === 'Solo' ? (
                    <UserIcon className="w-4 h-4" />
                  ) : (
                    <Users className="w-4 h-4" />
                  )}
                  <span>{mode} Participation</span>
                </button>
              ))}
            </div>
            {errors.participationType && (
              <p className="mt-2 text-xs text-rose-400">{errors.participationType}</p>
            )}
          </div>

          {participationType === 'Team' && (
            <div className="space-y-5 pt-2 border-t border-slate-800/80">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-medium text-slate-300 mb-1.5">
                    Team Name <span className="text-rose-400">*</span>
                  </label>
                  <input
                    type="text"
                    value={teamName}
                    onChange={(e) => {
                      setTeamName(e.target.value);
                      if (e.target.value.trim().length >= 2) clearError('teamName');
                    }}
                    placeholder="Quantum Builders"
                    className={`w-full rounded-xl bg-slate-900/70 border px-4 py-2.5 text-sm text-white placeholder-slate-500 focus:outline-none focus:ring-2 transition-all ${
                      errors.teamName
                        ? 'border-rose-500/70 focus:ring-rose-500/30'
                        : 'border-slate-800 focus:border-cyan-500/60 focus:ring-cyan-500/20'
                    }`}
                  />
                  {errors.teamName && (
                    <p className="mt-1.5 text-xs text-rose-400">{errors.teamName}</p>
                  )}
                </div>

                <div className="rounded-xl border border-slate-800 bg-slate-900/50 px-4 py-2.5 flex items-center justify-between">
                  <div>
                    <div className="text-[11px] text-slate-400">Team Leader (You)</div>
                    <div className="text-sm font-medium text-cyan-300 truncate max-w-[160px]">
                      {fullName || user.fullName}
                    </div>
                  </div>
                  <div className="text-right">
                    <div className="text-[11px] text-slate-400">Team Size</div>
                    <div className="text-sm font-mono font-bold text-white">
                      {totalTeamCount} / {maxTeamSize}
                    </div>
                  </div>
                </div>
              </div>

              <div className="space-y-3">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-semibold uppercase tracking-wider text-slate-400">
                    Additional Team Members ({teamMembers.length} / {maxAdditionalMembers})
                  </span>
                  <button
                    type="button"
                    onClick={addTeamMember}
                    disabled={teamMembers.length >= maxAdditionalMembers}
                    className="inline-flex items-center gap-1.5 rounded-lg border border-cyan-500/40 bg-cyan-500/10 px-3 py-1.5 text-xs font-medium text-cyan-300 hover:bg-cyan-500/20 disabled:opacity-40 disabled:cursor-not-allowed transition-all"
                  >
                    <Plus className="w-3.5 h-3.5" />
                    Add Member
                  </button>
                </div>

                {errors.teamMembers && (
                  <p className="text-xs text-rose-400">{errors.teamMembers}</p>
                )}

                {teamMembers.map((member, idx) => (
                  <div
                    key={idx}
                    className="rounded-xl border border-slate-800 bg-slate-900/60 p-4 space-y-3"
                  >
                    <div className="flex items-center justify-between">
                      <span className="text-xs font-semibold text-slate-300">
                        Team Member #{idx + 1}
                      </span>
                      <button
                        type="button"
                        onClick={() => removeTeamMember(idx)}
                        className="text-xs text-rose-400 hover:text-rose-300 inline-flex items-center gap-1"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                        Remove
                      </button>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                      <div>
                        <input
                          type="text"
                          value={member.fullName}
                          onChange={(e) =>
                            updateTeamMember(idx, 'fullName', e.target.value)
                          }
                          placeholder="Member Full Name *"
                          className={`w-full rounded-lg bg-[#0D111C] border px-3 py-2 text-xs text-white placeholder-slate-500 focus:outline-none ${
                            errors[`teamMembers.${idx}.fullName`]
                              ? 'border-rose-500/70'
                              : 'border-slate-800 focus:border-cyan-500/60'
                          }`}
                        />
                        {errors[`teamMembers.${idx}.fullName`] && (
                          <p className="mt-1 text-[11px] text-rose-400">
                            {errors[`teamMembers.${idx}.fullName`]}
                          </p>
                        )}
                      </div>

                      <div>
                        <input
                          type="email"
                          value={member.email}
                          onChange={(e) =>
                            updateTeamMember(idx, 'email', e.target.value)
                          }
                          placeholder="Member Email *"
                          className={`w-full rounded-lg bg-[#0D111C] border px-3 py-2 text-xs text-white placeholder-slate-500 focus:outline-none ${
                            errors[`teamMembers.${idx}.email`]
                              ? 'border-rose-500/70'
                              : 'border-slate-800 focus:border-cyan-500/60'
                          }`}
                        />
                        {errors[`teamMembers.${idx}.email`] && (
                          <p className="mt-1 text-[11px] text-rose-400">
                            {errors[`teamMembers.${idx}.email`]}
                          </p>
                        )}
                      </div>

                      <div>
                        <input
                          type="tel"
                          value={member.contactNumber}
                          onChange={(e) =>
                            updateTeamMember(idx, 'contactNumber', e.target.value)
                          }
                          placeholder="Member Mobile (+91) *"
                          className={`w-full rounded-lg bg-[#0D111C] border px-3 py-2 text-xs text-white placeholder-slate-500 focus:outline-none ${
                            errors[`teamMembers.${idx}.contactNumber`]
                              ? 'border-rose-500/70'
                              : 'border-slate-800 focus:border-cyan-500/60'
                          }`}
                        />
                        {errors[`teamMembers.${idx}.contactNumber`] && (
                          <p className="mt-1 text-[11px] text-rose-400">
                            {errors[`teamMembers.${idx}.contactNumber`]}
                          </p>
                        )}
                      </div>

                      <div>
                        <input
                          type="text"
                          value={member.collegeName}
                          onChange={(e) =>
                            updateTeamMember(idx, 'collegeName', e.target.value)
                          }
                          placeholder="Member College Name *"
                          className={`w-full rounded-lg bg-[#0D111C] border px-3 py-2 text-xs text-white placeholder-slate-500 focus:outline-none ${
                            errors[`teamMembers.${idx}.collegeName`]
                              ? 'border-rose-500/70'
                              : 'border-slate-800 focus:border-cyan-500/60'
                          }`}
                        />
                        {errors[`teamMembers.${idx}.collegeName`] && (
                          <p className="mt-1 text-[11px] text-rose-400">
                            {errors[`teamMembers.${idx}.collegeName`]}
                          </p>
                        )}
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}
        </section>
      )}

      <div className="flex justify-end">
        <button
          type="submit"
          disabled={submitting}
          className="group relative overflow-hidden w-full sm:w-auto inline-flex items-center justify-center gap-2 rounded-xl bg-white px-8 py-3.5 text-sm font-semibold text-black hover:bg-zinc-100 focus:outline-none focus:ring-2 focus:ring-white/40 disabled:opacity-50 transition-all duration-200 hover:-translate-y-0.5 active:translate-y-0 hover:shadow-lg hover:shadow-white/10"
        >
          <span
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 animate-sheen"
          />
          {submitting ? (
            <>
              <Loader2 className="w-4 h-4 animate-spin" />
              <span>Submitting Registration...</span>
            </>
          ) : (
            <span>Submit Registration</span>
          )}
        </button>
      </div>
    </form>
  );
};
