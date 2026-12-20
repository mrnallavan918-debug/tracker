import { type FormEvent, useState } from "react";
import { Loader2, X } from "lucide-react";
import { loginUser, registerUser, setAuthToken } from "../lib/api.ts";
import type { UserProfile } from "../types.ts";

interface AuthModalProps {
  mode: "login" | "register";
  onModeChange: (mode: "login" | "register") => void;
  onClose: () => void;
  onAuthenticated: (user: UserProfile) => void;
}

export function AuthModal({ mode, onModeChange, onClose, onAuthenticated }: AuthModalProps) {
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [role, setRole] = useState("Student / Researcher");
  const [organization, setOrganization] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError(null);
    setSubmitting(true);
    try {
      const response =
        mode === "register"
          ? await registerUser({ name, email, password, role, organization })
          : await loginUser({ email, password });

      setAuthToken(response.token);
      onAuthenticated(response.user);
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Authentication failed.");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#122119]/45 backdrop-blur-xs p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="auth-modal-title"
    >
      <div className="w-full max-w-md bg-white border border-[#dce6e0] rounded-xl p-6 sm:p-8 shadow-xl animate-fade-in">
        <div className="flex items-start justify-between gap-4 mb-6">
          <div>
            <h2 id="auth-modal-title" className="text-xl font-bold text-[#122119]">
              {mode === "login" ? "Sign in to Fresh Tracker AI" : "Create your account"}
            </h2>
            <p className="text-sm text-[#43574c] mt-1">
              {mode === "login"
                ? "Access your dashboard statistics and saved prediction records."
                : "Register to store every scan inside your personal SQLite history."}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="w-9 h-9 inline-flex items-center justify-center rounded-lg text-[#64786d] hover:text-[#122119] hover:bg-[#f7faf8] shrink-0"
            aria-label="Close dialog"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="grid grid-cols-2 gap-1 p-1 bg-[#f7faf8] border border-[#dce6e0] rounded-lg mb-6">
          <button
            type="button"
            onClick={() => {
              setError(null);
              onModeChange("login");
            }}
            className={`py-2 text-sm font-medium rounded-md transition-colors whitespace-nowrap ${
              mode === "login"
                ? "bg-white text-[#122119] shadow-xs"
                : "text-[#43574c] hover:text-[#122119]"
            }`}
          >
            Sign In
          </button>
          <button
            type="button"
            onClick={() => {
              setError(null);
              onModeChange("register");
            }}
            className={`py-2 text-sm font-medium rounded-md transition-colors whitespace-nowrap ${
              mode === "register"
                ? "bg-white text-[#122119] shadow-xs"
                : "text-[#43574c] hover:text-[#122119]"
            }`}
          >
            Register
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          {mode === "register" && (
            <div>
              <label htmlFor="auth-name" className="block text-sm font-medium text-[#122119] mb-1.5">
                Full Name
              </label>
              <input
                id="auth-name"
                type="text"
                required
                minLength={2}
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="e.g. Priya Sharma"
                className="w-full h-11 px-3.5 text-sm text-[#122119] bg-white border border-[#c4d4cb] rounded-lg focus:border-[#15803d] focus:outline-none"
              />
            </div>
          )}

          <div>
            <label htmlFor="auth-email" className="block text-sm font-medium text-[#122119] mb-1.5">
              Email Address
            </label>
            <input
              id="auth-email"
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="you@example.com"
              className="w-full h-11 px-3.5 text-sm text-[#122119] bg-white border border-[#c4d4cb] rounded-lg focus:border-[#15803d] focus:outline-none"
            />
          </div>

          <div>
            <label htmlFor="auth-password" className="block text-sm font-medium text-[#122119] mb-1.5">
              Password
            </label>
            <input
              id="auth-password"
              type="password"
              required
              minLength={mode === "register" ? 8 : 1}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder={mode === "register" ? "Minimum 8 characters" : "Enter your password"}
              className="w-full h-11 px-3.5 text-sm text-[#122119] bg-white border border-[#c4d4cb] rounded-lg focus:border-[#15803d] focus:outline-none"
            />
          </div>

          {mode === "register" && (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label htmlFor="auth-role" className="block text-sm font-medium text-[#122119] mb-1.5">
                  Role
                </label>
                <select
                  id="auth-role"
                  value={role}
                  onChange={(e) => setRole(e.target.value)}
                  className="w-full h-11 px-3 text-sm text-[#122119] bg-white border border-[#c4d4cb] rounded-lg focus:border-[#15803d] focus:outline-none"
                >
                  <option>Student / Researcher</option>
                  <option>Household User</option>
                  <option>Retail / Supermarket</option>
                  <option>Warehouse Inspector</option>
                </select>
              </div>
              <div>
                <label htmlFor="auth-org" className="block text-sm font-medium text-[#122119] mb-1.5">
                  Organization (Optional)
                </label>
                <input
                  id="auth-org"
                  type="text"
                  value={organization}
                  onChange={(e) => setOrganization(e.target.value)}
                  placeholder="College or store"
                  className="w-full h-11 px-3.5 text-sm text-[#122119] bg-white border border-[#c4d4cb] rounded-lg focus:border-[#15803d] focus:outline-none"
                />
              </div>
            </div>
          )}

          {error && (
            <div className="p-3 rounded-lg bg-red-50 border border-red-200 text-sm text-red-800">
              {error}
            </div>
          )}

          <button
            type="submit"
            disabled={submitting}
            className="w-full h-11 inline-flex items-center justify-center gap-2 text-sm font-semibold text-white bg-[#15803d] hover:bg-[#166534] disabled:opacity-60 rounded-lg transition-colors"
          >
            {submitting && <Loader2 className="w-4 h-4 animate-spin" />}
            {mode === "login" ? "Sign In" : "Create Account"}
          </button>
        </form>
      </div>
    </div>
  );
}
