import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { CoinIcon, DownloadIcon } from "@/components/icons";
import { LogoutButton } from "@/components/logout-button";
import { DeletePlaylistButton, PlaylistCreateForm, RemovePlaylistItemButton } from "@/components/playlist-controls";
import { TrackRow } from "@/components/track-row";
import { getTrack, toPlayerQueue } from "@/lib/catalog";
import { formatKstDate, isPassActive } from "@/lib/format";
import { EMPTY_WALLET, totalCoins } from "@/lib/server/access";
import { listUserPlaylists } from "@/lib/server/playlists";
import { getViewer } from "@/lib/server/viewer";
import { getRecentDownloads } from "@/lib/server/wallet";

export const metadata: Metadata = {
  title: "내 정보",
  robots: { index: false, follow: false },
};

export default async function MePage({
  searchParams,
}: {
  searchParams?: Promise<{ checkout?: string; kind?: string }>;
}) {
  const viewer = await getViewer();
  if (!viewer.signedIn || !viewer.userId) redirect("/login?next=/me");

  const sp = (await searchParams) ?? {};
  const wallet = viewer.wallet ?? EMPTY_WALLET;
  const passActive = isPassActive(wallet.passExpiresAt);
  const unlockedTracks = viewer.access.unlocked.map((id) => getTrack(id)).filter((t): t is NonNullable<typeof t> => Boolean(t));
  const queue = toPlayerQueue(unlockedTracks, viewer.access);
  const [downloads, playlists] = await Promise.all([
    getRecentDownloads(viewer.userId),
    listUserPlaylists(viewer.userId).catch(() => [] as Awaited<ReturnType<typeof listUserPlaylists>>),
  ]);

  return (
    <div className="space-y-12 py-2">
      <header className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="label text-amber">내 정보</p>
          <h1 className="mt-1 font-display text-3xl font-bold sm:text-4xl">안녕하세요, {viewer.email?.split("@")[0] ?? "리스너"}님</h1>
          <p className="mt-2 text-sm text-paper-muted">{viewer.email}</p>
        </div>
        <LogoutButton />
      </header>

      {sp.checkout === "success" ? (
        <div className="card border-moss/40 bg-moss/[0.06] p-4 text-sm leading-relaxed text-paper-dim">
          <strong className="text-moss">결제가 완료됐어요.</strong> Polar의 주문 확인(웹훅)이 도착하면 코인·패스가 이 계정에 반영됩니다.
          보통 몇 초 안에 반영되며, 아직 안 보이면 잠시 후 새로고침해 주세요.
        </div>
      ) : null}

      {/* Wallet + pass */}
      <section aria-labelledby="wallet-heading" className="grid gap-4 sm:grid-cols-2">
        <div className="card p-6">
          <p className="label">코인 지갑</p>
          <p className="mt-2 flex items-center gap-2 font-display text-4xl font-bold text-amber">
            <CoinIcon className="h-7 w-7" />
            {totalCoins(wallet).toLocaleString("en-US")}
          </p>
          <p className="mt-2 text-sm text-paper-dim">
            유료 {wallet.paidCoins.toLocaleString("en-US")} · 보너스 {wallet.bonusCoins.toLocaleString("en-US")}
          </p>
          <p className="mt-1 text-xs text-paper-muted">잠금 해제 시 보너스 코인이 먼저 차감됩니다.</p>
        </div>
        <div className="card p-6">
          <p className="label">무제한 패스</p>
          {passActive ? (
            <>
              <p className="mt-2 font-display text-3xl font-bold text-moss">이용 중</p>
              <p className="mt-2 text-sm text-paper-dim">{formatKstDate(wallet.passExpiresAt)}까지 · 모든 곡 전체 감상 · MP3 다운로드</p>
            </>
          ) : (
            <>
              <p className="mt-2 font-display text-3xl font-bold text-paper-dim">없음</p>
              <p className="mt-2 text-sm text-paper-dim">30일·365일 패스로 모든 곡을 제한 없이 들어 보세요.</p>
            </>
          )}
          <Link href="/pricing" className="btn-ghost btn-sm mt-4">
            요금제 보기
          </Link>
        </div>
      </section>

      {/* Unlocked tracks */}
      <section aria-labelledby="unlocked-heading">
        <h2 id="unlocked-heading" className="font-display text-2xl font-bold">
          잠금 해제한 곡 <span className="text-base font-normal text-paper-muted">({unlockedTracks.length})</span>
        </h2>
        {unlockedTracks.length === 0 ? (
          <p className="mt-3 text-sm text-paper-dim">
            아직 잠금 해제한 곡이 없어요.{" "}
            <Link href="/charts" className="font-semibold text-amber underline underline-offset-2">
              차트에서 곡을 골라 보세요 →
            </Link>
          </p>
        ) : (
          <ul className="card mt-4 divide-y divide-white/[0.05] p-1.5">
            {unlockedTracks.map((t, i) => (
              <TrackRow key={t.id} track={t} access={viewer.access} queue={queue} index={i} />
            ))}
          </ul>
        )}
      </section>

      {/* Downloads */}
      <section aria-labelledby="downloads-heading">
        <h2 id="downloads-heading" className="font-display text-2xl font-bold">
          최근 다운로드
        </h2>
        {downloads.length === 0 ? (
          <p className="mt-3 text-sm text-paper-dim">아직 다운로드 기록이 없어요.</p>
        ) : (
          <ul className="card mt-4 divide-y divide-white/[0.05]">
            {downloads.map((d) => {
              const t = getTrack(d.track_id);
              return (
                <li key={d.id} className="flex items-center justify-between gap-3 px-4 py-3">
                  <span className="flex min-w-0 items-center gap-2 text-sm text-paper">
                    <DownloadIcon className="h-4 w-4 shrink-0 text-amber" />
                    <span className="truncate">{t ? t.title : d.track_id}</span>
                  </span>
                  <span className="shrink-0 font-mono text-[11px] text-paper-muted">{formatKstDate(d.created_at)}</span>
                </li>
              );
            })}
          </ul>
        )}
      </section>

      {/* My playlists */}
      <section aria-labelledby="myplaylists-heading">
        <h2 id="myplaylists-heading" className="font-display text-2xl font-bold">
          내 플레이리스트 <span className="text-base font-normal text-paper-muted">({playlists?.length ?? 0})</span>
        </h2>
        <div className="mt-4 max-w-md">
          <PlaylistCreateForm />
        </div>
        {!playlists || playlists.length === 0 ? (
          <p className="mt-4 text-sm text-paper-dim">
            아직 플레이리스트가 없어요. 위에서 첫 플레이리스트를 만들고, 곡 상세 화면의 &lsquo;플레이리스트에 담기&rsquo;로 곡을 추가하세요.
          </p>
        ) : (
          <ul className="mt-5 space-y-4">
            {playlists.map((p) => (
              <li key={p.id} className="card p-5">
                <div className="flex items-center justify-between gap-3">
                  <p className="font-display text-xl font-bold text-paper">{p.name}</p>
                  <div className="flex items-center gap-1">
                    <span className="mr-1 text-xs text-paper-muted">{p.trackIds.length}곡</span>
                    <DeletePlaylistButton playlistId={p.id} />
                  </div>
                </div>
                {p.trackIds.length === 0 ? (
                  <p className="mt-2 text-xs text-paper-muted">빈 플레이리스트예요. 곡 상세에서 &lsquo;플레이리스트에 담기&rsquo;를 누르세요.</p>
                ) : (
                  <ul className="mt-3 divide-y divide-white/[0.05]">
                    {p.trackIds.map((id) => {
                      const t = getTrack(id);
                      if (!t) return null;
                      return (
                        <li key={id} className="flex items-center justify-between gap-3 py-2">
                          <Link href={`/tracks/${t.id}`} className="min-w-0 truncate text-sm text-paper-dim hover:text-paper">
                            {t.title}
                          </Link>
                          <RemovePlaylistItemButton playlistId={p.id} trackId={id} />
                        </li>
                      );
                    })}
                  </ul>
                )}
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}
