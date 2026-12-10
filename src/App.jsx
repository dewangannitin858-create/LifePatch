import { useEffect, useMemo, useState } from "react";
import {
  ArrowLeft,
  Bookmark,
  ChevronRight,
  Download,
  Flame,
  Search,
  ShieldAlert,
  Sparkles,
  Trash2,
  WifiOff,
  Wrench,
} from "lucide-react";
import { OFFLINE_COOKS, OFFLINE_FIXES } from "./data/offlinePatches.js";
import {
  KITCHEN_GEAR_OPTIONS,
  getKitchenSetup,
  getRecentAiPatches,
  getSavedPatches,
  pushRecentAiPatch,
  removeSavedPatch,
  saveKitchenSetup,
  toggleSavePatch,
} from "./utils/storage.js";
import BottomNav from "./components/BottomNav.jsx";
import CameraInput from "./components/CameraInput.jsx";
import VerdictCard from "./components/VerdictCard.jsx";

function firstText(...values) {
  return values.find((value) => typeof value === "string" && value.trim())?.trim() || "";
}

function normalizeAiPatch(data, mode) {
  const steps = Array.isArray(data.steps)
    ? data.steps.map((step, index) => {
        const item = typeof step === "string" ? { instruction: step } : step || {};
        const durationSec = Number(item.durationSec ?? item.timerSeconds ?? 0);
        return {
          title: firstText(item.title, item.headline) || `Step ${index + 1}`,
          instruction:
            firstText(item.instruction, item.text, item.detail) ||
            "Follow this step carefully.",
          warning: firstText(item.warning),
          durationSec: Number.isFinite(durationSec) && durationSec > 0 ? durationSec : 0,
        };
      })
    : [];

  return {
    ...data,
    verdict: ["DIY_EASY", "TRICKY", "STOP"].includes(data.verdict)
      ? data.verdict
      : "TRICKY",
    provider: firstText(data.provider),
    category: firstText(data.category) || (mode === "cook" ? "cook" : "fix"),
    title: firstText(data.title, data.headline, data.text) || "LifePatch Verdict",
    summary:
      firstText(data.summary, data.honestCheck, data.detail, data.text) ||
      "Here is the honest breakdown.",
    why: firstText(data.why, data.honestCheck, data.detail),
    estTime: firstText(data.estTime, data.estimatedTime),
    estCost: firstText(data.estCost, data.estimatedCost),
    safetyNote: firstText(data.safetyNote),
    alternative: firstText(data.alternative),
    toolsOrIngredients: (
      Array.isArray(data.toolsOrIngredients)
        ? data.toolsOrIngredients
        : Array.isArray(data.neededItems)
        ? data.neededItems
        : []
    ).filter((item) => typeof item === "string" && item.trim()),
    steps,
  };
}

function SkeletonPatchLoader() {
  return (
    <div className="space-y-3 rounded-3xl border border-slate-800 bg-[#121926] p-4">
      <div className="flex items-center justify-between">
        <div className="h-6 w-32 rounded-full skeleton-shimmer" />
        <div className="h-8 w-8 rounded-xl skeleton-shimmer" />
      </div>
      <div className="h-7 w-4/5 rounded-xl skeleton-shimmer" />
      <div className="space-y-2">
        <div className="h-4 w-full rounded-lg skeleton-shimmer" />
        <div className="h-4 w-11/12 rounded-lg skeleton-shimmer" />
      </div>
      <div className="grid grid-cols-2 gap-2 pt-1">
        <div className="h-10 rounded-2xl skeleton-shimmer" />
        <div className="h-10 rounded-2xl skeleton-shimmer" />
      </div>
      <div className="h-24 rounded-2xl skeleton-shimmer" />
    </div>
  );
}

function PatchListCard({ patch, onOpen }) {
  const badgeStyle =
    patch.verdict === "STOP"
      ? "bg-rose-500/20 text-rose-300 border-rose-500/40"
      : patch.verdict === "TRICKY"
      ? "bg-amber-500/20 text-amber-300 border-amber-500/40"
      : "bg-emerald-500/15 text-emerald-300 border-emerald-500/35";

  return (
    <button
      type="button"
      onClick={() => onOpen(patch)}
      className="flex min-h-[68px] w-full items-center justify-between gap-3 rounded-2xl border border-slate-800 bg-[#121926] p-3.5 text-left transition hover:border-slate-700 active:scale-[0.98]"
    >
      <div className="min-w-0 flex-1">
        <div className="flex flex-wrap items-center gap-1.5">
          <span
            className={`rounded-full border px-2 py-0.5 text-[10px] font-bold uppercase tracking-wide ${badgeStyle}`}
          >
            {patch.verdict === "DIY_EASY" ? "Easy" : patch.verdict}
          </span>
          {patch.tag && (
            <span className="rounded-full bg-slate-800 px-2 py-0.5 text-[10px] font-semibold text-slate-300">
              {patch.tag}
            </span>
          )}
          <span className="text-[11px] font-medium text-slate-400">
            {patch.estTime} • {patch.estCost}
          </span>
        </div>
        <h3 className="mt-1.5 truncate text-[15px] font-bold text-slate-100">
          {patch.title}
        </h3>
        <p className="mt-0.5 line-clamp-1 text-xs text-slate-400">
          {patch.summary}
        </p>
      </div>
      <ChevronRight className="h-5 w-5 shrink-0 text-slate-500" />
    </button>
  );
}

export default function App() {
  const [activeTab, setActiveTab] = useState("fix");
  const [selectedPatch, setSelectedPatch] = useState(null);
  const [searchQuery, setSearchQuery] = useState("");
  const [kitchenGear, setKitchenGear] = useState(() => getKitchenSetup());
  const [savedPatches, setSavedPatches] = useState(() => getSavedPatches());
  const [recentAi, setRecentAi] = useState(() => getRecentAiPatches());

  // Honest AI state
  const [aiMode, setAiMode] = useState("ai");
  const [aiLoading, setAiLoading] = useState(false);
  const [aiResult, setAiResult] = useState(null);
  const [aiError, setAiError] = useState("");

  // Optional PWA Install Prompt
  const [installPrompt, setInstallPrompt] = useState(null);
  const [isOnline, setIsOnline] = useState(
    typeof navigator !== "undefined" ? navigator.onLine : true
  );

  useEffect(() => {
    const onBeforeInstall = (e) => {
      e.preventDefault();
      setInstallPrompt(e);
    };
    const onOnline = () => setIsOnline(true);
    const onOffline = () => setIsOnline(false);

    window.addEventListener("beforeinstallprompt", onBeforeInstall);
    window.addEventListener("online", onOnline);
    window.addEventListener("offline", onOffline);
    return () => {
      window.removeEventListener("beforeinstallprompt", onBeforeInstall);
      window.removeEventListener("online", onOnline);
      window.removeEventListener("offline", onOffline);
    };
  }, []);

  const savedIds = useMemo(
    () => new Set(savedPatches.map((item) => item.id)),
    [savedPatches]
  );

  const filteredFixes = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return OFFLINE_FIXES;
    return OFFLINE_FIXES.filter(
      (p) =>
        p.title.toLowerCase().includes(q) ||
        p.summary.toLowerCase().includes(q) ||
        (p.tag || "").toLowerCase().includes(q)
    );
  }, [searchQuery]);

  const filteredCooks = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return OFFLINE_COOKS;
    return OFFLINE_COOKS.filter(
      (p) =>
        p.title.toLowerCase().includes(q) ||
        p.summary.toLowerCase().includes(q) ||
        (p.tag || "").toLowerCase().includes(q)
    );
  }, [searchQuery]);

  const handleToggleGear = (gearId) => {
    setKitchenGear((prev) => {
      const exists = prev.includes(gearId);
      const next = exists
        ? prev.filter((g) => g !== gearId)
        : [...prev, gearId];
      const finalGear = next.length > 0 ? next : [gearId];
      saveKitchenSetup(finalGear);
      return finalGear;
    });
  };

  const handleToggleSave = (patch) => {
    const updated = toggleSavePatch(patch);
    setSavedPatches(updated);
  };

  const handleDeleteSaved = (patchId) => {
    const updated = removeSavedPatch(patchId);
    setSavedPatches(updated);
  };

  const handleTabChange = (tabId) => {
    setActiveTab(tabId);
    setSelectedPatch(null);
    setSearchQuery("");
  };

  const handleInstallPwa = async () => {
    if (!installPrompt) return;
    installPrompt.prompt();
    await installPrompt.userChoice;
    setInstallPrompt(null);
  };

  const handleAskHonestAi = async ({ prompt, imageBase64, mode }) => {
    setAiLoading(true);
    setAiError("");
    setAiResult(null);

    try {
      const response = await fetch("/api/patch", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          prompt,
          imageBase64,
          mode,
          kitchenSetup: kitchenGear,
        }),
      });

      const data = await response.json();
      if (!response.ok) {
        throw new Error(data?.error || "Could not reach Honest AI.");
      }

      const patch = normalizeAiPatch(data, mode);
      setAiResult(patch);
      setRecentAi(pushRecentAiPatch(patch));
    } catch (err) {
      setAiError(
        err?.message ||
          "Network unavailable. Your 24 offline Fix & Cook patches still open in 0ms!"
      );
    } finally {
      setAiLoading(false);
    }
  };

  return (
    <div className="min-h-[100dvh] w-full bg-[#06090F]">
      <div className="app-shell mx-auto flex w-full max-w-md flex-col overflow-hidden bg-[#0B0F17] md:border-x md:border-slate-800/80 md:shadow-2xl">
        {/* Top Sticky App Bar */}
        <header className="sticky top-0 z-30 flex items-center justify-between border-b border-slate-800/80 bg-[#0B0F17]/95 px-4 pb-3 backdrop-blur-lg safe-top">
          {selectedPatch ? (
            <button
              type="button"
              onClick={() => setSelectedPatch(null)}
              className="flex min-h-[44px] items-center gap-2 rounded-xl pr-3 text-sm font-bold text-slate-100 active:scale-95"
            >
              <ArrowLeft className="h-5 w-5 text-emerald-400" />
              <span>Back</span>
            </button>
          ) : (
            <div className="flex items-center gap-2.5">
              <img
                src="/icon.svg"
                alt="LifePatch"
                className="h-9 w-9 rounded-xl border border-slate-700/80"
              />
              <div>
                <h1 className="text-base font-extrabold tracking-tight text-white">
                  LifePatch
                </h1>
                <p className="text-[11px] font-medium text-slate-400">
                  Zero-login survival kit
                </p>
              </div>
            </div>
          )}

          <div className="flex items-center gap-2">
            {!isOnline && (
              <span className="inline-flex items-center gap-1 rounded-full border border-amber-500/40 bg-amber-500/15 px-2.5 py-1 text-[11px] font-bold text-amber-300">
                <WifiOff className="h-3 w-3" />
                Offline
              </span>
            )}
            {installPrompt && !selectedPatch && (
              <button
                type="button"
                onClick={handleInstallPwa}
                className="inline-flex min-h-[38px] items-center gap-1.5 rounded-xl bg-emerald-500/15 px-3 text-xs font-bold text-emerald-300 border border-emerald-500/40 active:scale-95"
              >
                <Download className="h-3.5 w-3.5" />
                <span>Install</span>
              </button>
            )}
          </div>
        </header>

        {/* Scrollable Content Region */}
        <main className="flex-1 overflow-y-auto px-4 pt-4 main-scroll-pad">
          {selectedPatch ? (
            <VerdictCard
              patch={selectedPatch}
              isSaved={savedIds.has(selectedPatch.id)}
              onToggleSave={handleToggleSave}
            />
          ) : (
            <>
              {/* FIX TAB */}
              {activeTab === "fix" && (
                <div className="space-y-4">
                  <div className="flex items-center justify-between">
                    <div>
                      <h2 className="text-lg font-extrabold text-white">
                        Instant Home Fixes
                      </h2>
                      <p className="text-xs text-slate-400">
                        12 offline guides • opens in 0ms
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => {
                        setAiMode("fix");
                        setActiveTab("ai");
                      }}
                      className="flex min-h-[42px] items-center gap-1.5 rounded-xl border border-emerald-500/40 bg-emerald-500/15 px-3 text-xs font-bold text-emerald-300 active:scale-95"
                    >
                      <Sparkles className="h-3.5 w-3.5" />
                      <span>Photo AI</span>
                    </button>
                  </div>

                  {/* Search Input */}
                  <div className="flex min-h-[48px] items-center gap-2.5 rounded-2xl border border-slate-800 bg-[#121926] px-3.5 focus-within:border-emerald-500/60">
                    <Search className="h-4 w-4 text-slate-400" />
                    <input
                      type="search"
                      value={searchQuery}
                      onChange={(e) => setSearchQuery(e.target.value)}
                      placeholder="Search sink, toilet, screw, zipper, breaker..."
                      className="w-full bg-transparent text-sm text-slate-100 placeholder-slate-500 focus:outline-none"
                    />
                  </div>

                  <div className="space-y-2.5">
                    {filteredFixes.length > 0 ? (
                      filteredFixes.map((patch) => (
                        <PatchListCard
                          key={patch.id}
                          patch={patch}
                          onOpen={setSelectedPatch}
                        />
                      ))
                    ) : (
                      <div className="rounded-3xl border border-slate-800 bg-[#121926] p-5 text-center">
                        <Wrench className="mx-auto h-7 w-7 text-slate-500" />
                        <p className="mt-2 text-sm font-bold text-slate-200">
                          No offline guide matched "{searchQuery}"
                        </p>
                        <button
                          type="button"
                          onClick={() => {
                            setAiMode("fix");
                            setActiveTab("ai");
                          }}
                          className="mt-3 inline-flex min-h-[44px] items-center gap-2 rounded-xl bg-emerald-500 px-4 text-xs font-bold text-slate-950"
                        >
                          Ask Honest AI Instead
                        </button>
                      </div>
                    )}
                  </div>
                </div>
              )}

              {/* COOK TAB */}
              {activeTab === "cook" && (
                <div className="space-y-4">
                  <div>
                    <h2 className="text-lg font-extrabold text-white">
                      Budget &amp; Hostel Cooking
                    </h2>
                    <p className="text-xs text-slate-400">
                      12 zero-bs recipes • step timers included
                    </p>
                  </div>

                  {/* Persistent Kitchen Gear Setup */}
                  <div className="rounded-2xl border border-slate-800 bg-[#121926] p-3">
                    <div className="mb-2 flex items-center justify-between">
                      <span className="text-[11px] font-bold uppercase tracking-wider text-slate-400">
                        My Kitchen Setup (Saved locally)
                      </span>
                      <Flame className="h-3.5 w-3.5 text-amber-400" />
                    </div>
                    <div className="flex flex-wrap gap-1.5">
                      {KITCHEN_GEAR_OPTIONS.map((gear) => {
                        const active = kitchenGear.includes(gear.id);
                        return (
                          <button
                            key={gear.id}
                            type="button"
                            onClick={() => handleToggleGear(gear.id)}
                            className={`min-h-[38px] rounded-xl border px-2.5 text-xs font-semibold transition active:scale-95 ${
                              active
                                ? "border-emerald-500/60 bg-emerald-500/20 text-emerald-300"
                                : "border-slate-700/80 bg-slate-900 text-slate-400"
                            }`}
                          >
                            {gear.emoji} {gear.label}
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  {/* Search Input */}
                  <div className="flex min-h-[48px] items-center gap-2.5 rounded-2xl border border-slate-800 bg-[#121926] px-3.5 focus-within:border-emerald-500/60">
                    <Search className="h-4 w-4 text-slate-400" />
                    <input
                      type="search"
                      value={searchQuery}
                      onChange={(e) => setSearchQuery(e.target.value)}
                      placeholder="Search kettle, egg, soya, oats, protein..."
                      className="w-full bg-transparent text-sm text-slate-100 placeholder-slate-500 focus:outline-none"
                    />
                  </div>

                  <div className="space-y-2.5">
                    {filteredCooks.map((patch) => (
                      <PatchListCard
                        key={patch.id}
                        patch={patch}
                        onOpen={setSelectedPatch}
                      />
                    ))}
                  </div>
                </div>
              )}

              {/* HONEST AI TAB */}
              {activeTab === "ai" && (
                <div className="space-y-4">
                  <div className="rounded-2xl border border-rose-500/30 bg-rose-500/10 p-3.5">
                    <div className="flex items-center gap-2 text-xs font-extrabold uppercase tracking-wider text-rose-300">
                      <ShieldAlert className="h-4 w-4" />
                      <span>Anti-Yes-Man Engine</span>
                    </div>
                    <p className="mt-1 text-xs leading-relaxed text-slate-200">
                      Ask anything or snap a photo. Dangerous, toxic, or physically impossible ideas get an instant red <strong className="text-rose-300">STOP</strong> verdict—never polite BS.
                    </p>
                  </div>

                  <CameraInput
                    onSubmit={handleAskHonestAi}
                    isLoading={aiLoading}
                    mode={aiMode}
                    onModeChange={setAiMode}
                  />

                  {aiLoading && <SkeletonPatchLoader />}

                  {aiError && (
                    <div className="rounded-2xl border border-rose-500/40 bg-rose-500/10 p-4 text-xs leading-relaxed text-rose-200">
                      {aiError}
                    </div>
                  )}

                  {!aiLoading && aiResult && (
                    <VerdictCard
                      patch={aiResult}
                      isSaved={savedIds.has(aiResult.id)}
                      onToggleSave={handleToggleSave}
                    />
                  )}

                  {!aiLoading && !aiResult && recentAi.length > 0 && (
                    <div className="space-y-2 pt-2">
                      <p className="text-xs font-bold uppercase tracking-wider text-slate-400">
                        Recent Checks
                      </p>
                      {recentAi.map((item) => (
                        <PatchListCard
                          key={item.id}
                          patch={item}
                          onOpen={setSelectedPatch}
                        />
                      ))}
                    </div>
                  )}
                </div>
              )}

              {/* SAVED TAB */}
              {activeTab === "saved" && (
                <div className="space-y-4">
                  <div>
                    <h2 className="text-lg font-extrabold text-white">
                      Saved Patches
                    </h2>
                    <p className="text-xs text-slate-400">
                      Stored locally on this device • zero account needed
                    </p>
                  </div>

                  {savedPatches.length === 0 ? (
                    <div className="rounded-3xl border border-slate-800 bg-[#121926] p-6 text-center">
                      <Bookmark className="mx-auto h-8 w-8 text-slate-500" />
                      <h3 className="mt-3 text-sm font-bold text-slate-200">
                        Nothing saved yet
                      </h3>
                      <p className="mt-1 text-xs leading-relaxed text-slate-400">
                        Tap the bookmark icon on any Fix, Recipe, or Honest AI verdict to keep it ready offline.
                      </p>
                    </div>
                  ) : (
                    <div className="space-y-2.5">
                      {savedPatches.map((patch) => (
                        <div
                          key={patch.id}
                          className="flex items-center gap-2"
                        >
                          <div className="min-w-0 flex-1">
                            <PatchListCard
                              patch={patch}
                              onOpen={setSelectedPatch}
                            />
                          </div>
                          <button
                            type="button"
                            onClick={() => handleDeleteSaved(patch.id)}
                            aria-label={`Remove ${patch.title}`}
                            className="flex min-h-[68px] w-12 shrink-0 items-center justify-center rounded-2xl border border-slate-800 bg-[#121926] text-slate-400 transition hover:border-rose-500/40 hover:text-rose-400 active:scale-95"
                          >
                            <Trash2 className="h-4 w-4" />
                          </button>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              )}
            </>
          )}
        </main>

        <BottomNav
          activeTab={activeTab}
          onSelectTab={handleTabChange}
          savedCount={savedPatches.length}
        />
      </div>
    </div>
  );
}
