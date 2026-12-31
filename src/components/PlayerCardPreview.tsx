import { UserRound } from 'lucide-react';
import {
  formatBasePriceShort,
  formatSetDisplay,
  getCountryBadgeText,
  type AuctionSet,
  type PlayerFormState,
} from '../types/auction';

interface PlayerCardPreviewProps {
  form: PlayerFormState;
  imageUrl: string | null;
  selectedSet: AuctionSet | undefined;
}

export function PlayerCardPreview({
  form,
  imageUrl,
  selectedSet,
}: PlayerCardPreviewProps) {
  const displayName = form.name.trim() || 'Player Name';
  const roleLabel = form.role || selectedSet?.category || 'Auction Player';
  const countryBadge = getCountryBadgeText(form.country);

  const battingStats = [
    { label: 'Matches', value: form.matches || '—' },
    { label: 'Runs', value: form.runs || '—' },
    { label: 'Strike Rate', value: form.strike_rate || '—' },
    { label: 'Average', value: form.average || '—' },
  ];

  const bowlingStats = [
    { label: 'Wickets', value: form.wickets || '—' },
    { label: 'Economy', value: form.economy || '—' },
    { label: 'Best', value: form.best_bowling || '—' },
  ];

  return (
    <div className="rounded-xl border border-slate-800/90 bg-[#0b1220] p-3">
      <div className="mb-2 flex items-center justify-between">
        <span className="text-[10px] font-bold tracking-widest text-slate-400 uppercase">
          Live Auction Card Preview
        </span>
        {selectedSet && (
          <span className="rounded bg-slate-800 px-1.5 py-0.5 text-[10px] font-semibold text-amber-300">
            {formatSetDisplay(selectedSet)}
          </span>
        )}
      </div>

      <div className="auction-card-glow relative overflow-hidden rounded-xl border border-amber-500/25 p-3">
        {/* Top badges */}
        <div className="relative z-10 flex items-start justify-between gap-2">
          <div className="flex flex-col items-start gap-1">
            <span className="rounded-md border border-slate-600/60 bg-slate-900/75 px-2 py-0.5 text-[10px] font-bold tracking-wider text-sky-300 uppercase backdrop-blur-xs">
              {roleLabel}
            </span>
            {countryBadge && (
              <span
                className={`rounded-md border px-2 py-0.5 text-[9px] font-bold tracking-wider uppercase backdrop-blur-xs ${
                  countryBadge.isOverseas
                    ? 'border-violet-400/50 bg-violet-500/20 text-violet-200'
                    : 'border-emerald-400/50 bg-emerald-500/20 text-emerald-200'
                }`}
              >
                {countryBadge.label}
              </span>
            )}
          </div>
          <span className="shrink-0 rounded-md bg-gradient-to-r from-amber-500 to-amber-400 px-2 py-0.5 font-mono text-[11px] font-bold text-slate-950 shadow">
            {form.base_price_lakhs ? `BASE ${formatBasePriceShort(form.base_price_lakhs)}` : 'BASE —'}
          </span>
        </div>

        {/* Player Cutout */}
        <div className="relative mt-2 flex h-40 items-end justify-center overflow-hidden">
          <div className="pointer-events-none absolute inset-x-8 bottom-0 h-16 rounded-full bg-amber-400/15 blur-2xl" />
          {imageUrl ? (
            <img
              src={imageUrl}
              alt={displayName}
              className="relative z-10 max-h-40 w-auto object-contain drop-shadow-[0_12px_20px_rgba(0,0,0,0.65)]"
            />
          ) : (
            <div className="flex flex-col items-center justify-center pb-5 text-slate-600">
              <UserRound className="h-16 w-16 stroke-[1.2]" />
              <span className="text-[10px] font-medium tracking-wider uppercase">
                No cutout yet
              </span>
            </div>
          )}
        </div>

        {/* Name & Stats */}
        <div className="relative z-10 -mx-3 -mb-3 border-t border-slate-700/70 bg-slate-950/85 px-3 py-2.5 backdrop-blur-xs">
          <div className="flex items-center justify-between gap-2">
            <h3 className="truncate font-display text-xl leading-none font-extrabold tracking-wide text-white uppercase">
              {displayName}
            </h3>
            <span
              className={`shrink-0 rounded px-1.5 py-0.5 text-[9px] font-extrabold tracking-wider uppercase ${
                form.stats_format === 'T20'
                  ? 'bg-teal-400/20 text-teal-300 ring-1 ring-teal-400/40'
                  : 'bg-sky-500/20 text-sky-300 ring-1 ring-sky-400/40'
              }`}
            >
              {form.stats_format}
            </span>
          </div>

          {/* Batting: Matches, Runs, Strike Rate, Average */}
          <div className="mt-2 grid grid-cols-4 gap-1">
            {battingStats.map((stat) => (
              <div
                key={stat.label}
                className="rounded border border-slate-800/80 bg-slate-900/75 px-1 py-1 text-center"
              >
                <div className="font-mono text-xs leading-tight font-bold text-slate-100">
                  {stat.value}
                </div>
                <div className="mt-0.5 truncate text-[8px] font-semibold tracking-wider text-amber-300/80 uppercase">
                  {stat.label}
                </div>
              </div>
            ))}
          </div>

          {/* Bowling: Wickets, Economy, Best */}
          <div className="mt-1.5">
            <div className="mb-1 text-[8px] font-bold tracking-widest text-rose-300/85 uppercase">
              {form.stats_format} Bowling
            </div>
            <div className="grid grid-cols-3 gap-1">
              {bowlingStats.map((stat) => (
                <div
                  key={stat.label}
                  className="rounded border border-rose-900/40 bg-rose-950/25 px-1 py-1 text-center"
                >
                  <div className="font-mono text-xs leading-tight font-bold text-rose-100">
                    {stat.value}
                  </div>
                  <div className="mt-0.5 truncate text-[8px] font-semibold tracking-wider text-rose-300/75 uppercase">
                    {stat.label}
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
