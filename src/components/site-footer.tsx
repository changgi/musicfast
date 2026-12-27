import Link from "next/link";
import { LogoMark } from "@/components/icons";
import { site } from "@/lib/site";

export function SiteFooter() {
  return (
    <footer className="mt-20 border-t border-white/[0.06] bg-ink-900">
      <div className="mx-auto grid max-w-shell gap-8 px-4 py-10 sm:grid-cols-3 sm:px-6">
        <div>
          <div className="flex items-center gap-2">
            <LogoMark className="h-6 w-6" />
            <span className="font-display text-lg font-bold text-paper">MusicFast</span>
          </div>
          <p className="mt-3 max-w-xs text-xs leading-relaxed text-paper-muted">
            AiM이 AI로 제작한 1,000곡 아카이브에서 고른 대표 음원을 미리듣기와 코인 라이선스로 제공합니다.
          </p>
        </div>
        <div>
          <p className="label">둘러보기</p>
          <ul className="mt-3 space-y-2 text-sm text-paper-dim">
            <li>
              <Link href="/charts" className="hover:text-paper">
                차트
              </Link>
            </li>
            <li>
              <Link href="/playlists" className="hover:text-paper">
                플레이리스트
              </Link>
            </li>
            <li>
              <Link href="/license" className="hover:text-paper">
                상업 라이선스
              </Link>
            </li>
            <li>
              <Link href="/pricing" className="hover:text-paper">
                요금제
              </Link>
            </li>
          </ul>
        </div>
        <div>
          <p className="label">안내</p>
          <ul className="mt-3 space-y-2 text-xs leading-relaxed text-paper-muted">
            <li>미리듣기 {site.artist} 곡당 {42}초 · 전체 감상과 MP3 다운로드는 곡별 30코인 또는 무제한 패스(개인용).</li>
            <li>수익화 채널·매장·광고 등 상업 이용은 상업 라이선스가 필요합니다.</li>
            <li>결제는 Polar.sh 보안 체크아웃(USD)으로 처리됩니다.</li>
            <li>모든 음원은 {site.author}(AiM)의 창작 AI 음원입니다.</li>
          </ul>
        </div>
      </div>
      <div className="border-t border-white/[0.05] py-4 text-center text-[11px] text-paper-muted">
        © 2026 MusicFast · {site.author}
      </div>
    </footer>
  );
}
