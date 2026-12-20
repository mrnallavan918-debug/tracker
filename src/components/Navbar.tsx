import { useState } from "react";
import { Menu, X } from "lucide-react";
import type { PageRoute, UserProfile } from "../types.ts";

interface NavbarProps {
  currentPage: PageRoute;
  onNavigate: (page: PageRoute) => void;
  user: UserProfile | null;
  onOpenAuth: (mode: "login" | "register") => void;
}

const NAV_ITEMS: Array<{ id: PageRoute; label: string }> = [
  { id: "scanner", label: "Scanner" },
  { id: "dashboard", label: "Dashboard" },
  { id: "history", label: "History" },
  { id: "about", label: "About" },
  { id: "contact", label: "Contact" },
];

export function Navbar({ currentPage, onNavigate, user, onOpenAuth }: NavbarProps) {
  const [mobileOpen, setMobileOpen] = useState(false);

  const handleNav = (page: PageRoute) => {
    setMobileOpen(false);
    onNavigate(page);
  };

  const firstName = user ? user.name.trim().split(/\s+/)[0] : "";

  return (
    <header className="sticky top-0 z-40 bg-white/95 backdrop-blur-md border-b border-[#dce6e0]">
      <div className="max-w-[1200px] mx-auto px-6 h-16 flex items-center justify-between gap-8">
        {/* Zone 1: Single-line brand wordmark */}
        <button
          type="button"
          onClick={() => handleNav("home")}
          className="font-display text-lg font-bold tracking-tight text-[#122119] hover:text-[#15803d] transition-colors whitespace-nowrap shrink-0"
        >
          Fresh Tracker AI
        </button>

        {/* Zone 2: 5 concise single-line text links */}
        <nav className="hidden md:flex items-center gap-7" aria-label="Primary navigation">
          {NAV_ITEMS.map((item) => {
            const active = currentPage === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => handleNav(item.id)}
                className={`relative py-1 text-sm font-medium transition-colors whitespace-nowrap shrink-0 ${
                  active
                    ? "text-[#15803d]"
                    : "text-[#43574c] hover:text-[#122119]"
                }`}
              >
                {item.label}
                {active && (
                  <span
                    className="absolute inset-x-0 -bottom-[21px] h-[2px] bg-[#15803d]"
                    aria-hidden="true"
                  />
                )}
              </button>
            );
          })}
        </nav>

        {/* Zone 3: 1 primary action */}
        <div className="hidden md:flex items-center shrink-0">
          {user ? (
            <button
              type="button"
              onClick={() => handleNav("profile")}
              className="px-4 py-2 text-sm font-medium text-white bg-[#15803d] hover:bg-[#166534] rounded-lg transition-colors whitespace-nowrap shrink-0 max-w-[150px] truncate"
            >
              {firstName || "Account"}
            </button>
          ) : (
            <button
              type="button"
              onClick={() => onOpenAuth("login")}
              className="px-4 py-2 text-sm font-medium text-white bg-[#15803d] hover:bg-[#166534] rounded-lg transition-colors whitespace-nowrap shrink-0"
            >
              Sign In
            </button>
          )}
        </div>

        {/* Mobile menu trigger */}
        <button
          type="button"
          onClick={() => setMobileOpen((prev) => !prev)}
          className="md:hidden inline-flex items-center justify-center w-10 h-10 rounded-lg text-[#122119] hover:bg-[#f7faf8] shrink-0"
          aria-label={mobileOpen ? "Close menu" : "Open menu"}
          aria-expanded={mobileOpen}
        >
          {mobileOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
        </button>
      </div>

      {/* Mobile navigation drawer */}
      {mobileOpen && (
        <div className="md:hidden border-t border-[#dce6e0] bg-white px-6 py-4 space-y-1">
          <button
            type="button"
            onClick={() => handleNav("home")}
            className={`block w-full text-left px-3 py-2.5 rounded-lg text-sm font-medium ${
              currentPage === "home"
                ? "bg-[#ecfdf3] text-[#15803d]"
                : "text-[#43574c] hover:bg-[#f7faf8]"
            }`}
          >
            Home
          </button>
          {NAV_ITEMS.map((item) => (
            <button
              key={item.id}
              type="button"
              onClick={() => handleNav(item.id)}
              className={`block w-full text-left px-3 py-2.5 rounded-lg text-sm font-medium ${
                currentPage === item.id
                  ? "bg-[#ecfdf3] text-[#15803d]"
                  : "text-[#43574c] hover:bg-[#f7faf8]"
              }`}
            >
              {item.label}
            </button>
          ))}
          <div className="pt-3 mt-2 border-t border-[#dce6e0]">
            {user ? (
              <button
                type="button"
                onClick={() => handleNav("profile")}
                className="w-full px-4 py-2.5 text-sm font-medium text-white bg-[#15803d] hover:bg-[#166534] rounded-lg transition-colors"
              >
                Account ({firstName})
              </button>
            ) : (
              <button
                type="button"
                onClick={() => {
                  setMobileOpen(false);
                  onOpenAuth("login");
                }}
                className="w-full px-4 py-2.5 text-sm font-medium text-white bg-[#15803d] hover:bg-[#166534] rounded-lg transition-colors"
              >
                Sign In
              </button>
            )}
          </div>
        </div>
      )}
    </header>
  );
}
