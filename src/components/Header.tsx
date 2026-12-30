import { Database, Download, Gavel, Layers, Sparkles } from 'lucide-react';

interface HeaderProps {
  playerCount: number;
  setCount: number;
  mode: 'supabase' | 'local';
  onOpenSupabase: () => void;
  onOpenSets: () => void;
  onExportJson: () => void;
}

export function Header({
  playerCount,
  setCount,
  mode,
  onOpenSupabase,
  onOpenSets,
  onExportJson,
}: HeaderProps) {
  return (
    <header className="sticky top-0 z-30 border-b border-slate-800/80 bg-[#070b14]/90 backdrop-blur-md">
      <div className="mx-auto flex max-w-[1440px] flex-wrap items-center justify-between gap-2 px-4 py-2.5">
        {/* Brand */}
        <div className="flex items-center gap-2.5">
          <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-gradient-to-br from-amber-400 to-amber-600 text-slate-950 shadow-lg shadow-amber-500/20">
            <Gavel className="h-4 w-4 stroke-[2.4]" />
          </div>
          <div className="leading-tight">
            <h1 className="font-display text-xl font-extrabold tracking-wide text-white uppercase">
              Auction Desk
            </h1>
            <p className="flex items-center gap-1 text-[10px] font-medium tracking-wider text-slate-400 uppercase">
              <Sparkles className="h-2.5 w-2.5 text-amber-400" />
              Player Uploader &amp; Auto BG Remover
            </p>
          </div>
        </div>

        {/* Right Controls */}
        <div className="flex flex-wrap items-center gap-2">
          <div className="hidden items-center gap-3 rounded-lg border border-slate-800 bg-slate-900/70 px-3 py-1.5 text-xs sm:flex">
            <span className="text-slate-400">
              Sets{' '}
              <strong className="ml-1 font-mono text-white">{setCount}</strong>
            </span>
            <span className="h-3 w-px bg-slate-700" />
            <span className="text-slate-400">
              Players{' '}
              <strong className="ml-1 font-mono text-amber-400">{playerCount}</strong>
            </span>
          </div>

          <button
            type="button"
            onClick={onOpenSets}
            className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg border border-slate-700/80 bg-slate-900 px-2.5 py-1.5 text-xs font-medium text-slate-200 transition hover:border-amber-500/50 hover:text-white"
          >
            <Layers className="h-3.5 w-3.5 text-amber-400" />
            Manage Sets
          </button>

          <button
            type="button"
            onClick={onExportJson}
            disabled={playerCount === 0}
            className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg border border-slate-700/80 bg-slate-900 px-2.5 py-1.5 text-xs font-medium text-slate-200 transition hover:border-slate-500 hover:text-white disabled:cursor-not-allowed disabled:opacity-40"
            title="Export all players & sets as JSON for your auction game"
          >
            <Download className="h-3.5 w-3.5 text-sky-400" />
            Export JSON
          </button>

          <button
            type="button"
            onClick={onOpenSupabase}
            className={`inline-flex cursor-pointer items-center gap-1.5 rounded-lg border px-2.5 py-1.5 text-xs font-semibold transition ${
              mode === 'supabase'
                ? 'border-emerald-500/40 bg-emerald-500/10 text-emerald-300 hover:bg-emerald-500/20'
                : 'border-amber-500/40 bg-amber-500/10 text-amber-300 hover:bg-amber-500/20'
            }`}
          >
            <span
              className={`h-2 w-2 rounded-full ${
                mode === 'supabase'
                  ? 'bg-emerald-400 shadow-[0_0_8px_rgba(52,211,153,0.8)]'
                  : 'bg-amber-400 animate-pulse'
              }`}
            />
            <Database className="h-3.5 w-3.5" />
            {mode === 'supabase' ? 'Supabase Connected' : 'Connect Supabase'}
          </button>
        </div>
      </div>
    </header>
  );
}
