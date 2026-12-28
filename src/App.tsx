import { useCallback, useEffect, useMemo, useState } from "react";
import { Bookmark, BookOpen, Check, ChevronLeft, ChevronRight, Feather, Pencil, Plus, Quote, Search, X } from "lucide-react";
import type { User } from "@supabase/supabase-js";
import type { Book, Status } from "./types";
import { MONTHS, today, uid, useBooks, useGoals } from "./store";
import { Cover } from "./components/Cover";
import { Stars } from "./components/Stars";
import { GoalRing } from "./components/GoalRing";
import { BookModal } from "./components/BookModal";
import { Menu } from "./components/Menu";
import { AccountModal, type SyncStatus } from "./components/AccountModal";
import { AuthorsView } from "./components/AuthorsView";
import { QuotesView } from "./components/QuotesView";
import type { Author, AuthorBook } from "./data/authors";
import {
  clearCloudBooks,
  deleteCloudBook,
  fetchCloudState,
  isCloudConfigured,
  pushAllBooks,
  pushAllGoals,
  pushBook,
  pushGoal,
  supabase,
} from "./lib/supabase";
import { cn } from "./utils/cn";

type Tab = "year" | "want" | "suggested" | "all";
type Page = "refuge" | "authors" | "quotes";
const FOLLOW_KEY = "readery.following.v1";

const fmtDate = (s?: string) => s ? new Date(s + "T00:00").toLocaleDateString(undefined, { month: "short", day: "numeric" }) : "";
const download = (name: string, text: string, type: string) => {
  const a = document.createElement("a");
  a.href = URL.createObjectURL(new Blob([text], { type }));
  a.download = name; a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 1000);
};

export default function App() {
  const [books, setBooks] = useBooks();
  const [goals, setGoals] = useGoals();
  const thisYear = new Date().getFullYear();
  const [year, setYear] = useState(thisYear);
  const [page, setPage] = useState<Page>("refuge");
  const [selectedAuthorId, setSelectedAuthorId] = useState<string | null>(null);
  const [following, setFollowing] = useState<string[]>(() => {
    try { return JSON.parse(localStorage.getItem(FOLLOW_KEY) || "[]"); } catch { return []; }
  });
  useEffect(() => { localStorage.setItem(FOLLOW_KEY, JSON.stringify(following)); }, [following]);

  const [tab, setTab] = useState<Tab>("year");
  const [query, setQuery] = useState("");
  const [modal, setModal] = useState<{ book?: Book; status?: Status } | null>(null);
  const [accountOpen, setAccountOpen] = useState(false);
  const [user, setUser] = useState<User | null>(null);
  const [syncStatus, setSyncStatus] = useState<SyncStatus>(isCloudConfigured ? "idle" : "local");
  const [lastSynced, setLastSynced] = useState<Date | null>(null);
  const [editingGoal, setEditingGoal] = useState(false);
  const [toast, setToast] = useState<string | null>(null);

  const syncWithCloud = useCallback(async (u: User, localBooks: Book[], localGoals: Record<string, number>) => {
    setSyncStatus("syncing");
    try {
      const cloud = await fetchCloudState(u.id);
      if (!cloud) return;

      if (cloud.books.length === 0) {
        // First time signing in: upload non-sample local books so nothing is lost
        const toUpload = localBooks.filter((b) => !b.sample);
        if (toUpload.length > 0) {
          await pushAllBooks(u.id, toUpload);
          setBooks(toUpload);
        }
        if (Object.keys(localGoals).length > 0) {
          await pushAllGoals(u.id, localGoals);
        }
      } else {
        // Cloud has data: merge any local non-sample books that aren't in cloud yet
        const cloudIds = new Set(cloud.books.map((b) => b.id));
        const localOnly = localBooks.filter((b) => !b.sample && !cloudIds.has(b.id));
        const merged = [...cloud.books, ...localOnly];
        if (localOnly.length > 0) {
          await pushAllBooks(u.id, localOnly);
        }
        setBooks(merged);
        if (Object.keys(cloud.goals).length > 0) {
          setGoals((prev) => ({ ...prev, ...cloud.goals }));
        }
      }
      setLastSynced(new Date());
      setSyncStatus("synced");
    } catch {
      setSyncStatus("error");
    }
  }, [setBooks, setGoals]);

  useEffect(() => {
    if (!supabase) return;
    supabase.auth.getSession().then(({ data }) => {
      const sessionUser = data.session?.user ?? null;
      setUser(sessionUser);
      if (sessionUser) {
        syncWithCloud(sessionUser, books, goals);
      }
    });
    const { data: sub } = supabase.auth.onAuthStateChange((_event, session) => {
      const sessionUser = session?.user ?? null;
      setUser(sessionUser);
      if (!sessionUser) {
        setSyncStatus("idle");
        setLastSynced(null);
      }
    });
    return () => sub.subscription.unsubscribe();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const goal = goals[year] ?? 12;

  useEffect(() => {
    const k = (e: KeyboardEvent) => {
      const t = e.target as HTMLElement;
      if (modal || ["INPUT", "TEXTAREA"].includes(t.tagName)) return;
      if (e.key === "n" || e.key === "a") { e.preventDefault(); setModal({}); }
    };
    window.addEventListener("keydown", k);
    return () => window.removeEventListener("keydown", k);
  }, [modal]);

  useEffect(() => { if (toast) { const t = setTimeout(() => setToast(null), 2600); return () => clearTimeout(t); } }, [toast]);

  const finished = useMemo(() => books.filter((b) => b.status === "finished" && b.finishedAt).sort((a, b) => a.finishedAt!.localeCompare(b.finishedAt!) || a.addedAt - b.addedAt), [books]);
  const yearBooks = useMemo(() => finished.filter((b) => b.finishedAt!.startsWith(String(year))), [finished, year]);
  const reading = books.filter((b) => b.status === "reading");
  const want = books.filter((b) => b.status === "want" && !b.sample).sort((a, b) => b.addedAt - a.addedAt);
  const suggested = books.filter((b) => b.sample).sort((a, b) => b.addedAt - a.addedAt);

  const years = useMemo(() => {
    const s = new Set(finished.map((b) => Number(b.finishedAt!.slice(0, 4))));
    s.add(thisYear);
    return [...s].sort((a, b) => b - a);
  }, [finished, thisYear]);

  const stats = useMemo(() => {
    const pages = yearBooks.reduce((s, b) => s + (b.pages ?? 0), 0);
    const rated = yearBooks.filter((b) => b.rating);
    const avg = rated.length ? rated.reduce((s, b) => s + b.rating!, 0) / rated.length : 0;
    const perMonth = Array(12).fill(0);
    yearBooks.forEach((b) => perMonth[Number(b.finishedAt!.slice(5, 7)) - 1]++);
    const authors: Record<string, number> = {};
    yearBooks.forEach((b) => b.author && (authors[b.author] = (authors[b.author] ?? 0) + 1));
    const topAuthor = Object.entries(authors).sort((a, b) => b[1] - a[1])[0];
    const best = Math.max(...perMonth);
    return { pages, avg, perMonth, topAuthor: topAuthor && topAuthor[1] > 1 ? topAuthor : null, bestMonth: best > 0 ? MONTHS[perMonth.indexOf(best)] : null };
  }, [yearBooks]);

  const pace = useMemo(() => {
    if (year !== thisYear) return null;
    const now = new Date();
    const start = new Date(year, 0, 1);
    const dayOfYear = Math.floor((now.getTime() - start.getTime()) / 864e5) + 1;
    const expected = Math.floor((goal * dayOfYear) / 365);
    return yearBooks.length - expected;
  }, [year, thisYear, goal, yearBooks.length]);

  const q = query.trim().toLowerCase();
  const match = (b: Book) => !q || b.title.toLowerCase().includes(q) || b.author.toLowerCase().includes(q) || (b.note ?? "").toLowerCase().includes(q);

  const save = (b: Book) => {
    const isNew = !books.some((x) => x.id === b.id);
    setBooks((prev) => (isNew ? [...prev, b] : prev.map((x) => (x.id === b.id ? b : x))));
    setModal(null);
    if (user) {
      setSyncStatus("syncing");
      pushBook(user.id, b).then(() => { setLastSynced(new Date()); setSyncStatus("synced"); }).catch(() => setSyncStatus("error"));
    }
    if (isNew && b.status === "finished" && b.finishedAt?.startsWith(String(year))) {
      const n = finished.filter((x) => x.finishedAt!.startsWith(String(year))).length + 1;
      setToast(`Book #${n} of ${year}. Nicely done.`);
    } else setToast(isNew ? "Added to your shelf" : "Saved");
  };
  const remove = (id: string) => {
    setBooks((p) => p.filter((b) => b.id !== id));
    setModal(null);
    setToast("Removed");
    if (user) {
      setSyncStatus("syncing");
      deleteCloudBook(user.id, id).then(() => { setLastSynced(new Date()); setSyncStatus("synced"); }).catch(() => setSyncStatus("error"));
    }
  };
  const markFinished = (b: Book) => {
    const updated = { ...b, status: "finished" as Status, finishedAt: today(), sample: false };
    setBooks((p) => p.map((x) => (x.id === b.id ? updated : x)));
    if (user) {
      setSyncStatus("syncing");
      pushBook(user.id, updated).then(() => { setLastSynced(new Date()); setSyncStatus("synced"); }).catch(() => setSyncStatus("error"));
    }
    setYear(thisYear); setTab("year");
    setModal({ book: updated });
  };
  const startReading = (b: Book) => {
    const updated = { ...b, status: "reading" as Status, startedAt: today(), sample: false };
    setBooks((p) => p.map((x) => (x.id === b.id ? updated : x)));
    if (user) {
      setSyncStatus("syncing");
      pushBook(user.id, updated).then(() => { setLastSynced(new Date()); setSyncStatus("synced"); }).catch(() => setSyncStatus("error"));
    }
    setToast(`Enjoy “${b.title}”`);
  };
  const clearSamples = () => {
    const kept = books.filter((b) => !b.sample);
    setBooks(kept);
    setToast("Fresh start. Your shelf is empty.");
  };

  const toggleFollow = (id: string) => {
    setFollowing((prev) => {
      const exists = prev.includes(id);
      setToast(exists ? "Unfollowed author" : "Following author");
      return exists ? prev.filter((x) => x !== id) : [...prev, id];
    });
  };

  const saveAuthorBook = (author: Author, ab: AuthorBook) => {
    const newBook: Book = {
      id: uid(),
      title: ab.title,
      author: author.name,
      cover: ab.cover,
      pages: ab.pages,
      status: "want",
      addedAt: Date.now(),
      sample: false,
    };
    setBooks((prev) => [...prev, newBook]);
    if (user) {
      setSyncStatus("syncing");
      pushBook(user.id, newBook).then(() => { setLastSynced(new Date()); setSyncStatus("synced"); }).catch(() => setSyncStatus("error"));
    }
    setToast(`Saved “${ab.title}” to Want to read`);
  };

  const openAuthor = (id: string) => {
    setSelectedAuthorId(id);
    setPage("authors");
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  const exportCSV = () => {
    const esc = (v: unknown) => `"${String(v ?? "").replace(/"/g, '""')}"`;
    const rows = [["Title", "Author", "Status", "Finished", "Started", "Rating", "Pages", "Note"], ...books.map((b) => [b.title, b.author, b.status, b.finishedAt ?? "", b.startedAt ?? "", b.rating ?? "", b.pages ?? "", b.note ?? ""])];
    download(`kept-books-${today()}.csv`, rows.map((r) => r.map(esc).join(",")).join("\n"), "text/csv");
  };
  const importJSON = async (f: File) => {
    try {
      const data = JSON.parse(await f.text());
      const list: Book[] = Array.isArray(data) ? data : data.books;
      if (!Array.isArray(list)) throw new Error();
      setBooks(list); if (data.goals) setGoals(data.goals);
      if (user) {
        setSyncStatus("syncing");
        Promise.all([
          pushAllBooks(user.id, list),
          data.goals ? pushAllGoals(user.id, data.goals) : Promise.resolve(),
        ]).then(() => { setLastSynced(new Date()); setSyncStatus("synced"); }).catch(() => setSyncStatus("error"));
      }
      setToast(`Restored ${list.length} books`);
    } catch { setToast("That file doesn't look like a Kept backup"); }
  };

  // group year books by month, numbered
  const grouped = useMemo(() => {
    const g: { month: number; items: { b: Book; n: number }[] }[] = [];
    yearBooks.forEach((b, i) => {
      const m = Number(b.finishedAt!.slice(5, 7)) - 1;
      if (!match(b)) return;
      let grp = g.find((x) => x.month === m);
      if (!grp) { grp = { month: m, items: [] }; g.push(grp); }
      grp.items.push({ b, n: i + 1 });
    });
    return g.reverse().map((x) => ({ ...x, items: x.items.reverse() }));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [yearBooks, q]);

  const maxMonth = Math.max(1, ...stats.perMonth);
  const remaining = Math.max(0, goal - yearBooks.length);

  return (
    <div className="grain relative min-h-screen">
      <div className="relative z-10 mx-auto max-w-5xl px-5 pb-32 sm:px-8">
        {/* Header */}
        <header className="flex items-center justify-between gap-4 py-6">
          <button
            onClick={() => { setPage("refuge"); setSelectedAuthorId(null); }}
            className="flex items-center gap-3 text-left"
          >
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-accent/20 bg-accent-soft/60 text-accent">
              <Bookmark size={18} strokeWidth={1.8} />
            </div>
            <div className="leading-tight">
              <div className="font-serif text-[26px] font-semibold leading-none tracking-tight">Readery<span className="text-accent">.</span></div>
              <div className="mt-1 hidden text-[11px] text-ink-soft sm:block">A peaceful refuge for your book collection.</div>
            </div>
          </button>

          <nav className="hidden items-center gap-1 rounded-full bg-paper-2 p-1 text-sm md:flex">
            {([
              ["refuge", "Refuge", BookOpen],
              ["authors", "Authors", Feather],
              ["quotes", "Quotes", Quote],
            ] as const).map(([id, label, Icon]) => (
              <button
                key={id}
                onClick={() => { setPage(id); if (id !== "authors") setSelectedAuthorId(null); }}
                className={cn(
                  "flex items-center gap-1.5 rounded-full px-3.5 py-1.5 transition",
                  page === id ? "bg-white font-medium text-ink shadow-sm" : "text-ink-soft hover:text-ink"
                )}
              >
                <Icon size={14} /> {label}
              </button>
            ))}
          </nav>

          <div className="flex items-center gap-1 sm:gap-2">
            <button onClick={() => setModal({})} className="hidden items-center gap-2 rounded-full bg-ink px-4 py-2 text-sm font-medium text-paper transition hover:bg-ink/85 sm:flex">
              <Plus size={16} /> Log a book <kbd className="ml-1 rounded bg-white/15 px-1.5 text-[11px] font-normal">N</kbd>
            </button>
            <Menu
              user={user}
              syncStatus={syncStatus}
              onOpenAccount={() => setAccountOpen(true)}
              onExportJSON={() => download(`readery-backup-${today()}.json`, JSON.stringify({ books, goals }, null, 2), "application/json")}
              onExportCSV={exportCSV}
              onImport={importJSON}
              onClear={() => {
                setBooks([]);
                setToast("Everything erased");
                if (user) {
                  setSyncStatus("syncing");
                  clearCloudBooks(user.id).then(() => { setLastSynced(new Date()); setSyncStatus("synced"); }).catch(() => setSyncStatus("error"));
                }
              }}
            />
          </div>
        </header>

        {/* Mobile page nav */}
        <nav className="mb-4 flex gap-1 rounded-full bg-paper-2 p-1 text-sm md:hidden">
          {([
            ["refuge", "Refuge", BookOpen],
            ["authors", "Authors", Feather],
            ["quotes", "Quotes", Quote],
          ] as const).map(([id, label, Icon]) => (
            <button
              key={id}
              onClick={() => { setPage(id); if (id !== "authors") setSelectedAuthorId(null); }}
              className={cn(
                "flex flex-1 items-center justify-center gap-1.5 rounded-full py-1.5 transition",
                page === id ? "bg-white font-medium text-ink shadow-sm" : "text-ink-soft hover:text-ink"
              )}
            >
              <Icon size={14} /> {label}
            </button>
          ))}
        </nav>

        {page === "authors" && (
          <AuthorsView
            following={following}
            onToggleFollow={toggleFollow}
            books={books}
            onSaveBook={saveAuthorBook}
            onNotify={(m) => setToast(m)}
            selectedAuthorId={selectedAuthorId}
            onSelectAuthor={setSelectedAuthorId}
          />
        )}

        {page === "quotes" && (
          <QuotesView
            following={following}
            books={books}
            onOpenAuthor={openAuthor}
            onNotify={(m) => setToast(m)}
          />
        )}

        {page === "refuge" && (<>

        {/* Hero */}
        <section className="rise grid gap-8 border-b border-line pb-10 pt-4 md:grid-cols-[1fr_auto] md:items-end">
          <div>
            <div className="mb-3 flex items-center gap-1 text-sm text-ink-soft">
              <button onClick={() => setYear((y) => y - 1)} className="rounded-full p-1 hover:bg-paper-2 hover:text-ink" aria-label="Previous year"><ChevronLeft size={16} /></button>
              <span className="min-w-[3.2rem] text-center font-medium tabular-nums text-ink">{year}</span>
              <button onClick={() => setYear((y) => Math.min(thisYear, y + 1))} disabled={year >= thisYear} className="rounded-full p-1 hover:bg-paper-2 hover:text-ink disabled:opacity-30" aria-label="Next year"><ChevronRight size={16} /></button>
              {year !== thisYear && <button onClick={() => setYear(thisYear)} className="ml-2 text-xs underline underline-offset-2">back to {thisYear}</button>}
            </div>
            <h1 className="font-serif text-[clamp(2.2rem,5.5vw,3.6rem)] font-light leading-[1.05] tracking-tight">
              {year === thisYear ? "This year you've read" : `In ${year} you read`}
              <br />
              <span className="font-semibold italic text-accent tabular-nums">{yearBooks.length}</span>{" "}
              <span className="font-normal">{yearBooks.length === 1 ? "book" : "books"}.</span>
            </h1>
            <p className="mt-4 max-w-md text-[15px] leading-relaxed text-ink-soft">
              {yearBooks.length === 0
                ? "Nothing logged yet. Finished something? Add it in a few seconds and it'll never be lost again."
                : <>That's <strong className="font-semibold text-ink">{stats.pages.toLocaleString()} pages</strong>
                  {stats.avg > 0 && <>, with an average rating of <strong className="font-semibold text-ink">{stats.avg.toFixed(1)}★</strong></>}
                  {stats.bestMonth && <>. Your best month was <strong className="font-semibold text-ink">{stats.bestMonth}</strong></>}
                  {stats.topAuthor && <>, and you kept coming back to <strong className="font-semibold text-ink">{stats.topAuthor[0]}</strong></>}.</>}
            </p>
          </div>

          {/* Goal */}
          <div className="flex items-center gap-5">
            <div className="relative h-32 w-32">
              <GoalRing value={yearBooks.length} goal={goal} />
              <div className="absolute inset-0 flex flex-col items-center justify-center">
                <span className="font-serif text-3xl font-semibold tabular-nums">{Math.round(Math.min(1, yearBooks.length / Math.max(1, goal)) * 100)}%</span>
                <span className="text-[11px] uppercase tracking-[.14em] text-ink-soft">of goal</span>
              </div>
            </div>
            <div className="text-sm">
              <div className="text-[11px] font-semibold uppercase tracking-[.12em] text-ink-soft">{year} goal</div>
              {editingGoal ? (
                <form className="mt-1 flex items-center gap-1" onSubmit={(e) => {
                  e.preventDefault();
                  setEditingGoal(false);
                  if (user) {
                    setSyncStatus("syncing");
                    pushGoal(user.id, String(year), goal).then(() => { setLastSynced(new Date()); setSyncStatus("synced"); }).catch(() => setSyncStatus("error"));
                  }
                }}>
                  <input type="number" min={1} max={999} autoFocus value={goal} onBlur={() => {
                    setEditingGoal(false);
                    if (user) {
                      setSyncStatus("syncing");
                      pushGoal(user.id, String(year), goal).then(() => { setLastSynced(new Date()); setSyncStatus("synced"); }).catch(() => setSyncStatus("error"));
                    }
                  }}
                    onChange={(e) => setGoals((g) => ({ ...g, [year]: Math.max(1, Number(e.target.value) || 1) }))}
                    className="w-20 rounded-md border border-line bg-white px-2 py-1 font-serif text-2xl outline-none focus:border-ink/40" />
                  <span className="text-ink-soft">books</span>
                </form>
              ) : (
                <button onClick={() => setEditingGoal(true)} className="group mt-0.5 flex items-center gap-2 font-serif text-2xl">
                  {yearBooks.length} <span className="text-ink-soft">/ {goal}</span>
                  <Pencil size={13} className="text-ink-soft opacity-0 transition group-hover:opacity-100" />
                </button>
              )}
              <p className="mt-1 max-w-[11rem] text-ink-soft">
                {remaining === 0 ? "Goal reached. Everything else is a bonus." :
                  pace === null ? `${remaining} short of the goal.` :
                  pace > 0 ? `${pace} ahead of schedule.` : pace === 0 ? "Right on pace." : `${-pace} behind pace. No pressure.`}
              </p>
            </div>
          </div>

          {/* Month bars */}
          <div className="md:col-span-2">
            <div className="flex h-20 items-end gap-1.5 sm:gap-2.5">
              {stats.perMonth.map((c, i) => {
                const future = year === thisYear && i > new Date().getMonth();
                return (
                  <div key={i} className="group flex flex-1 flex-col items-center gap-1.5">
                    <span className={cn("text-[11px] tabular-nums text-ink-soft transition", c ? "opacity-100" : "opacity-0")}>{c}</span>
                    <div className={cn("w-full rounded-sm transition-all duration-700", c ? "bg-ink group-hover:bg-accent" : future ? "border border-dashed border-line" : "bg-line")}
                      style={{ height: c ? `${(c / maxMonth) * 48 + 6}px` : "4px" }} />
                  </div>
                );
              })}
            </div>
            <div className="mt-2 flex gap-1.5 sm:gap-2.5">
              {MONTHS.map((m) => <span key={m} className="flex-1 text-center text-[10px] uppercase tracking-wider text-ink-soft">{m.slice(0, 1)}<span className="hidden sm:inline">{m.slice(1, 3)}</span></span>)}
            </div>
          </div>
        </section>

        {/* Currently reading */}
        {reading.length > 0 && (
          <section className="rise border-b border-line py-8">
            <h2 className="mb-4 flex items-center gap-2 text-[11px] font-semibold uppercase tracking-[.14em] text-ink-soft"><BookOpen size={14} /> Reading now</h2>
            <div className="grid gap-3 sm:grid-cols-2">
              {reading.map((b) => (
                <div key={b.id} className="flex items-center gap-4 rounded-xl border border-line bg-white/50 p-3 pr-4">
                  <button onClick={() => setModal({ book: b })}><Cover src={b.cover} title={b.title} author={b.author} className="h-20 w-[54px] text-[8px]" /></button>
                  <div className="min-w-0 flex-1">
                    <button onClick={() => setModal({ book: b })} className="block w-full truncate text-left font-serif text-lg leading-tight hover:underline">{b.title}</button>
                    <div className="truncate text-sm text-ink-soft">{b.author}</div>
                    {b.startedAt && <div className="mt-1 text-xs text-ink-soft/80">Started {fmtDate(b.startedAt)}</div>}
                  </div>
                  <button onClick={() => markFinished(b)} className="flex shrink-0 items-center gap-1.5 rounded-full border border-ink/15 px-3 py-1.5 text-sm font-medium transition hover:border-moss hover:bg-moss hover:text-white">
                    <Check size={14} /> Finished
                  </button>
                </div>
              ))}
            </div>
          </section>
        )}

        {/* Tabs */}
        <div className="sticky top-0 z-20 -mx-5 flex flex-wrap items-center gap-3 bg-paper/90 px-5 py-4 backdrop-blur sm:-mx-8 sm:px-8">
          <div className="flex flex-wrap gap-1 rounded-full bg-paper-2 p-1 text-sm">
            {([
              ["year", `Read in ${year}`],
              ["want", `Want to read${want.length ? ` · ${want.length}` : ""}`],
              ...(suggested.length > 0 ? [["suggested", `Suggested reads · ${suggested.length}`]] : []),
              ["all", "All years"],
            ] as [Tab, string][]).map(([t, l]) => (
              <button key={t} onClick={() => setTab(t)} className={cn("rounded-full px-3.5 py-1.5 transition", tab === t ? "bg-white font-medium shadow-sm" : "text-ink-soft hover:text-ink")}>{l}</button>
            ))}
          </div>
          <div className="relative ml-auto w-full sm:w-56">
            <Search size={15} className="absolute left-3 top-1/2 -translate-y-1/2 text-ink-soft" />
            <input value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Find a book…" className="w-full rounded-full border border-line bg-white/60 py-1.5 pl-9 pr-8 text-sm outline-none focus:border-ink/30 focus:bg-white" />
            {query && <button onClick={() => setQuery("")} className="absolute right-2.5 top-1/2 -translate-y-1/2 text-ink-soft"><X size={14} /></button>}
          </div>
        </div>

        {/* Lists */}
        {tab === "year" && (
          grouped.length === 0 ? (
            <Empty
              title={q ? "No books match that search" : `No books logged for ${year} yet`}
              body={q ? "Try a different title, author or word from your notes." : "When you finish a book, log it here. It takes about five seconds."}
              action={!q ? () => setModal({}) : undefined}
            />
          ) : (
            <div className="space-y-10 pt-2">
              {grouped.map((g) => (
                <section key={g.month} className="rise">
                  <div className="mb-2 flex items-baseline gap-3 border-b border-line pb-2">
                    <h3 className="font-serif text-2xl italic">{MONTHS[g.month]}</h3>
                    <span className="text-sm text-ink-soft">{g.items.length} {g.items.length === 1 ? "book" : "books"}</span>
                  </div>
                  <ul>
                    {g.items.map(({ b, n }) => (
                      <li key={b.id}>
                        <button onClick={() => setModal({ book: b })} className="group grid w-full grid-cols-[2.2rem_auto_1fr] items-start gap-4 rounded-xl px-2 py-4 text-left transition hover:bg-white/60 sm:grid-cols-[3rem_auto_1fr_auto] sm:items-center">
                          <span className="pt-1 font-serif text-xl tabular-nums text-ink-soft/60 sm:pt-0 sm:text-2xl">{String(n).padStart(2, "0")}</span>
                          <Cover src={b.cover} title={b.title} author={b.author} className="h-[76px] w-[50px] text-[8px] transition group-hover:-rotate-2" />
                          <div className="min-w-0">
                            <div className="font-serif text-lg leading-snug">{b.title}</div>
                            <div className="text-sm text-ink-soft">{b.author || "Unknown author"}</div>
                            {b.note && <p className="mt-1.5 line-clamp-2 font-serif text-[14px] italic leading-snug text-ink/70">“{b.note}”</p>}
                            <div className="mt-2 flex items-center gap-3 sm:hidden"><Stars value={b.rating} size={12} /><span className="text-xs text-ink-soft">{fmtDate(b.finishedAt)}</span></div>
                          </div>
                          <div className="hidden flex-col items-end gap-1.5 sm:flex">
                            <Stars value={b.rating} size={13} />
                            <span className="text-xs text-ink-soft">{fmtDate(b.finishedAt)}{b.pages ? ` · ${b.pages}p` : ""}</span>
                          </div>
                        </button>
                      </li>
                    ))}
                  </ul>
                </section>
              ))}
            </div>
          )
        )}

        {tab === "want" && (
          want.filter(match).length === 0 ? (
            <Empty title="Your to-read pile is empty" body="Heard about a book you want to get to? Save it here so you don't forget the title." action={() => setModal({ status: "want" })} actionLabel="Save a book for later" />
          ) : (
            <div className="grid grid-cols-2 gap-x-5 gap-y-8 pt-4 sm:grid-cols-3 md:grid-cols-5">
              {want.filter(match).map((b) => (
                <div key={b.id} className="rise group">
                  <button onClick={() => setModal({ book: b })} className="block w-full"><Cover src={b.cover} title={b.title} author={b.author} className="aspect-[2/3] w-full text-sm transition group-hover:-translate-y-1" /></button>
                  <div className="mt-3 font-serif leading-tight line-clamp-2">{b.title}</div>
                  <div className="truncate text-sm text-ink-soft">{b.author}</div>
                  <button onClick={() => startReading(b)} className="mt-2 text-xs font-medium text-accent hover:underline">Start reading →</button>
                </div>
              ))}
              <button onClick={() => setModal({ status: "want" })} className="flex aspect-[2/3] flex-col items-center justify-center gap-2 rounded border-2 border-dashed border-line text-sm text-ink-soft transition hover:border-ink/30 hover:text-ink">
                <Plus size={20} /> Add
              </button>
            </div>
          )
        )}

        {tab === "suggested" && (
          suggested.filter(match).length === 0 ? (
            <Empty title="No suggested reads left" body="You've cleared or added all suggestions. Your shelf is entirely yours." action={() => setModal({ status: "want" })} actionLabel="Add a book" />
          ) : (
            <div className="space-y-6 pt-4">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <p className="text-sm text-ink-soft">A few hand-picked reads to explore. None of these count toward your reading goal unless you start or finish them.</p>
                <button onClick={() => { clearSamples(); setTab("year"); }} className="shrink-0 rounded-full border border-line bg-white/70 px-3.5 py-1.5 text-xs font-medium text-ink-soft transition hover:bg-white hover:text-ink">Clear suggestions</button>
              </div>
              <div className="grid grid-cols-2 gap-x-5 gap-y-8 sm:grid-cols-3 md:grid-cols-5">
                {suggested.filter(match).map((b) => (
                  <div key={b.id} className="rise group">
                    <button onClick={() => setModal({ book: b })} className="block w-full"><Cover src={b.cover} title={b.title} author={b.author} className="aspect-[2/3] w-full text-sm transition group-hover:-translate-y-1" /></button>
                    <div className="mt-3 font-serif leading-tight line-clamp-2">{b.title}</div>
                    <div className="truncate text-sm text-ink-soft">{b.author}</div>
                    <div className="mt-2 flex flex-col items-start gap-1">
                      <button onClick={() => startReading(b)} className="text-xs font-medium text-accent hover:underline">Start reading →</button>
                      <button
                        onClick={() => {
                          const updated = { ...b, status: "want" as Status, sample: false };
                          setBooks((p) => p.map((x) => (x.id === b.id ? updated : x)));
                          if (user) {
                            setSyncStatus("syncing");
                            pushBook(user.id, updated).then(() => { setLastSynced(new Date()); setSyncStatus("synced"); }).catch(() => setSyncStatus("error"));
                          }
                          setToast(`Moved “${b.title}” to Want to read`);
                        }}
                        className="text-xs text-ink-soft hover:text-ink hover:underline"
                      >
                        + Save to Want to read
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )
        )}

        {tab === "all" && (
          finished.length === 0 ? <Empty title="No finished books yet" body="Every book you finish will show up here, year after year." action={() => setModal({})} /> : (
            <div className="space-y-10 pt-2">
              <div className="flex flex-wrap gap-3">
                <div className="rounded-xl border border-line bg-white/50 px-5 py-4">
                  <div className="font-serif text-3xl font-semibold">{finished.length}</div>
                  <div className="text-xs uppercase tracking-[.12em] text-ink-soft">books, all time</div>
                </div>
                <div className="rounded-xl border border-line bg-white/50 px-5 py-4">
                  <div className="font-serif text-3xl font-semibold">{finished.reduce((s, b) => s + (b.pages ?? 0), 0).toLocaleString()}</div>
                  <div className="text-xs uppercase tracking-[.12em] text-ink-soft">pages turned</div>
                </div>
              </div>
              {years.map((y) => {
                const list = finished.filter((b) => b.finishedAt!.startsWith(String(y)) && match(b));
                if (!list.length) return null;
                return (
                  <section key={y}>
                    <div className="mb-4 flex items-baseline gap-3 border-b border-line pb-2">
                      <button onClick={() => { setYear(y); setTab("year"); window.scrollTo({ top: 0, behavior: "smooth" }); }} className="font-serif text-2xl italic hover:text-accent">{y}</button>
                      <span className="text-sm text-ink-soft">{list.length} {list.length === 1 ? "book" : "books"}</span>
                    </div>
                    <div className="flex flex-wrap gap-3">
                      {[...list].reverse().map((b) => (
                        <button key={b.id} onClick={() => setModal({ book: b })} title={`${b.title} — ${b.author}`} className="transition hover:-translate-y-1">
                          <Cover src={b.cover} title={b.title} author={b.author} className="h-[96px] w-[64px] text-[9px]" />
                        </button>
                      ))}
                    </div>
                  </section>
                );
              })}
            </div>
          )
        )}
        </>)}
      </div>

      {/* Mobile FAB */}
      <button onClick={() => setModal({})} className="fixed bottom-6 right-5 z-30 flex items-center gap-2 rounded-full bg-ink px-5 py-3.5 font-medium text-paper shadow-xl sm:hidden" aria-label="Log a book">
        <Plus size={18} /> Log a book
      </button>

      {toast && (
        <div className="pop fixed bottom-6 left-1/2 z-[60] -translate-x-1/2 whitespace-nowrap rounded-full bg-ink px-5 py-2.5 text-sm text-paper shadow-xl max-sm:bottom-24">{toast}</div>
      )}

      {modal && (
        <BookModal
          key={modal.book?.id ?? "new"}
          initial={modal.book}
          defaultStatus={modal.status}
          onSave={save}
          onDelete={remove}
          onClose={() => setModal(null)}
        />
      )}

      {accountOpen && (
        <AccountModal
          user={user}
          syncStatus={syncStatus}
          lastSynced={lastSynced}
          onSyncNow={() => user && syncWithCloud(user, books, goals)}
          onClose={() => setAccountOpen(false)}
          onSignedIn={(msg) => setToast(msg)}
          onSignedOut={() => setToast("Signed out. Your shelf stays on this device.")}
        />
      )}
    </div>
  );
}

function Empty({ title, body, action, actionLabel = "Log your first book" }: { title: string; body: string; action?: () => void; actionLabel?: string }) {
  return (
    <div className="rise flex flex-col items-center py-20 text-center">
      <div className="mb-5 flex gap-1">
        {["#b4532a", "#4d6a4f", "#2b3a55"].map((c, i) => <div key={c} className="h-16 w-3 rounded-sm" style={{ background: c, transform: `rotate(${(i - 1) * 6}deg)`, opacity: 0.85 }} />)}
      </div>
      <h3 className="font-serif text-2xl">{title}</h3>
      <p className="mt-2 max-w-sm text-ink-soft">{body}</p>
      {action && <button onClick={action} className="mt-6 flex items-center gap-2 rounded-full bg-ink px-5 py-2.5 text-sm font-medium text-paper hover:bg-ink/85"><Plus size={16} /> {actionLabel}</button>}
    </div>
  );
}
