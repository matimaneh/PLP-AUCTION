import React, { useState, useEffect } from 'react';
import { X, Upload, Camera, Trash2, Save } from 'lucide-react';
import { MLBB_RANKS, MLBB_ROLES } from '../data/defaultData';
import { compressPlayerPhoto } from '../utils/imageHelper';

export function PlayerModal({ isOpen, onClose, player, onSave, onDelete }) {
  const isEditing = Boolean(player?.id);

  const [form, setForm] = useState({
    name: '',
    nickname: '',
    overall: 82,
    rank: 'Mythical Glory',
    roles: ['Roamer'],
    skills: 'Roamer, Tank, Initiator',
    signatureHeroesText: 'Tigreal, Atlas',
    basePrice: 20,
    photo: '',
  });
  const [uploading, setUploading] = useState(false);

  useEffect(() => {
    if (player) {
      setForm({
        name: player.name || '',
        nickname: player.nickname || '',
        overall: player.overall ?? 80,
        rank: player.rank || 'Mythical Glory',
        roles: player.roles?.length ? player.roles : ['Roamer'],
        skills: player.skills || '',
        signatureHeroesText: (player.signatureHeroes || []).join(', '),
        basePrice: player.basePrice ?? 20,
        photo: player.photo || '',
      });
    } else {
      setForm({
        name: '',
        nickname: '',
        overall: 82,
        rank: 'Mythical Glory',
        roles: ['Roamer'],
        skills: 'Roamer, Tank, Initiator',
        signatureHeroesText: '',
        basePrice: 20,
        photo: '',
      });
    }
  }, [player, isOpen]);

  if (!isOpen) return null;

  const toggleRole = (roleId) => {
    setForm((prev) => {
      const exists = prev.roles.includes(roleId);
      let nextRoles = exists
        ? prev.roles.filter((r) => r !== roleId)
        : [...prev.roles, roleId];
      if (nextRoles.length === 0) nextRoles = [roleId];
      return { ...prev, roles: nextRoles };
    });
  };

  const handlePhotoUpload = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploading(true);
    try {
      const compressed = await compressPlayerPhoto(file, 520, 0.84);
      setForm((prev) => ({ ...prev, photo: compressed }));
    } catch {
      alert('Gagal memproses foto. Coba pilih file gambar lain.');
    } finally {
      setUploading(false);
    }
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    if (!form.name.trim()) return;

    const heroes = form.signatureHeroesText
      .split(',')
      .map((s) => s.trim())
      .filter(Boolean);

    onSave({
      ...(player || {}),
      name: form.name.trim().toUpperCase(),
      nickname: form.nickname.trim().toUpperCase(),
      overall: Math.min(99, Math.max(50, Number(form.overall) || 80)),
      rank: form.rank,
      roles: form.roles,
      skills: form.skills.trim() || form.roles.join(', '),
      signatureHeroes: heroes,
      basePrice: Math.max(1, Number(form.basePrice) || 10),
      photo: form.photo,
    });
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/80 p-0 sm:p-4 backdrop-blur-sm">
      <div className="max-h-[92vh] w-full max-w-lg overflow-y-auto rounded-t-2xl sm:rounded-2xl border border-[#18325B] bg-[#07162E] p-5 shadow-2xl">
        <div className="flex items-center justify-between border-b border-[#18325B] pb-3">
          <div>
            <span className="text-[11px] font-bold tracking-widest text-[#E5B05C] uppercase">
              ADMIN PLAYER DATABASE
            </span>
            <h3 className="font-display text-2xl font-extrabold text-white uppercase">
              {isEditing ? 'EDIT DATA & FOTO PEMAIN' : 'TAMBAH PEMAIN LELANG'}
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

        <form onSubmit={handleSubmit} className="mt-4 space-y-4">
          {/* Photo Uploader */}
          <div className="flex items-center gap-4 rounded-xl border border-[#18325B] bg-[#010C1E]/80 p-3">
            <div className="h-20 w-20 shrink-0 overflow-hidden rounded-lg border-2 border-[#E5B05C] bg-[#07162E]">
              {form.photo ? (
                <img src={form.photo} alt="Preview" className="h-full w-full object-cover object-top" />
              ) : (
                <div className="flex h-full w-full items-center justify-center text-slate-500">
                  <Camera className="h-7 w-7" />
                </div>
              )}
            </div>
            <div className="flex-1">
              <p className="text-xs font-bold text-white">Foto Profil Pemain</p>
              <p className="mt-0.5 text-[11px] text-slate-400">
                Upload foto dari galeri HP/PC. Otomatis dikompres agar ringan.
              </p>
              <div className="mt-2 flex flex-wrap gap-2">
                <label className="tactile-btn inline-flex cursor-pointer items-center gap-1.5 rounded-lg bg-[#E5B05C] px-3 py-1.5 text-xs font-extrabold text-[#010C1E]">
                  <Upload className="h-3.5 w-3.5" />
                  <span>{uploading ? 'Memproses...' : 'Pilih Foto'}</span>
                  <input
                    type="file"
                    accept="image/*"
                    onChange={handlePhotoUpload}
                    className="hidden"
                  />
                </label>
                {form.photo && (
                  <button
                    type="button"
                    onClick={() => setForm((prev) => ({ ...prev, photo: '' }))}
                    className="rounded-lg border border-rose-500/40 px-2.5 py-1.5 text-xs font-semibold text-rose-300 hover:bg-rose-500/10"
                  >
                    Hapus Foto
                  </button>
                )}
              </div>
            </div>
          </div>

          {/* Name & Nickname */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-bold text-slate-300 uppercase">
                Nama Pemain / IGN *
              </label>
              <input
                type="text"
                required
                placeholder="Contoh: PAK DEDY"
                value={form.name}
                onChange={(e) => setForm({ ...form, name: e.target.value })}
                className="mt-1 w-full rounded-lg border border-[#18325B] bg-[#010C1E] px-3 py-2 text-sm font-semibold text-white focus:border-[#E5B05C] focus:outline-none"
              />
            </div>
            <div>
              <label className="block text-xs font-bold text-slate-300 uppercase">
                Julukan / Title
              </label>
              <input
                type="text"
                placeholder="Contoh: THE TANK"
                value={form.nickname}
                onChange={(e) => setForm({ ...form, nickname: e.target.value })}
                className="mt-1 w-full rounded-lg border border-[#18325B] bg-[#010C1E] px-3 py-2 text-sm font-semibold text-white focus:border-[#E5B05C] focus:outline-none"
              />
            </div>
          </div>

          {/* Overall Rating, Rank & Base Price */}
          <div className="grid grid-cols-3 gap-3">
            <div>
              <label className="block text-xs font-bold text-slate-300 uppercase">
                Overall (50-99)
              </label>
              <input
                type="number"
                min="50"
                max="99"
                required
                value={form.overall}
                onChange={(e) => setForm({ ...form, overall: e.target.value })}
                className="mt-1 w-full rounded-lg border border-[#18325B] bg-[#010C1E] px-3 py-2 font-display text-lg font-extrabold text-[#E5B05C] focus:border-[#E5B05C] focus:outline-none"
              />
            </div>
            <div>
              <label className="block text-xs font-bold text-slate-300 uppercase">
                Base Price
              </label>
              <input
                type="number"
                min="1"
                required
                value={form.basePrice}
                onChange={(e) => setForm({ ...form, basePrice: e.target.value })}
                className="mt-1 w-full rounded-lg border border-[#18325B] bg-[#010C1E] px-3 py-2 font-display text-lg font-extrabold text-white focus:border-[#E5B05C] focus:outline-none"
              />
            </div>
            <div>
              <label className="block text-xs font-bold text-slate-300 uppercase">
                Tier / Rank
              </label>
              <select
                value={form.rank}
                onChange={(e) => setForm({ ...form, rank: e.target.value })}
                className="mt-1 w-full rounded-lg border border-[#18325B] bg-[#010C1E] px-2.5 py-2.5 text-xs font-bold text-white focus:border-[#E5B05C] focus:outline-none"
              >
                {MLBB_RANKS.map((rk) => (
                  <option key={rk} value={rk}>
                    {rk}
                  </option>
                ))}
              </select>
            </div>
          </div>

          {/* Primary Roles */}
          <div>
            <label className="block text-xs font-bold text-slate-300 uppercase">
              Role Utama (Bisa pilih lebih dari 1)
            </label>
            <div className="mt-1.5 flex flex-wrap gap-1.5">
              {MLBB_ROLES.map((r) => {
                const active = form.roles.includes(r.id);
                return (
                  <button
                    key={r.id}
                    type="button"
                    onClick={() => toggleRole(r.id)}
                    className={`rounded-lg border px-2.5 py-1.5 text-xs font-bold transition ${
                      active
                        ? 'border-[#E5B05C] bg-[#E5B05C] text-[#010C1E]'
                        : 'border-[#18325B] bg-[#010C1E] text-slate-300 hover:border-slate-500'
                    }`}
                  >
                    {r.id}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Skill Description */}
          <div>
            <label className="block text-xs font-bold text-slate-300 uppercase">
              Keterangan Skill / Spesialisasi
            </label>
            <input
              type="text"
              placeholder="Contoh: ROAMER, TANK, INITIATOR"
              value={form.skills}
              onChange={(e) => setForm({ ...form, skills: e.target.value })}
              className="mt-1 w-full rounded-lg border border-[#18325B] bg-[#010C1E] px-3 py-2 text-sm text-white focus:border-[#E5B05C] focus:outline-none"
            />
          </div>

          {/* Signature Heroes */}
          <div>
            <label className="block text-xs font-bold text-slate-300 uppercase">
              Hero Andalan (Pisahkan dengan koma)
            </label>
            <input
              type="text"
              placeholder="Contoh: Tigreal, Atlas, Minotaur"
              value={form.signatureHeroesText}
              onChange={(e) => setForm({ ...form, signatureHeroesText: e.target.value })}
              className="mt-1 w-full rounded-lg border border-[#18325B] bg-[#010C1E] px-3 py-2 text-sm text-white focus:border-[#E5B05C] focus:outline-none"
            />
          </div>

          <div className="flex items-center justify-between gap-2 border-t border-[#18325B] pt-4">
            {isEditing && onDelete ? (
              <button
                type="button"
                onClick={() => {
                  if (confirm(`Hapus pemain ${player.name}?`)) {
                    onDelete(player.id);
                    onClose();
                  }
                }}
                className="inline-flex items-center gap-1.5 rounded-lg border border-rose-500/40 bg-rose-500/10 px-3 py-2 text-xs font-bold text-rose-300 hover:bg-rose-500/20"
              >
                <Trash2 className="h-4 w-4" />
                <span>Hapus</span>
              </button>
            ) : (
              <div />
            )}

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={onClose}
                className="rounded-lg border border-[#18325B] px-4 py-2 text-xs font-bold text-slate-300 hover:bg-white/5"
              >
                Batal
              </button>
              <button
                type="submit"
                className="tactile-btn inline-flex items-center gap-1.5 rounded-lg bg-[#E5B05C] px-4 py-2 text-xs font-extrabold text-[#010C1E] shadow-lg"
              >
                <Save className="h-4 w-4" />
                <span>Simpan Pemain</span>
              </button>
            </div>
          </div>
        </form>
      </div>
    </div>
  );
}
