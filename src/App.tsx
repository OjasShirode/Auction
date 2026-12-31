import { useCallback, useEffect, useMemo, useRef, useState, type FormEvent } from 'react';
import { AlertCircle } from 'lucide-react';
import { Header } from './components/Header';
import { PlayerCardPreview } from './components/PlayerCardPreview';
import { PlayerForm } from './components/PlayerForm';
import { PlayerRoster } from './components/PlayerRoster';
import { SetModal } from './components/SetModal';
import { SupabaseModal } from './components/SupabaseModal';
import {
  cancelBackgroundRemoval,
  removeImageBackground,
  type BgRemovalProgress,
} from './lib/bgRemoval';
import {
  createSet,
  deletePlayer,
  deleteSet,
  fetchPlayers,
  fetchSets,
  savePlayer,
} from './lib/storage';
import {
  EMPTY_PLAYER_FORM,
  type AuctionSet,
  type Player,
  type PlayerFormState,
} from './types/auction';

function playerToForm(p: Player): PlayerFormState {
  const num = (v: number | null) => (v == null ? '' : String(v));
  return {
    name: p.name,
    set_id: p.set_id ?? '',
    role: p.role ?? '',
    country: p.country ?? '',
    stats_format: p.stats_format === 'T20' ? 'T20' : 'IPL',
    base_price_lakhs: p.base_price_lakhs,
    matches: num(p.matches),
    runs: num(p.runs),
    strike_rate: num(p.strike_rate),
    average: num(p.average),
    wickets: num(p.wickets),
    economy: num(p.economy),
    best_bowling: p.best_bowling ?? '',
  };
}

export function App() {
  const [sets, setSets] = useState<AuctionSet[]>([]);
  const [players, setPlayers] = useState<Player[]>([]);
  const [mode, setMode] = useState<'supabase' | 'local'>('local');
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);

  // Modals
  const [setModalOpen, setSetModalOpen] = useState(false);
  const [supabaseModalOpen, setSupabaseModalOpen] = useState(false);

  // Form & editing state
  const [form, setForm] = useState<PlayerFormState>(EMPTY_PLAYER_FORM);
  const [editingPlayer, setEditingPlayer] = useState<Player | null>(null);
  const [saving, setSaving] = useState(false);
  const [saveError, setSaveError] = useState<string | null>(null);
  const [saveSuccess, setSaveSuccess] = useState<string | null>(null);

  // Image + Auto Background Removal state
  const [autoRemoveBg, setAutoRemoveBg] = useState(true);
  const [originalFile, setOriginalFile] = useState<File | null>(null);
  const [originalUrl, setOriginalUrl] = useState<string | null>(null);
  const [cutoutBlob, setCutoutBlob] = useState<Blob | null>(null);
  const [cutoutUrl, setCutoutUrl] = useState<string | null>(null);
  const [existingImageUrl, setExistingImageUrl] = useState<string | null>(null);
  const [clearExistingImage, setClearExistingImage] = useState(false);
  const [viewingMode, setViewingMode] = useState<'cutout' | 'original'>('cutout');
  const [bgProcessing, setBgProcessing] = useState(false);
  const [bgProgress, setBgProgress] = useState<BgRemovalProgress | null>(null);
  const [bgError, setBgError] = useState<string | null>(null);
  const bgRunIdRef = useRef(0);

  const loadAll = useCallback(async () => {
    setLoading(true);
    setLoadError(null);
    try {
      const [setsRes, playersRes] = await Promise.all([fetchSets(), fetchPlayers()]);
      setSets(setsRes.sets);
      setPlayers(playersRes.players);
      setMode(setsRes.mode);
    } catch (err) {
      setLoadError(
        err instanceof Error ? err.message : 'Failed to load data from Supabase.'
      );
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    let active = true;
    Promise.all([fetchSets(), fetchPlayers()])
      .then(([setsRes, playersRes]) => {
        if (!active) return;
        setSets(setsRes.sets);
        setPlayers(playersRes.players);
        setMode(setsRes.mode);
        setLoadError(null);
      })
      .catch((err: unknown) => {
        if (!active) return;
        setLoadError(
          err instanceof Error ? err.message : 'Failed to load data from Supabase.'
        );
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  // Revoke object URLs cleanly
  const revokeUrls = useCallback((orig: string | null, cut: string | null) => {
    if (orig) URL.revokeObjectURL(orig);
    if (cut) URL.revokeObjectURL(cut);
  }, []);

  const clearImageState = useCallback(() => {
    bgRunIdRef.current += 1;
    cancelBackgroundRemoval();
    revokeUrls(originalUrl, cutoutUrl);
    setOriginalFile(null);
    setOriginalUrl(null);
    setCutoutBlob(null);
    setCutoutUrl(null);
    setBgProcessing(false);
    setBgProgress(null);
    setBgError(null);
    setViewingMode('cutout');
  }, [cutoutUrl, originalUrl, revokeUrls]);

  const activePreviewUrl = useMemo(() => {
    if (viewingMode === 'cutout' && cutoutUrl) return cutoutUrl;
    if (viewingMode === 'original' && originalUrl) return originalUrl;
    if (cutoutUrl) return cutoutUrl;
    if (originalUrl) return originalUrl;
    if (!clearExistingImage && existingImageUrl) return existingImageUrl;
    return null;
  }, [clearExistingImage, cutoutUrl, existingImageUrl, originalUrl, viewingMode]);

  const selectedSet = useMemo(
    () => sets.find((s) => s.id === form.set_id),
    [form.set_id, sets]
  );

  const duplicatePlayerName = useMemo(() => {
    const normalized = form.name.trim().replace(/\s+/g, ' ').toLowerCase();
    if (!normalized) return null;
    const match = players.find(
      (p) =>
        p.id !== editingPlayer?.id &&
        p.name.trim().replace(/\s+/g, ' ').toLowerCase() === normalized
    );
    return match ? match.name : null;
  }, [editingPlayer?.id, form.name, players]);

  const runBgRemoval = useCallback(
    async (file: File) => {
      const runId = ++bgRunIdRef.current;
      setBgProcessing(true);
      setBgError(null);
      setBgProgress({ stage: 'Starting background removal...', percent: 2 });

      try {
        const resultBlob = await removeImageBackground(file, (prog) => {
          if (bgRunIdRef.current === runId) {
            setBgProgress(prog);
          }
        });
        if (bgRunIdRef.current !== runId) return;

        setCutoutUrl((prev) => {
          if (prev) URL.revokeObjectURL(prev);
          return URL.createObjectURL(resultBlob);
        });
        setCutoutBlob(resultBlob);
        setViewingMode('cutout');
      } catch (err) {
        if (bgRunIdRef.current !== runId) return;
        setBgError(
          err instanceof Error
            ? `Auto BG removal failed (${err.message}). Keeping original image — you can retry.`
            : 'Auto BG removal failed. Keeping original image — you can retry.'
        );
        setViewingMode('original');
      } finally {
        if (bgRunIdRef.current === runId) {
          setBgProcessing(false);
          setBgProgress(null);
        }
      }
    },
    []
  );

  const handleSelectFile = useCallback(
    (file: File) => {
      bgRunIdRef.current += 1;
      cancelBackgroundRemoval();
      if (originalUrl) URL.revokeObjectURL(originalUrl);
      if (cutoutUrl) URL.revokeObjectURL(cutoutUrl);

      const newOrigUrl = URL.createObjectURL(file);
      setOriginalFile(file);
      setOriginalUrl(newOrigUrl);
      setCutoutBlob(null);
      setCutoutUrl(null);
      setClearExistingImage(false);
      setBgError(null);
      setViewingMode('original');

      if (autoRemoveBg) {
        void runBgRemoval(file);
      }
    },
    [autoRemoveBg, cutoutUrl, originalUrl, runBgRemoval]
  );

  const handleCancelBgRemoval = useCallback(() => {
    bgRunIdRef.current += 1;
    cancelBackgroundRemoval();
    setBgProcessing(false);
    setBgProgress(null);
    setBgError(null);
    setViewingMode('original');
  }, []);

  const handleRetryBgRemoval = useCallback(() => {
    if (originalFile) {
      void runBgRemoval(originalFile);
    }
  }, [originalFile, runBgRemoval]);

  const handleClearImage = useCallback(() => {
    clearImageState();
    setExistingImageUrl(null);
    setClearExistingImage(true);
  }, [clearImageState]);

  const handleResetForm = useCallback(
    (keepSetId?: string) => {
      clearImageState();
      setExistingImageUrl(null);
      setClearExistingImage(false);
      setEditingPlayer(null);
      setSaveError(null);
      setForm({
        ...EMPTY_PLAYER_FORM,
        set_id: keepSetId ?? '',
      });
    },
    [clearImageState]
  );

  const handleEditPlayer = useCallback(
    (player: Player) => {
      clearImageState();
      setEditingPlayer(player);
      setExistingImageUrl(player.image_url);
      setClearExistingImage(false);
      setSaveError(null);
      setSaveSuccess(null);
      setForm(playerToForm(player));
      window.scrollTo({ top: 0, behavior: 'smooth' });
    },
    [clearImageState]
  );

  const handleDeletePlayer = useCallback(
    async (player: Player) => {
      try {
        await deletePlayer(player);
        setPlayers((prev) => prev.filter((p) => p.id !== player.id));
        if (editingPlayer?.id === player.id) {
          handleResetForm();
        }
      } catch (err) {
        setLoadError(err instanceof Error ? err.message : 'Failed to delete player.');
      }
    },
    [editingPlayer, handleResetForm]
  );

  const handleCreateSet = useCallback(
    async (name: string, category: string): Promise<AuctionSet> => {
      const created = await createSet(name, category, sets.length);
      setSets((prev) => [...prev, created]);
      // Automatically select the newly created set in the dropdown
      setForm((prev) => ({ ...prev, set_id: created.id }));
      return created;
    },
    [sets.length]
  );

  const handleDeleteSet = useCallback(
    async (setId: string) => {
      await deleteSet(setId);
      setSets((prev) => prev.filter((s) => s.id !== setId));
      setPlayers((prev) =>
        prev.map((p) => (p.set_id === setId ? { ...p, set_id: null } : p))
      );
      setForm((prev) => (prev.set_id === setId ? { ...prev, set_id: '' } : prev));
    },
    []
  );

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setSaveError(null);
    setSaveSuccess(null);

    if (!form.name.trim()) {
      setSaveError('Player Name is required.');
      return;
    }

    if (duplicatePlayerName) {
      setSaveError(
        `Player "${duplicatePlayerName}" already exists! Duplicate player names are not allowed.`
      );
      return;
    }

    const blobToUpload =
      viewingMode === 'cutout' && cutoutBlob
        ? cutoutBlob
        : viewingMode === 'original' && originalFile
          ? originalFile
          : (cutoutBlob ?? originalFile);

    const mimeType =
      blobToUpload === cutoutBlob ? 'image/png' : (originalFile?.type || 'image/png');

    setSaving(true);
    try {
      const saved = await savePlayer({
        form,
        imageBlob: blobToUpload,
        imageMimeType: mimeType,
        editingPlayer,
        clearExistingImage,
      });

      if (editingPlayer) {
        setPlayers((prev) => prev.map((p) => (p.id === saved.id ? saved : p)));
        setSaveSuccess(`Updated "${saved.name}".`);
        handleResetForm(saved.set_id ?? '');
      } else {
        setPlayers((prev) => [saved, ...prev]);
        setSaveSuccess(
          `Saved "${saved.name}" ${mode === 'supabase' ? 'to Supabase!' : '(Local Demo mode).'}`
        );
        // Keep the same set selected so bulk-adding players to a set is effortless
        handleResetForm(form.set_id);
      }
      setTimeout(() => setSaveSuccess(null), 4000);
    } catch (err) {
      setSaveError(err instanceof Error ? err.message : 'Failed to save player.');
    } finally {
      setSaving(false);
    }
  };

  const handleExportJson = useCallback(() => {
    const setMap = new Map(sets.map((s) => [s.id, s]));
    const exportPayload = {
      exported_at: new Date().toISOString(),
      sets,
      players: players.map((p) => ({
        ...p,
        set_name: p.set_id ? setMap.get(p.set_id)?.name ?? null : null,
        set_category: p.set_id ? setMap.get(p.set_id)?.category ?? null : null,
      })),
    };
    const blob = new Blob([JSON.stringify(exportPayload, null, 2)], {
      type: 'application/json',
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `auction-players-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(url);
  }, [players, sets]);

  return (
    <div className="min-h-screen bg-[#070b14] text-slate-100">
      <Header
        playerCount={players.length}
        setCount={sets.length}
        mode={mode}
        onOpenSupabase={() => setSupabaseModalOpen(true)}
        onOpenSets={() => setSetModalOpen(true)}
        onExportJson={handleExportJson}
      />

      <main className="mx-auto max-w-[1440px] space-y-4 px-4 py-4">
        {/* Local Demo Banner */}
        {mode === 'local' && !loadError && (
          <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-amber-500/30 bg-amber-500/10 px-3.5 py-2 text-xs text-amber-200">
            <span>
              Running in <strong>Local Demo Mode</strong> — players are saved in your browser.
              Connect Supabase anytime to store images &amp; data in the cloud for your auction game.
            </span>
            <button
              type="button"
              onClick={() => setSupabaseModalOpen(true)}
              className="cursor-pointer rounded-md bg-amber-500 px-2.5 py-1 text-[11px] font-bold text-slate-950 transition hover:bg-amber-400"
            >
              Setup Supabase
            </button>
          </div>
        )}

        {loadError && (
          <div className="flex items-center justify-between gap-2 rounded-xl border border-rose-500/40 bg-rose-500/10 px-3.5 py-2 text-xs text-rose-200">
            <span className="inline-flex items-center gap-2">
              <AlertCircle className="h-4 w-4 shrink-0" />
              {loadError}
            </span>
            <button
              type="button"
              onClick={() => setSupabaseModalOpen(true)}
              className="cursor-pointer rounded-md border border-rose-400/50 px-2.5 py-1 text-[11px] font-semibold text-rose-200 hover:bg-rose-500/20"
            >
              Check Setup
            </button>
          </div>
        )}

        {/* Top Studio Grid: Compact Form + Live Auction Card Preview */}
        <div className="grid grid-cols-1 items-start gap-4 lg:grid-cols-[1fr_300px]">
          <PlayerForm
            form={form}
            onChangeForm={(patch) => setForm((prev) => ({ ...prev, ...patch }))}
            sets={sets}
            editingPlayer={editingPlayer}
            duplicatePlayerName={duplicatePlayerName}
            onCancelEdit={() => handleResetForm()}
            onResetForm={() => handleResetForm()}
            onOpenCreateSet={() => setSetModalOpen(true)}
            onSubmit={handleSubmit}
            saving={saving}
            saveError={saveError}
            saveSuccess={saveSuccess}
            autoRemoveBg={autoRemoveBg}
            onToggleAutoRemoveBg={setAutoRemoveBg}
            previewUrl={activePreviewUrl}
            hasCutout={Boolean(cutoutUrl)}
            hasOriginal={Boolean(originalUrl)}
            viewingMode={viewingMode}
            onChangeViewingMode={setViewingMode}
            bgProcessing={bgProcessing}
            bgProgress={bgProgress}
            bgError={bgError}
            onSelectFile={handleSelectFile}
            onRetryBgRemoval={handleRetryBgRemoval}
            onCancelBgRemoval={handleCancelBgRemoval}
            onClearImage={handleClearImage}
          />

          <PlayerCardPreview
            form={form}
            imageUrl={activePreviewUrl}
            selectedSet={selectedSet}
          />
        </div>

        {/* Bottom Roster Table */}
        <PlayerRoster
          players={players}
          sets={sets}
          loading={loading}
          editingId={editingPlayer?.id ?? null}
          onEdit={handleEditPlayer}
          onDelete={handleDeletePlayer}
        />
      </main>

      <SetModal
        open={setModalOpen}
        sets={sets}
        onClose={() => setSetModalOpen(false)}
        onCreateSet={handleCreateSet}
        onDeleteSet={handleDeleteSet}
      />

      <SupabaseModal
        open={supabaseModalOpen}
        onClose={() => setSupabaseModalOpen(false)}
        onConfigChanged={() => void loadAll()}
      />
    </div>
  );
}

export default App;
