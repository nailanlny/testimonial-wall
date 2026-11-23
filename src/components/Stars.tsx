import { useState } from "react";

const PATH = "M12 2.5l2.94 5.96 6.56.95-4.75 4.63 1.12 6.53L12 17.5l-5.87 3.07 1.12-6.53L2.5 9.41l6.56-.95L12 2.5z";

function Star({ filled, className }: { filled: boolean; className: string }) {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true" className={className}>
      <path d={PATH} className={filled ? "fill-amber-400" : "fill-stone-200"} />
    </svg>
  );
}

export function Stars({ value, size = "sm" }: { value: number; size?: "sm" | "md" }) {
  const cls = size === "sm" ? "h-4 w-4" : "h-5 w-5";
  return (
    <span className="inline-flex gap-0.5" role="img" aria-label={`${value} dari 5 bintang`}>
      {[1, 2, 3, 4, 5].map((n) => (
        <Star key={n} filled={n <= value} className={cls} />
      ))}
    </span>
  );
}

const WORDS = ["", "Kurang", "Lumayan", "Baik", "Bagus", "Luar biasa!"];

export function StarInput({ value, onChange, invalid }: { value: number; onChange: (n: number) => void; invalid?: boolean }) {
  const [hover, setHover] = useState(0);
  const shown = hover || value;
  return (
    <div className="flex items-center gap-3">
      <div role="radiogroup" aria-label="Rating" aria-invalid={invalid} className="flex" onMouseLeave={() => setHover(0)}>
        {[1, 2, 3, 4, 5].map((n) => (
          <button
            key={n}
            type="button"
            role="radio"
            aria-checked={value === n}
            aria-label={`${n} bintang`}
            onClick={() => onChange(n)}
            onMouseEnter={() => setHover(n)}
            className="rounded-md p-1 transition hover:scale-110 focus-visible:outline-2 focus-visible:outline-brand-600"
          >
            <Star filled={n <= shown} className="h-8 w-8" />
          </button>
        ))}
      </div>
      <span className="text-sm font-medium text-stone-500">{WORDS[shown]}</span>
    </div>
  );
}
