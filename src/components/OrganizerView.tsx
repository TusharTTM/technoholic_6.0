import React, { useState } from 'react';
import { Lock, FileSpreadsheet, AlertCircle, RefreshCw } from 'lucide-react';

interface RegRow {
  registrationId: string;
  registrationDateTime: string;
  fullName: string;
  email: string;
  contactNumber: string;
  collegeName: string;
  selectedCompetitions: string;
  participationType: string;
  projectExpoSlotId: string;
  teamName: string;
}

interface SubRow {
  submissionId: string;
  submittedAt: string;
  fullName: string;
  email: string;
  contactNumber: string;
  collegeName: string;
  event: string;
  participationType: string;
  slotId: string;
  registrationStatus: string;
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

export const OrganizerView: React.FC = () => {
  const [key, setKey] = useState('');
  const [unlocked, setUnlocked] = useState(false);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const [registrations, setRegistrations] = useState<RegRow[]>([]);
  const [submissions, setSubmissions] = useState<SubRow[]>([]);
  const [summary, setSummary] = useState<{ metric: string; count: number }[]>([]);

  const fetchData = async (orgKey: string) => {
    setLoading(true);
    setError('');
    try {
      const res = await fetch('/api/organizer/data', {
        headers: { 'x-organizer-key': orgKey },
        credentials: 'omit',
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || 'Invalid organizer key.');
        setUnlocked(false);
        return;
      }
      setRegistrations(data.registrations || []);
      setSubmissions(data.submissions || []);
      setSummary(data.summary || []);
      setUnlocked(true);
    } catch {
      setError('Failed to load organizer data.');
    } finally {
      setLoading(false);
    }
  };

  const [loadingWorkbook, setLoadingWorkbook] = useState(false);

  const downloadWorkbook = async () => {
    setLoadingWorkbook(true);
    try {
      const res = await fetch('/api/organizer/workbook', {
        headers: { 'x-organizer-key': key },
        credentials: 'omit',
      });
      if (!res.ok) {
        setError('Failed to download the workbook. Please verify your key and try again.');
        return;
      }
      const blob = await res.blob();
      const url = URL.createObjectURL(blob);
      const anchor = document.createElement('a');
      anchor.href = url;
      anchor.download = 'technoholic_registrations.xlsx';
      document.body.appendChild(anchor);
      anchor.click();
      anchor.remove();
      URL.revokeObjectURL(url);
    } catch {
      setError('Failed to download the workbook.');
    } finally {
      setLoadingWorkbook(false);
    }
  };

  if (!unlocked) {
    return (
      <div className="mx-auto max-w-md w-full rounded-2xl border border-slate-800 bg-[#0D111C]/90 p-8 shadow-2xl animate-scale-in">
        <div className="flex items-center gap-3 mb-5">
          <div className="h-10 w-10 rounded-xl bg-cyan-500/15 border border-cyan-500/30 flex items-center justify-center text-cyan-400">
            <Lock className="w-5 h-5" />
          </div>
          <div>
            <h2 className="text-lg font-bold text-white">Organizer Dashboard</h2>
            <p className="text-xs text-slate-400">Enter organizer key to view Excel data</p>
          </div>
        </div>

        {error && (
          <div className="mb-4 flex items-center gap-2 rounded-xl border border-rose-500/40 bg-rose-500/10 p-3 text-xs text-rose-300">
            <AlertCircle className="w-4 h-4 shrink-0" />
            <span>{error}</span>
          </div>
        )}

        <form
          onSubmit={(e) => {
            e.preventDefault();
            fetchData(key);
          }}
          className="space-y-4"
        >
          <input
            type="password"
            value={key}
            onChange={(e) => setKey(e.target.value)}
            placeholder="Organizer Key"
            className="w-full rounded-xl bg-slate-900/70 border border-slate-800 px-4 py-2.5 text-sm text-white placeholder-slate-500 focus:outline-none focus:border-cyan-500/60"
          />
          <button
            type="submit"
            disabled={loading}
            className="w-full rounded-xl bg-gradient-to-r from-cyan-500 to-violet-600 py-2.5 text-sm font-semibold text-white hover:from-cyan-400 hover:to-violet-500 transition-all"
          >
            {loading ? 'Verifying...' : 'Unlock Dashboard'}
          </button>
        </form>
      </div>
    );
  }

  return (
    <div className="w-full space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-white">Organizer Dashboard</h1>
          <p className="text-xs text-slate-400">Live data from centralized Excel workbook</p>
        </div>
        <div className="flex items-center gap-2.5">
          <button
            onClick={() => fetchData(key)}
            className="inline-flex items-center gap-1.5 rounded-xl border border-slate-800 bg-slate-900 px-3 py-2 text-xs font-medium text-slate-300 hover:text-white"
          >
            <RefreshCw className="w-3.5 h-3.5" />
            Refresh
          </button>
          <button
            onClick={downloadWorkbook}
            disabled={loadingWorkbook}
            className="inline-flex items-center gap-1.5 rounded-xl border border-emerald-500/40 bg-emerald-500/15 px-3.5 py-2 text-xs font-medium text-emerald-300 hover:bg-emerald-500/25 disabled:opacity-50 transition-all"
          >
            <FileSpreadsheet className="w-3.5 h-3.5" />
            {loadingWorkbook ? 'Preparing...' : 'Download .xlsx'}
          </button>
        </div>
      </div>

      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
        {summary.map((s, index) => (
          <div
            key={s.metric}
            className="rounded-xl border border-slate-800 bg-[#0D111C]/90 p-4 animate-fade-up"
            style={{ animationDelay: `${index * 0.06}s` }}
          >
            <div className="text-[11px] text-slate-400">{s.metric}</div>
            <div className="text-2xl font-bold font-mono text-cyan-400 mt-1">{s.count}</div>
          </div>
        ))}
      </div>

      <div className="rounded-2xl border border-slate-800 bg-[#0D111C]/90 overflow-x-auto animate-fade-up stagger-2">
        <div className="flex items-center justify-between gap-3 border-b border-slate-800 px-5 py-4">
          <div>
            <h2 className="text-sm font-semibold text-white">Event Submissions</h2>
            <p className="text-[11px] text-slate-400">
              Every submission in one sheet — one row per account per event ({submissions.length} total). Each account can participate in each event only once.
            </p>
          </div>
        </div>
        <table className="w-full text-left text-xs">
          <thead className="border-b border-slate-800 text-slate-400 bg-slate-900/60">
            <tr>
              <th className="p-3.5">Submission ID</th>
              <th className="p-3.5">Submitted At</th>
              <th className="p-3.5">Name</th>
              <th className="p-3.5">Email</th>
              <th className="p-3.5">Phone</th>
              <th className="p-3.5">College</th>
              <th className="p-3.5">Event</th>
              <th className="p-3.5">Type</th>
              <th className="p-3.5">Slot ID</th>
              <th className="p-3.5">Status</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-800/70 text-slate-200">
            {submissions.length === 0 ? (
              <tr>
                <td colSpan={10} className="p-6 text-center text-slate-500">
                  No submissions yet.
                </td>
              </tr>
            ) : (
              submissions.map((s, idx) => (
                <tr key={`${s.submissionId}-${s.event}-${idx}`} className="hover:bg-slate-900/40">
                  <td className="p-3.5 font-mono text-slate-400">{s.submissionId}</td>
                  <td className="p-3.5 text-slate-400">{formatDateTime(s.submittedAt)}</td>
                  <td className="p-3.5 font-medium text-white">{s.fullName}</td>
                  <td className="p-3.5">{s.email}</td>
                  <td className="p-3.5 font-mono">{s.contactNumber}</td>
                  <td className="p-3.5">{s.collegeName}</td>
                  <td className="p-3.5 font-medium text-violet-300">{s.event}</td>
                  <td className="p-3.5">{s.participationType || '—'}</td>
                  <td className="p-3.5 font-mono font-bold text-cyan-400">
                    {s.slotId || '—'}
                  </td>
                  <td className="p-3.5">
                    <span className="rounded-full border border-emerald-500/30 bg-emerald-500/10 px-2.5 py-0.5 text-[10px] font-semibold uppercase tracking-wider text-emerald-300">
                      {s.registrationStatus}
                    </span>
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>

      <div className="rounded-2xl border border-slate-800 bg-[#0D111C]/90 overflow-x-auto animate-fade-up stagger-3">
        <div className="flex items-center justify-between gap-3 border-b border-slate-800 px-5 py-4">
          <div>
            <h2 className="text-sm font-semibold text-white">Registrations</h2>
            <p className="text-[11px] text-slate-400">
              One row per form submission ({registrations.length} total)
            </p>
          </div>
        </div>
        <table className="w-full text-left text-xs">
          <thead className="border-b border-slate-800 text-slate-400 bg-slate-900/60">
            <tr>
              <th className="p-3.5">Reg ID</th>
              <th className="p-3.5">Name</th>
              <th className="p-3.5">Email</th>
              <th className="p-3.5">Phone</th>
              <th className="p-3.5">College</th>
              <th className="p-3.5">Competitions</th>
              <th className="p-3.5">Slot ID</th>
              <th className="p-3.5">Team</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-800/70 text-slate-200">
            {registrations.length === 0 ? (
              <tr>
                <td colSpan={8} className="p-6 text-center text-slate-500">
                  No registrations yet.
                </td>
              </tr>
            ) : (
              registrations.map((r) => (
                <tr key={r.registrationId} className="hover:bg-slate-900/40">
                  <td className="p-3.5 font-mono text-slate-400">{r.registrationId}</td>
                  <td className="p-3.5 font-medium text-white">{r.fullName}</td>
                  <td className="p-3.5">{r.email}</td>
                  <td className="p-3.5 font-mono">{r.contactNumber}</td>
                  <td className="p-3.5">{r.collegeName}</td>
                  <td className="p-3.5">{r.selectedCompetitions}</td>
                  <td className="p-3.5 font-mono font-bold text-cyan-400">
                    {r.projectExpoSlotId || '—'}
                  </td>
                  <td className="p-3.5">
                    {r.teamName ? `${r.teamName} (${r.participationType})` : r.participationType || '—'}
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
};
