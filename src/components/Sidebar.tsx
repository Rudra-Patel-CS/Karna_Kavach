import {
  LayoutDashboard,
  Target,
  History,
  Sparkles,
  Settings,
  LogOut,
  Compass,
  ShieldCheck,
  ShieldAlert,
  Mail,
} from "lucide-react";

interface SidebarProps {
  currentTab: string;
  setCurrentTab: (tab: string) => void;
  user: any;
  onLogout: () => void;
  onStartTour?: () => void;
}

const MENU = [
  { id: "dashboard", label: "Dashboard", icon: LayoutDashboard },
  { id: "analyzer", label: "Analyzer", icon: Target },
  { id: "history", label: "Scan history", icon: History },
  { id: "intelligence", label: "Intelligence", icon: Sparkles },
  { id: "settings", label: "Settings", icon: Settings },
  { id: "gmail-extension", label: "Gmail Extension", icon: Mail },
  { id: "browser-shield", label: "Browser Shield", icon: ShieldAlert },
];

export default function Sidebar({ currentTab, setCurrentTab, user, onLogout, onStartTour }: SidebarProps) {
  return (
    <aside className="h-full w-full flex flex-col justify-between py-6 overflow-y-auto">
      <div>
        {/* Brand */}
        <div className="px-5 pb-6 border-b border-outline-variant/50">
          <div className="flex items-center gap-2.5">
            <div className="grid h-9 w-9 shrink-0 place-items-center rounded-md border border-signal/40 bg-signal/10">
              <ShieldCheck className="h-[18px] w-[18px] text-signal" />
            </div>
            <div className="min-w-0 leading-none">
              <p className="font-display text-[12px] font-extrabold tracking-[0.2em] text-on-surface">
                KARNA<span className="text-signal">_</span>KAVACH
              </p>
              <p className="mt-1.5 font-mono text-[8px] uppercase tracking-[0.22em] text-on-surface-variant">
                Phishing defence
              </p>
            </div>
          </div>
        </div>

        {/* Operator identity */}
        <div className="flex items-center gap-3 px-5 pt-5">
          <img
            alt={user?.displayName || "Operator"}
            className="h-9 w-9 rounded-full border border-outline-variant object-cover"
            src={user?.photoURL || "https://lh3.googleusercontent.com/aida-public/AB6AXuC6pR8x-Hg55tyg5VXTrJ3c6nmf8IBH3W20g3rEiMjvFw1fdjUAzwQ4ffFge0wR47BoYTy7sdSpOzjnTLFuuAJsCMx36GKqwF5YEIFIPfPneSNUgNbElSSBjlMKz4BYdR2iix6XAMmM7vL8rJ0yLQ-KunzDsdhzjNMPQaNBJyufZoGgnRvIQp4PN1mjMwkdY08d-zfR2rMiur8wGAQvg2axeN21sg0VU9WqnQSJZJy9awebSkLlEWfgt5yLSuDXOmR7XhNlG_9_TTyh"}
          />
          <div className="min-w-0 flex-1">
            <h2 className="truncate font-display text-[11px] font-bold uppercase tracking-[0.12em] text-on-surface">
              {user?.displayName || "Operative"}
            </h2>
            <p className="truncate font-mono text-[9px] tracking-wide text-on-surface-variant">
              {user?.email || "workspace"}
            </p>
          </div>
        </div>

        {/* Numbered nav */}
        <nav className="mt-6 flex flex-col gap-1 px-3" aria-label="Primary">
          {MENU.map((item, index) => {
            const Icon = item.icon;
            const active = currentTab === item.id;
            return (
              <button
                key={item.id}
                onClick={() => setCurrentTab(item.id)}
                className={`group flex items-center gap-3 rounded-md px-3 py-2.5 text-left transition-colors ${
                  active
                    ? "border border-signal/25 bg-signal/[0.07] text-signal"
                    : "border border-transparent text-on-surface-variant hover:border-outline-variant hover:bg-white/[0.02] hover:text-on-surface"
                }`}
                aria-current={active ? "page" : undefined}
              >
                <span
                  className={`w-4 shrink-0 font-mono text-[9px] tracking-[0.1em] ${
                    active ? "text-signal/80" : "text-outline/70"
                  }`}
                >
                  {String(index + 1).padStart(2, "0")}
                </span>
                <Icon className={`h-4 w-4 shrink-0 ${active ? "text-signal" : "text-outline group-hover:text-on-surface"}`} />
                <span className="truncate font-display text-[10.5px] font-bold uppercase tracking-[0.13em]">
                  {item.label}
                </span>
                {active && <span className="ml-auto h-1.5 w-1.5 shrink-0 rounded-full bg-signal" />}
              </button>
            );
          })}
        </nav>
      </div>

      {/* Footer controls */}
      <div className="mt-6 space-y-2 px-3">
        {onStartTour && (
          <button
            onClick={onStartTour}
            className="flex w-full items-center gap-3 rounded-md border border-outline-variant px-3 py-2.5 font-display text-[10.5px] font-bold uppercase tracking-[0.13em] text-on-surface-variant transition-colors hover:border-signal/50 hover:text-signal"
          >
            <Compass className="h-4 w-4 text-outline" />
            Replay tour
          </button>
        )}

        <div className="rounded-lg border border-mint/20 bg-mint/[0.04] px-3 py-2.5">
          <div className="flex items-center gap-2 font-mono text-[9px] font-bold uppercase tracking-[0.16em] text-mint">
            <span className="h-1.5 w-1.5 rounded-full bg-mint animate-blink" />
            Self-learning
          </div>
          <p className="mt-1.5 text-[10px] leading-relaxed text-on-surface-variant">
            Confident scans are folded back into the training pool automatically.
          </p>
        </div>

        <button
          onClick={onLogout}
          className="flex w-full items-center gap-3 rounded-md px-3 py-2.5 font-display text-[10.5px] font-bold uppercase tracking-[0.13em] text-on-surface-variant transition-colors hover:bg-error/10 hover:text-error"
        >
          <LogOut className="h-4 w-4 text-outline" />
          Terminate session
        </button>
      </div>
    </aside>
  );
}
