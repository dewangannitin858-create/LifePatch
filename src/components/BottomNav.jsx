import { Bookmark, ShieldAlert, UtensilsCrossed, Wrench } from "lucide-react";

const TABS = [
  { id: "fix", label: "Fix", icon: Wrench },
  { id: "cook", label: "Cook", icon: UtensilsCrossed },
  { id: "ai", label: "Honest AI", icon: ShieldAlert },
  { id: "saved", label: "Saved", icon: Bookmark },
];

export default function BottomNav({ activeTab, onSelectTab, savedCount = 0 }) {
  return (
    <nav
      aria-label="Primary Navigation"
      className="fixed bottom-0 left-1/2 z-40 w-full max-w-md -translate-x-1/2 border-t border-slate-800/90 bg-[#0B0F17]/95 backdrop-blur-lg safe-bottom-nav"
    >
      <div className="grid grid-cols-4 gap-1 px-2 pt-1.5">
        {TABS.map((tab) => {
          const Icon = tab.icon;
          const isActive = activeTab === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => onSelectTab(tab.id)}
              className={`relative flex min-h-[54px] flex-col items-center justify-center gap-1 rounded-2xl px-1 py-1.5 text-[11px] font-semibold transition-all active:scale-95 ${
                isActive
                  ? "bg-emerald-500/15 text-emerald-400"
                  : "text-slate-400 hover:bg-slate-800/60 hover:text-slate-200"
              }`}
            >
              <div className="relative">
                <Icon
                  className={`h-5 w-5 ${
                    isActive ? "stroke-[2.4]" : "stroke-[1.9]"
                  }`}
                />
                {tab.id === "saved" && savedCount > 0 && (
                  <span className="absolute -right-2.5 -top-1.5 flex h-4 min-w-[16px] items-center justify-center rounded-full bg-emerald-500 px-1 text-[10px] font-bold text-slate-950">
                    {savedCount > 99 ? "99+" : savedCount}
                  </span>
                )}
              </div>
              <span>{tab.label}</span>
            </button>
          );
        })}
      </div>
    </nav>
  );
}
