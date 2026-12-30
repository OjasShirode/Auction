import { useState } from 'react';
import { Check, Copy, Database, KeyRound, Link2, RefreshCw, Trash2, X } from 'lucide-react';
import {
  clearSupabaseConfig,
  getSupabaseConfig,
  saveSupabaseConfig,
  testSupabaseConnection,
} from '../lib/supabase';
import schemaSql from '../../supabase/schema.sql?raw';

interface SupabaseModalProps {
  open: boolean;
  onClose: () => void;
  onConfigChanged: () => void;
}

export function SupabaseModal({ open, onClose, onConfigChanged }: SupabaseModalProps) {
  const existing = getSupabaseConfig();
  const [url, setUrl] = useState(existing?.url ?? '');
  const [anonKey, setAnonKey] = useState(existing?.anonKey ?? '');
  const [testing, setTesting] = useState(false);
  const [status, setStatus] = useState<{ ok: boolean; message: string } | null>(null);
  const [copiedSql, setCopiedSql] = useState(false);

  if (!open) return null;

  async function handleTestAndSave() {
    if (!url.trim() || !anonKey.trim()) {
      setStatus({ ok: false, message: 'Enter both Supabase Project URL and Anon Key.' });
      return;
    }

    setTesting(true);
    setStatus(null);
    const result = await testSupabaseConnection(url, anonKey);
    setStatus(result);
    setTesting(false);

    if (result.ok) {
      saveSupabaseConfig(url, anonKey);
      onConfigChanged();
    }
  }

  function handleSaveAnyway() {
    if (!url.trim() || !anonKey.trim()) return;
    saveSupabaseConfig(url, anonKey);
    onConfigChanged();
    onClose();
  }

  function handleDisconnect() {
    clearSupabaseConfig();
    setUrl('');
    setAnonKey('');
    setStatus({ ok: true, message: 'Disconnected. Switched to Local Demo mode.' });
    onConfigChanged();
  }

  async function handleCopySchema() {
    await navigator.clipboard.writeText(schemaSql);
    setCopiedSql(true);
    setTimeout(() => setCopiedSql(false), 2000);
  }

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4 backdrop-blur-xs"
      onClick={onClose}
    >
      <div
        className="max-h-[90vh] w-full max-w-2xl overflow-y-auto rounded-2xl border border-slate-700/80 bg-[#0d1424] shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between border-b border-slate-800 px-5 py-3.5">
          <div className="flex items-center gap-2">
            <Database className="h-4 w-4 text-emerald-400" />
            <h2 className="text-sm font-bold tracking-wide text-white uppercase">
              Supabase Database &amp; Storage Setup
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

        <div className="space-y-4 p-5 text-sm">
          {existing?.source === 'env' && (
            <div className="rounded-lg border border-emerald-500/30 bg-emerald-500/10 px-3 py-2 text-xs text-emerald-300">
              Using credentials from <code className="font-mono">.env</code> file (
              <code className="font-mono">VITE_SUPABASE_URL</code>).
            </div>
          )}

          {/* Step 1: SQL Schema */}
          <div className="rounded-xl border border-slate-800 bg-slate-900/60 p-3.5">
            <div className="mb-2 flex items-center justify-between gap-2">
              <div>
                <p className="text-xs font-bold text-white">
                  Step 1 · Run Schema SQL in Supabase
                </p>
                <p className="text-[11px] text-slate-400">
                  Creates <code className="text-amber-300">auction_sets</code>,{' '}
                  <code className="text-amber-300">players</code>, view{' '}
                  <code className="text-amber-300">players_with_set</code>, and public storage
                  bucket <code className="text-amber-300">player-images</code>.
                </p>
              </div>
              <button
                type="button"
                onClick={handleCopySchema}
                className="inline-flex shrink-0 cursor-pointer items-center gap-1.5 rounded-lg border border-slate-700 bg-slate-800 px-3 py-1.5 text-xs font-semibold text-white transition hover:border-amber-500/60 hover:text-amber-300"
              >
                {copiedSql ? (
                  <>
                    <Check className="h-3.5 w-3.5 text-emerald-400" />
                    Copied SQL
                  </>
                ) : (
                  <>
                    <Copy className="h-3.5 w-3.5" />
                    Copy schema.sql
                  </>
                )}
              </button>
            </div>
            <pre className="max-h-32 overflow-auto rounded-lg border border-slate-800 bg-[#070b14] p-2.5 font-mono text-[10px] leading-relaxed text-slate-400">
              {schemaSql}
            </pre>
          </div>

          {/* Step 2: Project Credentials */}
          <div className="space-y-3 rounded-xl border border-slate-800 bg-slate-900/60 p-3.5">
            <p className="text-xs font-bold text-white">
              Step 2 · Paste Project URL &amp; Anon Public Key
            </p>
            <div>
              <label className="mb-1 flex items-center gap-1.5 text-[11px] font-semibold tracking-wider text-slate-400 uppercase">
                <Link2 className="h-3 w-3" /> Project URL
              </label>
              <input
                type="url"
                value={url}
                onChange={(e) => setUrl(e.target.value)}
                placeholder="https://xyzcompany.supabase.co"
                className="w-full rounded-lg border border-slate-700 bg-[#070b14] px-3 py-2 font-mono text-xs text-white placeholder-slate-600 outline-none focus:border-emerald-500"
              />
            </div>

            <div>
              <label className="mb-1 flex items-center gap-1.5 text-[11px] font-semibold tracking-wider text-slate-400 uppercase">
                <KeyRound className="h-3 w-3" /> Anon / Publishable Key
              </label>
              <input
                type="password"
                value={anonKey}
                onChange={(e) => setAnonKey(e.target.value)}
                placeholder="eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9..."
                className="w-full rounded-lg border border-slate-700 bg-[#070b14] px-3 py-2 font-mono text-xs text-white placeholder-slate-600 outline-none focus:border-emerald-500"
              />
            </div>

            {status && (
              <p
                className={`rounded-lg border px-3 py-2 text-xs ${
                  status.ok
                    ? 'border-emerald-500/40 bg-emerald-500/10 text-emerald-300'
                    : 'border-rose-500/40 bg-rose-500/10 text-rose-300'
                }`}
              >
                {status.message}
              </p>
            )}

            <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  disabled={testing}
                  onClick={handleTestAndSave}
                  className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg bg-emerald-500 px-3.5 py-2 text-xs font-bold text-slate-950 transition hover:bg-emerald-400 disabled:opacity-60"
                >
                  <RefreshCw className={`h-3.5 w-3.5 ${testing ? 'animate-spin' : ''}`} />
                  {testing ? 'Testing...' : 'Test & Connect'}
                </button>
                {!status?.ok && url.trim() && anonKey.trim() && (
                  <button
                    type="button"
                    onClick={handleSaveAnyway}
                    className="cursor-pointer rounded-lg border border-slate-700 px-3 py-2 text-xs text-slate-300 hover:border-slate-500"
                  >
                    Save without test
                  </button>
                )}
              </div>

              {existing?.source === 'local' && (
                <button
                  type="button"
                  onClick={handleDisconnect}
                  className="inline-flex cursor-pointer items-center gap-1 rounded-lg border border-rose-500/30 bg-rose-500/10 px-2.5 py-2 text-xs font-medium text-rose-300 hover:bg-rose-500/20"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                  Disconnect
                </button>
              )}
            </div>
          </div>

          <p className="text-[11px] leading-relaxed text-slate-400">
            Without Supabase connected, the app runs in <strong className="text-amber-300">Local Demo mode</strong>{' '}
            (stored in your browser) so you can test uploads and background removal right away. You can also place{' '}
            <code className="font-mono text-slate-300">VITE_SUPABASE_URL</code> and{' '}
            <code className="font-mono text-slate-300">VITE_SUPABASE_ANON_KEY</code> in a{' '}
            <code className="font-mono text-slate-300">.env</code> file.
          </p>
        </div>
      </div>
    </div>
  );
}
