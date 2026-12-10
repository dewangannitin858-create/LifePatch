import { useCallback, useEffect, useMemo, useState } from "react";
import {
  AlertTriangle,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Mic,
  MicOff,
  Pause,
  Play,
  RotateCcw,
  Timer,
  Volume2,
} from "lucide-react";
import { useVoiceControl } from "../hooks/useVoiceControl.js";

function formatClock(totalSeconds) {
  const mins = Math.floor(totalSeconds / 60);
  const secs = totalSeconds % 60;
  return `${String(mins).padStart(2, "0")}:${String(secs).padStart(2, "0")}`;
}

function playBeep() {
  if (typeof window === "undefined") return;
  const AudioCtx = window.AudioContext || window.webkitAudioContext;
  if (!AudioCtx) return;
  try {
    const ctx = new AudioCtx();
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = "sine";
    osc.frequency.setValueAtTime(880, ctx.currentTime);
    gain.gain.setValueAtTime(0.15, ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.45);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start();
    osc.stop(ctx.currentTime + 0.45);
  } catch {
    // Ignore audio context errors
  }
}

function normalizeStep(step, index) {
  const item = typeof step === "string" ? { instruction: step } : step || {};
  const durationSec = Number(item.durationSec ?? item.timerSeconds ?? 0);
  return {
    title:
      (typeof item.title === "string" && item.title.trim()) ||
      (typeof item.headline === "string" && item.headline.trim()) ||
      `Step ${index + 1}`,
    instruction:
      (typeof item.instruction === "string" && item.instruction.trim()) ||
      (typeof item.text === "string" && item.text.trim()) ||
      (typeof item.detail === "string" && item.detail.trim()) ||
      "Follow this step carefully.",
    warning: typeof item.warning === "string" ? item.warning.trim() : "",
    durationSec: Number.isFinite(durationSec) && durationSec > 0 ? durationSec : 0,
  };
}

export default function StepPlayer({ steps = [] }) {
  const [stepIndex, setStepIndex] = useState(0);
  const [voiceEnabled, setVoiceEnabled] = useState(false);

  const safeSteps = useMemo(
    () => (Array.isArray(steps) ? steps.map(normalizeStep) : []),
    [steps]
  );
  const currentStep = safeSteps[stepIndex] || null;

  const initialDuration = currentStep?.durationSec || 0;
  const [secondsLeft, setSecondsLeft] = useState(initialDuration);
  const [timerRunning, setTimerRunning] = useState(false);
  const [timerDone, setTimerDone] = useState(false);

  // Reset timer when step changes
  useEffect(() => {
    setSecondsLeft(currentStep?.durationSec || 0);
    setTimerRunning(false);
    setTimerDone(false);
  }, [stepIndex, currentStep?.durationSec]);

  // Reset index when steps array changes completely
  useEffect(() => {
    setStepIndex(0);
    setVoiceEnabled(false);
  }, [steps]);

  // Countdown ticker
  useEffect(() => {
    if (!timerRunning || secondsLeft <= 0) return undefined;
    const id = window.setInterval(() => {
      setSecondsLeft((prev) => {
        if (prev <= 1) {
          setTimerRunning(false);
          setTimerDone(true);
          playBeep();
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
    return () => window.clearInterval(id);
  }, [timerRunning, secondsLeft]);

  const handleNext = useCallback(() => {
    setStepIndex((prev) => (prev < safeSteps.length - 1 ? prev + 1 : prev));
  }, [safeSteps.length]);

  const handleBack = useCallback(() => {
    setStepIndex((prev) => (prev > 0 ? prev - 1 : prev));
  }, []);

  const handleStartTimer = useCallback(() => {
    if ((currentStep?.durationSec || 0) <= 0) return;
    setSecondsLeft((prev) => (prev === 0 ? currentStep.durationSec : prev));
    setTimerDone(false);
    setTimerRunning(true);
  }, [currentStep?.durationSec]);

  const handlePauseTimer = useCallback(() => {
    setTimerRunning(false);
  }, []);

  const handleResetTimer = useCallback(() => {
    setTimerRunning(false);
    setTimerDone(false);
    setSecondsLeft(currentStep?.durationSec || 0);
  }, [currentStep?.durationSec]);

  const spokenText = useMemo(() => {
    if (!currentStep) return "";
    const parts = [
      `Step ${stepIndex + 1} of ${safeSteps.length}. ${
        currentStep.title || `Step ${stepIndex + 1}`
      }.`,
      currentStep.instruction || "Follow this step carefully.",
    ];
    if (currentStep.warning) {
      parts.push(`Heads up: ${currentStep.warning}`);
    }
    return parts.join(" ");
  }, [currentStep, stepIndex, safeSteps.length]);

  const voice = useVoiceControl({
    enabled: voiceEnabled,
    textToSpeak: spokenText,
    onNext: handleNext,
    onBack: handleBack,
    onStartTimer: handleStartTimer,
    onPauseTimer: handlePauseTimer,
  });

  if (safeSteps.length === 0 || !currentStep) {
    return null;
  }

  const hasTimer = (currentStep.durationSec || 0) > 0;
  const progressPct = Math.round(((stepIndex + 1) / safeSteps.length) * 100);

  return (
    <div className="rounded-3xl border border-slate-800 bg-[#121926] p-4 shadow-xl">
      {/* Header: Step Progress + Hands-Free Voice Toggle */}
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <span className="text-xs font-bold uppercase tracking-wider text-emerald-400">
            Step {stepIndex + 1} of {safeSteps.length}
          </span>
          <div className="mt-1.5 h-1.5 w-32 overflow-hidden rounded-full bg-slate-800">
            <div
              className="h-full rounded-full bg-emerald-500 transition-all duration-300"
              style={{ width: `${progressPct}%` }}
            />
          </div>
        </div>

        <div className="flex items-center gap-2">
          {voice.hasSynthesis && (
            <button
              type="button"
              onClick={voice.repeatNow}
              title="Read step aloud"
              className="flex min-h-[42px] items-center gap-1.5 rounded-xl border border-slate-700 bg-slate-800/80 px-3 text-xs font-semibold text-slate-200 transition active:scale-95"
            >
              <Volume2 className="h-4 w-4 text-sky-400" />
              <span>Read</span>
            </button>
          )}

          {voice.supported && (
            <button
              type="button"
              onClick={() => setVoiceEnabled((prev) => !prev)}
              className={`flex min-h-[42px] items-center gap-1.5 rounded-xl border px-3 text-xs font-bold transition active:scale-95 ${
                voiceEnabled
                  ? "border-emerald-500/70 bg-emerald-500/20 text-emerald-300"
                  : "border-slate-700 bg-slate-800/80 text-slate-300"
              }`}
            >
              {voiceEnabled ? (
                <Mic className="h-4 w-4 animate-pulse text-emerald-400" />
              ) : (
                <MicOff className="h-4 w-4 text-slate-400" />
              )}
              <span>{voiceEnabled ? "Voice On" : "Hands-Free"}</span>
            </button>
          )}
        </div>
      </div>

      {/* Voice Command Hint Banner */}
      {voiceEnabled && (
        <div className="mt-3 flex items-center justify-between rounded-xl border border-emerald-500/30 bg-emerald-500/10 px-3 py-2 text-[11px] text-emerald-200">
          <span>
            {voice.hasRecognition
              ? voice.isListening
                ? 'Listening: say "Next", "Back", "Repeat", or "Start Timer"'
                : "Voice reading active (mic permission needed for commands)"
              : "Voice reading active (your browser doesn't support mic commands)"}
          </span>
          {voice.lastCommand && (
            <span className="ml-2 shrink-0 rounded-md bg-emerald-500/25 px-2 py-0.5 font-bold text-emerald-200">
              {voice.lastCommand}
            </span>
          )}
        </div>
      )}

      {/* Main Step Instruction */}
      <div className="mt-4 space-y-2.5">
        <h3 className="text-lg font-bold leading-snug text-white">
          {currentStep.title}
        </h3>
        <p className="text-[15px] leading-relaxed text-slate-200">
          {currentStep.instruction}
        </p>

        {currentStep.warning && (
          <div className="flex items-start gap-2 rounded-2xl border border-amber-500/30 bg-amber-500/10 p-3 text-xs leading-relaxed text-amber-200">
            <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-amber-400" />
            <span>{currentStep.warning}</span>
          </div>
        )}
      </div>

      {/* Built-in Step Countdown Timer */}
      {hasTimer && (
        <div className="mt-4 flex items-center justify-between gap-3 rounded-2xl border border-slate-700/80 bg-slate-900/90 p-3">
          <div className="flex items-center gap-2.5">
            <div
              className={`flex h-10 w-10 items-center justify-center rounded-xl ${
                timerDone
                  ? "bg-emerald-500/20 text-emerald-400"
                  : "bg-slate-800 text-sky-400"
              }`}
            >
              {timerDone ? (
                <CheckCircle2 className="h-5 w-5" />
              ) : (
                <Timer className="h-5 w-5" />
              )}
            </div>
            <div>
              <p className="font-mono text-xl font-extrabold tracking-tight text-white">
                {formatClock(secondsLeft)}
              </p>
              <p className="text-[11px] font-medium text-slate-400">
                {timerDone
                  ? "Timer finished!"
                  : timerRunning
                  ? "Counting down..."
                  : "Step timer ready"}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            {timerRunning ? (
              <button
                type="button"
                onClick={handlePauseTimer}
                className="flex min-h-[46px] items-center gap-1.5 rounded-xl bg-amber-500 px-4 text-xs font-bold text-slate-950 transition active:scale-95"
              >
                <Pause className="h-4 w-4" />
                <span>Pause</span>
              </button>
            ) : (
              <button
                type="button"
                onClick={handleStartTimer}
                className="flex min-h-[46px] items-center gap-1.5 rounded-xl bg-sky-500 px-4 text-xs font-bold text-slate-950 transition active:scale-95"
              >
                <Play className="h-4 w-4" />
                <span>{secondsLeft === 0 ? "Restart" : "Start Timer"}</span>
              </button>
            )}
            <button
              type="button"
              onClick={handleResetTimer}
              aria-label="Reset timer"
              className="flex min-h-[46px] w-[46px] items-center justify-center rounded-xl border border-slate-700 bg-slate-800 text-slate-300 transition active:scale-95"
            >
              <RotateCcw className="h-4 w-4" />
            </button>
          </div>
        </div>
      )}

      {/* Large Messy-Hands Navigation Controls */}
      <div className="mt-4 grid grid-cols-2 gap-3">
        <button
          type="button"
          onClick={handleBack}
          disabled={stepIndex === 0}
          className="flex min-h-[54px] items-center justify-center gap-2 rounded-2xl border border-slate-700 bg-slate-800/80 px-4 text-sm font-bold text-slate-200 transition active:scale-95 disabled:opacity-35"
        >
          <ChevronLeft className="h-5 w-5" />
          <span>Back</span>
        </button>

        {stepIndex < safeSteps.length - 1 ? (
          <button
            type="button"
            onClick={handleNext}
            className="flex min-h-[54px] items-center justify-center gap-2 rounded-2xl bg-emerald-500 px-4 text-sm font-bold text-slate-950 shadow-lg shadow-emerald-500/20 transition active:scale-95"
          >
            <span>Next Step</span>
            <ChevronRight className="h-5 w-5" />
          </button>
        ) : (
          <div className="flex min-h-[54px] items-center justify-center gap-2 rounded-2xl border border-emerald-500/40 bg-emerald-500/15 px-4 text-sm font-bold text-emerald-300">
            <CheckCircle2 className="h-5 w-5" />
            <span>Patch Complete</span>
          </div>
        )}
      </div>
    </div>
  );
}
