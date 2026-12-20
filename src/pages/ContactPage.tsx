import { type FormEvent, useState } from "react";
import { CheckCircle2, Loader2 } from "lucide-react";
import { submitContactMessage } from "../lib/api.ts";

export function ContactPage() {
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [subject, setSubject] = useState("");
  const [message, setMessage] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [confirmation, setConfirmation] = useState<string | null>(null);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    setError(null);
    setConfirmation(null);
    try {
      const res = await submitContactMessage({ name, email, subject, message });
      setConfirmation(res.confirmation);
      setName("");
      setEmail("");
      setSubject("");
      setMessage("");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not send message.");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="max-w-[1200px] mx-auto px-6 py-10 lg:py-14 animate-fade-in">
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-12">
        <div className="lg:col-span-5 space-y-6">
          <div className="space-y-2">
            <h1 className="text-3xl font-bold text-[#122119] tracking-tight">
              Contact the Project Team
            </h1>
            <p className="text-sm sm:text-base text-[#43574c] leading-relaxed">
              Have questions about the dataset organization, CNN model training,
              or Review 2 documentation? Send a message and it will be logged directly
              into our project SQLite database.
            </p>
          </div>

          <div className="border-t border-[#dce6e0] pt-6 space-y-4 text-sm">
            <div>
              <div className="font-semibold text-[#122119]">Project Title</div>
              <div className="text-[#43574c]">Fresh Tracker AI for Fruits and Vegetables</div>
            </div>
            <div>
              <div className="font-semibold text-[#122119]">Core Classification Classes</div>
              <div className="text-[#43574c]">Fresh · Moderately Fresh · Spoiled</div>
            </div>
            <div>
              <div className="font-semibold text-[#122119]">Primary Application Scope</div>
              <div className="text-[#43574c]">
                Homes, Supermarkets, Grocery Stores, Restaurants, and Warehouses
              </div>
            </div>
          </div>
        </div>

        <div className="lg:col-span-7">
          <form
            onSubmit={(e) => void handleSubmit(e)}
            className="bg-white border border-[#dce6e0] rounded-xl p-6 sm:p-8 space-y-5"
          >
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
              <div>
                <label htmlFor="contact-name" className="block text-sm font-medium text-[#122119] mb-1.5">
                  Your Name
                </label>
                <input
                  id="contact-name"
                  type="text"
                  required
                  minLength={2}
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="Full name"
                  className="w-full h-11 px-3.5 text-sm text-[#122119] bg-white border border-[#c4d4cb] rounded-lg focus:border-[#15803d] focus:outline-none"
                />
              </div>
              <div>
                <label htmlFor="contact-email" className="block text-sm font-medium text-[#122119] mb-1.5">
                  Email Address
                </label>
                <input
                  id="contact-email"
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="you@example.com"
                  className="w-full h-11 px-3.5 text-sm text-[#122119] bg-white border border-[#c4d4cb] rounded-lg focus:border-[#15803d] focus:outline-none"
                />
              </div>
            </div>

            <div>
              <label htmlFor="contact-subject" className="block text-sm font-medium text-[#122119] mb-1.5">
                Subject
              </label>
              <input
                id="contact-subject"
                type="text"
                required
                minLength={3}
                value={subject}
                onChange={(e) => setSubject(e.target.value)}
                placeholder="e.g. Dataset inquiry or demo feedback"
                className="w-full h-11 px-3.5 text-sm text-[#122119] bg-white border border-[#c4d4cb] rounded-lg focus:border-[#15803d] focus:outline-none"
              />
            </div>

            <div>
              <label htmlFor="contact-message" className="block text-sm font-medium text-[#122119] mb-1.5">
                Message
              </label>
              <textarea
                id="contact-message"
                required
                minLength={10}
                rows={5}
                value={message}
                onChange={(e) => setMessage(e.target.value)}
                placeholder="Share your feedback or question..."
                className="w-full p-3.5 text-sm text-[#122119] bg-white border border-[#c4d4cb] rounded-lg focus:border-[#15803d] focus:outline-none resize-y"
              />
            </div>

            {error && (
              <div className="p-3 rounded-lg bg-red-50 border border-red-200 text-sm text-red-800">
                {error}
              </div>
            )}

            {confirmation && (
              <div className="p-3.5 rounded-lg bg-emerald-50 border border-emerald-200 text-sm text-emerald-800 inline-flex items-center gap-2">
                <CheckCircle2 className="w-4 h-4 shrink-0" />
                {confirmation}
              </div>
            )}

            <button
              type="submit"
              disabled={submitting}
              className="inline-flex items-center gap-2 px-6 py-3 text-sm font-semibold text-white bg-[#15803d] hover:bg-[#166534] disabled:opacity-60 rounded-lg transition-colors"
            >
              {submitting && <Loader2 className="w-4 h-4 animate-spin" />}
              Send Message
            </button>
          </form>
        </div>
      </div>
    </div>
  );
}
