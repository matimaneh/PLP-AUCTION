import React, { useState } from 'react';
import { X, ShieldAlert, Users, Eye, KeyRound, CheckCircle2 } from 'lucide-react';

export function RoleSwitchModal({
  isOpen,
  onClose,
  currentRole,
  currentTeamId,
  teams,
  adminPin,
  onSelectRole,
}) {
  const [selectedMode, setSelectedMode] = useState(currentRole || 'viewer');
  const [selectedTeam, setSelectedTeam] = useState(currentTeamId || teams[0]?.id || '');
  const [pinInput, setPinInput] = useState('');
  const [error, setError] = useState('');

  if (!isOpen) return null;

  const handleConfirm = (e) => {
    e.preventDefault();
    setError('');

    if (selectedMode === 'viewer') {
      onSelectRole({ role: 'viewer', teamId: null });
      onClose();
      return;
    }

    if (selectedMode === 'admin') {
      if (pinInput.trim() !== String(adminPin)) {
        setError('PIN Admin salah. Default PIN: 2026');
        return;
      }
      onSelectRole({ role: 'admin', teamId: null });
      setPinInput('');
      onClose();
      return;
    }

    if (selectedMode === 'captain') {
      const team = teams.find((t) => t.id === selectedTeam);
      if (!team) {
        setError('Pilih tim terlebih dahulu.');
        return;
      }
      if (team.pin && pinInput.trim() !== String(team.pin)) {
        setError(`PIN PIC ${team.name} salah.`);
        return;
      }
      onSelectRole({ role: 'captain', teamId: team.id });
      setPinInput('');
      onClose();
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-4 backdrop-blur-sm">
      <div className="w-full max-w-md rounded-2xl border border-[#18325B] bg-[#07162E] p-5 shadow-2xl">
        <div className="flex items-center justify-between border-b border-[#18325B] pb-3">
          <div>
            <span className="text-[10px] font-bold tracking-widest text-[#E5B05C] uppercase">
              AKSES PENGGUNA
            </span>
            <h3 className="font-display text-2xl font-extrabold text-white uppercase">
              PILIH PERAN DI RUANG LELANG
            </h3>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg border border-[#18325B] bg-[#010C1E] p-2 text-slate-400 hover:text-white"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <form onSubmit={handleConfirm} className="mt-4 space-y-3">
          {/* Option 1: Viewer */}
          <button
            type="button"
            onClick={() => {
              setSelectedMode('viewer');
              setError('');
            }}
            className={`flex w-full items-center justify-between rounded-xl border p-3.5 text-left transition ${
              selectedMode === 'viewer'
                ? 'border-[#E5B05C] bg-[#E5B05C]/10'
                : 'border-[#18325B] bg-[#010C1E]/80 hover:border-slate-600'
            }`}
          >
            <div className="flex items-center gap-3">
              <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-sky-500/15 text-sky-300">
                <Eye className="h-5 w-5" />
              </div>
              <div>
                <p className="font-display text-lg font-bold text-white uppercase">
                  PENONTON / LIVE VIEW
                </p>
                <p className="text-xs text-slate-400">
                  Pantau lelang, roster tim, dan sisa koin secara real-time
                </p>
              </div>
            </div>
            {selectedMode === 'viewer' && <CheckCircle2 className="h-5 w-5 text-[#E5B05C]" />}
          </button>

          {/* Option 2: Captain / PIC */}
          <button
            type="button"
            onClick={() => {
              setSelectedMode('captain');
              setError('');
            }}
            className={`flex w-full items-center justify-between rounded-xl border p-3.5 text-left transition ${
              selectedMode === 'captain'
                ? 'border-[#E5B05C] bg-[#E5B05C]/10'
                : 'border-[#18325B] bg-[#010C1E]/80 hover:border-slate-600'
            }`}
          >
            <div className="flex items-center gap-3">
              <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-amber-500/15 text-[#E5B05C]">
                <Users className="h-5 w-5" />
              </div>
              <div>
                <p className="font-display text-lg font-bold text-white uppercase">
                  KAPTEN TIM / PIC BIDDER
                </p>
                <p className="text-xs text-slate-400">
                  Masuk sebagai perwakilan tim untuk melakukan penawaran (Bid)
                </p>
              </div>
            </div>
            {selectedMode === 'captain' && <CheckCircle2 className="h-5 w-5 text-[#E5B05C]" />}
          </button>

          {/* Option 3: Admin */}
          <button
            type="button"
            onClick={() => {
              setSelectedMode('admin');
              setError('');
            }}
            className={`flex w-full items-center justify-between rounded-xl border p-3.5 text-left transition ${
              selectedMode === 'admin'
                ? 'border-rose-500 bg-rose-500/10'
                : 'border-[#18325B] bg-[#010C1E]/80 hover:border-slate-600'
            }`}
          >
            <div className="flex items-center gap-3">
              <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-rose-500/15 text-rose-400">
                <ShieldAlert className="h-5 w-5" />
              </div>
              <div>
                <p className="font-display text-lg font-bold text-white uppercase">
                  ADMIN PANEL / PANITIA PLP
                </p>
                <p className="text-xs text-slate-400">
                  Atur pemain, foto, ketok palu SOLD, tim, dan kontrol bid
                </p>
              </div>
            </div>
            {selectedMode === 'admin' && <CheckCircle2 className="h-5 w-5 text-rose-400" />}
          </button>

          {selectedMode === 'captain' && (
            <div className="space-y-2.5 rounded-xl border border-[#18325B] bg-[#010C1E] p-3">
              <div>
                <label className="block text-[11px] font-bold text-slate-300 uppercase">
                  Pilih Tim Kamu
                </label>
                <select
                  value={selectedTeam}
                  onChange={(e) => setSelectedTeam(e.target.value)}
                  className="mt-1 w-full rounded-lg border border-[#18325B] bg-[#07162E] px-3 py-2 text-sm font-bold text-white focus:border-[#E5B05C] focus:outline-none"
                >
                  {teams.map((t) => (
                    <option key={t.id} value={t.id}>
                      {t.name} (PIC: {t.pic}) — Sisa {t.budget} Coin
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-[11px] font-bold text-slate-300 uppercase">
                  PIN PIC Tim
                </label>
                <div className="relative mt-1">
                  <KeyRound className="absolute top-2.5 left-3 h-4 w-4 text-slate-400" />
                  <input
                    type="password"
                    inputMode="numeric"
                    placeholder="Masukkan PIN Tim"
                    value={pinInput}
                    onChange={(e) => setPinInput(e.target.value)}
                    className="w-full rounded-lg border border-[#18325B] bg-[#07162E] py-2 pr-3 pl-9 text-sm font-bold text-white focus:border-[#E5B05C] focus:outline-none"
                  />
                </div>
              </div>
            </div>
          )}

          {selectedMode === 'admin' && (
            <div className="rounded-xl border border-rose-500/30 bg-[#010C1E] p-3">
              <label className="block text-[11px] font-bold text-rose-300 uppercase">
                PIN Admin Panel (Default: 2026)
              </label>
              <div className="relative mt-1">
                <KeyRound className="absolute top-2.5 left-3 h-4 w-4 text-rose-400" />
                <input
                  type="password"
                  inputMode="numeric"
                  placeholder="Masukkan PIN Admin"
                  value={pinInput}
                  onChange={(e) => setPinInput(e.target.value)}
                  className="w-full rounded-lg border border-[#18325B] bg-[#07162E] py-2 pr-3 pl-9 text-sm font-bold text-white focus:border-rose-400 focus:outline-none"
                />
              </div>
            </div>
          )}

          {error && (
            <p className="rounded-lg border border-rose-500/40 bg-rose-500/10 px-3 py-2 text-xs font-semibold text-rose-300">
              {error}
            </p>
          )}

          <button
            type="submit"
            className="tactile-btn w-full rounded-xl bg-[#E5B05C] py-3 font-display text-lg font-extrabold tracking-wide text-[#010C1E] uppercase shadow-lg"
          >
            MASUK KE ARENA LELANG
          </button>
        </form>
      </div>
    </div>
  );
}
