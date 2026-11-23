import { useEffect, useState, type RefObject } from "react";
import { BRAND, SOCIALS } from "../../lib/brand";
import { SourceIcon } from "../../lib/sources";

const BAR_HEIGHT = 64;

/**
 * Top bar: transparan di atas, berubah jadi pill kaca melayang saat di-scroll.
 * Tombol "Tulis Feedback" kecil muncul (desktop) setelah tombol besar di hero lewat.
 */
export function TopBar({ heroCta, onWrite }: { heroCta: RefObject<HTMLElement | null>; onWrite: () => void }) {
  const [scrolled, setScrolled] = useState(false);
  const [heroCtaVisible, setHeroCtaVisible] = useState(true);

  useEffect(() => {
    const update = () => {
      setScrolled(window.scrollY > 8);
      const el = heroCta.current;
      // Tidak terlihat = sudah lewat di bawah top bar, atau disembunyikan (HP).
      setHeroCtaVisible(!!el && el.offsetParent !== null && el.getBoundingClientRect().bottom > BAR_HEIGHT);
    };
    update();
    window.addEventListener("scroll", update, { passive: true });
    window.addEventListener("resize", update);
    return () => {
      window.removeEventListener("scroll", update);
      window.removeEventListener("resize", update);
    };
  }, [heroCta]);

  return (
    <div className="sticky top-0 z-30 h-16">
      <div className="mx-auto h-full max-w-5xl px-2 sm:px-4">
        <div
          className={`flex items-center justify-between gap-3 rounded-full transition-all duration-300 ease-out ${
            scrolled
              ? "h-[3.25rem] translate-y-2 bg-white/70 px-3 shadow-[0_8px_30px_-12px_rgba(0,1,22,.25)] ring-1 ring-ink/5 backdrop-blur-xl sm:px-4"
              : "h-16 bg-transparent px-2"
          }`}
        >
          <a href="#" onClick={(e) => { e.preventDefault(); window.scrollTo({ top: 0, behavior: "smooth" }); }} className="text-lg font-bold tracking-tight">
            {BRAND}
          </a>
          <div className="flex items-center gap-1.5">
            <nav aria-label="Media sosial" className="flex items-center gap-1.5">
              {SOCIALS.map((s) => (
                <a
                  key={s.source}
                  href={s.href}
                  target="_blank"
                  rel="noopener noreferrer"
                  aria-label={`${s.label} ${s.handle}`}
                  title={`${s.label} ${s.handle}`}
                  className="grid h-9 w-9 place-items-center rounded-full border border-ink/10 bg-white/60 text-ink transition hover:border-ink hover:bg-ink hover:text-white"
                >
                  <SourceIcon source={s.source} className="h-4 w-4" />
                </a>
              ))}
            </nav>
            <div
              className={`hidden overflow-hidden transition-all duration-300 sm:block ${heroCtaVisible ? "max-w-0 opacity-0" : "ml-1.5 max-w-48 opacity-100"}`}
              aria-hidden={heroCtaVisible}
            >
              <button className="btn-primary px-4 py-2 whitespace-nowrap" tabIndex={heroCtaVisible ? -1 : 0} onClick={onWrite}>
                Tulis Feedback
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
