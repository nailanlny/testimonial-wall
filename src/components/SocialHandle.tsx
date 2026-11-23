import { SourceIcon, isSource, profileUrl } from "../lib/sources";

/** "@username" + ikon platform, tertaut ke profil. Tidak tampil kalau pelanggan tidak mengisinya. */
export function SocialHandle({ platform, handle }: { platform: string | null; handle: string | null }) {
  if (!platform || !handle || !isSource(platform)) return null;
  return (
    <a
      href={profileUrl(platform, handle) ?? undefined}
      target="_blank"
      rel="noopener noreferrer nofollow"
      className="inline-flex min-w-0 items-center gap-1 text-xs text-ink/50 hover:text-ink"
    >
      <SourceIcon source={platform} className="h-3 w-3 shrink-0" />
      <span className="truncate">@{handle}</span>
    </a>
  );
}
