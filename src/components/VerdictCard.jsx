import {
  AlertOctagon,
  AlertTriangle,
  Bookmark,
  CheckCircle2,
  Clock,
  IndianRupee,
  ShieldAlert,
  Wrench,
} from "lucide-react";
import StepPlayer from "./StepPlayer.jsx";

const VERDICT_THEMES = {
  DIY_EASY: {
    label: "DIY EASY",
    badgeBg: "bg-emerald-500 text-slate-950",
    cardBorder: "border-emerald-500/40",
    cardBg: "bg-emerald-500/10",
    iconColor: "text-emerald-400",
    icon: CheckCircle2,
  },
  TRICKY: {
    label: "TRICKY — CAREFUL",
    badgeBg: "bg-amber-500 text-slate-950",
    cardBorder: "border-amber-500/45",
    cardBg: "bg-amber-500/10",
    iconColor: "text-amber-400",
    icon: AlertTriangle,
  },
  STOP: {
    label: "STOP — DO NOT DO THIS",
    badgeBg: "bg-rose-500 text-white",
    cardBorder: "border-rose-500/60",
    cardBg: "bg-rose-500/15",
    iconColor: "text-rose-400",
    icon: AlertOctagon,
  },
};

function firstText(...values) {
  return values.find((value) => typeof value === "string" && value.trim())?.trim() || "";
}

export default function VerdictCard({ patch, isSaved, onToggleSave }) {
  if (!patch) return null;

  const title = firstText(patch.title, patch.headline, patch.text) || "LifePatch Verdict";
  const summary =
    firstText(patch.summary, patch.honestCheck, patch.detail, patch.text) ||
    "Here is the honest breakdown.";
  const why = firstText(patch.why, patch.honestCheck, patch.detail);
  const estTime = firstText(patch.estTime, patch.estimatedTime);
  const estCost = firstText(patch.estCost, patch.estimatedCost);
  const safetyNote = firstText(patch.safetyNote);
  const alternative = firstText(patch.alternative);
  const toolsOrIngredients = Array.isArray(patch.toolsOrIngredients)
    ? patch.toolsOrIngredients.filter((item) => typeof item === "string" && item.trim())
    : Array.isArray(patch.neededItems)
    ? patch.neededItems.filter((item) => typeof item === "string" && item.trim())
    : [];
  const theme = VERDICT_THEMES[patch.verdict] || VERDICT_THEMES.TRICKY;
  const VerdictIcon = theme.icon;

  return (
    <div className="space-y-4">
      {/* Verdict Alert Card */}
      <section
        className={`rounded-3xl border ${theme.cardBorder} ${theme.cardBg} p-4 shadow-lg`}
      >
        <div className="flex items-start justify-between gap-3">
          <div className="flex flex-wrap items-center gap-2">
            <span
              className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-extrabold tracking-wide ${theme.badgeBg}`}
            >
              <VerdictIcon className="h-3.5 w-3.5" />
              {theme.label}
            </span>

            {firstText(patch.provider) && (
              <span className="rounded-full border border-slate-700/80 bg-slate-900/80 px-2.5 py-0.5 text-[11px] font-medium text-slate-300">
                {patch.provider === "safety-guard"
                  ? "Safety Guard"
                  : patch.provider === "demo-fallback"
                  ? "Demo Fallback"
                  : `AI (${patch.provider})`}
              </span>
            )}
          </div>

          <button
            type="button"
            onClick={() => onToggleSave?.(patch)}
            aria-label={isSaved ? "Remove from Saved" : "Save Patch"}
            className={`flex min-h-[44px] min-w-[44px] items-center justify-center rounded-2xl border px-3 text-xs font-bold transition active:scale-95 ${
              isSaved
                ? "border-emerald-500/60 bg-emerald-500/20 text-emerald-300"
                : "border-slate-700 bg-slate-900/80 text-slate-200 hover:border-slate-500"
            }`}
          >
            <Bookmark
              className={`h-4 w-4 ${isSaved ? "fill-emerald-400 text-emerald-400" : ""}`}
            />
          </button>
        </div>

        <h2 className="mt-3 text-xl font-extrabold leading-tight text-white">
          {title}
        </h2>

        <p className="mt-2 text-[15px] font-medium leading-relaxed text-slate-100">
          {summary}
        </p>

        {why && (
          <div className="mt-3 rounded-2xl border border-slate-800/80 bg-slate-950/60 p-3 text-sm leading-relaxed text-slate-300">
            <span className="font-bold text-slate-100">The Honest Reality: </span>
            {why}
          </div>
        )}

        {/* Time & Cost Meta */}
        {(estTime || estCost) && (
          <div className="mt-3 grid grid-cols-2 gap-2">
            <div className="flex items-center gap-2 rounded-2xl border border-slate-800 bg-slate-900/80 px-3 py-2.5 text-xs text-slate-200">
              <Clock className="h-4 w-4 shrink-0 text-sky-400" />
              <span className="truncate font-semibold">{estTime || "Quick"}</span>
            </div>
            <div className="flex items-center gap-2 rounded-2xl border border-slate-800 bg-slate-900/80 px-3 py-2.5 text-xs text-slate-200">
              <IndianRupee className="h-4 w-4 shrink-0 text-emerald-400" />
              <span className="truncate font-semibold">{estCost || "Low cost"}</span>
            </div>
          </div>
        )}

        {/* Safety Note */}
        {safetyNote && (
          <div className="mt-3 flex items-start gap-2.5 rounded-2xl border border-rose-500/40 bg-rose-950/50 p-3 text-xs leading-relaxed text-rose-200">
            <ShieldAlert className="mt-0.5 h-4 w-4 shrink-0 text-rose-400" />
            <span>{safetyNote}</span>
          </div>
        )}

        {/* Safe / Realistic Alternative */}
        {alternative && (
          <div className="mt-3 rounded-2xl border border-emerald-500/35 bg-emerald-950/40 p-3 text-xs leading-relaxed text-emerald-100">
            <span className="font-bold text-emerald-300">What to do instead: </span>
            {alternative}
          </div>
        )}

        {/* Tools / Ingredients */}
        {toolsOrIngredients.length > 0 && (
          <div className="mt-4">
            <div className="mb-2 flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-slate-300">
              <Wrench className="h-3.5 w-3.5 text-slate-400" />
              <span>
                {patch.category === "cook" ? "Ingredients" : "What you need"}
              </span>
            </div>
            <div className="flex flex-wrap gap-1.5">
              {toolsOrIngredients.map((item, idx) => (
                <span
                  key={`${item}-${idx}`}
                  className="rounded-xl border border-slate-700/80 bg-slate-900/90 px-2.5 py-1.5 text-xs font-medium text-slate-200"
                >
                  {item}
                </span>
              ))}
            </div>
          </div>
        )}
      </section>

      {/* Interactive Step Player (when steps exist) */}
      {Array.isArray(patch.steps) && patch.steps.length > 0 && (
        <StepPlayer steps={patch.steps} />
      )}
    </div>
  );
}
