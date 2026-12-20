import { useState } from "react";
import { AuthModal } from "./components/AuthModal.tsx";
import { Footer } from "./components/Footer.tsx";
import { Navbar } from "./components/Navbar.tsx";
import { setAuthToken } from "./lib/api.ts";
import { AboutPage } from "./pages/AboutPage.tsx";
import { ContactPage } from "./pages/ContactPage.tsx";
import { DashboardPage } from "./pages/DashboardPage.tsx";
import { HistoryPage } from "./pages/HistoryPage.tsx";
import { HomePage } from "./pages/HomePage.tsx";
import { ProfilePage } from "./pages/ProfilePage.tsx";
import { ScannerPage } from "./pages/ScannerPage.tsx";
import type { PageRoute, SampleProduceItem, UserProfile } from "./types.ts";

export default function App() {
  const [currentPage, setCurrentPage] = useState<PageRoute>("home");
  const [user, setUser] = useState<UserProfile | null>(null);
  const [authModalMode, setAuthModalMode] = useState<"login" | "register" | null>(null);
  const [initialSampleKey, setInitialSampleKey] = useState<SampleProduceItem["key"] | null>(null);

  const handleNavigate = (page: PageRoute) => {
    if (page === "profile" && !user) {
      setAuthModalMode("login");
      return;
    }
    setCurrentPage(page);
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  const handleLaunchSample = (sampleKey: SampleProduceItem["key"]) => {
    setInitialSampleKey(sampleKey);
    setCurrentPage("scanner");
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  const handleLogout = () => {
    setAuthToken(null);
    setUser(null);
    setCurrentPage("home");
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  return (
    <div className="min-h-screen flex flex-col bg-white text-[#122119]">
      <Navbar
        currentPage={currentPage}
        onNavigate={handleNavigate}
        user={user}
        onOpenAuth={(mode) => setAuthModalMode(mode)}
      />

      <main className="flex-1">
        {currentPage === "home" && (
          <HomePage
            onNavigate={handleNavigate}
            onLaunchSample={handleLaunchSample}
          />
        )}

        {currentPage === "scanner" && (
          <ScannerPage
            user={user}
            initialSampleKey={initialSampleKey}
            onConsumeInitialSample={() => setInitialSampleKey(null)}
            onOpenAuth={(mode) => setAuthModalMode(mode)}
            onNavigate={handleNavigate}
          />
        )}

        {currentPage === "dashboard" && (
          <DashboardPage
            user={user}
            onOpenAuth={(mode) => setAuthModalMode(mode)}
            onNavigate={handleNavigate}
          />
        )}

        {currentPage === "history" && (
          <HistoryPage
            user={user}
            onOpenAuth={(mode) => setAuthModalMode(mode)}
            onNavigate={handleNavigate}
          />
        )}

        {currentPage === "about" && <AboutPage />}

        {currentPage === "contact" && <ContactPage />}

        {currentPage === "profile" && user && (
          <ProfilePage
            user={user}
            onUserUpdated={(updated) => setUser(updated)}
            onLogout={handleLogout}
          />
        )}
      </main>

      <Footer onNavigate={handleNavigate} />

      {authModalMode && (
        <AuthModal
          mode={authModalMode}
          onModeChange={(nextMode) => setAuthModalMode(nextMode)}
          onClose={() => setAuthModalMode(null)}
          onAuthenticated={(signedInUser) => {
            setUser(signedInUser);
            setAuthModalMode(null);
          }}
        />
      )}
    </div>
  );
}
