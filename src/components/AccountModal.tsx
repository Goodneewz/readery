import { useState } from "react";
import { Check, Cloud, CloudOff, Loader2, LogOut, RefreshCw, X } from "lucide-react";
import type { User } from "@supabase/supabase-js";
import { isCloudConfigured, supabase } from "../lib/supabase";

export type SyncStatus = "local" | "idle" | "syncing" | "synced" | "error";

interface Props {
  user: User | null;
  syncStatus: SyncStatus;
  lastSynced: Date | null;
  onSyncNow: () => void;
  onClose: () => void;
  onSignedIn: (msg: string) => void;
  onSignedOut: () => void;
}

export function AccountModal({ user, syncStatus, lastSynced, onSyncNow, onClose, onSignedIn, onSignedOut }: Props) {
  const [mode, setMode] = useState<"signin" | "signup">("signin");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!supabase) return;
    setError(null);
    setNotice(null);
    setBusy(true);
    try {
      if (mode === "signin") {
        const { error: err } = await supabase.auth.signInWithPassword({ email: email.trim(), password });
        if (err) throw err;
        onSignedIn("Signed in. Syncing your shelf…");
        onClose();
      } else {
        const { data, error: err } = await supabase.auth.signUp({ email: email.trim(), password });
        if (err) throw err;
        if (data.session) {
          onSignedIn("Account created. Your books are syncing.");
          onClose();
        } else {
          setNotice("Check your email to confirm your account, then sign in.");
        }
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : "Something went wrong. Please try again.");
    } finally {
      setBusy(false);
    }
  };

  const handleSignOut = async () => {
    if (!supabase) return;
    setBusy(true);
    await supabase.auth.signOut();
    setBusy(false);
    onSignedOut();
    onClose();
  };

  return (
    <div className="fade fixed inset-0 z-50 flex items-center justify-center bg-ink/40 p-4 backdrop-blur-sm" onMouseDown={(e) => e.target === e.currentTarget && onClose()}>
      <div className="pop w-full max-w-md rounded-2xl border border-line bg-paper p-6 shadow-2xl">
        <div className="mb-5 flex items-start justify-between">
          <div>
            <h2 className="font-serif text-2xl font-medium">
              {user ? "Your account" : mode === "signin" ? "Sign in to Kept." : "Create an account"}
            </h2>
            <p className="mt-1 text-sm text-ink-soft">
              {user
                ? "Your reading shelf syncs automatically across every device."
                : "Sync your books, notes, and yearly goals across all your devices."}
            </p>
          </div>
          <button onClick={onClose} className="rounded-full p-1.5 text-ink-soft hover:bg-paper-2 hover:text-ink" aria-label="Close">
            <X size={18} />
          </button>
        </div>

        {!isCloudConfigured ? (
          <div className="space-y-4">
            <div className="flex items-start gap-3 rounded-xl border border-accent/25 bg-accent-soft/45 p-4 text-sm">
              <CloudOff size={18} className="mt-0.5 shrink-0 text-accent" />
              <div>
                <p className="font-medium text-ink">Cloud sync isn&apos;t connected yet</p>
                <p className="mt-1 text-ink-soft">
                  Your books are safely stored on this device right now. To turn on real cross-device sync, connect a free Supabase project:
                </p>
              </div>
            </div>
            <ol className="space-y-2 rounded-xl border border-line bg-white/50 p-4 text-sm text-ink/85">
              <li><span className="font-semibold">1.</span> Create a project at <span className="font-medium">supabase.com</span>.</li>
              <li><span className="font-semibold">2.</span> Run <code className="rounded bg-paper-2 px-1.5 py-0.5 text-xs">supabase/schema.sql</code> in the SQL Editor.</li>
              <li><span className="font-semibold">3.</span> Add <code className="rounded bg-paper-2 px-1.5 py-0.5 text-xs">VITE_SUPABASE_URL</code> and <code className="rounded bg-paper-2 px-1.5 py-0.5 text-xs">VITE_SUPABASE_ANON_KEY</code> to your <code className="rounded bg-paper-2 px-1.5 py-0.5 text-xs">.env</code> or Vercel environment variables.</li>
            </ol>
            <button onClick={onClose} className="w-full rounded-full bg-ink py-2.5 text-sm font-medium text-paper hover:bg-ink/85">
              Got it
            </button>
          </div>
        ) : user ? (
          <div className="space-y-4">
            <div className="rounded-xl border border-line bg-white/60 p-4">
              <div className="text-xs font-semibold uppercase tracking-[.12em] text-ink-soft">Signed in as</div>
              <div className="mt-1 truncate font-medium">{user.email}</div>
              <div className="mt-3 flex items-center gap-2 text-sm text-ink-soft">
                {syncStatus === "syncing" ? (
                  <><Loader2 size={14} className="animate-spin text-accent" /> Syncing…</>
                ) : syncStatus === "synced" ? (
                  <><Check size={14} className="text-moss" /> Synced {lastSynced ? `at ${lastSynced.toLocaleTimeString([], { hour: "numeric", minute: "2-digit" })}` : ""}</>
                ) : syncStatus === "error" ? (
                  <><CloudOff size={14} className="text-red-700" /> Sync failed — tap below to retry</>
                ) : (
                  <><Cloud size={14} /> Ready to sync</>
                )}
              </div>
            </div>

            <div className="flex gap-2">
              <button
                onClick={onSyncNow}
                disabled={syncStatus === "syncing"}
                className="flex flex-1 items-center justify-center gap-2 rounded-full border border-line bg-white py-2.5 text-sm font-medium transition hover:bg-paper-2 disabled:opacity-50"
              >
                <RefreshCw size={15} className={syncStatus === "syncing" ? "animate-spin" : ""} /> Sync now
              </button>
              <button
                onClick={handleSignOut}
                disabled={busy}
                className="flex items-center justify-center gap-2 rounded-full bg-ink px-5 py-2.5 text-sm font-medium text-paper transition hover:bg-ink/85 disabled:opacity-50"
              >
                <LogOut size={15} /> Sign out
              </button>
            </div>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="space-y-3.5">
            <div className="flex gap-1 rounded-full bg-paper-2 p-1 text-sm">
              <button type="button" onClick={() => { setMode("signin"); setError(null); setNotice(null); }}
                className={`flex-1 rounded-full py-1.5 transition ${mode === "signin" ? "bg-white font-medium shadow-sm" : "text-ink-soft hover:text-ink"}`}>
                Sign in
              </button>
              <button type="button" onClick={() => { setMode("signup"); setError(null); setNotice(null); }}
                className={`flex-1 rounded-full py-1.5 transition ${mode === "signup" ? "bg-white font-medium shadow-sm" : "text-ink-soft hover:text-ink"}`}>
                Create account
              </button>
            </div>

            <div>
              <label className="mb-1 block text-xs font-medium text-ink-soft">Email</label>
              <input
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="you@example.com"
                className="w-full rounded-xl border border-line bg-white/80 px-3.5 py-2.5 text-sm outline-none focus:border-ink/40 focus:bg-white"
              />
            </div>

            <div>
              <label className="mb-1 block text-xs font-medium text-ink-soft">Password</label>
              <input
                type="password"
                required
                minLength={6}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="At least 6 characters"
                className="w-full rounded-xl border border-line bg-white/80 px-3.5 py-2.5 text-sm outline-none focus:border-ink/40 focus:bg-white"
              />
            </div>

            {error && <p className="rounded-lg bg-red-50 px-3 py-2 text-xs text-red-700">{error}</p>}
            {notice && <p className="rounded-lg bg-moss/10 px-3 py-2 text-xs text-moss">{notice}</p>}

            <button
              type="submit"
              disabled={busy}
              className="flex w-full items-center justify-center gap-2 rounded-full bg-ink py-2.5 text-sm font-medium text-paper transition hover:bg-ink/85 disabled:opacity-60"
            >
              {busy && <Loader2 size={15} className="animate-spin" />}
              {mode === "signin" ? "Sign in & sync" : "Create account"}
            </button>
          </form>
        )}
      </div>
    </div>
  );
}
