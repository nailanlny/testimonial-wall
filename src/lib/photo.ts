import imageCompression from "browser-image-compression";
import { UserError } from "./types";

export const RAW_MAX_MB = 10; // foto HP mentah biasanya 3-8 MB
export const FINAL_MAX_BYTES = 2 * 1024 * 1024; // batas bucket
const ACCEPTED = ["image/jpeg", "image/png"];

export function checkPhoto(file: File) {
  if (!ACCEPTED.includes(file.type)) throw new UserError("Foto harus berformat JPG atau PNG.");
  if (file.size > RAW_MAX_MB * 1024 * 1024) throw new UserError(`Ukuran foto maksimal ${RAW_MAX_MB} MB.`);
}

/** Kecilkan foto di browser sebelum diunggah: lebar/tinggi maks 1280 px, JPEG, target ~0,5 MB. */
export async function compressPhoto(file: File, opts: { maxPx?: number; maxMB?: number } = {}): Promise<Blob> {
  checkPhoto(file);
  const out = await imageCompression(file, {
    maxSizeMB: opts.maxMB ?? 0.5,
    maxWidthOrHeight: opts.maxPx ?? 1280,
    useWebWorker: true,
    fileType: "image/jpeg",
    initialQuality: 0.8,
  });
  if (out.size > FINAL_MAX_BYTES) throw new UserError("Foto terlalu besar setelah dikompres. Coba foto lain.");
  return out;
}

/** Potong tengah ke rasio tertentu (default 4:5, seperti post portrait Instagram), lalu kecilkan. */
export async function cropToAspect(file: File, aspect = 4 / 5, outW = 800): Promise<File> {
  checkPhoto(file);
  const bmp = await createImageBitmap(file);
  let sw = bmp.width, sh = bmp.height;
  if (sw / sh > aspect) sw = Math.round(sh * aspect);
  else sh = Math.round(sw / aspect);
  const sx = Math.round((bmp.width - sw) / 2), sy = Math.round((bmp.height - sh) / 2);
  const w = Math.min(outW, sw), h = Math.round(w / aspect);
  const canvas = document.createElement("canvas");
  canvas.width = w;
  canvas.height = h;
  canvas.getContext("2d")!.drawImage(bmp, sx, sy, sw, sh, 0, 0, w, h);
  bmp.close();
  const blob = await new Promise<Blob | null>((r) => canvas.toBlob(r, "image/jpeg", 0.85));
  if (!blob) throw new UserError("Gagal memproses foto. Coba foto lain.");
  return new File([blob], "cover.jpg", { type: "image/jpeg" });
}
