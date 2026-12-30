import { useState, type FormEvent } from 'react';
import { Layers, Plus, Trash2, X } from 'lucide-react';
import { SET_CATEGORIES, type AuctionSet } from '../types/auction';

interface SetModalProps {
  open: boolean;
  sets: AuctionSet[];
  onClose: () => void;
  onCreateSet: (name: string, category: string) => Promise<AuctionSet>;
  onDeleteSet: (setId: string) => Promise<void>;
}

export function SetModal({
  open,
  sets,
  onClose,
  onCreateSet,
  onDeleteSet,
}: SetModalProps) {
  const nextSetNumber = sets.length + 1;
  const [name, setName] = useState(`Set ${nextSetNumber}`);
  const [category, setCategory] = useState<string>('Batter');
  const [customCategory, setCustomCategory] = useState('');
  const [useCustom, setUseCustom] = useState(false);
  const [saving, setSaving] = useState(false);
  const [deletingId, setDeletingId] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  if (!open) return null;

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setError(null);
    const finalName = name.trim();
    const finalCategory = (useCustom ? customCategory : category).trim() || 'General';
    if (!finalName) {
      setError('Please enter a set name (e.g. Set 1, Set 2).');
      return;
    }

    setSaving(true);
    try {
      await onCreateSet(finalName, finalCategory);
      setName(`Set ${sets.length + 2}`);
      setCustomCategory('');
      setUseCustom(false);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to create set.');
    } finally {
      setSaving(false);
    }
  }

  async function handleDelete(id: string) {
    setError(null);
    setDeletingId(id);
    try {
      await onDeleteSet(id);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to delete set.');
    } finally {
      setDeletingId(null);
    }
  }

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4 backdrop-blur-xs"
      onClick={onClose}
    >
      <div
        className="w-full max-w-lg rounded-2xl border border-slate-700/80 bg-[#0d1424] shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between border-b border-slate-800 px-5 py-3.5">
          <div className="flex items-center gap-2">
            <Layers className="h-4 w-4 text-amber-400" />
            <h2 className="text-sm font-bold tracking-wide text-white uppercase">
              Create &amp; Manage Sets
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="cursor-pointer rounded-lg p-1 text-slate-400 transition hover:bg-slate-800 hover:text-white"
            aria-label="Close modal"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4 p-5">
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div>
              <label className="mb-1 block text-[11px] font-semibold tracking-wider text-slate-400 uppercase">
                Set Name *
              </label>
              <input
                type="text"
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="Set 1, Set 2, Marquee..."
                className="w-full rounded-lg border border-slate-700 bg-slate-900 px-3 py-2 text-sm text-white placeholder-slate-500 outline-none focus:border-amber-500"
                autoFocus
              />
            </div>

            <div>
              <label className="mb-1 block text-[11px] font-semibold tracking-wider text-slate-400 uppercase">
                Set Type / Category
              </label>
              {useCustom ? (
                <div className="flex gap-1.5">
                  <input
                    type="text"
                    value={customCategory}
                    onChange={(e) => setCustomCategory(e.target.value)}
                    placeholder="e.g. Fast Bowler"
                    className="w-full rounded-lg border border-slate-700 bg-slate-900 px-3 py-2 text-sm text-white placeholder-slate-500 outline-none focus:border-amber-500"
                  />
                  <button
                    type="button"
                    onClick={() => setUseCustom(false)}
                    className="cursor-pointer rounded-lg border border-slate-700 px-2 text-xs text-slate-400 hover:text-white"
                    title="Use presets"
                  >
                    Back
                  </button>
                </div>
              ) : (
                <select
                  value={category}
                  onChange={(e) => {
                    if (e.target.value === '__custom__') {
                      setUseCustom(true);
                    } else {
                      setCategory(e.target.value);
                    }
                  }}
                  className="w-full rounded-lg border border-slate-700 bg-slate-900 px-3 py-2 text-sm text-white outline-none focus:border-amber-500"
                >
                  {SET_CATEGORIES.map((c) => (
                    <option key={c} value={c}>
                      {c}
                    </option>
                  ))}
                  <option value="__custom__">+ Custom category...</option>
                </select>
              )}
            </div>
          </div>

          {/* Quick Category Chips */}
          <div className="flex flex-wrap items-center gap-1.5">
            <span className="mr-1 text-[10px] font-semibold tracking-wider text-slate-500 uppercase">
              Quick pick:
            </span>
            {SET_CATEGORIES.map((c) => (
              <button
                key={c}
                type="button"
                onClick={() => {
                  setUseCustom(false);
                  setCategory(c);
                }}
                className={`cursor-pointer rounded-full border px-2.5 py-0.5 text-[11px] font-medium transition ${
                  !useCustom && category === c
                    ? 'border-amber-400 bg-amber-500/20 text-amber-300'
                    : 'border-slate-700 bg-slate-900 text-slate-400 hover:border-slate-500 hover:text-slate-200'
                }`}
              >
                {c}
              </button>
            ))}
          </div>

          {error && (
            <p className="rounded-lg border border-rose-500/40 bg-rose-500/10 px-3 py-2 text-xs text-rose-300">
              {error}
            </p>
          )}

          <button
            type="submit"
            disabled={saving}
            className="inline-flex w-full cursor-pointer items-center justify-center gap-1.5 rounded-lg bg-amber-500 px-4 py-2 text-sm font-bold text-slate-950 transition hover:bg-amber-400 disabled:cursor-not-allowed disabled:opacity-60"
          >
            <Plus className="h-4 w-4 stroke-[2.5]" />
            {saving ? 'Creating Set...' : 'Create Set'}
          </button>
        </form>

        {/* Existing Sets */}
        <div className="border-t border-slate-800 px-5 py-3.5">
          <p className="mb-2 text-[11px] font-semibold tracking-wider text-slate-400 uppercase">
            Existing Sets ({sets.length})
          </p>
          {sets.length === 0 ? (
            <p className="py-3 text-center text-xs text-slate-500">
              No sets yet. Create your first set above.
            </p>
          ) : (
            <ul className="max-h-52 space-y-1.5 overflow-y-auto pr-1">
              {sets.map((s) => (
                <li
                  key={s.id}
                  className="flex items-center justify-between rounded-lg border border-slate-800 bg-slate-900/70 px-3 py-2"
                >
                  <div className="flex items-center gap-2">
                    <span className="font-semibold text-sm text-white">{s.name}</span>
                    <span className="rounded-md border border-slate-700 bg-slate-800 px-2 py-0.5 text-[10px] font-semibold tracking-wide text-amber-300 uppercase">
                      {s.category}
                    </span>
                  </div>
                  <button
                    type="button"
                    disabled={deletingId === s.id}
                    onClick={() => handleDelete(s.id)}
                    className="cursor-pointer rounded p-1 text-slate-500 transition hover:bg-rose-500/15 hover:text-rose-400 disabled:opacity-50"
                    title="Delete set (players stay unassigned)"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </li>
              ))}
            </ul>
          )}
        </div>
      </div>
    </div>
  );
}
