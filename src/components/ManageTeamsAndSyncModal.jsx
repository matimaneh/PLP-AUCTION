import React, { useState } from 'react';
import { X, Plus, Trash2, Wifi, WifiOff, RotateCcw, Save, Users, Settings } from 'lucide-react';
import { getSavedFirebaseConfig, saveFirebaseConfig } from '../services/storageService';

export function ManageTeamsAndSyncModal({
  isOpen,
  onClose,
  teams,
  adminPin,
  seasonTitle,
  onUpdateSettings,
  onResetAll,
}) {
  const [tab, setTab] = useState('teams');
  const [localTeams, setLocalTeams] = useState(teams);
  const [localAdminPin, setLocalAdminPin] = useState(adminPin);
  const [localSeasonTitle, setLocalSeasonTitle] = useState(seasonTitle);

  const existingFb = getSavedFirebaseConfig();
  const [firebaseJson, setFirebaseJson] = useState(
    existingFb ? JSON.stringify(existingFb, null, 2) : ''
  );
  const [syncMsg, setSyncMsg] = useState('');

  React.useEffect(() => {
    setLocalTeams(teams);
    setLocalAdminPin(adminPin);
    setLocalSeasonTitle(seasonTitle);
  }, [teams, adminPin, seasonTitle, isOpen]);

  if (!isOpen) return null;

  const updateTeamField = (idx, field, val) => {
    setLocalTeams((prev) =>
      prev.map((t, i) => (i === idx ? { ...t, [field]: val } : t))
    );
  };

  const addTeam = () => {
    const nextNum = localTeams.length + 1;
    setLocalTeams((prev) => [
      ...prev,
      {
        id: `team-${Date.now()}`,
        name: `TIM BARU ${nextNum}`,
        pic: `Kapten ${nextNum}`,
        pin: `${nextNum}${nextNum}${nextNum}${nextNum}`,
        budget: 200,
        initialBudget: 200,
        maxRoster: 5,
        accent: '#E5B05C',
      },
    ]);
  };

  const removeTeam = (idx) => {
    if (localTeams.length <= 2) {
      alert('Minimal harus ada 2 tim peserta lelang.');
      return;
    }
    setLocalTeams((prev) => prev.filter((_, i) => i !== idx));
  };

  const handleSaveTeams = (e) => {
    e.preventDefault();
    const cleaned = localTeams.map((t) => ({
      ...t,
      name: t.name.trim().toUpperCase() || 'TIM PLP',
      pic: t.pic.trim() || 'PIC',
      pin: String(t.pin || '1234').trim(),
      budget: Math.max(0, Number(t.budget) || 0),
      initialBudget: Math.max(0, Number(t.initialBudget) || Number(t.budget) || 200),
      maxRoster: Math.max(1, Number(t.maxRoster) || 5),
    }));
    onUpdateSettings({
      teams: cleaned,
      adminPin: String(localAdminPin || '2026').trim(),
      seasonTitle: localSeasonTitle.trim().toUpperCase() || 'SEASON 4 - PLAYER AUCTION',
    });
    onClose();
  };

  const handleSaveFirebase = () => {
    setSyncMsg('');
    if (!firebaseJson.trim()) {
      saveFirebaseConfig(null);
      setSyncMsg('Mode Offline/Lokal diaktifkan. Refresh halaman untuk menerapkan.');
      return;
    }
    try {
      const parsed = JSON.parse(firebaseJson);
      if (!parsed.databaseURL) {
        setSyncMsg('Error: JSON harus memiliki field "databaseURL" dari Firebase Realtime Database.');
        return;
      }
      saveFirebaseConfig(parsed);
      setSyncMsg('Konfigurasi Live Online tersimpan! Refresh halaman agar terhubung ke Firebase.');
    } catch {
      setSyncMsg('Format JSON tidak valid. Copy langsung objek firebaseConfig dalam format JSON.');
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/80 p-0 sm:p-4 backdrop-blur-sm">
      <div className="max-h-[92vh] w-full max-w-2xl overflow-y-auto rounded-t-2xl sm:rounded-2xl border border-[#18325B] bg-[#07162E] p-5 shadow-2xl">
        <div className="flex items-center justify-between border-b border-[#18325B] pb-3">
          <div>
            <span className="text-[10px] font-bold tracking-widest text-[#E5B05C] uppercase">
              PENGATURAN TURNAMEN
            </span>
            <h3 className="font-display text-2xl font-extrabold text-white uppercase">
              TIM, ANGGARAN & LIVE SYNC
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

        {/* Sub-tabs */}
        <div className="mt-3 flex gap-2 border-b border-[#18325B] pb-3">
          <button
            type="button"
            onClick={() => setTab('teams')}
            className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-bold transition ${
              tab === 'teams'
                ? 'bg-[#E5B05C] text-[#010C1E]'
                : 'bg-[#010C1E] text-slate-300 hover:text-white'
            }`}
          >
            <Users className="h-3.5 w-3.5" />
            <span>Tim & Saldo PIC</span>
          </button>
          <button
            type="button"
            onClick={() => setTab('sync')}
            className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-bold transition ${
              tab === 'sync'
                ? 'bg-[#E5B05C] text-[#010C1E]'
                : 'bg-[#010C1E] text-slate-300 hover:text-white'
            }`}
          >
            <Settings className="h-3.5 w-3.5" />
            <span>Live Online Sync & Reset</span>
          </button>
        </div>

        {tab === 'teams' ? (
          <form onSubmit={handleSaveTeams} className="mt-4 space-y-4">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 rounded-xl border border-[#18325B] bg-[#010C1E]/70 p-3">
              <div>
                <label className="block text-[11px] font-bold text-slate-400 uppercase">
                  Judul Event Header
                </label>
                <input
                  type="text"
                  value={localSeasonTitle}
                  onChange={(e) => setLocalSeasonTitle(e.target.value)}
                  className="mt-1 w-full rounded-lg border border-[#18325B] bg-[#07162E] px-3 py-1.5 text-xs font-bold text-white"
                />
              </div>
              <div>
                <label className="block text-[11px] font-bold text-slate-400 uppercase">
                  PIN Admin Panel
                </label>
                <input
                  type="text"
                  value={localAdminPin}
                  onChange={(e) => setLocalAdminPin(e.target.value)}
                  className="mt-1 w-full rounded-lg border border-[#18325B] bg-[#07162E] px-3 py-1.5 text-xs font-bold text-[#E5B05C]"
                />
              </div>
            </div>

            <div className="flex items-center justify-between">
              <p className="text-xs font-bold text-slate-300 uppercase">
                Daftar Tim & PIC ({localTeams.length} Tim)
              </p>
              <button
                type="button"
                onClick={addTeam}
                className="inline-flex items-center gap-1 rounded-lg border border-[#E5B05C]/50 bg-[#E5B05C]/15 px-2.5 py-1 text-xs font-bold text-[#E5B05C] hover:bg-[#E5B05C]/25"
              >
                <Plus className="h-3.5 w-3.5" />
                <span>Tambah Tim</span>
              </button>
            </div>

            <div className="space-y-2.5">
              {localTeams.map((team, idx) => (
                <div
                  key={team.id}
                  className="grid grid-cols-12 items-end gap-2 rounded-xl border border-[#18325B] bg-[#010C1E] p-3"
                >
                  <div className="col-span-6 sm:col-span-4">
                    <label className="block text-[10px] font-bold text-slate-400 uppercase">
                      Nama Tim
                    </label>
                    <input
                      type="text"
                      value={team.name}
                      onChange={(e) => updateTeamField(idx, 'name', e.target.value)}
                      className="mt-1 w-full rounded border border-[#18325B] bg-[#07162E] px-2.5 py-1.5 text-xs font-bold text-white"
                    />
                  </div>
                  <div className="col-span-6 sm:col-span-3">
                    <label className="block text-[10px] font-bold text-slate-400 uppercase">
                      Nama PIC / Kapten
                    </label>
                    <input
                      type="text"
                      value={team.pic}
                      onChange={(e) => updateTeamField(idx, 'pic', e.target.value)}
                      className="mt-1 w-full rounded border border-[#18325B] bg-[#07162E] px-2.5 py-1.5 text-xs font-semibold text-white"
                    />
                  </div>
                  <div className="col-span-4 sm:col-span-2">
                    <label className="block text-[10px] font-bold text-slate-400 uppercase">
                      Sisa Coin
                    </label>
                    <input
                      type="number"
                      value={team.budget}
                      onChange={(e) => updateTeamField(idx, 'budget', Number(e.target.value))}
                      className="mt-1 w-full rounded border border-[#18325B] bg-[#07162E] px-2 py-1.5 font-display text-sm font-bold text-[#E5B05C]"
                    />
                  </div>
                  <div className="col-span-5 sm:col-span-2">
                    <label className="block text-[10px] font-bold text-slate-400 uppercase">
                      PIN PIC
                    </label>
                    <input
                      type="text"
                      value={team.pin}
                      onChange={(e) => updateTeamField(idx, 'pin', e.target.value)}
                      className="mt-1 w-full rounded border border-[#18325B] bg-[#07162E] px-2 py-1.5 text-xs font-bold text-slate-200"
                    />
                  </div>
                  <div className="col-span-3 sm:col-span-1 flex justify-end">
                    <button
                      type="button"
                      onClick={() => removeTeam(idx)}
                      className="rounded-lg border border-rose-500/30 p-2 text-rose-400 hover:bg-rose-500/15"
                      title="Hapus Tim"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                </div>
              ))}
            </div>

            <div className="flex justify-end gap-2 border-t border-[#18325B] pt-3">
              <button
                type="button"
                onClick={onClose}
                className="rounded-lg border border-[#18325B] px-4 py-2 text-xs font-bold text-slate-300"
              >
                Batal
              </button>
              <button
                type="submit"
                className="tactile-btn inline-flex items-center gap-1.5 rounded-lg bg-[#E5B05C] px-4 py-2 text-xs font-extrabold text-[#010C1E]"
              >
                <Save className="h-4 w-4" />
                <span>Simpan Pengaturan Tim</span>
              </button>
            </div>
          </form>
        ) : (
          <div className="mt-4 space-y-4">
            <div className="rounded-xl border border-[#18325B] bg-[#010C1E] p-4">
              <div className="flex items-center gap-2">
                {existingFb ? (
                  <Wifi className="h-5 w-5 text-emerald-400" />
                ) : (
                  <WifiOff className="h-5 w-5 text-[#E5B05C]" />
                )}
                <h4 className="font-display text-lg font-bold text-white uppercase">
                  MODE SINKRONISASI MULTI-HP (FIREBASE REALTIME DB)
                </h4>
              </div>
              <p className="mt-1 text-xs leading-relaxed text-slate-300">
                Secara bawaan aplikasi langsung jalan tanpa setup apa pun (cocok dipandu Admin via Share Screen / Live Discord). Jika ingin tiap PIC menawar secara langsung dari HP masing-masing, tempel JSON config <strong>Firebase Realtime Database</strong> di bawah ini:
              </p>

              <textarea
                rows={6}
                placeholder={`{
  "apiKey": "...",
  "authDomain": "...",
  "databaseURL": "https://nama-project-default-rtdb.asia-southeast1.firebasedatabase.app",
  "projectId": "..."
}`}
                value={firebaseJson}
                onChange={(e) => setFirebaseJson(e.target.value)}
                className="mt-3 w-full rounded-lg border border-[#18325B] bg-[#07162E] p-3 font-mono text-xs text-slate-200 focus:border-[#E5B05C] focus:outline-none"
              />

              {syncMsg && (
                <p className="mt-2 rounded-lg border border-[#E5B05C]/40 bg-[#E5B05C]/10 px-3 py-2 text-xs text-[#E5B05C]">
                  {syncMsg}
                </p>
              )}

              <div className="mt-3 flex flex-wrap gap-2">
                <button
                  type="button"
                  onClick={handleSaveFirebase}
                  className="tactile-btn rounded-lg bg-[#E5B05C] px-4 py-2 text-xs font-extrabold text-[#010C1E]"
                >
                  Simpan Konfigurasi Sync
                </button>
                <button
                  type="button"
                  onClick={() => window.location.reload()}
                  className="rounded-lg border border-[#18325B] px-3 py-2 text-xs font-bold text-slate-200 hover:bg-white/5"
                >
                  Refresh Aplikasi
                </button>
              </div>
            </div>

            <div className="rounded-xl border border-rose-500/30 bg-rose-950/20 p-4">
              <h4 className="font-display text-lg font-bold text-rose-300 uppercase">
                RESET ULANG DATA LELANG
              </h4>
              <p className="mt-1 text-xs text-slate-300">
                Mengembalikan seluruh status pemain menjadi tersedia dan mengisi ulang saldo semua tim ke anggaran awal.
              </p>
              <button
                type="button"
                onClick={() => {
                  if (confirm('Yakin ingin mereset seluruh hasil lelang dan saldo tim ke awal?')) {
                    onResetAll();
                    onClose();
                  }
                }}
                className="mt-3 inline-flex items-center gap-1.5 rounded-lg border border-rose-500/50 bg-rose-600 px-3.5 py-2 text-xs font-extrabold text-white hover:bg-rose-500"
              >
                <RotateCcw className="h-3.5 w-3.5" />
                <span>Reset Semua Data Lelang</span>
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
