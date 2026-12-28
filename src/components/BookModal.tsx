import { useEffect, useRef, useState } from "react";
import { BookOpen, Check, Loader2, Search, Trash2, X } from "lucide-react";
import type { Book, Status } from "../types";
import { today, uid } from "../store";
import { Cover } from "./Cover";
import { Stars } from "./Stars";
import { cn } from "../utils/cn";

interface Result { key: string; title: string; author_name?: string[]; cover_i?: number; number_of_pages_median?: number; first_publish_year?: number }

const STATUSES: { v: Status; label: string }[] = [
  { v: "finished", label: "Finished" },
  { v: "reading", label: "Reading now" },
  { v: "want", label: "Want to read" },
];

export function BookModal({ initial, defaultStatus = "finished", onSave, onDelete, onClose }: {
  initial?: Book; defaultStatus?: Status;
  onSave: (b: Book) => void; onDelete?: (id: string) => void; onClose: () => void;
}) {
  const editing = !!initial;
  const [b, setB] = useState<Book>(() => initial ?? { id: uid(), title: "", author: "", status: defaultStatus, finishedAt: today(), addedAt: Date.now() });
  const [q, setQ] = useState("");
  const [results, setResults] = useState<Result[]>([]);
  const [loading, setLoading] = useState(false);
  const [searchErr, setSearchErr] = useState(false);
  const [showForm, setShowForm] = useState(editing);
  const [confirmDel, setConfirmDel] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => { if (!editing) inputRef.current?.focus(); }, [editing]);
  useEffect(() => {
    const k = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    window.addEventListener("keydown", k);
    return () => window.removeEventListener("keydown", k);
  }, [onClose]);

  useEffect(() => {
    if (q.trim().length < 2) { setResults([]); setLoading(false); return; }
    setLoading(true); setSearchErr(false);
    const ctrl = new AbortController();
    const t = setTimeout(async () => {
      try {
        const r = await fetch(`https://openlibrary.org/search.json?q=${encodeURIComponent(q)}&limit=6&fields=key,title,author_name,cover_i,number_of_pages_median,first_publish_year`, { signal: ctrl.signal });
        const j = await r.json();
        setResults(j.docs ?? []);
      } catch (e) { if ((e as Error).name !== "AbortError") setSearchErr(true); }
      finally { if (!ctrl.signal.aborted) setLoading(false); }
    }, 350);
    return () => { clearTimeout(t); ctrl.abort(); };
  }, [q]);

  const pick = (r: Result) => {
    setB((p) => ({
      ...p, title: r.title, author: r.author_name?.[0] ?? "",
      cover: r.cover_i ? `https://covers.openlibrary.org/b/id/${r.cover_i}-M.jpg` : undefined,
      pages: r.number_of_pages_median,
    }));
    setShowForm(true);
  };
  const manual = () => { setB((p) => ({ ...p, title: q })); setShowForm(true); };

  const set = <K extends keyof Book>(k: K, v: Book[K]) => setB((p) => ({ ...p, [k]: v }));
  const setStatus = (s: Status) => setB((p) => ({
    ...p, status: s,
    finishedAt: s === "finished" ? p.finishedAt || today() : p.finishedAt,
    startedAt: s === "reading" ? p.startedAt || today() : p.startedAt,
  }));
  const valid = b.title.trim().length > 0;
  const save = () => { if (valid) onSave({ ...b, title: b.title.trim(), author: b.author.trim(), sample: false }); };

  const field = "w-full rounded-lg border border-line bg-white/70 px-3 py-2.5 text-[15px] outline-none transition focus:border-ink/40 focus:bg-white placeholder:text-ink-soft/60";
  const label = "mb-1.5 block text-[11px] font-semibold uppercase tracking-[.12em] text-ink-soft";

  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center sm:items-center sm:p-6">
      <div className="fade absolute inset-0 bg-ink/40 backdrop-blur-[2px]" onClick={onClose} />
      <div className="pop relative flex max-h-[92vh] w-full max-w-lg flex-col overflow-hidden rounded-t-2xl bg-paper shadow-2xl sm:rounded-2xl">
        <div className="flex items-center justify-between border-b border-line px-6 py-4">
          <h2 className="font-serif text-xl">{editing ? "Edit book" : showForm ? "Log this book" : "Add a book"}</h2>
          <button onClick={onClose} className="rounded-full p-1.5 text-ink-soft hover:bg-paper-2 hover:text-ink" aria-label="Close"><X size={18} /></button>
        </div>

        <div className="overflow-y-auto px-6 py-5">
          {!showForm ? (
            <div>
              <div className="relative">
                <Search size={18} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-ink-soft" />
                <input
                  ref={inputRef} value={q} onChange={(e) => setQ(e.target.value)}
                  onKeyDown={(e) => { if (e.key === "Enter") results[0] ? pick(results[0]) : q.trim() && manual(); }}
                  placeholder="Search a title or author…"
                  className={cn(field, "pl-10 py-3 text-base")}
                />
                {loading && <Loader2 size={16} className="absolute right-3.5 top-1/2 -translate-y-1/2 animate-spin text-ink-soft" />}
              </div>

              <div className="mt-3 space-y-1">
                {results.map((r) => (
                  <button key={r.key} onClick={() => pick(r)} className="flex w-full items-center gap-3 rounded-lg p-2 text-left transition hover:bg-paper-2">
                    <Cover src={r.cover_i ? `https://covers.openlibrary.org/b/id/${r.cover_i}-S.jpg` : undefined} title={r.title} className="h-14 w-10 text-[7px]" />
                    <div className="min-w-0">
                      <div className="truncate font-medium">{r.title}</div>
                      <div className="truncate text-sm text-ink-soft">{r.author_name?.[0] ?? "Unknown author"}{r.first_publish_year ? ` · ${r.first_publish_year}` : ""}</div>
                    </div>
                  </button>
                ))}
                {searchErr && <p className="px-2 py-3 text-sm text-ink-soft">Couldn't reach the book catalogue. You can still add it yourself.</p>}
                {!loading && q.trim().length >= 2 && results.length === 0 && !searchErr && (
                  <p className="px-2 py-3 text-sm text-ink-soft">No matches found.</p>
                )}
              </div>

              <button onClick={manual} className="mt-3 w-full rounded-lg border border-dashed border-line px-3 py-3 text-sm text-ink-soft transition hover:border-ink/30 hover:text-ink">
                {q.trim() ? <>Add “<span className="font-medium text-ink">{q.trim()}</span>” manually</> : "Or type the details yourself"}
              </button>
            </div>
          ) : (
            <div className="space-y-5">
              <div className="flex gap-4">
                <Cover src={b.cover} title={b.title} author={b.author} className="h-32 w-[86px] text-[11px]" />
                <div className="flex-1 space-y-3">
                  <div><label className={label}>Title</label><input value={b.title} onChange={(e) => set("title", e.target.value)} className={field} placeholder="Book title" autoFocus={!editing && !b.title} /></div>
                  <div><label className={label}>Author</label><input value={b.author} onChange={(e) => set("author", e.target.value)} className={field} placeholder="Who wrote it" /></div>
                </div>
              </div>

              <div>
                <label className={label}>Status</label>
                <div className="grid grid-cols-3 gap-1 rounded-lg bg-paper-2 p-1">
                  {STATUSES.map((s) => (
                    <button key={s.v} onClick={() => setStatus(s.v)}
                      className={cn("rounded-md px-2 py-2 text-sm transition", b.status === s.v ? "bg-white font-medium shadow-sm" : "text-ink-soft hover:text-ink")}>
                      {s.label}
                    </button>
                  ))}
                </div>
              </div>

              {b.status === "finished" && (
                <div className="grid grid-cols-2 gap-4">
                  <div><label className={label}>Finished on</label><input type="date" value={b.finishedAt ?? ""} onChange={(e) => set("finishedAt", e.target.value)} className={field} /></div>
                  <div><label className={label}>Your rating</label><div className="flex h-[46px] items-center"><Stars value={b.rating} onChange={(v) => set("rating", v)} size={22} /></div></div>
                </div>
              )}
              {b.status === "reading" && (
                <div><label className={label}>Started on</label><input type="date" value={b.startedAt ?? ""} onChange={(e) => set("startedAt", e.target.value)} className={field} /></div>
              )}

              <div className="grid grid-cols-3 gap-4">
                <div><label className={label}>Pages</label><input type="number" min={0} value={b.pages ?? ""} onChange={(e) => set("pages", e.target.value ? Number(e.target.value) : undefined)} className={field} placeholder="—" /></div>
              </div>

              <div>
                <label className={label}>A line to remember <span className="normal-case tracking-normal font-normal opacity-70">(optional)</span></label>
                <textarea value={b.note ?? ""} onChange={(e) => set("note", e.target.value)} rows={3} className={cn(field, "resize-none font-serif italic")} placeholder="A quote, a thought, why it mattered…" />
              </div>
            </div>
          )}
        </div>

        {showForm && (
          <div className="flex items-center gap-2 border-t border-line bg-paper-2/50 px-6 py-4">
            {editing && onDelete ? (
              confirmDel ? (
                <button onClick={() => onDelete(b.id)} className="rounded-lg bg-red-700 px-3 py-2 text-sm font-medium text-white">Yes, delete</button>
              ) : (
                <button onClick={() => setConfirmDel(true)} className="flex items-center gap-1.5 rounded-lg px-3 py-2 text-sm text-ink-soft hover:bg-red-50 hover:text-red-700"><Trash2 size={15} /> Delete</button>
              )
            ) : (
              <button onClick={() => setShowForm(false)} className="rounded-lg px-3 py-2 text-sm text-ink-soft hover:text-ink">← Search again</button>
            )}
            <div className="flex-1" />
            <button onClick={onClose} className="rounded-lg px-4 py-2 text-sm text-ink-soft hover:text-ink">Cancel</button>
            <button disabled={!valid} onClick={save} className="flex items-center gap-1.5 rounded-lg bg-ink px-4 py-2 text-sm font-medium text-paper transition hover:bg-ink/85 disabled:opacity-40">
              {b.status === "reading" ? <BookOpen size={15} /> : <Check size={15} />} {editing ? "Save" : "Add to shelf"}
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
