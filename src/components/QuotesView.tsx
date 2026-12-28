import { useState } from "react";
import { Check, Copy, Quote } from "lucide-react";
import { AUTHORS } from "../data/authors";
import type { Book } from "../types";
import { cn } from "../utils/cn";

interface Props {
  following: string[];
  books: Book[];
  onOpenAuthor: (id: string) => void;
  onNotify: (msg: string) => void;
}

export function QuotesView({ following, books, onOpenAuthor, onNotify }: Props) {
  const [filter, setFilter] = useState<"all" | "following" | "mine">("all");
  const [copiedKey, setCopiedKey] = useState<string | null>(null);

  const authorQuotes = AUTHORS.flatMap((a) =>
    a.quotes.map((q, i) => ({
      id: `${a.id}-${i}`,
      text: q.text,
      book: q.book,
      author: a.name,
      authorId: a.id,
      accent: a.accent,
      isFollowed: following.includes(a.id),
      isMine: false,
    }))
  );

  const myNotes = books
    .filter((b) => b.note && b.note.trim().length > 0)
    .map((b) => ({
      id: `note-${b.id}`,
      text: b.note!.trim(),
      book: b.title,
      author: b.author || "My shelf",
      authorId: null as string | null,
      accent: "#4d6a4f",
      isFollowed: false,
      isMine: true,
    }));

  const items =
    filter === "mine"
      ? myNotes
      : filter === "following"
      ? authorQuotes.filter((q) => q.isFollowed)
      : [...myNotes, ...authorQuotes];

  const copy = (id: string, text: string, author: string) => {
    navigator.clipboard?.writeText(`“${text}” — ${author}`).catch(() => {});
    setCopiedKey(id);
    onNotify("Quote copied");
    setTimeout(() => setCopiedKey(null), 1600);
  };

  return (
    <div className="rise space-y-8 pb-12 pt-4">
      <section className="border-b border-line pb-8">
        <div className="text-[11px] font-semibold uppercase tracking-[.14em] text-ink-soft">Commonplace Book</div>
        <h1 className="mt-2 font-serif text-[clamp(2rem,4.5vw,3rem)] font-light leading-[1.08] tracking-tight">
          Lines worth <span className="font-semibold italic text-accent">keeping.</span>
        </h1>
        <p className="mt-3 max-w-lg text-[15px] leading-relaxed text-ink-soft">
          Favourite quotes from authors alongside the notes you leave inside your own books.
        </p>

        <div className="mt-6 flex flex-wrap gap-1 rounded-full bg-paper-2 p-1 text-sm w-fit">
          {([
            ["all", `All · ${myNotes.length + authorQuotes.length}`],
            ["following", `Followed authors · ${authorQuotes.filter((q) => q.isFollowed).length}`],
            ["mine", `My notes · ${myNotes.length}`],
          ] as const).map(([id, label]) => (
            <button
              key={id}
              onClick={() => setFilter(id)}
              className={cn("rounded-full px-3.5 py-1.5 transition", filter === id ? "bg-white font-medium shadow-sm" : "text-ink-soft hover:text-ink")}
            >
              {label}
            </button>
          ))}
        </div>
      </section>

      {items.length === 0 ? (
        <div className="py-16 text-center">
          <Quote size={28} className="mx-auto mb-3 text-ink-soft/40" />
          <h3 className="font-serif text-2xl">
            {filter === "mine" ? "No book notes yet" : "No quotes from followed authors yet"}
          </h3>
          <p className="mt-2 text-ink-soft">
            {filter === "mine" ? "Add a note when you log a book and it will appear here." : "Follow a few authors in the Authors tab to gather their quotes here."}
          </p>
        </div>
      ) : (
        <div className="columns-1 gap-5 space-y-5 md:columns-2">
          {items.map((item) => (
            <blockquote key={item.id} className="break-inside-avoid rounded-2xl border border-line bg-white/55 p-6">
              <div className="mb-3 h-0.5 w-8 rounded-full" style={{ background: item.accent }} />
              <p className="font-serif text-xl italic leading-relaxed text-ink">“{item.text}”</p>
              <footer className="mt-5 flex items-center justify-between gap-2 text-xs text-ink-soft">
                <div className="min-w-0">
                  {item.authorId ? (
                    <button onClick={() => onOpenAuthor(item.authorId!)} className="font-medium text-ink hover:text-accent">
                      {item.author}
                    </button>
                  ) : (
                    <span className="font-medium text-ink">{item.author}</span>
                  )}
                  <span className="mx-1.5">·</span>
                  <span className="italic">{item.book}</span>
                </div>
                <button
                  onClick={() => copy(item.id, item.text, item.author)}
                  className="inline-flex shrink-0 items-center gap-1 rounded-full px-2.5 py-1 transition hover:bg-paper-2 hover:text-ink"
                >
                  {copiedKey === item.id ? <><Check size={12} className="text-moss" /> Copied</> : <><Copy size={12} /> Copy</>}
                </button>
              </footer>
            </blockquote>
          ))}
        </div>
      )}
    </div>
  );
}
