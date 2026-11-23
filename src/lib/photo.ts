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
