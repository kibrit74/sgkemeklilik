import React, { lazy, Suspense, useState, useEffect } from "react";
import { useRouter } from "./hooks/useRouter";
import { Header } from "./components/Header";
import { Footer } from "./components/Footer";
import { ErrorBoundary } from "./components/ErrorBoundary";
import { AuthModal } from "./components/AuthModal";

// Lazy-loaded pages
const LandingPage = lazy(() =>
  import("./components/Landing/LandingPage").then((module) => ({ default: module.LandingPage }))
);
const CalculatorPage = lazy(() =>
  import("./components/Calculator/CalculatorPage").then((module) => ({ default: module.CalculatorPage }))
);
const ChatPage = lazy(() =>
  import("./components/Chat/ChatPage").then((module) => ({ default: module.ChatPage }))
);
const KvkkPage = lazy(() =>
  import("./pages/KvkkPage").then((module) => ({ default: module.KvkkPage }))
);
const BasvuruPage = lazy(() =>
  import("./pages/BasvuruPage").then((module) => ({ default: module.BasvuruPage }))
);
const LoginPage = lazy(() =>
  import("./pages/LoginPage").then((module) => ({ default: module.LoginPage }))
);
const HistoryPage = lazy(() =>
  import("./components/Calculator/HistoryPage").then((module) => ({ default: module.HistoryPage }))
);
const DashboardPage = lazy(() =>
  import("./components/Dashboard/DashboardPage").then((module) => ({ default: module.DashboardPage }))
);

function App() {
  const { path, navigate } = useRouter();
  const [sessionUser, setSessionUser] = useState(null);
  const [isLoginOpen, setIsLoginOpen] = useState(false);

  useEffect(() => {
    let isMounted = true;
    fetch("/api/me")
      .then((response) => response.json())
      .then((data) => {
        if (isMounted) setSessionUser(data.user || null);
      })
      .catch(() => {
        if (isMounted) setSessionUser(null);
      });
    return () => {
      isMounted = false;
    };
  }, []);

  const handleLogout = async () => {
    await fetch("/auth/logout", { method: "POST" }).catch(() => null);
    localStorage.removeItem("vesta_current_user");
    setSessionUser(null);
    navigate(null, "/");
  };

  const getPageName = () => {
    if (path.startsWith("/chat")) return "chat";
    if (path.startsWith("/app")) return "app";
    if (path.startsWith("/login")) return "login";
    if (path.startsWith("/kvkk")) return "kvkk";
    if (path.startsWith("/basvuru")) return "basvuru";
    if (path.startsWith("/dashboard")) return "dashboard";
    if (path.startsWith("/history")) return "dashboard";
    return "landing";
  };

  const page = getPageName();
  const userEmail = sessionUser?.email || "";

  return (
    <ErrorBoundary>
      <Header 
        currentPage={page} 
        onNavigate={navigate} 
        user={userEmail}
        onLogout={handleLogout}
        onOpenLogin={() => setIsLoginOpen(true)}
      />
      <main>
        <Suspense fallback={
          <div className="page-loader-container" aria-live="polite" aria-busy="true">
            <div className="page-loader-spinner"></div>
            <p>Sayfa yükleniyor...</p>
          </div>
        }>
          {page === "landing" && <LandingPage onNavigate={navigate} user={userEmail} />}
          {page === "app" && <CalculatorPage user={userEmail} onOpenLogin={() => setIsLoginOpen(true)} />}
          {page === "login" && <LoginPage />}
          {page === "chat" && <ChatPage />}
          {page === "kvkk" && <KvkkPage />}
          {page === "basvuru" && <BasvuruPage user={userEmail} onOpenLogin={() => setIsLoginOpen(true)} />}
          {page === "dashboard" && <DashboardPage user={sessionUser} onNavigate={navigate} onOpenLogin={() => setIsLoginOpen(true)} />}
          {page === "history" && <HistoryPage user={userEmail} onNavigate={navigate} />}
        </Suspense>
      </main>
      {page !== "chat" && page !== "login" && <Footer onNavigate={navigate} />}

      <AuthModal 
        isOpen={isLoginOpen} 
        onClose={() => setIsLoginOpen(false)} 
      />
    </ErrorBoundary>
  );
}

export default App;
