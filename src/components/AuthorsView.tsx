import { useState } from "react";
import { ArrowLeft, BookmarkPlus, Check, Copy, Heart, Quote, Search, X } from "lucide-react";
import { AUTHORS, type Author, type AuthorBook } from "../data/authors";
import type { Book } from "../types";
import { Cover } from "./Cover";
import { cn } from "../utils/cn";

interface Props {
  following: string[];
  onToggleFollow: (id: string) => void;
  books: Book[];
  onSaveBook: (author: Author, book: AuthorBook) => void;
  onNotify: (msg: string) => void;
  selectedAuthorId: string | null;
  onSelectAuthor: (id: string | null) => void;
}

export function AuthorsView({ following, onToggleFollow, books, onSaveBook, onNotify, selectedAuthorId, onSelectAuthor }: Props) {
  const [filter, setFilter] = useState<"all" | "following">("all");
  const [query, setQuery] = useState("");
  const [copiedKey, setCopiedKey] = useState<string | null>(null);

  const selected = AUTHORS.find((a) => a.id === selectedAuthorId) ?? null;

  const copyQuote = (key: string, text: string, author: string) => {
    navigator.clipboard?.writeText(`“${text}” — ${author}`).catch(() => {});
    setCopiedKey(key);
    onNotify("Quote copied");
    setTimeout(() => setCopiedKey(null), 1600);
  };

  if (selected) {
    const isFollowing = following.includes(selected.id);
    return (
      <div className="rise space-y-10 pb-12 pt-4">
        <button
          onClick={() => onSelectAuthor(null)}
          className="inline-flex items-center gap-1.5 text-sm text-ink-soft transition hover:text-ink"
        >
          <ArrowLeft size={16} /> Back to authors
        </button>

        {/* Author hero */}
        <section className="grid gap-6 border-b border-line pb-10 md:grid-cols-[auto_1fr_auto] md:items-center">
          <div
            className="flex h-24 w-24 items-center justify-center rounded-full font-serif text-3xl font-medium text-paper shadow-md"
            style={{ background: selected.accent }}
          >
            {selected.initials}
          </div>
          <div>
            <div className="mb-1.5 flex flex-wrap items-center gap-2 text-xs uppercase tracking-[.12em] text-ink-soft">
              <span>{selected.origin}</span>
              <span>·</span>
              <span>{selected.era}</span>
            </div>
            <h1 className="font-serif text-4xl font-normal tracking-tight">{selected.name}</h1>
            <p className="mt-3 max-w-2xl text-[15px] leading-relaxed text-ink-soft">{selected.bio}</p>
            <div className="mt-4 flex flex-wrap gap-1.5">
              {selected.genres.map((g) => (
                <span key={g} className="rounded-full bg-paper-2 px-3 py-1 text-xs text-ink-soft">{g}</span>
              ))}
            </div>
          </div>
          <button
            onClick={() => onToggleFollow(selected.id)}
            className={cn(
              "inline-flex shrink-0 items-center justify-center gap-2 rounded-full px-5 py-2.5 text-sm font-medium transition",
              isFollowing
                ? "border border-ink/20 bg-white text-ink hover:bg-paper-2"
                : "bg-ink text-paper hover:bg-ink/85"
            )}
          >
            <Heart size={15} className={isFollowing ? "fill-accent text-accent" : ""} />
            {isFollowing ? "Following" : "Follow author"}
          </button>
        </section>

        {/* Books */}
        <section>
          <div className="mb-5 flex items-baseline justify-between">
            <h2 className="font-serif text-2xl italic">Books</h2>
            <span className="text-sm text-ink-soft">{selected.books.length} {selected.books.length === 1 ? "title" : "titles"}</span>
          </div>
          <div className="grid grid-cols-2 gap-6 sm:grid-cols-3 md:grid-cols-4">
            {selected.books.map((ab) => {
              const onShelf = books.some((b) => b.title.toLowerCase() === ab.title.toLowerCase());
              return (
                <div key={ab.title} className="group flex flex-col">
                  <Cover src={ab.cover} title={ab.title} author={selected.name} className="aspect-[2/3] w-full text-sm transition group-hover:-translate-y-1" />
                  <div className="mt-3 font-serif leading-snug">{ab.title}</div>
                  <div className="text-xs text-ink-soft">{ab.year} · {ab.pages}p</div>
                  <button
                    disabled={onShelf}
                    onClick={() => onSaveBook(selected, ab)}
                    className={cn(
                      "mt-2.5 inline-flex items-center justify-center gap-1.5 rounded-full px-3 py-1.5 text-xs font-medium transition",
                      onShelf
                        ? "bg-moss/10 text-moss"
                        : "border border-line bg-white/80 text-ink hover:border-ink/30 hover:bg-white"
                    )}
                  >
                    {onShelf ? <><Check size={13} /> On your shelf</> : <><BookmarkPlus size={13} /> Save to shelf</>}
                  </button>
                </div>
              );
            })}
          </div>
        </section>

        {/* Favourite quotes */}
        <section className="border-t border-line pt-10">
          <div className="mb-5 flex items-baseline justify-between">
            <h2 className="flex items-center gap-2 font-serif text-2xl italic"><Quote size={20} className="text-accent" /> Favourite quotes</h2>
            <span className="text-sm text-ink-soft">{selected.quotes.length} kept</span>
          </div>
          <div className="grid gap-4 md:grid-cols-2">
            {selected.quotes.map((q, i) => {
              const key = `${selected.id}-${i}`;
              return (
                <blockquote key={key} className="relative rounded-2xl border border-line bg-white/55 p-6">
                  <p className="font-serif text-lg italic leading-relaxed text-ink">“{q.text}”</p>
                  <footer className="mt-4 flex items-center justify-between text-xs text-ink-soft">
                    <span>From <strong className="font-medium text-ink">{q.book}</strong></span>
                    <button
                      onClick={() => copyQuote(key, q.text, selected.name)}
                      className="inline-flex items-center gap-1 rounded-full px-2.5 py-1 transition hover:bg-paper-2 hover:text-ink"
                    >
                      {copiedKey === key ? <><Check size={12} className="text-moss" /> Copied</> : <><Copy size={12} /> Copy</>}
                    </button>
                  </footer>
                </blockquote>
              );
            })}
          </div>
        </section>
      </div>
    );
  }

  const q = query.trim().toLowerCase();
  const list = AUTHORS.filter((a) => {
    if (filter === "following" && !following.includes(a.id)) return false;
    if (!q) return true;
    return (
      a.name.toLowerCase().includes(q) ||
      a.origin.toLowerCase().includes(q) ||
      a.genres.some((g) => g.toLowerCase().includes(q)) ||
      a.books.some((b) => b.title.toLowerCase().includes(q))
    );
  });

  return (
    <div className="rise space-y-8 pb-12 pt-4">
      <section className="border-b border-line pb-8">
        <div className="text-[11px] font-semibold uppercase tracking-[.14em] text-ink-soft">Authors &amp; Voices</div>
        <h1 className="mt-2 font-serif text-[clamp(2rem,4.5vw,3rem)] font-light leading-[1.08] tracking-tight">
          Follow the writers you <span className="font-semibold italic text-accent">return to.</span>
        </h1>
        <p className="mt-3 max-w-lg text-[15px] leading-relaxed text-ink-soft">
          Explore bibliographies, save books to your shelf in one tap, and linger on favourite lines.
        </p>

        <div className="mt-6 flex flex-wrap items-center gap-3">
          <div className="flex gap-1 rounded-full bg-paper-2 p-1 text-sm">
            <button onClick={() => setFilter("all")} className={cn("rounded-full px-3.5 py-1.5 transition", filter === "all" ? "bg-white font-medium shadow-sm" : "text-ink-soft hover:text-ink")}>
              All authors · {AUTHORS.length}
            </button>
            <button onClick={() => setFilter("following")} className={cn("rounded-full px-3.5 py-1.5 transition", filter === "following" ? "bg-white font-medium shadow-sm" : "text-ink-soft hover:text-ink")}>
              Following · {following.length}
            </button>
          </div>
          <div className="relative ml-auto w-full sm:w-60">
            <Search size={15} className="absolute left-3 top-1/2 -translate-y-1/2 text-ink-soft" />
            <input
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search authors or books…"
              className="w-full rounded-full border border-line bg-white/60 py-1.5 pl-9 pr-8 text-sm outline-none focus:border-ink/30 focus:bg-white"
            />
            {query && <button onClick={() => setQuery("")} className="absolute right-2.5 top-1/2 -translate-y-1/2 text-ink-soft"><X size={14} /></button>}
          </div>
        </div>
      </section>

      {list.length === 0 ? (
        <div className="py-16 text-center">
          <h3 className="font-serif text-2xl">
            {filter === "following" ? "You're not following any authors yet" : "No authors match that search"}
          </h3>
          <p className="mt-2 text-ink-soft">
            {filter === "following" ? "Switch to All authors and tap Follow on anyone whose voice stays with you." : "Try another name, genre, or book title."}
          </p>
        </div>
      ) : (
        <div className="grid gap-5 md:grid-cols-2">
          {list.map((a) => {
            const isFollowing = following.includes(a.id);
            return (
              <div key={a.id} className="group flex flex-col justify-between rounded-2xl border border-line bg-white/50 p-6 transition hover:bg-white/80 hover:shadow-sm">
                <div>
                  <div className="flex items-start justify-between gap-4">
                    <button onClick={() => onSelectAuthor(a.id)} className="flex items-center gap-3.5 text-left">
                      <div
                        className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full font-serif text-lg font-medium text-paper"
                        style={{ background: a.accent }}
                      >
                        {a.initials}
                      </div>
                      <div>
                        <div className="font-serif text-xl leading-tight group-hover:text-accent">{a.name}</div>
                        <div className="text-xs text-ink-soft">{a.origin}</div>
                      </div>
                    </button>
                    <button
                      onClick={() => onToggleFollow(a.id)}
                      className={cn(
                        "inline-flex shrink-0 items-center gap-1.5 rounded-full px-3 py-1.5 text-xs font-medium transition",
                        isFollowing ? "bg-accent-soft/70 text-accent" : "border border-line bg-white text-ink-soft hover:text-ink"
                      )}
                    >
                      <Heart size={12} className={isFollowing ? "fill-accent text-accent" : ""} />
                      {isFollowing ? "Following" : "Follow"}
                    </button>
                  </div>
                  <p className="mt-4 line-clamp-2 font-serif text-[15px] italic leading-relaxed text-ink/75">
                    “{a.quotes[0]?.text}”
                  </p>
                </div>

                <div className="mt-5 flex items-center justify-between border-t border-line pt-4 text-xs text-ink-soft">
                  <span>{a.books.length} {a.books.length === 1 ? "book" : "books"} · {a.quotes.length} quotes</span>
                  <button onClick={() => onSelectAuthor(a.id)} className="font-medium text-ink hover:text-accent">
                    Explore author →
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
