import { useState } from "react";
import { cn } from "../utils/cn";

const PALETTE = ["#7a3b2e", "#2f4a3a", "#2b3a55", "#8a6a2f", "#5b3a5a", "#3d5560", "#9a4a2a", "#44403c"];
const hash = (s: string) => [...s].reduce((a, c) => (a * 31 + c.charCodeAt(0)) >>> 0, 7);

export function Cover({ src, title, author, className }: { src?: string; title: string; author?: string; className?: string }) {
  const [failed, setFailed] = useState(false);
  const url = src ? (src.includes("?") ? src : src + "?default=false") : undefined;
  const bg = PALETTE[hash(title || "x") % PALETTE.length];
  return (
    <div className={cn("relative overflow-hidden rounded-[3px] shadow-[0_1px_0_rgba(0,0,0,.05),0_6px_14px_-6px_rgba(40,25,10,.45)] shrink-0 bg-paper-2", className)}>
      {url && !failed ? (
        <img src={url} alt={title} loading="lazy" onError={() => setFailed(true)} className="h-full w-full object-cover" />
      ) : (
        <div className="flex h-full w-full flex-col justify-between p-[10%] text-white/90" style={{ background: bg }}>
          <span className="font-serif text-[clamp(8px,1.1em,15px)] leading-tight line-clamp-4">{title || "Untitled"}</span>
          {author && <span className="text-[clamp(6px,.7em,10px)] uppercase tracking-wider opacity-70 line-clamp-1">{author}</span>}
        </div>
      )}
      <div className="pointer-events-none absolute inset-y-0 left-0 w-[6%] bg-gradient-to-r from-black/25 to-transparent" />
    </div>
  );
}
