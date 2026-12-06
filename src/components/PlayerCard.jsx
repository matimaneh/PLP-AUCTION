import React from 'react';
import { Pencil, User, Award, ShieldCheck } from 'lucide-react';
import { RoleBadge } from './RoleBadge';

export function PlayerCard({
  player,
  isAdmin = false,
  onEditClick,
  soldTeam = null,
}) {
  if (!player) {
    return (
      <div className="rounded-xl border border-[#18325B] bg-[#07162E] p-6 text-center text-slate-400">
        Belum ada pemain aktif di panggung lelang.
      </div>
    );
  }

  const displayName = player.nickname
    ? `${player.name} "${player.nickname}"`
    : player.name;

  return (
    <div className="flex flex-col gap-3">
      {/* Gold Framed Portrait Card */}
      <div className="gold-card-frame relative overflow-hidden rounded-xl">
        <div className="relative aspect-[4/4.4] w-full overflow-hidden rounded-[9px] bg-[#07162E]">
          {player.photo ? (
            <img
              src={player.photo}
              alt={player.name}
              className="h-full w-full object-cover object-top"
            />
          ) : (
            <div className="flex h-full w-full flex-col items-center justify-center bg-gradient-to-b from-[#0D2346] to-[#040E1F] p-4 text-center">
              <div className="flex h-20 w-20 items-center justify-center rounded-full border-2 border-[#E5B05C]/40 bg-[#010C1E] text-[#E5B05C]">
                <User className="h-10 w-10" />
              </div>
              <span className="mt-2 font-display text-xs tracking-widest text-slate-400 uppercase">
                NO PHOTO UPLOADED
              </span>
            </div>
          )}

          {/* Subtle bottom vignette */}
          <div className="pointer-events-none absolute inset-x-0 bottom-0 h-20 bg-gradient-to-t from-[#010C1E] via-[#010C1E]/75 to-transparent" />

          {/* Status Stamp if Sold */}
          {player.status === 'sold' && (
            <div className="absolute top-2.5 left-2.5 rounded border border-emerald-400/60 bg-emerald-950/90 px-2 py-0.5 font-display text-xs font-extrabold tracking-wider text-emerald-300 uppercase shadow-lg">
              SOLD • {player.soldPrice} COIN
            </div>
          )}

          {/* Admin Quick Edit Trigger */}
          {isAdmin && (
            <button
              type="button"
              onClick={() => onEditClick?.(player)}
              title="Edit Pemain & Foto"
              className="tactile-btn absolute top-2.5 right-2.5 flex h-8 w-8 items-center justify-center rounded-lg border border-white/20 bg-[#010C1E]/85 text-[#E5B05C] shadow-md backdrop-blur-sm hover:bg-[#E5B05C] hover:text-[#010C1E]"
            >
              <Pencil className="h-3.5 w-3.5" />
            </button>
          )}

          {/* Gold Name Plate at Card Bottom */}
          <div className="absolute inset-x-0 bottom-0 border-t border-[#E5B05C]/70 bg-[#040E1F]/95 px-2 py-1.5 text-center backdrop-blur-sm">
            <p className="truncate font-display text-base sm:text-lg font-extrabold tracking-wide text-[#E5B05C] uppercase">
              {displayName}
            </p>
          </div>
        </div>
      </div>

      {/* Player Stats & Specialization Box */}
      <div className="relative rounded-xl border border-[#18325B] bg-[#07162E]/95 p-3 shadow-inner">
        <div className="grid grid-cols-[64px_1fr] items-center gap-2.5 border-b border-[#18325B]/80 pb-2.5">
          <div>
            <span className="block text-[10px] font-bold tracking-wider text-slate-400 uppercase">
              OVERALL
            </span>
            <span className="font-display text-3xl leading-none font-extrabold text-white">
              {player.overall}
            </span>
          </div>
          <div className="min-w-0">
            <span className="block text-[10px] font-bold tracking-wider text-slate-400 uppercase">
              RANK
            </span>
            <div className="mt-0.5 flex items-center gap-1">
              <Award className="h-4 w-4 shrink-0 text-[#E5B05C]" />
              <span className="truncate font-display text-base sm:text-lg leading-tight font-bold text-white uppercase">
                {player.rank}
              </span>
            </div>
          </div>
        </div>

        <div className="pt-2.5">
          <div className="flex items-center justify-between">
            <span className="text-[10px] font-bold tracking-wider text-slate-400 uppercase">
              SPESIALISASI & SKILL
            </span>
            {isAdmin && (
              <button
                type="button"
                onClick={() => onEditClick?.(player)}
                className="text-slate-400 hover:text-[#E5B05C]"
                title="Edit Stats"
              >
                <Pencil className="h-3 w-3" />
              </button>
            )}
          </div>

          <p className="mt-0.5 font-display text-sm sm:text-base font-bold tracking-wide text-slate-100 uppercase">
            {player.skills || player.roles?.join(', ')}
          </p>

          {/* Role Emblems */}
          <div className="mt-2 flex flex-wrap gap-1.5">
            {(player.roles || []).map((r) => (
              <RoleBadge key={r} role={r} compact />
            ))}
          </div>

          {/* Signature Heroes */}
          {player.signatureHeroes && player.signatureHeroes.length > 0 && (
            <div className="mt-2 flex items-center gap-1.5 text-[11px] text-slate-300">
              <ShieldCheck className="h-3.5 w-3.5 shrink-0 text-[#E5B05C]" />
              <span className="truncate">
                Hero: <strong className="text-white">{player.signatureHeroes.join(', ')}</strong>
              </span>
            </div>
          )}

          {soldTeam && (
            <div className="mt-2 rounded-md border border-emerald-500/30 bg-emerald-500/10 px-2 py-1 text-[11px] font-semibold text-emerald-300">
              Direkrut oleh {soldTeam.name} ({player.soldPrice} Coin)
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
