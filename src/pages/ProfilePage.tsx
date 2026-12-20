import { type FormEvent, useState } from "react";
import { CheckCircle2, Loader2, LogOut } from "lucide-react";
import { updateProfile } from "../lib/api.ts";
import { formatShortDate } from "../lib/preprocess.ts";
import type { UserProfile } from "../types.ts";

interface ProfilePageProps {
  user: UserProfile;
  onUserUpdated: (user: UserProfile) => void;
  onLogout: () => void;
}

export function ProfilePage({ user, onUserUpdated, onLogout }: ProfilePageProps) {
  const [name, setName] = useState(user.name);
  const [role, setRole] = useState(user.role);
  const [organization, setOrganization] = useState(user.organization);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [savedMessage, setSavedMessage] = useState<string | null>(null);

  const handleSave = async (e: FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setError(null);
    setSavedMessage(null);
    try {
      const response = await updateProfile({ name, role, organization });
      onUserUpdated(response.user);
      setSavedMessage("Profile updated in SQLite.");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not update profile.");
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="max-w-[780px] mx-auto px-6 py-10 lg:py-14 space-y-8 animate-fade-in">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div className="space-y-1">
          <h1 className="text-3xl font-bold text-[#122119] tracking-tight">Account Profile</h1>
          <p className="text-sm text-[#43574c] font-mono tabular-nums">
            User ID #{user.user_id} · Joined {formatShortDate(user.created_at)}
          </p>
        </div>
        <button
          type="button"
          onClick={onLogout}
          className="inline-flex items-center gap-2 px-4 py-2 text-sm font-medium text-red-700 border border-red-200 bg-white hover:bg-red-50 rounded-lg transition-colors whitespace-nowrap shrink-0"
        >
          <LogOut className="w-4 h-4" />
          Sign Out
        </button>
      </div>

      <form
        onSubmit={(e) => void handleSave(e)}
        className="bg-white border border-[#dce6e0] rounded-xl p-6 sm:p-8 space-y-5"
      >
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
          <div>
            <label htmlFor="profile-name" className="block text-sm font-medium text-[#122119] mb-1.5">
              Full Name
            </label>
            <input
              id="profile-name"
              type="text"
              required
              minLength={2}
              value={name}
              onChange={(e) => setName(e.target.value)}
              className="w-full h-11 px-3.5 text-sm text-[#122119] bg-white border border-[#c4d4cb] rounded-lg focus:border-[#15803d] focus:outline-none"
            />
          </div>

          <div>
            <label htmlFor="profile-email" className="block text-sm font-medium text-[#122119] mb-1.5">
              Email Address
            </label>
            <input
              id="profile-email"
              type="email"
              value={user.email}
              disabled
              className="w-full h-11 px-3.5 text-sm text-[#64786d] bg-[#f7faf8] border border-[#dce6e0] rounded-lg cursor-not-allowed"
            />
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
          <div>
            <label htmlFor="profile-role" className="block text-sm font-medium text-[#122119] mb-1.5">
              Role
            </label>
            <select
              id="profile-role"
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
            <label htmlFor="profile-org" className="block text-sm font-medium text-[#122119] mb-1.5">
              Organization
            </label>
            <input
              id="profile-org"
              type="text"
              value={organization}
              onChange={(e) => setOrganization(e.target.value)}
              placeholder="College, store, or household"
              className="w-full h-11 px-3.5 text-sm text-[#122119] bg-white border border-[#c4d4cb] rounded-lg focus:border-[#15803d] focus:outline-none"
            />
          </div>
        </div>

        {error && (
          <div className="p-3 rounded-lg bg-red-50 border border-red-200 text-sm text-red-800">
            {error}
          </div>
        )}

        {savedMessage && (
          <div className="p-3 rounded-lg bg-emerald-50 border border-emerald-200 text-sm text-emerald-800 inline-flex items-center gap-2">
            <CheckCircle2 className="w-4 h-4" />
            {savedMessage}
          </div>
        )}

        <div className="pt-2">
          <button
            type="submit"
            disabled={saving}
            className="inline-flex items-center gap-2 px-5 py-2.5 text-sm font-semibold text-white bg-[#15803d] hover:bg-[#166534] disabled:opacity-60 rounded-lg transition-colors"
          >
            {saving && <Loader2 className="w-4 h-4 animate-spin" />}
            Save Profile Changes
          </button>
        </div>
      </form>
    </div>
  );
}
