import { useMemo, useState } from 'react';
import { Pencil, Search, Trash2, UserRound, Users } from 'lucide-react';
import {
  formatBasePriceShort,
  formatSetDisplay,
  getCountryBadgeText,
  type AuctionSet,
  type Player,
} from '../types/auction';

interface PlayerRosterProps {
  players: Player[];
  sets: AuctionSet[];
  loading: boolean;
  editingId: string | null;
  onEdit: (player: Player) => void;
  onDelete: (player: Player) => Promise<void>;
}

export function PlayerRoster({
  players,
  sets,
  loading,
  editingId,
  onEdit,
  onDelete,
}: PlayerRosterProps) {
  const [search, setSearch] = useState('');
  const [setFilter, setSetFilter] = useState<string>('all');
  const [originFilter, setOriginFilter] = useState<'all' | 'indian' | 'overseas'>('all');
  const [viewMode, setViewMode] = useState<'cards' | 'table'>('cards');
  const [deletingId, setDeletingId] = useState<string | null>(null);

  const setMap = useMemo(() => {
    const map = new Map<string, AuctionSet>();
    sets.forEach((s) => map.set(s.id, s));
    return map;
  }, [sets]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return players.filter((p) => {
      if (setFilter === 'none' && p.set_id) return false;
      if (setFilter !== 'all' && setFilter !== 'none' && p.set_id !== setFilter) {
        return false;
      }
      if (originFilter === 'indian' && p.is_overseas !== false) return false;
      if (originFilter === 'overseas' && p.is_overseas !== true) return false;
      if (!q) return true;
      return (
        p.name.toLowerCase().includes(q) ||
        (p.role?.toLowerCase().includes(q) ?? false) ||
        (p.country?.toLowerCase().includes(q) ?? false)
      );
    });
  }, [originFilter, players, search, setFilter]);

  async function handleDelete(player: Player) {
    if (!window.confirm(`Delete "${player.name}" from the auction pool?`)) return;
    setDeletingId(player.id);
    try {
      await onDelete(player);
    } finally {
      setDeletingId(null);
    }
  }

  return (
    <section className="rounded-xl border border-slate-800/90 bg-[#0b1220] p-4 shadow-xl">
      {/* Toolbar */}
      <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <Users className="h-4 w-4 text-sky-400" />
          <h2 className="text-xs font-bold tracking-wider text-white uppercase">
            Uploaded Players ({filtered.length}
            {filtered.length !== players.length ? ` / ${players.length}` : ''})
          </h2>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="inline-flex rounded-lg border border-slate-700/80 bg-slate-950/80 p-0.5 text-[10px] font-semibold">
            <button
              type="button"
              onClick={() => setViewMode('cards')}
              className={`cursor-pointer rounded-md px-2 py-1 transition ${
                viewMode === 'cards'
                  ? 'bg-amber-500 text-slate-950'
                  : 'text-slate-400 hover:text-white'
              }`}
            >
              Cards
            </button>
            <button
              type="button"
              onClick={() => setViewMode('table')}
              className={`cursor-pointer rounded-md px-2 py-1 transition ${
                viewMode === 'table'
                  ? 'bg-amber-500 text-slate-950'
                  : 'text-slate-400 hover:text-white'
              }`}
            >
              Table
            </button>
          </div>

          <div className="relative">
            <Search className="pointer-events-none absolute top-1/2 left-2.5 h-3.5 w-3.5 -translate-y-1/2 text-slate-500" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search player..."
              className="w-40 rounded-lg border border-slate-700 bg-slate-950/80 py-1.5 pr-2.5 pl-8 text-xs text-white placeholder-slate-500 outline-none focus:border-amber-500"
            />
          </div>

          <select
            value={originFilter}
            onChange={(e) => setOriginFilter(e.target.value as 'all' | 'indian' | 'overseas')}
            className="rounded-lg border border-slate-700 bg-slate-950/80 px-2.5 py-1.5 text-xs text-white outline-none focus:border-amber-500"
          >
            <option value="all">All Countries</option>
            <option value="indian">Indian</option>
            <option value="overseas">Overseas</option>
          </select>

          <select
            value={setFilter}
            onChange={(e) => setSetFilter(e.target.value)}
            className="rounded-lg border border-slate-700 bg-slate-950/80 px-2.5 py-1.5 text-xs text-white outline-none focus:border-amber-500"
          >
            <option value="all">All Sets</option>
            <option value="none">Unassigned</option>
            {sets.map((s) => (
              <option key={s.id} value={s.id}>
                {formatSetDisplay(s)}
              </option>
            ))}
          </select>
        </div>
      </div>

      {/* Content */}
      {loading ? (
        <div className="py-10 text-center text-xs text-slate-500">
          Loading players...
        </div>
      ) : filtered.length === 0 ? (
        <div className="rounded-xl border border-dashed border-slate-800 py-10 text-center">
          <p className="text-xs font-medium text-slate-400">
            {players.length === 0
              ? 'No players uploaded yet. Add your first player above!'
              : 'No players match this filter.'}
          </p>
        </div>
      ) : viewMode === 'cards' ? (
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
          {filtered.map((p) => {
            const playerSet = p.set_id ? setMap.get(p.set_id) : undefined;
            const countryBadge = getCountryBadgeText(p.country);
            const isEditing = editingId === p.id;
            return (
              <article
                key={p.id}
                className={`flex flex-col overflow-hidden rounded-xl border bg-slate-950/70 transition hover:border-amber-500/40 ${
                  isEditing ? 'border-amber-400 ring-1 ring-amber-400/40' : 'border-slate-800'
                }`}
              >
                <div className="flex items-start gap-2.5 p-3 pb-2">
                  <div className="flex h-12 w-12 shrink-0 items-end justify-center overflow-hidden rounded-lg border border-slate-700/80 bg-checkerboard">
                    {p.image_url ? (
                      <img
                        src={p.image_url}
                        alt={p.name}
                        className="h-full w-full object-contain"
                      />
                    ) : (
                      <UserRound className="h-7 w-7 text-slate-500" />
                    )}
                  </div>
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center gap-1.5">
                      <h3 className="truncate text-sm font-bold text-white">{p.name}</h3>
                      {p.stats_format && (
                        <span
                          className={`shrink-0 rounded px-1 py-0.5 text-[8px] font-extrabold tracking-wider uppercase ${
                            p.stats_format === 'T20'
                              ? 'bg-teal-400/20 text-teal-300 ring-1 ring-teal-400/35'
                              : 'bg-sky-500/20 text-sky-300 ring-1 ring-sky-400/35'
                          }`}
                        >
                          {p.stats_format}
                        </span>
                      )}
                    </div>
                    <div className="mt-1 flex flex-wrap items-center gap-1">
                      {countryBadge && (
                        <span
                          className={`rounded border px-1.5 py-0.5 text-[9px] font-bold uppercase ${
                            countryBadge.isOverseas
                              ? 'border-violet-500/40 bg-violet-500/15 text-violet-300'
                              : 'border-emerald-500/40 bg-emerald-500/15 text-emerald-300'
                          }`}
                        >
                          {countryBadge.label}
                        </span>
                      )}
                      {playerSet && (
                        <span className="rounded border border-slate-700 bg-slate-900 px-1.5 py-0.5 text-[9px] font-semibold text-slate-200">
                          {formatSetDisplay(playerSet)}
                        </span>
                      )}
                      {p.base_price_lakhs && (
                        <span className="rounded bg-amber-500/15 px-1.5 py-0.5 font-mono text-[10px] font-bold text-amber-300">
                          {formatBasePriceShort(p.base_price_lakhs)}
                        </span>
                      )}
                    </div>
                  </div>
                  <div className="flex flex-col gap-1">
                    <button
                      type="button"
                      onClick={() => onEdit(p)}
                      className="cursor-pointer rounded border border-slate-700 bg-slate-900 p-1 text-slate-300 transition hover:border-amber-500/60 hover:text-amber-300"
                      title="Edit player"
                    >
                      <Pencil className="h-3 w-3" />
                    </button>
                    <button
                      type="button"
                      disabled={deletingId === p.id}
                      onClick={() => handleDelete(p)}
                      className="cursor-pointer rounded border border-slate-700 bg-slate-900 p-1 text-slate-400 transition hover:border-rose-500/60 hover:text-rose-400 disabled:opacity-40"
                      title="Delete player"
                    >
                      <Trash2 className="h-3 w-3" />
                    </button>
                  </div>
                </div>

                {/* Batting: Matches, Runs, Strike Rate, Average */}
                <div className="grid grid-cols-4 gap-1 px-3 pb-2">
                  {[
                    { label: 'Matches', value: p.matches ?? '—' },
                    { label: 'Runs', value: p.runs ?? '—' },
                    { label: 'Strike Rate', value: p.strike_rate ?? '—' },
                    { label: 'Average', value: p.average ?? '—' },
                  ].map((item) => (
                    <div
                      key={item.label}
                      className="rounded-md border border-slate-800/80 bg-slate-900/70 px-1 py-1 text-center"
                    >
                      <div className="font-mono text-xs font-bold text-white">
                        {item.value}
                      </div>
                      <div className="truncate text-[8px] font-semibold tracking-wider text-amber-300/80 uppercase">
                        {item.label}
                      </div>
                    </div>
                  ))}
                </div>

                {/* Bowling: Wickets, Economy, Best */}
                <div className="mt-auto border-t border-slate-800/80 bg-rose-950/15 px-3 py-2">
                  <div className="mb-1 text-[9px] font-bold tracking-widest text-rose-300/85 uppercase">
                    Bowling
                  </div>
                  <div className="grid grid-cols-3 gap-1">
                    {[
                      { label: 'Wickets', value: p.wickets ?? '—' },
                      { label: 'Economy', value: p.economy ?? '—' },
                      { label: 'Best', value: p.best_bowling ?? '—' },
                    ].map((item) => (
                      <div
                        key={item.label}
                        className="rounded-md border border-rose-900/35 bg-slate-950/60 px-1 py-1 text-center"
                      >
                        <div className="font-mono text-xs font-bold text-rose-100">
                          {item.value}
                        </div>
                        <div className="truncate text-[8px] font-semibold tracking-wider text-rose-300/75 uppercase">
                          {item.label}
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      ) : (
        <div className="overflow-x-auto">
          <table className="w-full min-w-[940px] border-collapse text-left text-xs">
            <thead>
              <tr className="border-b border-slate-800 text-[10px] font-bold tracking-wider text-slate-400 uppercase">
                <th className="py-2 pr-3 pl-1">Player</th>
                <th className="px-2 py-2">Country</th>
                <th className="px-2 py-2">Set</th>
                <th className="px-2 py-2">Format</th>
                <th className="px-2 py-2">Base</th>
                <th className="px-2 py-2 text-right">Matches</th>
                <th className="px-2 py-2 text-right">Runs</th>
                <th className="px-2 py-2 text-right">Strike Rate</th>
                <th className="px-2 py-2 text-right">Average</th>
                <th className="border-l border-slate-800 px-2 py-2 text-right text-rose-300">Wickets</th>
                <th className="px-2 py-2 text-right text-rose-300">Economy</th>
                <th className="px-2 py-2 text-right text-rose-300">Best</th>
                <th className="py-2 pr-1 pl-2 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-800/70">
              {filtered.map((p) => {
                const playerSet = p.set_id ? setMap.get(p.set_id) : undefined;
                const countryBadge = getCountryBadgeText(p.country);
                const isEditing = editingId === p.id;
                return (
                  <tr
                    key={p.id}
                    className={`transition hover:bg-slate-900/70 ${
                      isEditing ? 'bg-amber-500/10' : ''
                    }`}
                  >
                    <td className="py-2 pr-3 pl-1">
                      <div className="flex items-center gap-2.5">
                        <div className="flex h-10 w-10 shrink-0 items-end justify-center overflow-hidden rounded-lg border border-slate-700/80 bg-checkerboard">
                          {p.image_url ? (
                            <img
                              src={p.image_url}
                              alt={p.name}
                              className="h-full w-full object-contain"
                            />
                          ) : (
                            <UserRound className="h-6 w-6 text-slate-500" />
                          )}
                        </div>
                        <div className="min-w-0">
                          <div className="truncate font-semibold text-white">
                            {p.name}
                          </div>
                          {p.role && (
                            <div className="text-[10px] text-sky-400">{p.role}</div>
                          )}
                        </div>
                      </div>
                    </td>
                    <td className="px-2 py-2">
                      {countryBadge ? (
                        <span
                          className={`inline-flex whitespace-nowrap rounded border px-1.5 py-0.5 text-[10px] font-bold uppercase ${
                            countryBadge.isOverseas
                              ? 'border-violet-500/40 bg-violet-500/15 text-violet-300'
                              : 'border-emerald-500/40 bg-emerald-500/15 text-emerald-300'
                          }`}
                        >
                          {countryBadge.label}
                        </span>
                      ) : (
                        <span className="text-slate-600">—</span>
                      )}
                    </td>
                    <td className="px-2 py-2">
                      {playerSet ? (
                        <span className="inline-flex whitespace-nowrap rounded-md border border-slate-700 bg-slate-900 px-2 py-0.5 text-[10px] font-semibold text-slate-200">
                          {formatSetDisplay(playerSet)}
                        </span>
                      ) : (
                        <span className="text-slate-600">—</span>
                      )}
                    </td>
                    <td className="px-2 py-2">
                      {p.stats_format ? (
                        <span
                          className={`inline-flex rounded px-1.5 py-0.5 text-[10px] font-bold uppercase ${
                            p.stats_format === 'T20'
                              ? 'bg-teal-400/20 text-teal-300'
                              : 'bg-sky-500/20 text-sky-300'
                          }`}
                        >
                          {p.stats_format}
                        </span>
                      ) : (
                        <span className="text-slate-600">—</span>
                      )}
                    </td>
                    <td className="px-2 py-2">
                      {p.base_price_lakhs ? (
                        <span className="inline-flex whitespace-nowrap rounded-md bg-amber-500/15 px-1.5 py-0.5 font-mono text-[11px] font-bold text-amber-300">
                          {formatBasePriceShort(p.base_price_lakhs)}
                        </span>
                      ) : (
                        <span className="text-slate-600">—</span>
                      )}
                    </td>
                    <td className="px-2 py-2 text-right font-mono text-slate-300">
                      {p.matches ?? '—'}
                    </td>
                    <td className="px-2 py-2 text-right font-mono font-semibold text-white">
                      {p.runs ?? '—'}
                    </td>
                    <td className="px-2 py-2 text-right font-mono text-emerald-300">
                      {p.strike_rate ?? '—'}
                    </td>
                    <td className="px-2 py-2 text-right font-mono text-slate-300">
                      {p.average ?? '—'}
                    </td>
                    <td className="border-l border-slate-800 px-2 py-2 text-right font-mono font-semibold text-rose-200">
                      {p.wickets ?? '—'}
                    </td>
                    <td className="px-2 py-2 text-right font-mono text-rose-200/90">
                      {p.economy ?? '—'}
                    </td>
                    <td className="px-2 py-2 text-right font-mono text-rose-200/90">
                      {p.best_bowling ?? '—'}
                    </td>
                    <td className="py-2 pr-1 pl-2 text-right">
                      <div className="inline-flex items-center gap-1">
                        <button
                          type="button"
                          onClick={() => onEdit(p)}
                          className="cursor-pointer rounded-md border border-slate-700 bg-slate-900 p-1.5 text-slate-300 transition hover:border-amber-500/60 hover:text-amber-300"
                          title="Edit player"
                        >
                          <Pencil className="h-3 w-3" />
                        </button>
                        <button
                          type="button"
                          disabled={deletingId === p.id}
                          onClick={() => handleDelete(p)}
                          className="cursor-pointer rounded-md border border-slate-700 bg-slate-900 p-1.5 text-slate-400 transition hover:border-rose-500/60 hover:text-rose-400 disabled:opacity-40"
                          title="Delete player"
                        >
                          <Trash2 className="h-3 w-3" />
                        </button>
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
    </section>
  );
}
