import { useState, type FormEvent } from 'react';
import {
  CheckCircle2,
  Globe,
  Loader2,
  Plus,
  RotateCcw,
  Save,
  UserPlus,
} from 'lucide-react';
import {
  BASE_PRICE_OPTIONS,
  BATTING_STAT_FIELDS,
  BOWLING_STAT_FIELDS,
  CRICKET_COUNTRIES,
  PLAYER_ROLES,
  STATS_FORMAT_OPTIONS,
  formatSetDisplay,
  getCountryBadgeText,
  mapCategoryToRole,
  type AuctionSet,
  type Player,
  type PlayerFormState,
} from '../types/auction';
import { ImageUploader } from './ImageUploader';
import type { BgRemovalProgress } from '../lib/bgRemoval';

interface PlayerFormProps {
  form: PlayerFormState;
  onChangeForm: (patch: Partial<PlayerFormState>) => void;
  sets: AuctionSet[];
  editingPlayer: Player | null;
  duplicatePlayerName: string | null;
  onCancelEdit: () => void;
  onResetForm: () => void;
  onOpenCreateSet: () => void;
  onSubmit: (e: FormEvent) => void;
  saving: boolean;
  saveError: string | null;
  saveSuccess: string | null;
  // Image props
  autoRemoveBg: boolean;
  onToggleAutoRemoveBg: (enabled: boolean) => void;
  previewUrl: string | null;
  hasCutout: boolean;
  hasOriginal: boolean;
  viewingMode: 'cutout' | 'original';
  onChangeViewingMode: (mode: 'cutout' | 'original') => void;
  bgProcessing: boolean;
  bgProgress: BgRemovalProgress | null;
  bgError: string | null;
  onSelectFile: (file: File) => void;
  onRetryBgRemoval: () => void;
  onCancelBgRemoval: () => void;
  onClearImage: () => void;
}

export function PlayerForm({
  form,
  onChangeForm,
  sets,
  editingPlayer,
  duplicatePlayerName,
  onCancelEdit,
  onResetForm,
  onOpenCreateSet,
  onSubmit,
  saving,
  saveError,
  saveSuccess,
  autoRemoveBg,
  onToggleAutoRemoveBg,
  previewUrl,
  hasCutout,
  hasOriginal,
  viewingMode,
  onChangeViewingMode,
  bgProcessing,
  bgProgress,
  bgError,
  onSelectFile,
  onRetryBgRemoval,
  onCancelBgRemoval,
  onClearImage,
}: PlayerFormProps) {
  const [customCountryMode, setCustomCountryMode] = useState(false);
  const countryBadge = getCountryBadgeText(form.country);
  const isKnownCountry = (CRICKET_COUNTRIES as readonly string[]).includes(form.country);
  const showCustomCountryInput = customCountryMode || (Boolean(form.country) && !isKnownCountry);

  function handleSetChange(setId: string) {
    const selected = sets.find((s) => s.id === setId);
    const inferredRole = selected ? mapCategoryToRole(selected.category) : '';
    onChangeForm({
      set_id: setId,
      // Auto-hint role only if user hasn't picked one yet
      ...(inferredRole && !form.role ? { role: inferredRole } : {}),
    });
  }

  return (
    <form
      onSubmit={onSubmit}
      className="rounded-xl border border-slate-800/90 bg-[#0b1220] p-4 shadow-xl"
    >
      {/* Form Header */}
      <div className="mb-3 flex flex-wrap items-center justify-between gap-2 border-b border-slate-800/80 pb-2.5">
        <div className="flex items-center gap-2">
          <UserPlus className="h-4 w-4 text-amber-400" />
          <h2 className="text-xs font-bold tracking-wider text-white uppercase">
            {editingPlayer ? `Edit Player · ${editingPlayer.name}` : 'Add Auction Player'}
          </h2>
          <span className="rounded border border-slate-700 bg-slate-900 px-1.5 py-0.5 text-[10px] font-medium text-slate-400">
            Only <strong className="text-amber-300">Name</strong> is required
          </span>
        </div>

        <div className="flex items-center gap-1.5">
          {editingPlayer ? (
            <button
              type="button"
              onClick={onCancelEdit}
              className="cursor-pointer rounded-md border border-slate-700 bg-slate-900 px-2 py-1 text-[11px] font-medium text-slate-300 hover:border-slate-500 hover:text-white"
            >
              Cancel Edit
            </button>
          ) : (
            <button
              type="button"
              onClick={onResetForm}
              className="inline-flex cursor-pointer items-center gap-1 rounded-md border border-slate-700/80 bg-slate-900 px-2 py-1 text-[11px] font-medium text-slate-400 hover:text-white"
              title="Clear form fields"
            >
              <RotateCcw className="h-3 w-3" />
              Clear
            </button>
          )}
        </div>
      </div>

      {/* Main Compact 2-Column Top Grid */}
      <div className="grid grid-cols-1 gap-4 md:grid-cols-[220px_1fr]">
        {/* Left: Image Upload with Auto BG Removal */}
        <ImageUploader
          autoRemoveBg={autoRemoveBg}
          onToggleAutoRemoveBg={onToggleAutoRemoveBg}
          previewUrl={previewUrl}
          hasCutout={hasCutout}
          hasOriginal={hasOriginal}
          viewingMode={viewingMode}
          onChangeViewingMode={onChangeViewingMode}
          processing={bgProcessing}
          progress={bgProgress}
          error={bgError}
          onSelectFile={onSelectFile}
          onRetryBgRemoval={onRetryBgRemoval}
          onCancelBgRemoval={onCancelBgRemoval}
          onClearImage={onClearImage}
        />

        {/* Right: Name, Set, Role, Base Price */}
        <div className="flex flex-col gap-3">
          {/* Player Name (ONLY required field) + Country Dropdown */}
          <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-[1fr_210px]">
            <div>
              <label
                htmlFor="player-name"
                className="mb-1 flex items-center justify-between text-[11px] font-semibold tracking-wider text-slate-300 uppercase"
              >
                <span>
                  Player Name <span className="text-amber-400">*</span>
                </span>
                <span className="text-[10px] font-normal tracking-normal text-amber-400/90 normal-case">
                  Required
                </span>
              </label>
              <input
                id="player-name"
                type="text"
                required
                value={form.name}
                onChange={(e) => onChangeForm({ name: e.target.value })}
                placeholder="e.g. Virat Kohli"
                className={`w-full rounded-lg border bg-slate-950/80 px-3 py-2 text-sm font-semibold text-white placeholder-slate-600 outline-none transition focus:ring-1 ${
                  duplicatePlayerName
                    ? 'border-rose-500 focus:border-rose-400 focus:ring-rose-500/40'
                    : 'border-slate-700 focus:border-amber-500 focus:ring-amber-500/40'
                }`}
              />
              {duplicatePlayerName && (
                <p className="mt-1 text-[11px] font-medium text-rose-400">
                  Player &ldquo;{duplicatePlayerName}&rdquo; already exists in the auction. Duplicate names are not allowed.
                </p>
              )}
            </div>

            <div>
              <label
                htmlFor="player-country"
                className="mb-1 flex items-center justify-between gap-1 text-[11px] font-semibold tracking-wider text-slate-400 uppercase"
              >
                <span className="inline-flex items-center gap-1">
                  <Globe className="h-3 w-3 text-slate-500" />
                  Country
                </span>
                {countryBadge && (
                  <span
                    className={`rounded px-1.5 py-0.5 text-[9px] font-bold tracking-wide uppercase ${
                      countryBadge.isOverseas
                        ? 'border border-violet-500/40 bg-violet-500/15 text-violet-300'
                        : 'border border-emerald-500/40 bg-emerald-500/15 text-emerald-300'
                    }`}
                  >
                    {countryBadge.isOverseas ? 'Overseas' : 'Indian'}
                  </span>
                )}
              </label>

              {showCustomCountryInput ? (
                <div className="flex gap-1">
                  <input
                    id="player-country"
                    type="text"
                    value={form.country}
                    onChange={(e) => onChangeForm({ country: e.target.value })}
                    placeholder="Enter country..."
                    className="w-full rounded-lg border border-slate-700 bg-slate-950/80 px-2.5 py-2 text-xs font-medium text-white placeholder-slate-600 outline-none focus:border-amber-500"
                  />
                  <button
                    type="button"
                    onClick={() => {
                      setCustomCountryMode(false);
                      onChangeForm({ country: '' });
                    }}
                    className="cursor-pointer rounded-lg border border-slate-700 px-2 text-[10px] text-slate-400 hover:text-white"
                    title="Back to list"
                  >
                    List
                  </button>
                </div>
              ) : (
                <select
                  id="player-country"
                  value={form.country}
                  onChange={(e) => {
                    if (e.target.value === '__custom__') {
                      setCustomCountryMode(true);
                      onChangeForm({ country: '' });
                    } else {
                      onChangeForm({ country: e.target.value });
                    }
                  }}
                  className="w-full rounded-lg border border-slate-700 bg-slate-950/80 px-2.5 py-2 text-xs font-medium text-white outline-none focus:border-amber-500"
                >
                  <option value="">— Select Country —</option>
                  {CRICKET_COUNTRIES.map((c) => (
                    <option key={c} value={c}>
                      {c === 'India' ? 'India (Indian)' : `${c} (Overseas)`}
                    </option>
                  ))}
                  <option value="__custom__">+ Other country...</option>
                </select>
              )}
            </div>
          </div>

          {/* Set Selection + Create Set Button + Role */}
          <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-[1fr_auto_170px]">
            <div>
              <label
                htmlFor="player-set"
                className="mb-1 block text-[11px] font-semibold tracking-wider text-slate-400 uppercase"
              >
                Auction Set
              </label>
              <select
                id="player-set"
                value={form.set_id}
                onChange={(e) => handleSetChange(e.target.value)}
                className="w-full rounded-lg border border-slate-700 bg-slate-950/80 px-2.5 py-2 text-xs font-medium text-white outline-none focus:border-amber-500"
              >
                <option value="">— No Set Selected —</option>
                {sets.map((s) => (
                  <option key={s.id} value={s.id}>
                    {formatSetDisplay(s)}
                  </option>
                ))}
              </select>
            </div>

            <div className="flex items-end">
              <button
                type="button"
                onClick={onOpenCreateSet}
                className="inline-flex h-[34px] w-full cursor-pointer items-center justify-center gap-1 rounded-lg border border-amber-500/50 bg-amber-500/15 px-3 text-xs font-bold text-amber-300 transition hover:bg-amber-500/25 sm:w-auto"
              >
                <Plus className="h-3.5 w-3.5 stroke-[2.5]" />
                Create Set
              </button>
            </div>

            <div>
              <label
                htmlFor="player-role"
                className="mb-1 block text-[11px] font-semibold tracking-wider text-slate-400 uppercase"
              >
                Role
              </label>
              <select
                id="player-role"
                value={form.role}
                onChange={(e) => onChangeForm({ role: e.target.value })}
                className="w-full rounded-lg border border-slate-700 bg-slate-950/80 px-2.5 py-2 text-xs font-medium text-white outline-none focus:border-amber-500"
              >
                <option value="">— Optional —</option>
                {PLAYER_ROLES.map((r) => (
                  <option key={r.value} value={r.value}>
                    {r.value} ({r.short})
                  </option>
                ))}
              </select>
            </div>
          </div>

          {/* Base Price Selector (₹30L – ₹2 Cr) */}
          <div>
            <div className="mb-1.5 flex items-center justify-between gap-2">
              <span className="text-[11px] font-semibold tracking-wider text-slate-400 uppercase">
                Base Price (₹30L – ₹2 Cr)
              </span>
              {form.base_price_lakhs !== null && (
                <button
                  type="button"
                  onClick={() => onChangeForm({ base_price_lakhs: null })}
                  className="cursor-pointer text-[10px] font-medium text-slate-500 hover:text-slate-300"
                >
                  Clear price
                </button>
              )}
            </div>
            <div className="grid grid-cols-4 gap-1.5 sm:grid-cols-8">
              {BASE_PRICE_OPTIONS.map((opt) => {
                const selected = form.base_price_lakhs === opt.lakhs;
                return (
                  <button
                    key={opt.lakhs}
                    type="button"
                    onClick={() =>
                      onChangeForm({
                        base_price_lakhs: selected ? null : opt.lakhs,
                      })
                    }
                    title={opt.label}
                    className={`cursor-pointer rounded-lg border py-1.5 font-mono text-[11px] font-semibold transition ${
                      selected
                        ? 'border-amber-400 bg-amber-500 text-slate-950 shadow-sm shadow-amber-500/30'
                        : 'border-slate-700/80 bg-slate-950/70 text-slate-300 hover:border-amber-500/50 hover:text-white'
                    }`}
                  >
                    {opt.shortLabel}
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      </div>

      {/* Stats Format Selector (IPL / T20) + Compact Batting & Bowling Stats */}
      <div className="mt-4 border-t border-slate-800/80 pt-3">
        <div className="mb-2.5 flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <span className="text-[11px] font-semibold tracking-wider text-slate-300 uppercase">
              Stats Format
            </span>
            <div className="inline-flex rounded-lg border border-slate-700/80 bg-slate-950/80 p-0.5 text-[11px] font-bold">
              {STATS_FORMAT_OPTIONS.map((fmt) => {
                const active = form.stats_format === fmt;
                return (
                  <button
                    key={fmt}
                    type="button"
                    onClick={() => onChangeForm({ stats_format: fmt })}
                    className={`cursor-pointer rounded-md px-3 py-1 transition ${
                      active
                        ? fmt === 'IPL'
                          ? 'bg-sky-500 text-slate-950 shadow-sm'
                          : 'bg-teal-400 text-slate-950 shadow-sm'
                        : 'text-slate-400 hover:text-white'
                    }`}
                  >
                    {fmt}
                  </button>
                );
              })}
            </div>
          </div>
          <span className="text-[10px] text-slate-500">
            Select <strong className="text-teal-300">T20</strong> for players who haven&apos;t debuted in IPL
          </span>
        </div>

        <div className="grid grid-cols-1 gap-3 lg:grid-cols-[4fr_3fr]">
          <div>
            <div className="mb-1.5 flex items-center justify-between">
              <span className="text-[11px] font-semibold tracking-wider text-amber-300/90 uppercase">
                {form.stats_format} Batting{' '}
                <span className="font-normal text-slate-600">(Optional)</span>
              </span>
            </div>

            <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
              {BATTING_STAT_FIELDS.map((field) => (
                <label
                  key={field.key}
                  className="group flex flex-col rounded-lg border border-slate-800 bg-slate-950/70 px-2.5 py-1.5 transition focus-within:border-amber-500/70 focus-within:bg-slate-900"
                >
                  <span className="text-[10px] font-bold tracking-wide text-amber-300/90 uppercase">
                    {field.code}
                  </span>
                  <input
                    type={field.inputMode === 'text' ? 'text' : 'number'}
                    step={field.inputMode === 'decimal' ? '0.01' : '1'}
                    min={field.inputMode === 'text' ? undefined : '0'}
                    inputMode={field.inputMode}
                    value={form[field.key]}
                    onChange={(e) =>
                      onChangeForm({ [field.key]: e.target.value } as Partial<PlayerFormState>)
                    }
                    placeholder={field.placeholder}
                    className="mt-0.5 w-full bg-transparent font-mono text-sm font-semibold text-white placeholder-slate-700 outline-none"
                  />
                </label>
              ))}
            </div>
          </div>

          <div>
            <div className="mb-1.5 flex items-center justify-between">
              <span className="text-[11px] font-semibold tracking-wider text-rose-300/90 uppercase">
                {form.stats_format} Bowling{' '}
                <span className="font-normal text-slate-600">(Optional)</span>
              </span>
            </div>

            <div className="grid grid-cols-3 gap-2">
              {BOWLING_STAT_FIELDS.map((field) => (
                <label
                  key={field.key}
                  className="group flex flex-col rounded-lg border border-slate-800 bg-slate-950/70 px-2.5 py-1.5 transition focus-within:border-rose-500/70 focus-within:bg-slate-900"
                >
                  <span className="text-[10px] font-bold tracking-wide text-rose-300/90 uppercase">
                    {field.code}
                  </span>
                  <input
                    type={field.inputMode === 'text' ? 'text' : 'number'}
                    step={field.inputMode === 'decimal' ? '0.01' : '1'}
                    min={field.inputMode === 'text' ? undefined : '0'}
                    inputMode={field.inputMode}
                    value={form[field.key]}
                    onChange={(e) =>
                      onChangeForm({ [field.key]: e.target.value } as Partial<PlayerFormState>)
                    }
                    placeholder={field.placeholder}
                    className="mt-0.5 w-full bg-transparent font-mono text-sm font-semibold text-white placeholder-slate-700 outline-none"
                  />
                </label>
              ))}
            </div>
          </div>
        </div>
      </div>

      {/* Feedback Messages + Submit */}
      <div className="mt-4 flex flex-wrap items-center justify-between gap-3 border-t border-slate-800/80 pt-3">
        <div className="min-h-[20px] flex-1">
          {saveError && (
            <p className="text-xs font-medium text-rose-400">{saveError}</p>
          )}
          {saveSuccess && !saveError && (
            <p className="inline-flex items-center gap-1.5 text-xs font-medium text-emerald-400">
              <CheckCircle2 className="h-3.5 w-3.5" />
              {saveSuccess}
            </p>
          )}
        </div>

        <button
          type="submit"
          disabled={saving || bgProcessing}
          className="inline-flex cursor-pointer items-center justify-center gap-2 rounded-lg bg-gradient-to-r from-amber-500 to-amber-400 px-5 py-2 text-xs font-extrabold tracking-wider text-slate-950 uppercase shadow-lg shadow-amber-500/20 transition hover:from-amber-400 hover:to-amber-300 disabled:cursor-not-allowed disabled:opacity-50"
        >
          {saving ? (
            <>
              <Loader2 className="h-3.5 w-3.5 animate-spin" />
              Saving...
            </>
          ) : bgProcessing ? (
            <>
              <Loader2 className="h-3.5 w-3.5 animate-spin" />
              Removing BG...
            </>
          ) : (
            <>
              <Save className="h-3.5 w-3.5 stroke-[2.5]" />
              {editingPlayer ? 'Update Player' : 'Save Player to Auction'}
            </>
          )}
        </button>
      </div>
    </form>
  );
}
