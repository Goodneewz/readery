import { Star } from "lucide-react";
import { useState } from "react";
import { cn } from "../utils/cn";

export function Stars({ value = 0, onChange, size = 14 }: { value?: number; onChange?: (v: number) => void; size?: number }) {
  const [hover, setHover] = useState(0);
  const shown = hover || value;
  return (
    <div className="flex items-center gap-0.5" onMouseLeave={() => setHover(0)}>
      {[1, 2, 3, 4, 5].map((n) => (
        <button
          key={n}
          type="button"
          disabled={!onChange}
          aria-label={`${n} star${n > 1 ? "s" : ""}`}
          onMouseEnter={() => onChange && setHover(n)}
          onClick={() => onChange?.(value === n ? 0 : n)}
          className={cn("transition-transform", onChange && "hover:scale-110 cursor-pointer p-0.5")}
        >
          <Star
            style={{ width: size, height: size }}
            className={cn(n <= shown ? "fill-accent text-accent" : "fill-transparent text-ink/20")}
            strokeWidth={1.6}
          />
        </button>
      ))}
    </div>
  );
}
