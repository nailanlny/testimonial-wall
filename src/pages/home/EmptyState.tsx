import { ChatStarIcon } from "../../components/icons";
import { BRAND, SOCIALS } from "../../lib/brand";

/** Tampil saat belum ada testimoni (umum) atau belum ada untuk event yang difilter. */
export function EmptyState({ filtered, onWrite, onShowAll }: { filtered: boolean; onWrite: () => void; onShowAll: () => void }) {
  return (
    <div className="card px-6 py-12 text-center sm:py-16">
      <div className="mx-auto mb-6 grid h-20 w-20 place-items-center rounded-full border border-ink/10 bg-paper text-ink">
        <ChatStarIcon />
      </div>
      {filtered ? (
        <>
          <p className="text-xl font-bold">Belum ada testimoni untuk artis ini</p>
          <p className="mt-2 text-ink/50">Pernah beli tiket ini lewat {BRAND}? Ceritakan pengalamanmu.</p>
        </>
      ) : (
        <>
          <p className="text-xl font-bold">Jadilah yang pertama!</p>
          <p className="mx-auto mt-2 max-w-md text-ink/50">
            Testimoni pelanggan {BRAND} akan muncul di sini. Pernah pakai jasa kami? Bagikan ceritamu, boleh juga dengan foto wristband atau momen konsernya.
          </p>
        </>
      )}
      <div className="mt-6 flex flex-col items-center justify-center gap-3 sm:flex-row">
        <button className="btn-primary px-6 py-3" onClick={onWrite}>Tulis Feedback</button>
        {filtered && <button className="btn-ghost" onClick={onShowAll}>Lihat semua testimoni</button>}
      </div>
      {!filtered && (
        <p className="mt-6 text-sm text-ink/50">
          Sementara itu, cek bukti transaksi di{" "}
          {SOCIALS.map((s, i) => (
            <span key={s.source}>
              {i > 0 && (i === SOCIALS.length - 1 ? " atau " : ", ")}
              <a href={s.href} target="_blank" rel="noopener noreferrer" className="font-semibold text-ink underline-offset-2 hover:underline">{s.label}</a>
            </span>
          ))}{" "}
          kami.
        </p>
      )}
    </div>
  );
}
