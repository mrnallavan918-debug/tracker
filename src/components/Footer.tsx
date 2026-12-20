import type { PageRoute } from "../types.ts";

interface FooterProps {
  onNavigate: (page: PageRoute) => void;
}

export function Footer({ onNavigate }: FooterProps) {
  return (
    <footer className="border-t border-[#dce6e0] bg-[#f7faf8] mt-20">
      <div className="max-w-[1200px] mx-auto px-6 py-12">
        <div className="grid grid-cols-1 md:grid-cols-3 gap-10">
          <div className="space-y-3">
            <button
              type="button"
              onClick={() => onNavigate("home")}
              className="font-display text-lg font-bold tracking-tight text-[#122119]"
            >
              Fresh Tracker AI
            </button>
            <p className="text-sm text-[#43574c] leading-relaxed max-w-xs">
              Smart AI-Powered Freshness Detection for fruits and vegetables using
              computer vision preprocessing and deep learning classification.
            </p>
          </div>

          <div className="space-y-3">
            <h3 className="text-sm font-semibold text-[#122119]">Navigation</h3>
            <ul className="space-y-2 text-sm text-[#43574c]">
              <li>
                <button type="button" onClick={() => onNavigate("home")} className="hover:text-[#15803d] transition-colors">
                  Home
                </button>
              </li>
              <li>
                <button type="button" onClick={() => onNavigate("scanner")} className="hover:text-[#15803d] transition-colors">
                  Freshness Scanner
                </button>
              </li>
              <li>
                <button type="button" onClick={() => onNavigate("dashboard")} className="hover:text-[#15803d] transition-colors">
                  Dashboard
                </button>
              </li>
              <li>
                <button type="button" onClick={() => onNavigate("history")} className="hover:text-[#15803d] transition-colors">
                  Prediction History
                </button>
              </li>
            </ul>
          </div>

          <div className="space-y-3">
            <h3 className="text-sm font-semibold text-[#122119]">Project Documentation</h3>
            <ul className="space-y-2 text-sm text-[#43574c]">
              <li>
                <button type="button" onClick={() => onNavigate("about")} className="hover:text-[#15803d] transition-colors">
                  About & Methodology
                </button>
              </li>
              <li>
                <button type="button" onClick={() => onNavigate("about")} className="hover:text-[#15803d] transition-colors">
                  ER Diagram & Python Blueprint
                </button>
              </li>
              <li>
                <button type="button" onClick={() => onNavigate("contact")} className="hover:text-[#15803d] transition-colors">
                  Contact Project Team
                </button>
              </li>
            </ul>
          </div>
        </div>

        <div className="mt-10 pt-6 border-t border-[#dce6e0] flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 text-xs text-[#64786d]">
          <span>Fresh Tracker AI for Fruits and Vegetables</span>
        </div>
      </div>
    </footer>
  );
}
