import { useEffect, useRef, useState } from "react";
import { Cloud, CloudOff, Download, FileJson, Loader2, MoreHorizontal, Trash2, Upload, User as UserIcon } from "lucide-react";
import type { User } from "@supabase/supabase-js";
import type { SyncStatus } from "./AccountModal";

interface MenuProps {
  user: User | null;
  syncStatus: SyncStatus;
  onOpenAccount: () => void;
  onExportJSON: () => void;
  onExportCSV: () => void;
  onImport: (f: File) => void;
  onClear: () => void;
}

export function Menu({ user, syncStatus, onOpenAccount, onExportJSON, onExportCSV, onImport, onClear }: MenuProps) {
  const [open, setOpen] = useState(false);
  const [confirm, setConfirm] = useState(false);
  const ref = useRef<HTMLDivElement>(null);
  const file = useRef<HTMLInputElement>(null);
  useEffect(() => {
    const h = (e: MouseEvent) => { if (!ref.current?.contains(e.target as Node)) { setOpen(false); setConfirm(false); } };
    document.addEventListener("mousedown", h);
    return () => document.removeEventListener("mousedown", h);
  }, []);
  const item = "flex w-full items-center gap-2.5 rounded-md px-3 py-2 text-left text-sm hover:bg-paper-2";
  return (
    <div className="relative" ref={ref}>
      <button onClick={() => setOpen((o) => !o)} className="relative rounded-full p-2 text-ink-soft hover:bg-paper-2 hover:text-ink" aria-label="Menu">
        <MoreHorizontal size={20} />
        {user && (
          <span
            className={`absolute right-1.5 top-1.5 h-2 w-2 rounded-full ring-2 ring-paper ${
              syncStatus === "error" ? "bg-red-600" : syncStatus === "syncing" ? "bg-accent" : "bg-moss"
            }`}
          />
        )}
      </button>
      <input ref={file} type="file" accept=".json,application/json" hidden onChange={(e) => { const f = e.target.files?.[0]; if (f) onImport(f); e.target.value = ""; setOpen(false); }} />
      {open && (
        <div className="pop absolute right-0 z-40 mt-2 w-64 rounded-xl border border-line bg-paper p-1.5 shadow-xl">
          <button
            className={item}
            onClick={() => {
              onOpenAccount();
              setOpen(false);
            }}
          >
            {syncStatus === "syncing" ? (
              <Loader2 size={16} className="animate-spin text-accent" />
            ) : user ? (
              syncStatus === "error" ? <CloudOff size={16} className="text-red-700" /> : <Cloud size={16} className="text-moss" />
            ) : (
              <UserIcon size={16} className="text-ink-soft" />
            )}
            <div className="min-w-0 flex-1">
              <div className="truncate font-medium">{user ? user.email : "Account & sync"}</div>
              <div className="text-[11px] text-ink-soft">
                {user
                  ? syncStatus === "syncing" ? "Syncing across devices…" : syncStatus === "error" ? "Sync needs attention" : "Synced across devices"
                  : "Sign in to sync your shelf"}
              </div>
            </div>
          </button>
          <div className="my-1 h-px bg-line" />
          <p className="px-3 pb-1 pt-1.5 text-[11px] font-semibold uppercase tracking-[.12em] text-ink-soft">
            {user ? "Backup & export" : "Your data stays on this device"}
          </p>
          <button className={item} onClick={() => { onExportJSON(); setOpen(false); }}><FileJson size={16} /> Back up (JSON)</button>
          <button className={item} onClick={() => { onExportCSV(); setOpen(false); }}><Download size={16} /> Export spreadsheet (CSV)</button>
          <button className={item} onClick={() => file.current?.click()}><Upload size={16} /> Restore from backup</button>
          <div className="my-1 h-px bg-line" />
          {confirm ? (
            <button className={item + " text-red-700"} onClick={() => { onClear(); setOpen(false); setConfirm(false); }}><Trash2 size={16} /> Tap again to erase all</button>
          ) : (
            <button className={item + " text-ink-soft"} onClick={() => setConfirm(true)}><Trash2 size={16} /> Erase everything</button>
          )}
        </div>
      )}
    </div>
  );
}
