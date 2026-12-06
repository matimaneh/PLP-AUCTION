import React from 'react';
import { Shield, Swords, Sparkles, Crosshair, Flame } from 'lucide-react';

const ROLE_META = {
  Roamer: { icon: Shield, bg: 'bg-sky-500/15 border-sky-400/40 text-sky-300', short: 'ROAM' },
  Jungler: { icon: Swords, bg: 'bg-amber-500/15 border-amber-400/40 text-amber-300', short: 'JUNGLE' },
  'Mid Laner': { icon: Sparkles, bg: 'bg-purple-500/15 border-purple-400/40 text-purple-300', short: 'MID' },
  'Gold Laner': { icon: Crosshair, bg: 'bg-yellow-500/15 border-yellow-400/40 text-yellow-300', short: 'GOLD' },
  'Exp Laner': { icon: Flame, bg: 'bg-rose-500/15 border-rose-400/40 text-rose-300', short: 'EXP' },
};

export function RoleBadge({ role, compact = false }) {
  const meta = ROLE_META[role] || ROLE_META.Roamer;
  const Icon = meta.icon;

  return (
    <span
      className={`inline-flex items-center gap-1 rounded-md border px-2 py-0.5 font-display text-xs font-bold tracking-wider uppercase ${meta.bg}`}
    >
      <Icon className="h-3 w-3 shrink-0" />
      <span>{compact ? meta.short : role}</span>
    </span>
  );
}
