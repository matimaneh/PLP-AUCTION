import React, { useState, useEffect, useRef, useMemo } from 'react';
import {
  Gavel,
  Users,
  UserPlus,
  Pencil,
  CheckCircle2,
  XCircle,
  Trophy,
  Download,
  Settings,
  Shield,
  SlidersHorizontal,
  ArrowRight,
  Coins,
  Search,
  ChevronRight,
  Sparkles,
} from 'lucide-react';
import {
  loadLocalStore,
  persistStore,
  subscribeStore,
  createInitialStore,
} from './services/storageService';
import { PlayerCard } from './components/PlayerCard';
import { PlayerModal } from './components/PlayerModal';
import { RoleSwitchModal } from './components/RoleSwitchModal';
import { ManageTeamsAndSyncModal } from './components/ManageTeamsAndSyncModal';
import { RoleBadge } from './components/RoleBadge';

export default function App() {
  const [store, setStore] = useState(() => loadLocalStore());
  const channelRef = useRef(null);
  const [isOnlineSync, setIsOnlineSync] = useState(false);

  // Default role starts in 'admin' for immediate testing, or persists chosen role in sessionStorage
  const [sessionAuth, setSessionAuth] = useState(() => {
    try {
      const saved = sessionStorage.getItem('plp_s4_session_role');
      return saved ? JSON.parse(saved) : { role: 'admin', teamId: null };
    } catch {
      return { role: 'admin', teamId: null };
    }
  });

  // Admin bid target team when Admin operates the bidding controls
  const [adminBidTeamId, setAdminBidTeamId] = useState('');
  const [pendingBidValue, setPendingBidValue] = useState(21);
  const [activeNavTab, setActiveNavTab] = useState('arena'); // 'arena' | 'pool' | 'rosters'
  const [poolFilter, setPoolFilter] = useState('all'); // 'all' | 'available' | 'sold' | 'unsold'
  const [searchQuery, setSearchQuery] = useState('');

  // Modals & PWA Install Prompt
  const [playerModalOpen, setPlayerModalOpen] = useState(false);
  const [editingPlayer, setEditingPlayer] = useState(null);
  const [roleModalOpen, setRoleModalOpen] = useState(false);
  const [settingsModalOpen, setSettingsModalOpen] = useState(false);
  const [deferredPrompt, setDeferredPrompt] = useState(null);
  const [toastMsg, setToastMsg] = useState(null);

  useEffect(() => {
    const sub = subscribeStore((incoming) => {
      setStore(incoming);
    });
    channelRef.current = sub.channel;
    setIsOnlineSync(sub.isOnlineSync);
    return () => sub.cleanup();
  }, []);

  useEffect(() => {
    const handler = (e) => {
      e.preventDefault();
      setDeferredPrompt(e);
    };
    window.addEventListener('beforeinstallprompt', handler);
    return () => window.removeEventListener('beforeinstallprompt', handler);
  }, []);

  useEffect(() => {
    try {
      sessionStorage.setItem('plp_s4_session_role', JSON.stringify(sessionAuth));
    } catch {}
  }, [sessionAuth]);

  const { teams, players, auction } = store;

  const activePlayer = useMemo(
    () => players.find((p) => p.id === auction.activePlayerId) || players[0] || null,
    [players, auction.activePlayerId]
  );

  const leadingTeam = useMemo(
    () => teams.find((t) => t.id === auction.leadingTeamId) || null,
    [teams, auction.leadingTeamId]
  );

  const myCaptainTeam = useMemo(
    () =>
      sessionAuth.role === 'captain'
        ? teams.find((t) => t.id === sessionAuth.teamId) || null
        : null,
    [sessionAuth, teams]
  );

  // Keep adminBidTeamId valid
  useEffect(() => {
    if (!teams.some((t) => t.id === adminBidTeamId) && teams.length > 0) {
      setAdminBidTeamId(teams[0].id);
    }
  }, [teams, adminBidTeamId]);

  // Keep pendingBidValue at least currentBid + 1 (or basePrice if no leader yet)
  useEffect(() => {
    const minNext = auction.leadingTeamId
      ? auction.currentBid + 1
      : activePlayer?.basePrice || auction.currentBid || 10;
    setPendingBidValue(minNext);
  }, [auction.currentBid, auction.leadingTeamId, activePlayer?.id, activePlayer?.basePrice]);

  const triggerToast = (text, tone = 'gold') => {
    setToastMsg({ text, tone });
    setTimeout(() => setToastMsg(null), 3200);
  };

  const commitStore = (updater) => {
    setStore((prev) => {
      const next = typeof updater === 'function' ? updater(prev) : updater;
      return persistStore(next, channelRef.current);
    });
  };

  const isAdmin = sessionAuth.role === 'admin';
  const isCaptain = sessionAuth.role === 'captain';

  // Calculate team roster counts
  const rosterByTeam = useMemo(() => {
    const map = {};
    teams.forEach((t) => {
      map[t.id] = [];
    });
    players.forEach((p) => {
      if (p.status === 'sold' && p.soldToTeamId && map[p.soldToTeamId]) {
        map[p.soldToTeamId].push(p);
      }
    });
    return map;
  }, [teams, players]);

  const minAllowedBid = auction.leadingTeamId
    ? auction.currentBid + 1
    : activePlayer?.basePrice || 1;

  const adjustBid = (delta) => {
    setPendingBidValue((prev) => Math.max(minAllowedBid, prev + delta));
  };

  const handlePlaceBid = (bidderTeamId, amount) => {
    if (!activePlayer || activePlayer.status === 'sold') {
      triggerToast('Pemain ini sudah terjual atau belum aktif.', 'red');
      return;
    }
    const team = teams.find((t) => t.id === bidderTeamId);
    if (!team) return;

    const currentRoster = rosterByTeam[team.id] || [];
    if (currentRoster.length >= (team.maxRoster || 5)) {
      triggerToast(`Slot roster ${team.name} sudah penuh!`, 'red');
      return;
    }

    const numericBid = Number(amount);
    if (numericBid < minAllowedBid) {
      triggerToast(`Bid minimal harus ${minAllowedBid} Coin!`, 'red');
      return;
    }

    if (numericBid > team.budget) {
      triggerToast(`Saldo ${team.name} (${team.budget} Coin) tidak mencukupi!`, 'red');
      return;
    }

    commitStore((prev) => ({
      ...prev,
      auction: {
        ...prev.auction,
        currentBid: numericBid,
        leadingTeamId: team.id,
        history: [
          {
            id: `bid-${Date.now()}`,
            playerId: activePlayer.id,
            playerName: activePlayer.name,
            teamId: team.id,
            teamName: team.name,
            amount: numericBid,
            timestamp: Date.now(),
          },
          ...(prev.auction.history || []).slice(0, 29),
        ],
      },
    }));

    triggerToast(`BID MASUK: ${numericBid} COIN oleh ${team.name}!`, 'gold');
  };

  // Admin: Ketok Palu SOLD
  const handleSoldPlayer = () => {
    if (!activePlayer) return;
    if (!leadingTeam) {
      triggerToast('Belum ada tim yang menawar. Pilih tim penawar dulu!', 'red');
      return;
    }

    const finalPrice = auction.currentBid;
    if (leadingTeam.budget < finalPrice) {
      triggerToast(`Saldo ${leadingTeam.name} kurang dari ${finalPrice} Coin.`, 'red');
      return;
    }

    commitStore((prev) => {
      const updatedTeams = prev.teams.map((t) =>
        t.id === leadingTeam.id ? { ...t, budget: Math.max(0, t.budget - finalPrice) } : t
      );
      const updatedPlayers = prev.players.map((p) =>
        p.id === activePlayer.id
          ? {
              ...p,
              status: 'sold',
              soldPrice: finalPrice,
              soldToTeamId: leadingTeam.id,
            }
          : p
      );

      // Automatically queue next available player if any
      const nextAvailable = updatedPlayers.find((p) => p.status === 'available');

      return {
        ...prev,
        teams: updatedTeams,
        players: updatedPlayers,
        auction: {
          ...prev.auction,
          activePlayerId: nextAvailable ? nextAvailable.id : activePlayer.id,
          currentBid: nextAvailable ? nextAvailable.basePrice : finalPrice,
          leadingTeamId: null,
        },
      };
    });

    triggerToast(
      `SOLD! ${activePlayer.name} resmi direkrut ${leadingTeam.name} (${finalPrice} Coin)!`,
      'green'
    );
  };

  // Admin: Mark Unsold / Skip to Next
  const handleUnsoldPlayer = () => {
    if (!activePlayer) return;
    commitStore((prev) => {
      const updatedPlayers = prev.players.map((p) =>
        p.id === activePlayer.id ? { ...p, status: 'unsold', soldPrice: 0, soldToTeamId: null } : p
      );
      const nextAvailable = updatedPlayers.find((p) => p.status === 'available');
      return {
        ...prev,
        players: updatedPlayers,
        auction: {
          ...prev.auction,
          activePlayerId: nextAvailable ? nextAvailable.id : activePlayer.id,
          currentBid: nextAvailable ? nextAvailable.basePrice : 10,
          leadingTeamId: null,
        },
      };
    });
    triggerToast(`${activePlayer.name} ditandai UNSOLD / Dilewati.`, 'red');
  };

  // Admin: Put specific player onto the auction stage
  const handlePutOnStage = (player) => {
    commitStore((prev) => {
      // Refund team if re-auctioning a previously sold player
      let updatedTeams = prev.teams;
      if (player.status === 'sold' && player.soldToTeamId && player.soldPrice > 0) {
        updatedTeams = prev.teams.map((t) =>
          t.id === player.soldToTeamId ? { ...t, budget: t.budget + player.soldPrice } : t
        );
      }

      const updatedPlayers = prev.players.map((p) =>
        p.id === player.id
          ? { ...p, status: 'active', soldPrice: 0, soldToTeamId: null }
          : p.status === 'active'
          ? { ...p, status: 'available' }
          : p
      );

      return {
        ...prev,
        teams: updatedTeams,
        players: updatedPlayers,
        auction: {
          ...prev.auction,
          activePlayerId: player.id,
          currentBid: player.basePrice,
          leadingTeamId: null,
        },
      };
    });
    setActiveNavTab('arena');
    triggerToast(`${player.name} naik ke panggung lelang!`, 'gold');
  };

  const handleSavePlayer = (savedData) => {
    commitStore((prev) => {
      const exists = prev.players.some((p) => p.id === savedData.id);
      let updatedPlayers;
      if (exists) {
        updatedPlayers = prev.players.map((p) => (p.id === savedData.id ? savedData : p));
      } else {
        const newPlayer = {
          ...savedData,
          id: `p-${Date.now()}`,
          status: 'available',
          soldPrice: 0,
          soldToTeamId: null,
        };
        updatedPlayers = [...prev.players, newPlayer];
      }

      const isActive = prev.auction.activePlayerId === savedData.id;
      const nextCurrentBid =
        isActive && !prev.auction.leadingTeamId ? savedData.basePrice : prev.auction.currentBid;

      return {
        ...prev,
        players: updatedPlayers,
        auction: {
          ...prev.auction,
          currentBid: nextCurrentBid,
        },
      };
    });
    triggerToast(`Data pemain ${savedData.name} tersimpan!`, 'green');
  };

  const handleDeletePlayer = (playerId) => {
    commitStore((prev) => {
      const filtered = prev.players.filter((p) => p.id !== playerId);
      const nextActive =
        prev.auction.activePlayerId === playerId ? filtered[0]?.id || null : prev.auction.activePlayerId;
      return {
        ...prev,
        players: filtered,
        auction: {
          ...prev.auction,
          activePlayerId: nextActive,
        },
      };
    });
    triggerToast('Pemain dihapus dari daftar.', 'red');
  };

  const handleUpdateSettings = ({ teams: newTeams, adminPin, seasonTitle }) => {
    commitStore((prev) => ({
      ...prev,
      teams: newTeams,
      auction: {
        ...prev.auction,
        adminPin,
        seasonTitle,
      },
    }));
    triggerToast('Pengaturan tim & turnamen disimpan!', 'green');
  };

  const handleResetAll = () => {
    const fresh = createInitialStore();
    commitStore(fresh);
    triggerToast('Seluruh data lelang dikembalikan ke pengaturan awal.', 'gold');
  };

  const handleInstallPwa = async () => {
    if (!deferredPrompt) return;
    deferredPrompt.prompt();
    await deferredPrompt.userChoice;
    setDeferredPrompt(null);
  };

  const filteredPlayers = useMemo(() => {
    return players.filter((p) => {
      const matchesStatus =
        poolFilter === 'all'
          ? true
          : poolFilter === 'available'
          ? p.status === 'available' || p.status === 'active'
          : p.status === poolFilter;
      const q = searchQuery.toLowerCase();
      const matchesText =
        !q ||
        p.name.toLowerCase().includes(q) ||
        (p.nickname || '').toLowerCase().includes(q) ||
        (p.skills || '').toLowerCase().includes(q) ||
        p.rank.toLowerCase().includes(q);
      return matchesStatus && matchesText;
    });
  }, [players, poolFilter, searchQuery]);

  const activeBidderTeam = isCaptain
    ? myCaptainTeam
    : teams.find((t) => t.id === adminBidTeamId) || teams[0];

  const remainingAfterBid = activeBidderTeam
    ? activeBidderTeam.budget - pendingBidValue
    : 0;

  return (
    <div className="min-h-screen bg-[#010C1E] pb-24 text-white">
      {/* Top Navbar */}
      <header className="sticky top-0 z-30 border-b border-[#18325B] bg-[#010C1E]/95 backdrop-blur-md">
        <div className="mx-auto flex max-w-5xl items-center justify-between px-3.5 py-2.5 sm:px-6">
          <div className="flex items-center gap-2.5">
            <img
              src="/plp-emblem.png"
              alt="PLP Logo"
              className="h-11 w-11 rounded-xl border border-[#E5B05C]/40 object-cover shadow"
            />
            <div>
              <div className="flex items-center gap-2">
                <h1 className="font-display text-xl sm:text-2xl leading-none font-extrabold tracking-wide text-white uppercase">
                  PAK LOGIN <span className="text-[#E5B05C]">PAK</span>
                </h1>
                {isAdmin && (
                  <span className="rounded bg-[#D63838] px-1.5 py-0.5 font-display text-[10px] font-extrabold tracking-wider text-white uppercase">
                    ADMIN PANEL
                  </span>
                )}
                {isCaptain && myCaptainTeam && (
                  <span className="rounded bg-[#E5B05C] px-1.5 py-0.5 font-display text-[10px] font-extrabold tracking-wider text-[#010C1E] uppercase">
                    PIC: {myCaptainTeam.name}
                  </span>
                )}
              </div>
              <p className="mt-0.5 text-[9px] sm:text-[10px] font-semibold tracking-[0.18em] text-[#E5B05C]/90 uppercase">
                — FATHER FATHER GAME BROTHERHOOD —
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            {deferredPrompt && (
              <button
                type="button"
                onClick={handleInstallPwa}
                className="tactile-btn hidden sm:inline-flex items-center gap-1.5 rounded-lg border border-[#E5B05C]/50 bg-[#E5B05C]/15 px-2.5 py-1.5 text-xs font-bold text-[#E5B05C]"
              >
                <Download className="h-3.5 w-3.5" />
                <span>Install App</span>
              </button>
            )}

            {isAdmin && (
              <button
                type="button"
                onClick={() => setSettingsModalOpen(true)}
                title="Pengaturan Tim & Sync"
                className="tactile-btn rounded-lg border border-[#18325B] bg-[#07162E] p-2 text-slate-300 hover:border-[#E5B05C] hover:text-[#E5B05C]"
              >
                <Settings className="h-4 w-4" />
              </button>
            )}

            <button
              type="button"
              onClick={() => setRoleModalOpen(true)}
              className="tactile-btn inline-flex items-center gap-1.5 rounded-lg border border-[#18325B] bg-[#07162E] px-2.5 py-2 text-xs font-bold text-white hover:border-[#E5B05C]"
            >
              <Shield className="h-3.5 w-3.5 text-[#E5B05C]" />
              <span className="uppercase">
                {isAdmin ? 'Admin' : isCaptain ? 'PIC' : 'Penonton'}
              </span>
            </button>
          </div>
        </div>

        {/* Sub-Header Event Strip */}
        <div className="border-t border-[#18325B]/80 bg-[#051226]">
          <div className="mx-auto flex max-w-5xl items-center justify-between px-3.5 py-1.5 sm:px-6">
            <div className="flex items-center gap-2">
              <span className="inline-block h-2 w-2 animate-pulse rounded-full bg-emerald-400" />
              <span className="font-display text-sm sm:text-base font-extrabold tracking-wide text-white uppercase">
                {isAdmin ? 'ADMIN BIDDING PANEL' : 'LIVE PLAYER DRAFT'}
              </span>
            </div>
            <div className="flex items-center gap-2">
              <span className="border-b-2 border-[#E5B05C] pb-0.5 font-display text-xs sm:text-sm font-bold tracking-wider text-[#E5B05C] uppercase">
                {auction.seasonTitle}
              </span>
              <span
                className={`hidden sm:inline-block rounded px-1.5 py-0.5 text-[10px] font-bold uppercase ${
                  isOnlineSync
                    ? 'bg-emerald-500/15 text-emerald-300'
                    : 'bg-slate-700/50 text-slate-300'
                }`}
              >
                {isOnlineSync ? 'Live Online' : 'Local Mode'}
              </span>
            </div>
          </div>
        </div>
      </header>

      {/* Toast Feedback Banner */}
      {toastMsg && (
        <div className="fixed top-24 left-1/2 z-50 w-[92%] max-w-md -translate-x-1/2">
          <div
            className={`rounded-xl border px-4 py-2.5 text-center text-xs font-extrabold tracking-wide uppercase shadow-2xl backdrop-blur-md ${
              toastMsg.tone === 'green'
                ? 'border-emerald-400 bg-emerald-950/95 text-emerald-200'
                : toastMsg.tone === 'red'
                ? 'border-rose-400 bg-rose-950/95 text-rose-200'
                : 'border-[#E5B05C] bg-[#07162E]/95 text-[#E5B05C]'
            }`}
          >
            {toastMsg.text}
          </div>
        </div>
      )}

      {/* Main Content Container */}
      <main className="mx-auto max-w-5xl px-3.5 pt-4 sm:px-6">
        {/* Desktop Navigation Pills */}
        <div className="mb-4 flex items-center justify-between gap-2">
          <div className="flex gap-1.5 rounded-xl border border-[#18325B] bg-[#07162E] p-1">
            <button
              type="button"
              onClick={() => setActiveNavTab('arena')}
              className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 font-display text-sm font-bold tracking-wide uppercase transition ${
                activeNavTab === 'arena'
                  ? 'bg-[#E5B05C] text-[#010C1E]'
                  : 'text-slate-300 hover:text-white'
              }`}
            >
              <Gavel className="h-4 w-4" />
              <span>Panggung Lelang</span>
            </button>
            <button
              type="button"
              onClick={() => setActiveNavTab('pool')}
              className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 font-display text-sm font-bold tracking-wide uppercase transition ${
                activeNavTab === 'pool'
                  ? 'bg-[#E5B05C] text-[#010C1E]'
                  : 'text-slate-300 hover:text-white'
              }`}
            >
              <Users className="h-4 w-4" />
              <span>Daftar Pemain ({players.length})</span>
            </button>
            <button
              type="button"
              onClick={() => setActiveNavTab('rosters')}
              className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 font-display text-sm font-bold tracking-wide uppercase transition ${
                activeNavTab === 'rosters'
                  ? 'bg-[#E5B05C] text-[#010C1E]'
                  : 'text-slate-300 hover:text-white'
              }`}
            >
              <Trophy className="h-4 w-4" />
              <span>Skuad Tim ({teams.length})</span>
            </button>
          </div>

          {isAdmin && (
            <button
              type="button"
              onClick={() => {
                setEditingPlayer(null);
                setPlayerModalOpen(true);
              }}
              className="tactile-btn inline-flex items-center gap-1.5 rounded-xl bg-[#E5B05C] px-3 py-2 font-display text-sm font-extrabold tracking-wide text-[#010C1E] uppercase shadow-md"
            >
              <UserPlus className="h-4 w-4" />
              <span className="hidden sm:inline">Tambah Pemain</span>
              <span className="sm:hidden">Pemain</span>
            </button>
          )}
        </div>

        {/* TAB 1: LIVE AUCTION ARENA (Matches the Reference Layout!) */}
        {activeNavTab === 'arena' && (
          <div className="space-y-4">
            <div className="grid grid-cols-1 gap-4 md:grid-cols-12">
              {/* Left Column: Gold Framed Player Card + Overall/Rank/Skill */}
              <div className="md:col-span-5">
                <PlayerCard
                  player={activePlayer}
                  isAdmin={isAdmin}
                  onEditClick={(p) => {
                    setEditingPlayer(p);
                    setPlayerModalOpen(true);
                  }}
                  soldTeam={
                    activePlayer?.soldToTeamId
                      ? teams.find((t) => t.id === activePlayer.soldToTeamId)
                      : null
                  }
                />
              </div>

              {/* Right Column: Now Bidding + Highest Bid + Team Budgets */}
              <div className="flex flex-col justify-between gap-3.5 md:col-span-7">
                {/* Now Bidding Header */}
                <div className="rounded-xl border border-[#18325B] bg-[#07162E] p-4 shadow-lg">
                  <div className="flex items-center justify-between">
                    <span className="font-display text-xs font-bold tracking-[0.18em] text-[#E5B05C] uppercase">
                      NOW BIDDING
                    </span>
                    {activePlayer && (
                      <span className="rounded bg-[#010C1E] px-2 py-0.5 font-display text-xs font-bold text-slate-300 uppercase">
                        BASE PRICE: <strong className="text-[#E5B05C]">{activePlayer.basePrice} COIN</strong>
                      </span>
                    )}
                  </div>

                  <h2 className="mt-1 font-display text-3xl sm:text-4xl leading-none font-extrabold tracking-wide text-white uppercase">
                    {activePlayer
                      ? activePlayer.nickname
                        ? `${activePlayer.name} "${activePlayer.nickname}"`
                        : activePlayer.name
                      : 'MENUNGGU PEMAIN'}
                  </h2>

                  {/* Highest Bid Box */}
                  <div className="mt-3.5 grid grid-cols-12 items-center gap-3 rounded-xl border border-[#18325B] bg-[#010C1E] p-3.5">
                    <div className="col-span-5 border-r border-[#18325B] pr-2">
                      <span className="block text-[10px] font-bold tracking-wider text-slate-400 uppercase">
                        HIGHEST BID
                      </span>
                      <div className="mt-0.5 flex items-baseline gap-1.5">
                        <span className="font-display text-4xl sm:text-5xl leading-none font-extrabold text-white">
                          {auction.currentBid}
                        </span>
                        <span className="font-display text-sm font-bold text-[#E5B05C] uppercase">
                          COIN
                        </span>
                      </div>
                    </div>

                    <div className="col-span-7 pl-1">
                      <span className="block text-[10px] font-bold tracking-wider text-slate-400 uppercase">
                        LEADING BIDDER
                      </span>
                      {leadingTeam ? (
                        <div className="mt-0.5">
                          <p className="truncate font-display text-xl sm:text-2xl leading-tight font-extrabold text-[#E5B05C] uppercase">
                            {leadingTeam.name}
                          </p>
                          <p className="text-xs font-medium text-slate-300">
                            (PIC: {leadingTeam.pic})
                          </p>
                        </div>
                      ) : (
                        <p className="mt-1 font-display text-base font-bold text-slate-400 uppercase">
                          BELUM ADA PENAWAR
                        </p>
                      )}
                    </div>
                  </div>

                  {/* Sisa Anggaran (PIC / Tim) */}
                  <div className="mt-3.5 rounded-xl border border-[#18325B] bg-[#010C1E]/90 p-3">
                    <div className="mb-2 flex items-center justify-between">
                      <span className="text-[10px] font-bold tracking-wider text-slate-400 uppercase">
                        SISA ANGGARAN (PIC / TIM)
                      </span>
                      <span className="text-[10px] font-bold text-slate-400 uppercase">
                        SLOT ROSTER
                      </span>
                    </div>

                    <div className="space-y-1.5">
                      {teams.map((team) => {
                        const isLeader = leadingTeam?.id === team.id;
                        const count = (rosterByTeam[team.id] || []).length;
                        return (
                          <div
                            key={team.id}
                            className={`flex items-center justify-between rounded-lg px-2.5 py-1.5 transition ${
                              isLeader
                                ? 'border border-[#E5B05C]/60 bg-[#E5B05C]/15'
                                : 'bg-[#07162E]/70'
                            }`}
                          >
                            <div className="flex items-center gap-2 min-w-0">
                              <span
                                className={`h-2 w-2 shrink-0 rounded-full ${
                                  isLeader ? 'bg-[#E5B05C]' : 'bg-slate-500'
                                }`}
                              />
                              <span
                                className={`truncate font-display text-sm sm:text-base font-bold uppercase ${
                                  isLeader ? 'text-[#E5B05C]' : 'text-white'
                                }`}
                              >
                                {team.name}
                              </span>
                              <span className="truncate text-xs text-slate-400">
                                ({team.pic} • {team.budget})
                              </span>
                            </div>

                            <div className="flex items-center gap-2 shrink-0">
                              <span className="font-display text-sm font-extrabold text-[#E5B05C]">
                                {team.budget} C
                              </span>
                              <span className="rounded bg-[#010C1E] px-1.5 py-0.5 text-[10px] font-bold text-slate-300">
                                {count}/{team.maxRoster || 5}
                              </span>
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  </div>
                </div>

                {/* Bidding & Admin Control Console */}
                {(isAdmin || isCaptain) && activePlayer ? (
                  <div className="rounded-xl border border-[#18325B] bg-[#07162E] p-3.5 shadow-xl">
                    {/* Team Selector if Admin is driving the bid */}
                    {isAdmin && (
                      <div className="mb-3 flex flex-col sm:flex-row sm:items-center justify-between gap-2 rounded-lg border border-[#18325B] bg-[#010C1E] p-2.5">
                        <span className="text-[11px] font-bold text-slate-300 uppercase">
                          Tim Penawar (PIC):
                        </span>
                        <select
                          value={adminBidTeamId}
                          onChange={(e) => setAdminBidTeamId(e.target.value)}
                          className="rounded-lg border border-[#E5B05C]/50 bg-[#07162E] px-3 py-1.5 text-xs font-extrabold text-[#E5B05C] focus:outline-none"
                        >
                          {teams.map((t) => (
                            <option key={t.id} value={t.id}>
                              {t.name} ({t.pic}) — Sisa {t.budget} Coin
                            </option>
                          ))}
                        </select>
                      </div>
                    )}

                    {/* Captain Balance Preview */}
                    {activeBidderTeam && (
                      <div className="mb-2.5 flex items-center justify-between text-xs">
                        <span className="text-slate-400">
                          Saldo {activeBidderTeam.name}:{' '}
                          <strong className="text-white">{activeBidderTeam.budget} Coin</strong>
                        </span>
                        <span className="text-slate-400">
                          Sisa setelah bid:{' '}
                          <strong
                            className={
                              remainingAfterBid < 0 ? 'text-rose-400' : 'text-emerald-400'
                            }
                          >
                            {remainingAfterBid} Coin
                          </strong>
                        </span>
                      </div>
                    )}

                    {/* Tactile Stepper Row (-10, -5, -1, [VALUE], +1, +5, +10) */}
                    <div className="grid grid-cols-7 gap-1.5">
                      {[-10, -5, -1].map((delta) => (
                        <button
                          key={delta}
                          type="button"
                          onClick={() => adjustBid(delta)}
                          className="tactile-btn rounded-lg border border-[#18325B] bg-[#010C1E] py-2.5 font-display text-sm sm:text-base font-extrabold text-slate-200 hover:border-slate-500"
                        >
                          {delta}
                        </button>
                      ))}

                      <div className="flex items-center justify-center rounded-lg border border-[#E5B05C]/60 bg-[#010C1E] py-2 font-display text-xl sm:text-2xl font-extrabold text-white">
                        {pendingBidValue}
                      </div>

                      {[1, 5, 10].map((delta) => (
                        <button
                          key={delta}
                          type="button"
                          onClick={() => adjustBid(delta)}
                          className="tactile-btn rounded-lg border border-[#18325B] bg-[#010C1E] py-2.5 font-display text-sm sm:text-base font-extrabold text-[#E5B05C] hover:border-[#E5B05C]"
                        >
                          +{delta}
                        </button>
                      ))}
                    </div>

                    {/* Primary Gold Bid Button */}
                    <button
                      type="button"
                      disabled={activePlayer.status === 'sold' || remainingAfterBid < 0}
                      onClick={() =>
                        handlePlaceBid(
                          isCaptain ? myCaptainTeam?.id : adminBidTeamId,
                          pendingBidValue
                        )
                      }
                      className="tactile-btn mt-2.5 flex w-full items-center justify-center gap-2 rounded-xl bg-[#F5C451] py-3 font-display text-lg sm:text-xl font-extrabold tracking-wide text-[#010C1E] uppercase shadow-lg disabled:cursor-not-allowed disabled:opacity-40"
                    >
                      <Coins className="h-5 w-5" />
                      <span>
                        {isAdmin
                          ? `KONTROL BID: ${pendingBidValue} COIN`
                          : `BID ${pendingBidValue} COIN`}
                      </span>
                    </button>

                    {/* Admin Hammer & Edit Actions */}
                    {isAdmin && (
                      <div className="mt-2.5 space-y-2">
                        <div className="grid grid-cols-3 gap-2">
                          <button
                            type="button"
                            onClick={handleSoldPlayer}
                            className="tactile-btn col-span-2 flex items-center justify-center gap-1.5 rounded-xl bg-[#D63838] py-2.5 font-display text-base sm:text-lg font-extrabold tracking-wide text-white uppercase shadow-lg hover:bg-red-600"
                          >
                            <Gavel className="h-4 w-4" />
                            <span>SOLD! (KETOK PALU)</span>
                          </button>

                          <button
                            type="button"
                            onClick={handleUnsoldPlayer}
                            className="tactile-btn flex items-center justify-center gap-1 rounded-xl border border-[#18325B] bg-[#010C1E] py-2.5 font-display text-sm font-bold text-slate-300 uppercase hover:border-slate-500"
                          >
                            <XCircle className="h-4 w-4 text-slate-400" />
                            <span>UNSOLD</span>
                          </button>
                        </div>

                        <button
                          type="button"
                          onClick={() => {
                            setEditingPlayer(activePlayer);
                            setPlayerModalOpen(true);
                          }}
                          className="tactile-btn flex w-full items-center justify-center gap-1.5 rounded-xl border border-[#18325B] bg-[#0D2142] py-2.5 font-display text-sm sm:text-base font-bold tracking-wider text-slate-200 uppercase hover:border-[#E5B05C] hover:text-[#E5B05C]"
                        >
                          <Pencil className="h-4 w-4" />
                          <span>EDIT PLAYER / FOTO</span>
                        </button>
                      </div>
                    )}
                  </div>
                ) : (
                  <div className="rounded-xl border border-[#18325B] bg-[#07162E] p-4 text-center">
                    <p className="text-xs text-slate-300">
                      Kamu sedang masuk sebagai <strong>Penonton</strong>. Ingin ikut menawar atau mengatur lelang?
                    </p>
                    <button
                      type="button"
                      onClick={() => setRoleModalOpen(true)}
                      className="tactile-btn mt-2.5 inline-flex items-center gap-1.5 rounded-lg bg-[#E5B05C] px-4 py-2 font-display text-sm font-extrabold text-[#010C1E] uppercase"
                    >
                      <span>Login sebagai PIC Tim / Admin</span>
                      <ChevronRight className="h-4 w-4" />
                    </button>
                  </div>
                )}
              </div>
            </div>

            {/* Upcoming Players Quick Strip */}
            <div className="rounded-xl border border-[#18325B] bg-[#07162E] p-3.5">
              <div className="flex items-center justify-between">
                <span className="font-display text-sm font-extrabold tracking-wider text-[#E5B05C] uppercase">
                  ANTRIAN BURSA PEMAIN BERIKUTNYA
                </span>
                <button
                  type="button"
                  onClick={() => setActiveNavTab('pool')}
                  className="text-xs font-bold text-slate-300 hover:text-[#E5B05C]"
                >
                  Lihat Semua →
                </button>
              </div>

              <div className="mt-2.5 flex gap-2.5 overflow-x-auto pb-1 no-scrollbar">
                {players
                  .filter((p) => p.id !== activePlayer?.id)
                  .map((p) => (
                    <div
                      key={p.id}
                      className="flex w-56 shrink-0 items-center justify-between gap-2 rounded-xl border border-[#18325B] bg-[#010C1E] p-2.5"
                    >
                      <div className="min-w-0">
                        <div className="flex items-center gap-1.5">
                          <span className="rounded bg-[#E5B05C]/20 px-1.5 py-0.5 font-display text-xs font-extrabold text-[#E5B05C]">
                            OVR {p.overall}
                          </span>
                          <span
                            className={`text-[10px] font-bold uppercase ${
                              p.status === 'sold'
                                ? 'text-emerald-400'
                                : p.status === 'unsold'
                                ? 'text-rose-400'
                                : 'text-slate-400'
                            }`}
                          >
                            {p.status}
                          </span>
                        </div>
                        <p className="mt-1 truncate font-display text-base font-bold text-white uppercase">
                          {p.name}
                        </p>
                        <p className="truncate text-[11px] text-slate-400">
                          {p.roles?.[0]} • Base {p.basePrice} C
                        </p>
                      </div>

                      {isAdmin && (
                        <button
                          type="button"
                          onClick={() => handlePutOnStage(p)}
                          title="Naikkan ke Panggung Lelang"
                          className="tactile-btn shrink-0 rounded-lg bg-[#E5B05C] p-2 text-[#010C1E]"
                        >
                          <ArrowRight className="h-4 w-4" />
                        </button>
                      )}
                    </div>
                  ))}
              </div>
            </div>
          </div>
        )}

        {/* TAB 2: PLAYER POOL (Admin can Add, Edit Photo/Stats, or Send to Stage) */}
        {activeNavTab === 'pool' && (
          <div className="space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 rounded-xl border border-[#18325B] bg-[#07162E] p-3.5">
              <div className="flex flex-wrap gap-1.5">
                {[
                  { id: 'all', label: 'Semua' },
                  { id: 'available', label: 'Tersedia' },
                  { id: 'sold', label: 'Terjual (Sold)' },
                  { id: 'unsold', label: 'Unsold' },
                ].map((f) => (
                  <button
                    key={f.id}
                    type="button"
                    onClick={() => setPoolFilter(f.id)}
                    className={`rounded-lg px-3 py-1.5 text-xs font-bold transition ${
                      poolFilter === f.id
                        ? 'bg-[#E5B05C] text-[#010C1E]'
                        : 'bg-[#010C1E] text-slate-300 hover:text-white'
                    }`}
                  >
                    {f.label}
                  </button>
                ))}
              </div>

              <div className="relative w-full sm:w-64">
                <Search className="absolute top-2.5 left-3 h-4 w-4 text-slate-400" />
                <input
                  type="text"
                  placeholder="Cari nama, skill, rank..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  className="w-full rounded-lg border border-[#18325B] bg-[#010C1E] py-2 pr-3 pl-9 text-xs text-white focus:border-[#E5B05C] focus:outline-none"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2 lg:grid-cols-3">
              {filteredPlayers.map((player) => {
                const ownerTeam = player.soldToTeamId
                  ? teams.find((t) => t.id === player.soldToTeamId)
                  : null;
                const isCurrentStage = activePlayer?.id === player.id;

                return (
                  <div
                    key={player.id}
                    className={`flex flex-col justify-between rounded-xl border p-3.5 transition ${
                      isCurrentStage
                        ? 'border-[#E5B05C] bg-[#0B1E3D]'
                        : 'border-[#18325B] bg-[#07162E]'
                    }`}
                  >
                    <div>
                      <div className="flex items-start gap-3">
                        <div className="h-16 w-16 shrink-0 overflow-hidden rounded-lg border-2 border-[#E5B05C] bg-[#010C1E]">
                          {player.photo ? (
                            <img
                              src={player.photo}
                              alt={player.name}
                              className="h-full w-full object-cover object-top"
                            />
                          ) : (
                            <div className="flex h-full w-full items-center justify-center font-display text-xl font-extrabold text-[#E5B05C]">
                              {player.overall}
                            </div>
                          )}
                        </div>

                        <div className="min-w-0 flex-1">
                          <div className="flex items-center justify-between gap-1">
                            <span className="rounded bg-[#E5B05C]/20 px-1.5 py-0.5 font-display text-xs font-extrabold text-[#E5B05C]">
                              OVR {player.overall}
                            </span>
                            <span
                              className={`rounded px-1.5 py-0.5 text-[10px] font-extrabold uppercase ${
                                player.status === 'sold'
                                  ? 'bg-emerald-500/20 text-emerald-300'
                                  : player.status === 'unsold'
                                  ? 'bg-rose-500/20 text-rose-300'
                                  : 'bg-sky-500/20 text-sky-300'
                              }`}
                            >
                              {isCurrentStage ? 'ON STAGE' : player.status}
                            </span>
                          </div>

                          <h3 className="mt-1 truncate font-display text-lg font-extrabold text-white uppercase">
                            {player.name}
                          </h3>
                          <p className="text-xs font-semibold text-slate-300">{player.rank}</p>
                        </div>
                      </div>

                      <p className="mt-2.5 text-xs font-medium text-slate-300">
                        Skill: <strong className="text-white">{player.skills}</strong>
                      </p>

                      <div className="mt-2 flex flex-wrap gap-1">
                        {(player.roles || []).map((r) => (
                          <RoleBadge key={r} role={r} compact />
                        ))}
                      </div>

                      {ownerTeam && (
                        <div className="mt-2.5 rounded-lg border border-emerald-500/30 bg-emerald-500/10 px-2.5 py-1.5 text-xs font-bold text-emerald-300">
                          Sold ke {ownerTeam.name} ({player.soldPrice} Coin)
                        </div>
                      )}
                    </div>

                    <div className="mt-3 flex items-center justify-between gap-2 border-t border-[#18325B] pt-2.5">
                      <span className="font-display text-sm font-bold text-[#E5B05C]">
                        Base: {player.basePrice} Coin
                      </span>

                      {isAdmin && (
                        <div className="flex items-center gap-1.5">
                          <button
                            type="button"
                            onClick={() => {
                              setEditingPlayer(player);
                              setPlayerModalOpen(true);
                            }}
                            className="rounded-lg border border-[#18325B] bg-[#010C1E] px-2.5 py-1.5 text-xs font-bold text-slate-200 hover:border-[#E5B05C]"
                          >
                            Edit
                          </button>
                          <button
                            type="button"
                            onClick={() => handlePutOnStage(player)}
                            className="tactile-btn rounded-lg bg-[#E5B05C] px-2.5 py-1.5 text-xs font-extrabold text-[#010C1E]"
                          >
                            Lelang Sekarang
                          </button>
                        </div>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        )}

        {/* TAB 3: TEAM ROSTERS */}
        {activeNavTab === 'rosters' && (
          <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
            {teams.map((team) => {
              const members = rosterByTeam[team.id] || [];
              const spent = team.initialBudget - team.budget;

              return (
                <div
                  key={team.id}
                  className="rounded-2xl border border-[#18325B] bg-[#07162E] p-4 shadow-lg"
                >
                  <div className="flex items-center justify-between border-b border-[#18325B] pb-3">
                    <div>
                      <span className="text-[10px] font-bold tracking-widest text-[#E5B05C] uppercase">
                        PIC / KAPTEN: {team.pic}
                      </span>
                      <h3 className="font-display text-2xl font-extrabold text-white uppercase">
                        {team.name}
                      </h3>
                    </div>
                    <div className="text-right">
                      <span className="block text-[10px] font-bold text-slate-400 uppercase">
                        SISA SALDO
                      </span>
                      <span className="font-display text-2xl font-extrabold text-[#E5B05C]">
                        {team.budget} <span className="text-xs">COIN</span>
                      </span>
                    </div>
                  </div>

                  <div className="mt-2.5 flex items-center justify-between text-xs text-slate-400">
                    <span>
                      Terpakai: <strong className="text-white">{spent} Coin</strong>
                    </span>
                    <span>
                      Roster:{' '}
                      <strong className="text-white">
                        {members.length} / {team.maxRoster || 5} Pemain
                      </strong>
                    </span>
                  </div>

                  <div className="mt-3 space-y-2">
                    {members.length === 0 ? (
                      <div className="rounded-xl border border-dashed border-[#18325B] bg-[#010C1E]/50 p-4 text-center text-xs text-slate-400">
                        Belum ada pemain yang direkrut.
                      </div>
                    ) : (
                      members.map((m) => (
                        <div
                          key={m.id}
                          className="flex items-center justify-between rounded-xl border border-[#18325B] bg-[#010C1E] p-2.5"
                        >
                          <div className="flex items-center gap-2.5 min-w-0">
                            <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-[#E5B05C]/40 bg-[#07162E] font-display text-sm font-extrabold text-[#E5B05C]">
                              {m.overall}
                            </div>
                            <div className="min-w-0">
                              <p className="truncate font-display text-base font-bold text-white uppercase">
                                {m.name}
                              </p>
                              <p className="truncate text-[11px] text-slate-400">
                                {m.roles?.join(', ')} • {m.rank}
                              </p>
                            </div>
                          </div>

                          <span className="shrink-0 rounded-lg bg-[#E5B05C]/15 px-2.5 py-1 font-display text-sm font-extrabold text-[#E5B05C]">
                            {m.soldPrice} C
                          </span>
                        </div>
                      ))
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </main>

      {/* Modals */}
      <PlayerModal
        isOpen={playerModalOpen}
        onClose={() => setPlayerModalOpen(false)}
        player={editingPlayer}
        onSave={handleSavePlayer}
        onDelete={handleDeletePlayer}
      />

      <RoleSwitchModal
        isOpen={roleModalOpen}
        onClose={() => setRoleModalOpen(false)}
        currentRole={sessionAuth.role}
        currentTeamId={sessionAuth.teamId}
        teams={teams}
        adminPin={auction.adminPin}
        onSelectRole={(next) => setSessionAuth(next)}
      />

      <ManageTeamsAndSyncModal
        isOpen={settingsModalOpen}
        onClose={() => setSettingsModalOpen(false)}
        teams={teams}
        adminPin={auction.adminPin}
        seasonTitle={auction.seasonTitle}
        onUpdateSettings={handleUpdateSettings}
        onResetAll={handleResetAll}
      />
    </div>
  );
}
