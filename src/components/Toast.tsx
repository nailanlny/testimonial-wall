import { useCallback, useEffect, useRef, useState } from "react";

const DURATION_MS = 5000;

interface ToastState {
  id: number;
  message: string;
  tone: "default" | "error";
  undo?: () => void;
}

interface ShowOptions {
  /** Dipanggil kalau admin klik "Urungkan". */
  onUndo?: () => void;
  /** Dipanggil saat toast selesai tanpa diurungkan (mis. hapus permanen ditunda sampai di sini). */
  onCommit?: () => void;
  tone?: ToastState["tone"];
}

/**
 * Satu toast di bawah layar, dengan tombol "Urungkan" opsional.
 * Toast baru menggantikan yang lama; aksi tertunda milik toast lama langsung dijalankan.
 */
export function useToast() {
  const [toast, setToast] = useState<ToastState | null>(null);
  const timer = useRef<number | undefined>(undefined);
  const commit = useRef<(() => void) | undefined>(undefined);

  const flush = useCallback(() => {
    window.clearTimeout(timer.current);
    const fn = commit.current;
    commit.current = undefined;
    fn?.();
  }, []);

  const show = useCallback((message: string, opts: ShowOptions = {}) => {
    flush();
    const id = Date.now();
    commit.current = opts.onCommit;
    const undo = opts.onUndo
      ? () => {
          window.clearTimeout(timer.current);
          commit.current = undefined;
          setToast(null);
          opts.onUndo!();
        }
      : undefined;
    setToast({ id, message, tone: opts.tone ?? "default", undo });
    timer.current = window.setTimeout(() => {
      flush();
      setToast((t) => (t?.id === id ? null : t));
    }, DURATION_MS);
  }, [flush]);

  // Aksi tertunda tetap dijalankan kalau halaman ditutup/berpindah.
  useEffect(() => {
    window.addEventListener("pagehide", flush);
    return () => {
      window.removeEventListener("pagehide", flush);
      flush();
    };
  }, [flush]);

  const close = useCallback(() => {
    flush();
    setToast(null);
  }, [flush]);

  const node = toast ? (
    <div className="pointer-events-none fixed inset-x-0 bottom-[max(1rem,env(safe-area-inset-bottom))] z-50 flex justify-center px-4">
      <div
        role="status"
        className={`pointer-events-auto flex max-w-md items-center gap-3 rounded-full py-2 pr-2 pl-5 text-sm text-white shadow-[0_12px_32px_-10px_rgba(0,1,22,.5)] ${
          toast.tone === "error" ? "bg-red-600" : "bg-ink"
        }`}
      >
        <span className="min-w-0 flex-1">{toast.message}</span>
        {toast.undo && (
          <button className="rounded-full bg-white/15 px-3 py-1.5 font-semibold hover:bg-white/25" onClick={toast.undo}>
            Urungkan
          </button>
        )}
        <button aria-label="Tutup" className="grid h-8 w-8 place-items-center rounded-full text-white/70 hover:bg-white/10 hover:text-white" onClick={close}>
          <svg viewBox="0 0 24 24" className="h-4 w-4" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18" /></svg>
        </button>
      </div>
    </div>
  ) : null;

  return { show, node };
}
