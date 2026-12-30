import { useRef, useState, type DragEvent } from 'react';
import {
  CheckCircle2,
  ImagePlus,
  Loader2,
  RefreshCw,
  Sparkles,
  Trash2,
} from 'lucide-react';
import type { BgRemovalProgress } from '../lib/bgRemoval';

interface ImageUploaderProps {
  autoRemoveBg: boolean;
  onToggleAutoRemoveBg: (enabled: boolean) => void;
  previewUrl: string | null;
  hasCutout: boolean;
  hasOriginal: boolean;
  viewingMode: 'cutout' | 'original';
  onChangeViewingMode: (mode: 'cutout' | 'original') => void;
  processing: boolean;
  progress: BgRemovalProgress | null;
  error: string | null;
  onSelectFile: (file: File) => void;
  onRetryBgRemoval: () => void;
  onCancelBgRemoval: () => void;
  onClearImage: () => void;
}

export function ImageUploader({
  autoRemoveBg,
  onToggleAutoRemoveBg,
  previewUrl,
  hasCutout,
  hasOriginal,
  viewingMode,
  onChangeViewingMode,
  processing,
  progress,
  error,
  onSelectFile,
  onRetryBgRemoval,
  onCancelBgRemoval,
  onClearImage,
}: ImageUploaderProps) {
  const inputRef = useRef<HTMLInputElement | null>(null);
  const [dragging, setDragging] = useState(false);

  function handleDrop(e: DragEvent<HTMLDivElement>) {
    e.preventDefault();
    setDragging(false);
    const file = e.dataTransfer.files?.[0];
    if (file && file.type.startsWith('image/')) {
      onSelectFile(file);
    }
  }

  return (
    <div className="flex flex-col gap-2">
      <div className="flex items-center justify-between gap-2">
        <span className="text-[11px] font-semibold tracking-wider text-slate-400 uppercase">
          Player Image
        </span>
        <label className="inline-flex cursor-pointer items-center gap-1.5 text-[11px] text-slate-300 select-none">
          <input
            type="checkbox"
            checked={autoRemoveBg}
            onChange={(e) => onToggleAutoRemoveBg(e.target.checked)}
            className="h-3.5 w-3.5 cursor-pointer rounded border-slate-600 bg-slate-900 accent-amber-500"
          />
          <Sparkles className="h-3 w-3 text-amber-400" />
          Auto remove BG
        </label>
      </div>

      {/* Drop Zone / Preview */}
      <div
        onDragOver={(e) => {
          e.preventDefault();
          setDragging(true);
        }}
        onDragLeave={() => setDragging(false)}
        onDrop={handleDrop}
        onClick={() => !processing && inputRef.current?.click()}
        className={`group relative flex h-48 w-full cursor-pointer items-center justify-center overflow-hidden rounded-xl border-2 border-dashed transition ${
          dragging
            ? 'border-amber-400 bg-amber-500/10'
            : previewUrl
              ? 'border-slate-700 bg-checkerboard hover:border-amber-500/60'
              : 'border-slate-700/80 bg-slate-900/70 hover:border-amber-500/50 hover:bg-slate-900'
        }`}
      >
        <input
          ref={inputRef}
          type="file"
          accept="image/png,image/jpeg,image/webp"
          className="hidden"
          onChange={(e) => {
            const file = e.target.files?.[0];
            if (file) onSelectFile(file);
            e.target.value = '';
          }}
        />

        {previewUrl ? (
          <>
            <img
              src={previewUrl}
              alt="Player preview"
              className={`max-h-full max-w-full object-contain p-1.5 transition ${
                processing ? 'opacity-35 blur-[1px]' : 'opacity-100'
              }`}
            />
            {!processing && (
              <div className="pointer-events-none absolute inset-x-0 bottom-0 flex items-center justify-between bg-gradient-to-t from-slate-950/90 to-transparent px-2.5 py-1.5 opacity-0 transition group-hover:opacity-100">
                <span className="text-[10px] font-semibold text-slate-200">
                  Click to replace
                </span>
                {hasCutout && viewingMode === 'cutout' && (
                  <span className="inline-flex items-center gap-1 rounded bg-emerald-500/20 px-1.5 py-0.5 text-[10px] font-semibold text-emerald-300">
                    <CheckCircle2 className="h-2.5 w-2.5" /> BG Removed
                  </span>
                )}
              </div>
            )}
          </>
        ) : (
          <div className="flex flex-col items-center gap-1.5 px-4 text-center">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl border border-slate-700 bg-slate-800/80 text-amber-400">
              <ImagePlus className="h-5 w-5" />
            </div>
            <p className="text-xs font-semibold text-slate-200">
              Drop photo or click to upload
            </p>
            <p className="text-[10px] text-slate-500">
              PNG, JPG, WebP · Background auto-removed on select
            </p>
          </div>
        )}

        {/* Processing Overlay */}
        {processing && (
          <div
            className="absolute inset-0 flex flex-col items-center justify-center gap-2 bg-slate-950/75 px-4 text-center backdrop-blur-[2px]"
            onClick={(e) => e.stopPropagation()}
          >
            <Loader2 className="h-6 w-6 animate-spin text-amber-400" />
            <p className="text-[11px] font-semibold text-white">
              {progress?.stage || 'Removing background...'}
            </p>
            <div className="h-1.5 w-full max-w-[180px] overflow-hidden rounded-full bg-slate-800">
              <div
                className="h-full rounded-full bg-gradient-to-r from-amber-500 to-emerald-400 transition-all duration-200"
                style={{ width: `${progress?.percent ?? 12}%` }}
              />
            </div>
            <span className="font-mono text-[10px] text-slate-400">
              {progress?.percent ?? 0}% · You can keep filling the form
            </span>
            <button
              type="button"
              onClick={onCancelBgRemoval}
              className="mt-1 cursor-pointer rounded-md border border-slate-600 bg-slate-900/90 px-2.5 py-1 text-[10px] font-semibold text-slate-200 transition hover:border-amber-400 hover:text-amber-300"
            >
              Skip &amp; use original
            </button>
          </div>
        )}
      </div>

      {/* Controls under preview */}
      {previewUrl && !processing && (
        <div className="flex flex-wrap items-center justify-between gap-1.5">
          {hasOriginal && hasCutout ? (
            <div className="inline-flex rounded-lg border border-slate-700/80 bg-slate-900 p-0.5 text-[10px] font-semibold">
              <button
                type="button"
                onClick={() => onChangeViewingMode('cutout')}
                className={`cursor-pointer rounded-md px-2 py-0.5 transition ${
                  viewingMode === 'cutout'
                    ? 'bg-emerald-500/20 text-emerald-300'
                    : 'text-slate-400 hover:text-white'
                }`}
              >
                Cutout
              </button>
              <button
                type="button"
                onClick={() => onChangeViewingMode('original')}
                className={`cursor-pointer rounded-md px-2 py-0.5 transition ${
                  viewingMode === 'original'
                    ? 'bg-slate-700 text-white'
                    : 'text-slate-400 hover:text-white'
                }`}
              >
                Original
              </button>
            </div>
          ) : hasOriginal ? (
            <button
              type="button"
              onClick={onRetryBgRemoval}
              className="inline-flex cursor-pointer items-center gap-1 rounded-lg border border-amber-500/40 bg-amber-500/10 px-2 py-1 text-[10px] font-semibold text-amber-300 transition hover:bg-amber-500/20"
            >
              <Sparkles className="h-3 w-3" />
              Remove BG now
            </button>
          ) : (
            <span className="text-[10px] text-slate-500">Saved image</span>
          )}

          <div className="flex items-center gap-1">
            {hasOriginal && hasCutout && (
              <button
                type="button"
                onClick={onRetryBgRemoval}
                className="cursor-pointer rounded-md border border-slate-700 bg-slate-900 p-1 text-slate-400 transition hover:border-slate-500 hover:text-white"
                title="Re-run background removal"
              >
                <RefreshCw className="h-3 w-3" />
              </button>
            )}
            <button
              type="button"
              onClick={onClearImage}
              className="cursor-pointer rounded-md border border-slate-700 bg-slate-900 p-1 text-slate-400 transition hover:border-rose-500/50 hover:text-rose-400"
              title="Remove image"
            >
              <Trash2 className="h-3 w-3" />
            </button>
          </div>
        </div>
      )}

      {error && (
        <p className="rounded-lg border border-amber-500/40 bg-amber-500/10 px-2.5 py-1.5 text-[10px] leading-snug text-amber-200">
          {error}
        </p>
      )}
    </div>
  );
}
