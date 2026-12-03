import { useState, useEffect } from "react";
import SplashView from "./components/SplashView";
import AuthView from "./components/AuthView";
import BriefingView from "./components/BriefingView";
import ProductTour from "./components/ProductTour";
import Sidebar from "./components/Sidebar";
import DashboardView from "./components/DashboardView";
import AnalyzerView from "./components/AnalyzerView";
import HistoryView from "./components/HistoryView";
import IntelligenceView from "./components/IntelligenceView";
import SettingsView from "./components/SettingsView";
import BrowserShieldView from "./components/BrowserShieldView";
import GmailExtensionView from "./components/GmailExtensionView";
import { Scan } from "./types";
import { Menu, Compass } from "lucide-react";
import { 
  auth, 
  isDummy, 
  logoutUser, 
  verifyFirestoreConnectivity, 
  saveScanToFirestore, 
  listenUserScansFromFirestore,
  deleteScanFromFirestore
} from "./firebase";
import { createOrUpdateUserProfile } from "./services/userProfile";
import { onAuthStateChanged } from "firebase/auth";
import { motion, AnimatePresence } from "motion/react";

export default function App() {
  const [viewState, setViewState] = useState<"splash" | "auth" | "briefing" | "app">("splash");
  const [targetState, setTargetState] = useState<"auth" | "briefing">("auth");
  const [isSplashDone, setIsSplashDone] = useState(false);
  const [user, setUser] = useState<any>(null);
  const [currentTab, setCurrentTab] = useState<string>("dashboard");
  const [scans, setScans] = useState<Scan[]>([]);
  const [hasApiKey, setHasApiKey] = useState(false);
  const [tourOpen, setTourOpen] = useState(false);
  
  // Selected scan for full audit popup overlay details
  const [selectedScan, setSelectedScan] = useState<Scan | null>(null);
  
  // Responsive sidebar for mobile structures
  const [sidebarOpen, setSidebarOpen] = useState(false);

  useEffect(() => {
    if (isSplashDone) {
      setViewState(targetState);
    }
  }, [isSplashDone, targetState]);

  // Read active credential bypass sessions and historical diagnostics logs on mount
  useEffect(() => {
    // 1. Check for local simulated offline user
    if (isDummy) {
      const offlineUser = localStorage.getItem("karnakavach_offline_user");
      if (offlineUser) {
        try {
          setUser(JSON.parse(offlineUser));
          setTargetState("briefing");
        } catch {
          localStorage.removeItem("karnakavach_offline_user");
        }
      }
    }

    // 2. Setup Firebase auth synchronization if live database is enabled
    if (auth) {
      const unsubscribeAuth = onAuthStateChanged(auth, (firebaseUser) => {
        if (firebaseUser) {
          setUser({
            uid: firebaseUser.uid,
            email: firebaseUser.email,
            displayName: firebaseUser.displayName || firebaseUser.email?.split("@")[0].toUpperCase() || "Agent",
            photoURL: firebaseUser.photoURL || "https://lh3.googleusercontent.com/aida-public/AB6AXuD1Ub2i2kPA6x2n7uX3sac_HUxPuuPihELkEtU_WDJXZNfoamkbzL_p3-6VgkiA7KLESmH8fS2hcP5SZURTILu0JNUXpTN4W8D6CvwlzXXyCNIcI0iKH6HhpmNnmqup9C1GHLT5GvBiN_9sQFTI6cPxM57gajYoJ8mb9mSPeroIB4UskVCf7GcXPdv2o_snyjME8SsNVW2eiE1DkoaKSy8jrfyBcxzUZlQDoAiJO-5JhinWdxR5jnf1ss8Q7bKAXOsKD8tBaQj4v5lo",
            emailVerified: firebaseUser.emailVerified
          });
          setTargetState("briefing");
          // Ensure user profile exists and lastLoginAt is current on session restore
          createOrUpdateUserProfile(firebaseUser);
        } else {
          setTargetState("auth");
        }
      });
      verifyFirestoreConnectivity();
      return () => unsubscribeAuth();
    }

  }, []);

  // Check the backend independently of the Firebase subscription cleanup above.
  useEffect(() => {
    fetch("/api/status")
      .then((res) => {
        if (!res.ok) throw new Error("Backend status unavailable");
        return res.json();
      })
      .then((data) => {
        if (data.hasApiKey) {
          setHasApiKey(true);
        }
      })
      .catch(() => {
        console.warn("Status probe unreachable. Defaulting to sandbox simulation.");
      });
  }, []);

  // Sync scans dynamically with Auth states (Firestore vs Local Storage)
  useEffect(() => {
    if (!user) {
      setScans([]);
      return;
    }

    if (isDummy) {
      const savedScans = localStorage.getItem(`karnakavach_scans_${user.uid}`) || localStorage.getItem("karnakavach_scans");
      if (savedScans) {
        try {
          setScans(JSON.parse(savedScans));
        } catch {
          console.error("Corrupted local scans storage logs.");
        }
      } else {
        setScans([]);
      }
      return;
    }

    // Live reactive database listener (complying with Zero Trust enforcer rules)
    const unsubscribeScans = listenUserScansFromFirestore(
      user.uid,
      (userScans) => {
        setScans(userScans);
      },
      (error) => {
        console.error("Subcription database tracking failure:", error);
      }
    );

    return () => unsubscribeScans();
  }, [user]);

  // Synchronize system settings
  useEffect(() => {
    const applySettings = () => {
      const saved = localStorage.getItem("karnakavach_settings");
      if (saved) {
         try {
           const parsed = JSON.parse(saved);
           if (parsed.theme === "light") {
             document.documentElement.setAttribute("data-theme", "light");
           } else if (parsed.theme === "dark") {
             document.documentElement.removeAttribute("data-theme");
           } else {
             if (window.matchMedia && window.matchMedia('(prefers-color-scheme: light)').matches) {
               document.documentElement.setAttribute("data-theme", "light");
             } else {
               document.documentElement.removeAttribute("data-theme");
             }
           }
         } catch(e) {}
      } else {
        document.documentElement.removeAttribute("data-theme");
      }
    };
    
    applySettings();
    window.addEventListener("karnakavach_settings_updated", applySettings);
    return () => window.removeEventListener("karnakavach_settings_updated", applySettings);
  }, []);

  const handleAuthSuccess = (authenticatedUser: any) => {
    setUser(authenticatedUser);
    setViewState("briefing");
  };

  const handleEnterApp = () => {
    setCurrentTab("dashboard");
    setViewState("app");
  };

  const handleLogout = async () => {
    await logoutUser();
    setUser(null);
    setTourOpen(false);
    setViewState("auth");
    setSidebarOpen(false);
  };

  // The tour opens automatically every time an operator reaches the desk.
  // It pauses on the welcome card and only closes through Finish or Skip.
  useEffect(() => {
    if (viewState !== "app") return;
    const timer = window.setTimeout(() => setTourOpen(true), 700);
    return () => window.clearTimeout(timer);
  }, [viewState]);

  const closeTour = () => setTourOpen(false);

  const handleNewScanResult = async (newScan: Scan) => {
    console.log("[KarnaKavach] handleNewScanResult called. Scan:", newScan?.id, "| User:", user?.uid, "| isDummy:", isDummy);

    if (!user) {
      console.warn("[KarnaKavach] No authenticated user — scan not saved.");
      return;
    }

    // Check if user disabled saving history
    const saved = localStorage.getItem("karnakavach_settings");
    let shouldSaveHistory = true;
    let shouldNotify = true;
    
    if (saved) {
       try {
         const parsed = JSON.parse(saved);
         if (parsed.saveHistory === false) shouldSaveHistory = false;
         if (parsed.notifications === false) shouldNotify = false;
       } catch(e) {}
    }

    if (shouldNotify && newScan.riskLevel === "HIGH" && 'Notification' in window && Notification.permission === "granted") {
      new Notification("High Risk Phishing Detected!", {
        body: `Threat detected from ${newScan.sender}`,
        icon: "/favicon.ico"
      });
    }

    if (!shouldSaveHistory) {
      // Do not persist this scan, just add to local state
      setScans(prev => [newScan, ...prev]);
      return;
    }

    // Always update local state immediately so history tab shows the scan right away
    setScans(prev => [newScan, ...prev]);

    if (isDummy) {
      // Also persist to localStorage in offline/demo mode
      const updated = [newScan, ...scans];
      localStorage.setItem(`karnakavach_scans_${user.uid}`, JSON.stringify(updated));
      localStorage.setItem("karnakavach_scans", JSON.stringify(updated));
    } else {
      console.log("[KarnaKavach] Attempting Firestore save for scan:", newScan.id, "user:", user.uid);
      try {
        await saveScanToFirestore(user.uid, newScan);
        console.log("[KarnaKavach] Firestore save completed for scan:", newScan.id);
      } catch (error) {
        console.error("[KarnaKavach] Firestore save failed, falling back to localStorage:", error);
        // Keep in local state even if Firestore write failed — persist to localStorage as fallback
        const fallback = [newScan, ...scans];
        localStorage.setItem(`karnakavach_scans_${user.uid}`, JSON.stringify(fallback));
        localStorage.setItem("karnakavach_scans", JSON.stringify(fallback));
      }
    }
  };

  const handleClearHistory = () => {
    setScans([]);
    if (user) {
      localStorage.removeItem(`karnakavach_scans_${user.uid}`);
    }
    localStorage.removeItem("karnakavach_scans");
  };

  const handleDeleteScan = async (scanId: string) => {
    console.log("[KarnaKavach] Deleting scan:", scanId);
    
    // Update local state first
    setScans(prev => prev.filter(s => s.id !== scanId));

    if (isDummy) {
      const updated = scans.filter(s => s.id !== scanId);
      if (user) {
        localStorage.setItem(`karnakavach_scans_${user.uid}`, JSON.stringify(updated));
      }
      localStorage.setItem("karnakavach_scans", JSON.stringify(updated));
    } else {
      try {
        await deleteScanFromFirestore(scanId);
      } catch (error) {
        console.error("[KarnaKavach] Firestore delete failed:", error);
      }
    }
  };

  const handleReAnalyze = async (scan: Scan, engine: "ai" | "ml" | "hybrid") => {
    console.log("[KarnaKavach] Re-analyzing scan:", scan.id, "using engine:", engine);
    let url = "/api/hybrid-analyze";
    if (engine === "ai") url = "/api/analyze";
    if (engine === "ml") url = "/api/ml-analyze";

    const savedSettingsStr = localStorage.getItem("karnakavach_settings");
    let sensitivity = "Medium";
    if (savedSettingsStr) {
      try {
        sensitivity = JSON.parse(savedSettingsStr).sensitivity || "Medium";
      } catch {}
    }

    const response = await fetch(url, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        sender: scan.sender,
        subject: scan.subject,
        body: scan.body,
        replyTo: scan.replyTo || "",
        attachments: scan.attachments || [],
        sensitivity,
        model: "gemini-2.5-flash"
      })
    });

    if (!response.ok) {
      throw new Error(await response.text());
    }

    const data = await response.json();
    
    const updatedScan: Scan = {
      ...scan,
      riskScore: data.riskScore ?? (data.verdict === "Phishing" ? 85 : 10),
      riskLevel: data.riskLevel ?? (data.verdict === "Phishing" ? "HIGH" : "LOW"),
      summary: data.summary || data.explanation || "",
      confidence: data.confidence || 90,
      threatVectors: data.threatVectors || [],
      threatCategory: data.threatCategory || "General Phishing",
      engine: engine === "ai" ? "Gemini AI" : engine === "ml" ? "Machine Learning" : "Hybrid",
      urlAnalysis: data.urlAnalysis || data.urlAnalyses || [],
      recommendations: data.recommendations || []
    };

    setScans(prev => prev.map(s => s.id === scan.id ? updatedScan : s));

    if (!isDummy && user) {
      await saveScanToFirestore(user.uid, updatedScan);
    } else {
      const updated = scans.map(s => s.id === scan.id ? updatedScan : s);
      if (user) {
        localStorage.setItem(`karnakavach_scans_${user.uid}`, JSON.stringify(updated));
      }
      localStorage.setItem("karnakavach_scans", JSON.stringify(updated));
    }
  };

  return (
    <div className="bg-background text-on-surface min-h-screen font-sans flex flex-col justify-between overflow-x-hidden relative select-none antialiased selection:bg-primary-container/20 selection:text-primary-fixed-dim">
      
      <AnimatePresence mode="wait">
        {/* Cinematic splash greeting intro */}
        {viewState === "splash" && (
          <motion.div
            key="splash"
            initial={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.6 }}
            className="fixed inset-0 z-50 h-full w-full"
          >
            <SplashView onComplete={() => setIsSplashDone(true)} />
          </motion.div>
        )}

        {/* Cyber-Secure Credentials Sign-In */}
        {viewState === "auth" && (
          <motion.div
            key="auth"
            initial={{ opacity: 0, scale: 0.98 }}
            animate={{ opacity: 1, scale: 1 }}
            exit={{ opacity: 0, scale: 0.98 }}
            transition={{ duration: 0.6, ease: "easeOut" }}
            className="min-h-screen flex items-center justify-center relative bg-background overflow-hidden p-6"
          >
            {/* Background cyber radial glow */}
            <div className="absolute inset-0 z-0 opacity-30 mix-blend-screen pointer-events-none bg-radial-gradient" style={{ backgroundImage: "radial-gradient(circle at 50% 50%, rgba(127, 224, 193, 0.12) 0%, transparent 60%)" }} />
            <AuthView onAuthSuccess={handleAuthSuccess} />
          </motion.div>
        )}

        {/* Feature briefing — the page that introduces the platform */}
        {viewState === "briefing" && (
          <motion.div
            key="briefing"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0, scale: 0.99 }}
            transition={{ duration: 0.5, ease: "easeOut" }}
            className="min-h-screen w-full"
          >
            <BriefingView user={user} onEnter={handleEnterApp} onLogout={handleLogout} />
          </motion.div>
        )}

        {/* Master Connected Commander Dashboard App */}
        {viewState === "app" && (
          <motion.div
            key="app"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ duration: 0.5 }}
            className="min-h-screen flex w-full h-full relative"
          >
            
            {/* Large screen left sidebar drawer */}
            <aside id="desktop-sidebar" className="hidden lg:block w-64 shrink-0 fixed left-0 top-0 h-screen z-40 bg-surface-container-lowest/20 backdrop-blur-2xl border-r border-outline-variant/15 shadow-2xl shadow-background">
              <Sidebar 
                currentTab={currentTab} 
                setCurrentTab={setCurrentTab} 
                user={user} 
                onLogout={handleLogout} 
                onStartTour={() => setTourOpen(true)}
              />
            </aside>

            {/* Responsive mobile sidebar slide-over container */}
            <AnimatePresence>
              {sidebarOpen && (
                <div id="mobile-sidebar-backdrop" className="fixed inset-0 z-50 lg:hidden flex">
                  {/* Backdrop overlay */}
                  <motion.div
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 0.5 }}
                    exit={{ opacity: 0 }}
                    onClick={() => setSidebarOpen(false)}
                    className="fixed inset-0 bg-black/80 backdrop-blur-sm"
                  />
                  
                  {/* Sidebar body slide-in */}
                  <motion.div
                    initial={{ x: "-100%" }}
                    animate={{ x: 0 }}
                    exit={{ x: "-100%" }}
                    transition={{ type: "spring", bounce: 0.1, duration: 0.5 }}
                    className="relative w-64 bg-background border-r border-outline-variant/15 h-full z-10 flex flex-col shadow-2xl"
                  >
                    <Sidebar 
                      currentTab={currentTab} 
                      setCurrentTab={(tab) => {
                        setCurrentTab(tab);
                        setSidebarOpen(false);
                      }} 
                      user={user} 
                      onLogout={handleLogout} 
                      onStartTour={() => {
                        setSidebarOpen(false);
                        setTourOpen(true);
                      }}
                    />
                  </motion.div>
                </div>
              )}
            </AnimatePresence>

            {/* Main right container page canvas */}
            <div id="main-canvas" className="flex-1 flex flex-col min-h-screen w-full lg:pl-64">
              
              {/* Dynamic TopAppBar Header */}
              <header id="top-bar" className="sticky top-0 w-full z-30 bg-background/85 backdrop-blur-xl border-b border-outline-variant/40 flex justify-between items-center px-5 md:px-8 h-16 shrink-0">
                <div className="flex items-center gap-4 min-w-0">
                  {/* Mobile sidebar trigger burger button */}
                  <button
                    id="tour-mobile-nav"
                    onClick={() => setSidebarOpen(true)}
                    className="lg:hidden grid h-8 w-8 place-items-center rounded-md border border-outline-variant text-on-surface-variant transition-colors hover:border-signal/50 hover:text-signal cursor-pointer"
                    aria-label="Open navigation"
                  >
                    <Menu className="w-4 h-4" />
                  </button>

                  <div className="flex items-center gap-2.5 min-w-0">
                    <span className="hidden font-mono text-[9px] uppercase tracking-[0.24em] text-outline sm:block">
                      Desk
                    </span>
                    <span className="hidden text-outline/40 sm:block">/</span>
                    <h1 className="font-display text-[11px] font-extrabold uppercase tracking-[0.18em] text-on-surface truncate">
                      {currentTab}
                    </h1>
                  </div>
                </div>

                <div className="flex items-center gap-2.5 select-none">
                  <button
                    onClick={() => setTourOpen(true)}
                    className="hidden sm:inline-flex items-center gap-1.5 rounded-md border border-outline-variant px-3 py-1.5 font-mono text-[9px] font-bold uppercase tracking-[0.16em] text-on-surface-variant transition-colors hover:border-signal/50 hover:text-signal"
                  >
                    <Compass className="h-3.5 w-3.5" />
                    Tour
                  </button>

                  <div className="hidden md:inline-flex items-center gap-2 rounded-md border border-mint/25 bg-mint/[0.06] px-3 py-1.5 font-mono text-[9px] font-bold uppercase tracking-[0.18em] text-mint">
                    <span className="h-1.5 w-1.5 rounded-full bg-mint animate-blink" />
                    {hasApiKey ? "AI uplink armed" : "ML-only mode"}
                  </div>

                  {/* Mini profile avatar */}
                  <button
                    onClick={() => setCurrentTab("settings")}
                    className="rounded-full transition-transform hover:scale-105"
                    aria-label="Open settings"
                  >
                    <img
                      alt={user?.displayName || "Agent"}
                      className="w-8 h-8 rounded-full border border-outline-variant object-cover"
                      src={user?.photoURL || "https://lh3.googleusercontent.com/aida-public/AB6AXuC6pR8x-Hg55tyg5VXTrJ3c6nmf8IBH3W20g3rEiMjvFw1fdjUAzwQ4ffFge0wR47BoYTy7sdSpOzjnTLFuuAJsCMx36GKqwF5YEIFIPfPneSNUgNbElSSBjlMKz4BYdR2iix6XAMmM7vL8rJ0yLQ-KunzDsdhzjNMPQaNBJyufZoGgnRvIQp4PN1mjMwkdY08d-zfR2rMiur8wGAQvg2axeN21sg0VU9WqnQSJZJy9awebSkLlEWfgt5yLSuDXOmR7XhNlG_9_TTyh"}
                    />
                  </button>
                </div>
              </header>

              {/* Central Contents Stage Area */}
              <main id="content-stage" className="flex-1 p-6 md:p-10 select-none max-w-[1440px] mx-auto w-full">
                <AnimatePresence mode="wait">
                  <motion.div
                    key={currentTab}
                    initial={{ opacity: 0, y: 10 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: -10 }}
                    transition={{ duration: 0.35 }}
                    className="w-full h-full"
                  >
                    {currentTab === "dashboard" && (
                      <DashboardView 
                        scans={scans} 
                        onSelectScan={(scan) => {
                          setSelectedScan(scan);
                          setCurrentTab("intelligence");
                        }}
                        onInitiateScanMail={() => setCurrentTab("analyzer")}
                        userId={user?.uid}
                        userName={user?.displayName || user?.email}
                        onStartTour={() => setTourOpen(true)}
                      />
                    )}
                    {currentTab === "analyzer" && (
                      <AnalyzerView 
                        onScanComplete={handleNewScanResult} 
                        onRequestOpenSettings={() => setCurrentTab("settings")}
                        userId={user?.uid}
                      />
                    )}
                    {currentTab === "history" && (
                      <HistoryView 
                        scans={scans} 
                        onSelectScan={(scan) => {
                          setSelectedScan(scan);
                          setCurrentTab("intelligence");
                        }}
                        onClearHistory={handleClearHistory}
                        onDeleteScan={handleDeleteScan}
                        onReAnalyze={handleReAnalyze}
                      />
                    )}
                    {currentTab === "intelligence" && <IntelligenceView scan={selectedScan || scans[0] || null} user={user} />}
                    {currentTab === "browser-shield" && (
                      <BrowserShieldView onOpenAnalyzer={() => setCurrentTab("analyzer")} />
                    )}
                    {currentTab === "gmail-extension" && (
                      <GmailExtensionView
                        onOpenAnalyzer={() => setCurrentTab("analyzer")}
                        onOpenBrowserShield={() => setCurrentTab("browser-shield")}
                      />
                    )}
                    {currentTab === "settings" && (
                      <SettingsView user={user} hasApiKey={hasApiKey} />
                    )}
                  </motion.div>
                </AnimatePresence>
              </main>

            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {viewState === "app" && (
        <ProductTour
          open={tourOpen}
          currentTab={currentTab}
          onNavigate={setCurrentTab}
          onClose={closeTour}
        />
      )}
    </div>
  );
}
