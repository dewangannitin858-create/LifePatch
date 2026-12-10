const KEYS = {
  SAVED_PATCHES: "lifepatch_saved_v1",
  KITCHEN_SETUP: "lifepatch_kitchen_v1",
  RECENT_AI: "lifepatch_recent_ai_v1",
};

export const DEFAULT_KITCHEN_GEAR = ["Electric Kettle", "One Pan"];

export const KITCHEN_GEAR_OPTIONS = [
  { id: "Electric Kettle", label: "Kettle", emoji: "🫖" },
  { id: "Induction", label: "Induction", emoji: "⚡" },
  { id: "Gas Stove", label: "Gas Stove", emoji: "🔥" },
  { id: "One Pan", label: "One Pan", emoji: "🍳" },
  { id: "Microwave", label: "Microwave", emoji: "📦" },
  { id: "No-Cook", label: "No-Cook Only", emoji: "🥣" },
];

function safeParse(raw, fallback) {
  if (!raw) return fallback;
  try {
    return JSON.parse(raw);
  } catch {
    return fallback;
  }
}

export function getSavedPatches() {
  if (typeof window === "undefined") return [];
  const list = safeParse(window.localStorage.getItem(KEYS.SAVED_PATCHES), []);
  return Array.isArray(list) ? list : [];
}

export function isPatchSaved(patchId) {
  if (!patchId) return false;
  return getSavedPatches().some((item) => item.id === patchId);
}

export function toggleSavePatch(patch) {
  if (typeof window === "undefined" || !patch?.id) return [];
  const current = getSavedPatches();
  const exists = current.some((item) => item.id === patch.id);
  const next = exists
    ? current.filter((item) => item.id !== patch.id)
    : [{ ...patch, savedAt: Date.now() }, ...current].slice(0, 50);
  try {
    window.localStorage.setItem(KEYS.SAVED_PATCHES, JSON.stringify(next));
  } catch {
    // Ignore quota errors cleanly
  }
  return next;
}

export function removeSavedPatch(patchId) {
  if (typeof window === "undefined") return [];
  const next = getSavedPatches().filter((item) => item.id !== patchId);
  try {
    window.localStorage.setItem(KEYS.SAVED_PATCHES, JSON.stringify(next));
  } catch {
    // Ignore quota errors cleanly
  }
  return next;
}

export function getKitchenSetup() {
  if (typeof window === "undefined") return DEFAULT_KITCHEN_GEAR;
  const gear = safeParse(
    window.localStorage.getItem(KEYS.KITCHEN_SETUP),
    DEFAULT_KITCHEN_GEAR
  );
  return Array.isArray(gear) && gear.length > 0 ? gear : DEFAULT_KITCHEN_GEAR;
}

export function saveKitchenSetup(gearList) {
  if (typeof window === "undefined") return gearList;
  const clean = Array.isArray(gearList) ? gearList : DEFAULT_KITCHEN_GEAR;
  try {
    window.localStorage.setItem(KEYS.KITCHEN_SETUP, JSON.stringify(clean));
  } catch {
    // Ignore quota errors cleanly
  }
  return clean;
}

export function getRecentAiPatches() {
  if (typeof window === "undefined") return [];
  const list = safeParse(window.localStorage.getItem(KEYS.RECENT_AI), []);
  return Array.isArray(list) ? list : [];
}

export function pushRecentAiPatch(patch) {
  if (typeof window === "undefined" || !patch?.id) return [];
  const current = getRecentAiPatches().filter((item) => item.id !== patch.id);
  const next = [patch, ...current].slice(0, 6);
  try {
    window.localStorage.setItem(KEYS.RECENT_AI, JSON.stringify(next));
  } catch {
    // Ignore quota errors cleanly
  }
  return next;
}
