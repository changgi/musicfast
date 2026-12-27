import type { Metadata } from "next";
import Link from "next/link";
import { CommercialCta } from "@/components/commercial-cta";
import { CheckIcon } from "@/components/icons";
import { TOTAL_TRACKS, getSeries } from "@/lib/catalog";
import {
  BUNDLES,
  BUNDLE_MULTI,
  BUNDLE_TRACK_COUNT,
  COMMERCIAL_CURATION_UPDATED_AT,
  COMMERCIAL_PASSES,
  CUSTOM_BGM,
  INQUIRY_CHECKLIST,
  LEAD_MAGNET,
  LICENSE_CLAUSES,
  LICENSE_NOTICES,
  LICENSE_VERSION,
  REVENUE_SHARE_LICENSE,
  bundleCover,
  bundleTracks,
  commercialInquiryHref,
  formatUsdShort,
  leadMagnetTracks,
} from "@/lib/commercial-licensing";
import { formatKrw } from "@/lib/format";

const LIBRARY_SIZE = TOTAL_TRACKS.toLocaleString("en-US");

export const metadata: Metadata = {
  title: "상업 라이선스",
  description:
    "MusicFast 1,117곡을 유튜브·매장·광고·앱·게임에 쓸 수 있는 계약 기반 상업 라이선스 안내 — BGM Creator·Business 패스, 플레이리스트 번들 5종, 커스텀 BGM, 수익배분 라이선스와 계약 12조항.",
};

const LINKS = [
  { href: "#overview", label: "한눈에 보기" },
  { href: "#passes", label: "패스 2종" },
  { href: "#bundles", label: "번들 5종" },
  { href: "#free-bgm", label: "무료 3곡" },
  { href: "#contract", label: "계약 12조항" },
  { href: "#notices", label: "고지" },
  { href: "#inquiry", label: "사전 문의" },
];

function monthsOfMonthly(yearlyUsd: number, monthlyUsd: number): string {
  return (Math.round((yearlyUsd / monthlyUsd) * 10) / 10).toString();
}

export default function LicensePage() {
  const lead = leadMagnetTracks();
  const inquiryHref = commercialInquiryHref();

  return (
    <div className="space-y-16 py-2 pb-8">
      {/* Header */}
      <header>
        <p className="label text-amber">상업 라이선스</p>
        <h1 className="mt-1 max-w-3xl font-display text-3xl font-bold leading-tight sm:text-4xl">
          {LIBRARY_SIZE}곡을 유튜브·매장·광고에 쓰는, 계약 기반 상업 라이선스
        </h1>
        <p className="mt-3 max-w-3xl text-sm leading-relaxed text-paper-dim">
          MusicFast의 상업 라이선스는 곡의 권리를 넘기는 거래가 아니라, 계약으로 정한 범위 안에서 상업 사용을 허락하는 것입니다. 모든 곡은
          생성형 AI로 제작되었으며, 가격과 허용 범위는 아래 계약 요약 및 고지와 같습니다.
        </p>
        <p className="mt-2 text-xs text-paper-muted">
          기존의 코인 잠금 해제·30일·365일 무제한 패스는 <strong className="text-paper-dim">개인 감상·개인 창작물용</strong>입니다. 수익화
          채널·매장 재생·광고·앱·게임에는 이 페이지의 상업 라이선스가 따로 필요합니다.
        </p>

        <nav aria-label="상업 라이선스 목차" className="no-scrollbar mt-5 flex gap-2 overflow-x-auto pb-1">
          {LINKS.map((item) => (
            <a
              key={item.href}
              href={item.href}
              className="chip shrink-0 hover:border-amber/40 hover:text-amber"
            >
              {item.label}
            </a>
          ))}
        </nav>
      </header>

      {/* Overview table */}
      <section aria-labelledby="overview-heading">
        <p className="label text-amber">한눈에 보기</p>
        <h2 id="overview-heading" className="mt-1 font-display text-2xl font-bold sm:text-3xl">
          상업 라이선스 5종
        </h2>
        <p className="mt-2 max-w-2xl text-sm text-paper-dim">
          결제는 Polar.sh 체크아웃에서 USD로 청구되며, 원화(₩)는 참고 표시입니다. 상업 라이선스 상품은 지금 Polar 체크아웃 오픈 준비 중이라
          아직 결제가 진행되지 않습니다.
        </p>

        <div className="card mt-5 overflow-x-auto">
          <table className="w-full min-w-[760px] text-left text-sm">
            <caption className="sr-only">MusicFast 상업 라이선스 5종 비교</caption>
            <thead>
              <tr className="border-b border-white/[0.07] text-xs text-paper-muted">
                <th scope="col" className="px-4 py-3 font-semibold">상품</th>
                <th scope="col" className="px-4 py-3 font-semibold">가격</th>
                <th scope="col" className="px-4 py-3 font-semibold">대상</th>
                <th scope="col" className="px-4 py-3 font-semibold">핵심 범위</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-white/[0.05]">
              <tr>
                <th scope="row" className="whitespace-nowrap px-4 py-3 font-semibold text-paper">BGM Creator 패스</th>
                <td className="whitespace-nowrap px-4 py-3 text-paper-dim">
                  {formatUsdShort(COMMERCIAL_PASSES[0].monthlyUsd)}/월 · {formatUsdShort(COMMERCIAL_PASSES[0].yearlyUsd)}/년
                  <span className="block text-xs text-paper-muted">{formatKrw(COMMERCIAL_PASSES[0].monthlyKrw)} · {formatKrw(COMMERCIAL_PASSES[0].yearlyKrw)}</span>
                </td>
                <td className="px-4 py-3 text-paper-dim">{COMMERCIAL_PASSES[0].audience}</td>
                <td className="px-4 py-3 text-paper-dim">1석 · 수익화 채널 · 클라이언트 작업 월 4건</td>
              </tr>
              <tr>
                <th scope="row" className="whitespace-nowrap px-4 py-3 font-semibold text-paper">BGM Business 패스</th>
                <td className="whitespace-nowrap px-4 py-3 text-paper-dim">
                  {formatUsdShort(COMMERCIAL_PASSES[1].monthlyUsd)}/월 · {formatUsdShort(COMMERCIAL_PASSES[1].yearlyUsd)}/년
                  <span className="block text-xs text-paper-muted">{formatKrw(COMMERCIAL_PASSES[1].monthlyKrw)} · {formatKrw(COMMERCIAL_PASSES[1].yearlyKrw)}</span>
                </td>
                <td className="px-4 py-3 text-paper-dim">{COMMERCIAL_PASSES[1].audience}</td>
                <td className="px-4 py-3 text-paper-dim">5석 · 매장 재생 · 클라이언트 작업 무제한</td>
              </tr>
              <tr>
                <th scope="row" className="whitespace-nowrap px-4 py-3 font-semibold text-paper">플레이리스트 번들 5종</th>
                <td className="whitespace-nowrap px-4 py-3 text-paper-dim">
                  {formatUsdShort(BUNDLES[0].priceUsd)}/개 · {BUNDLE_MULTI.quantity}개 {formatUsdShort(BUNDLE_MULTI.priceUsd)}
                  <span className="block text-xs text-paper-muted">{formatKrw(BUNDLES[0].priceKrw)} · {formatKrw(BUNDLE_MULTI.priceKrw)}</span>
                </td>
                <td className="px-4 py-3 text-paper-dim">첫 구매자 · 초보 크리에이터</td>
                <td className="px-4 py-3 text-paper-dim">{BUNDLE_TRACK_COUNT}곡 팩 · MP3 + 커버 + 가사/LRC · 1채널 상업 이용</td>
              </tr>
              <tr>
                <th scope="row" className="whitespace-nowrap px-4 py-3 font-semibold text-paper">커스텀 BGM 제작</th>
                <td className="whitespace-nowrap px-4 py-3 text-paper-dim">
                  1곡 {formatUsdShort(CUSTOM_BGM.oneTrackUsd)} · 3곡 {formatUsdShort(CUSTOM_BGM.threeTrackUsd)}
                  <span className="block text-xs text-paper-muted">{formatKrw(CUSTOM_BGM.oneTrackKrw)} · {formatKrw(CUSTOM_BGM.threeTrackKrw)}</span>
                </td>
                <td className="px-4 py-3 text-paper-dim">{CUSTOM_BGM.audience}</td>
                <td className="px-4 py-3 text-paper-dim">30~60초 · 2회 수정 · 3영업일 납품 · 상담 후 결제</td>
              </tr>
              <tr>
                <th scope="row" className="whitespace-nowrap px-4 py-3 font-semibold text-paper">수익배분 라이선스</th>
                <td className="whitespace-nowrap px-4 py-3 text-paper-dim">
                  {formatUsdShort(REVENUE_SHARE_LICENSE.priceUsd)} / {REVENUE_SHARE_LICENSE.termMonths}개월
                  <span className="block text-xs text-paper-muted">{formatKrw(REVENUE_SHARE_LICENSE.priceKrw)}</span>
                </td>
                <td className="px-4 py-3 text-paper-dim">{REVENUE_SHARE_LICENSE.audience}</td>
                <td className="px-4 py-3 text-paper-dim">지정 1곡 순수령액의 {REVENUE_SHARE_LICENSE.sharePercent}% 배분(계약 기반)</td>
              </tr>
            </tbody>
          </table>
        </div>
      </section>

      {/* Passes */}
      <section aria-labelledby="passes-heading">
        <p className="label text-amber">패스 2종</p>
        <h2 id="passes-heading" className="mt-1 font-display text-2xl font-bold sm:text-3xl">
          월 구독 또는 연 결제 — 카탈로그 전체 {LIBRARY_SIZE}곡
        </h2>
        <div className="mt-5 grid gap-4 md:grid-cols-2">
          {COMMERCIAL_PASSES.map((pass) => (
            <div key={pass.key} className={`card relative p-6 ${pass.badge ? "border-amber/40" : ""}`}>
              {pass.badge ? (
                <span className="absolute right-5 top-5 rounded-full bg-amber px-2.5 py-0.5 text-[11px] font-bold text-ink-900">
                  {pass.badge}
                </span>
              ) : null}
              <p className="font-display text-2xl font-bold">{pass.name}</p>
              <p className="mt-1 text-xs text-paper-muted">{pass.audience}</p>

              <p className="mt-4 flex flex-wrap items-baseline gap-x-2">
                <span className="font-display text-3xl font-bold text-amber">{formatUsdShort(pass.monthlyUsd)}</span>
                <span className="text-xs text-paper-muted">/월 · {formatKrw(pass.monthlyKrw)}</span>
              </p>
              <p className="mt-1 text-sm text-paper-dim">
                연 결제 <strong className="text-paper">{formatUsdShort(pass.yearlyUsd)}</strong> ({formatKrw(pass.yearlyKrw)}) — 월 결제{" "}
                {monthsOfMonthly(pass.yearlyUsd, pass.monthlyUsd)}개월분
              </p>

              <ul className="mt-4 space-y-2 text-sm text-paper-dim">
                {pass.features.map((feature) => (
                  <li key={feature} className="flex gap-2">
                    <CheckIcon className="mt-0.5 h-3.5 w-3.5 shrink-0 text-moss" />
                    {feature}
                  </li>
                ))}
              </ul>

              <div className="mt-5">
                <CommercialCta label={`${pass.name} 오픈 준비중 · 사전 문의`} />
              </div>
            </div>
          ))}
        </div>
        <p className="mt-3 text-xs leading-relaxed text-paper-muted">
          패스는 구독 기간 중에만 새 콘텐츠를 내려받아 사용할 수 있으며, 구독 중 게시·제작한 콘텐츠는 구독이 끝난 뒤에도 계속 사용할 수 있습니다.
          원음 파일의 재판매·재배포·음원 스트리밍 등록은 금지됩니다.
        </p>
      </section>

      {/* Bundles */}
      <section aria-labelledby="bundles-heading">
        <p className="label text-amber">플레이리스트 번들 5종</p>
        <h2 id="bundles-heading" className="mt-1 font-display text-2xl font-bold sm:text-3xl">
          무드별 {BUNDLE_TRACK_COUNT}곡 팩 — 하나만 골라 시작하기
        </h2>
        <p className="mt-2 max-w-2xl text-sm text-paper-dim">
          각 번들은 해당 볼륨의 대표 {BUNDLE_TRACK_COUNT}곡을 묶은 팩입니다. MP3 + 커버 + 가사/LRC가 포함되고, 크리에이터 1채널의 상업 이용이
          가능합니다. 5종 중 {BUNDLE_MULTI.quantity}개를 고르면 {formatUsdShort(BUNDLE_MULTI.priceUsd)} ({formatKrw(BUNDLE_MULTI.priceKrw)})입니다.
        </p>

        <div className="mt-5 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {BUNDLES.map((bundle) => {
            const tracks = bundleTracks(bundle);
            const seriesLabel = getSeries(bundle.series)?.label ?? `Vol.${String(bundle.volume).padStart(2, "0")}`;
            return (
              <article key={bundle.slug} className="card flex flex-col overflow-hidden">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={bundleCover(bundle)} alt={`${bundle.title} 커버`} className="aspect-[16/9] w-full object-cover" />
                <div className="flex flex-1 flex-col p-5">
                  <p className="label text-amber">
                    {seriesLabel} · {tracks.length}곡
                  </p>
                  <h3 className="mt-1 font-display text-xl font-bold">{bundle.title}</h3>
                  <p className="mt-1 text-xs text-paper-muted">{bundle.tagline}</p>
                  <p className="mt-2 text-sm leading-relaxed text-paper-dim">{bundle.description}</p>
                  <ul className="mt-3 space-y-1 text-xs text-paper-muted">
                    {tracks.slice(0, 3).map((t) => (
                      <li key={t.id} className="truncate">
                        · {t.title}
                      </li>
                    ))}
                  </ul>
                  <p className="mt-4 flex items-baseline gap-2">
                    <span className="font-display text-2xl font-bold text-amber">{formatUsdShort(bundle.priceUsd)}</span>
                    <span className="text-xs text-paper-muted">{formatKrw(bundle.priceKrw)} · {BUNDLE_TRACK_COUNT}곡</span>
                  </p>
                  <div className="mt-4 flex-1" />
                  <CommercialCta label={`${bundle.title} 오픈 준비중 · 사전 문의`} />
                </div>
              </article>
            );
          })}
        </div>
        <p className="mt-3 text-xs text-paper-muted">
          큐레이션 기준 {COMMERCIAL_CURATION_UPDATED_AT} · 각 볼륨의 수록 순서대로 앞선 {BUNDLE_TRACK_COUNT}곡(대표곡 포함).
        </p>
      </section>

      {/* Free lead magnet */}
      <section id="free-bgm" aria-labelledby="free-bgm-heading" className="scroll-mt-24">
        <div className="card p-6 sm:p-8">
          <p className="label text-amber">무료 리드 마그넷</p>
          <h2 id="free-bgm-heading" className="mt-1 font-display text-2xl font-bold sm:text-3xl">
            {LEAD_MAGNET.title} — 먼저 써 보고 결정하세요
          </h2>
          <p className="mt-2 max-w-2xl text-sm text-paper-dim">{LEAD_MAGNET.summary}</p>

          <ul className="mt-5 grid gap-3 md:grid-cols-3">
            {lead.map(({ track, role, useCase }) => (
              <li key={track.id} className="flex gap-3 rounded-xl border border-white/[0.07] bg-ink-700 p-3">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={track.cover} alt={`${track.title} 커버`} className="h-16 w-16 shrink-0 rounded-lg object-cover" />
                <div className="min-w-0">
                  <p className="label text-paper-muted">{track.seriesLabel}</p>
                  <p className="truncate font-semibold text-paper">{track.title}</p>
                  <p className="mt-0.5 text-xs text-amber-soft">{role}</p>
                  <p className="mt-0.5 text-xs text-paper-muted">{useCase}</p>
                  <Link
                    href={`/tracks/${track.id}`}
                    className="mt-1 inline-block text-xs font-semibold text-amber hover:text-amber-soft"
                  >
                    전체 감상하기 →
                  </Link>
                </div>
              </li>
            ))}
          </ul>

          <p className="mt-4 text-xs leading-relaxed text-paper-muted">{LEAD_MAGNET.downloadNote}</p>
        </div>
      </section>

      {/* Custom BGM + revenue-share */}
      <section aria-labelledby="bespoke-heading">
        <p className="label text-amber">맞춤 상품</p>
        <h2 id="bespoke-heading" className="mt-1 font-display text-2xl font-bold sm:text-3xl">
          커스텀 BGM · 수익배분 라이선스
        </h2>
        <div className="mt-5 grid gap-4 md:grid-cols-2">
          <div className="card p-6">
            <p className="font-display text-2xl font-bold">{CUSTOM_BGM.name}</p>
            <p className="mt-1 text-xs text-paper-muted">{CUSTOM_BGM.audience}</p>
            <p className="mt-3 text-sm leading-relaxed text-paper-dim">{CUSTOM_BGM.description}</p>
            <p className="mt-4 flex flex-wrap items-baseline gap-x-2">
              <span className="font-display text-3xl font-bold text-amber">1곡 {formatUsdShort(CUSTOM_BGM.oneTrackUsd)}</span>
              <span className="text-xs text-paper-muted">{formatKrw(CUSTOM_BGM.oneTrackKrw)}</span>
            </p>
            <p className="mt-1 text-sm text-paper-dim">
              3곡 <strong className="text-paper">{formatUsdShort(CUSTOM_BGM.threeTrackUsd)}</strong> ({formatKrw(CUSTOM_BGM.threeTrackKrw)})
            </p>
            <ul className="mt-4 space-y-2 text-sm text-paper-dim">
              {CUSTOM_BGM.features.map((feature) => (
                <li key={feature} className="flex gap-2">
                  <CheckIcon className="mt-0.5 h-3.5 w-3.5 shrink-0 text-moss" />
                  {feature}
                </li>
              ))}
            </ul>
            <div className="mt-5">
              <CommercialCta label={`${CUSTOM_BGM.name} 오픈 준비중 · 사전 문의`} />
            </div>
          </div>

          <div className="card border-amber/25 p-6">
            <p className="label text-amber">계약 기반 50% 배분</p>
            <p className="mt-1 font-display text-2xl font-bold">{REVENUE_SHARE_LICENSE.name}</p>
            <p className="mt-1 text-xs text-paper-muted">{REVENUE_SHARE_LICENSE.audience}</p>
            <p className="mt-3 text-sm leading-relaxed text-paper-dim">{REVENUE_SHARE_LICENSE.description}</p>
            <p className="mt-4 flex flex-wrap items-baseline gap-x-2">
              <span className="font-display text-3xl font-bold text-amber">{formatUsdShort(REVENUE_SHARE_LICENSE.priceUsd)}</span>
              <span className="text-xs text-paper-muted">/ {REVENUE_SHARE_LICENSE.termMonths}개월 · {formatKrw(REVENUE_SHARE_LICENSE.priceKrw)}</span>
            </p>
            <ul className="mt-4 space-y-2 text-sm text-paper-dim">
              {REVENUE_SHARE_LICENSE.features.map((feature) => (
                <li key={feature} className="flex gap-2">
                  <CheckIcon className="mt-0.5 h-3.5 w-3.5 shrink-0 text-moss" />
                  {feature}
                </li>
              ))}
            </ul>
            <p className="mt-3 text-xs leading-relaxed text-paper-muted">
              이 상품은 법정 권리의 양도나 등록을 뜻하지 않으며, 계약으로 정한 정산 약정입니다. 순수령액은 유통사·플랫폼 수수료를 뺀 금액을
              말합니다.
            </p>
            <div className="mt-5">
              <CommercialCta label={`${REVENUE_SHARE_LICENSE.shortName} 오픈 준비중 · 사전 문의`} />
            </div>
          </div>
        </div>
      </section>

      {/* Contract clauses */}
      <section id="contract" aria-labelledby="contract-heading" className="scroll-mt-24">
        <p className="label text-amber">계약 요약</p>
        <h2 id="contract-heading" className="mt-1 font-display text-2xl font-bold sm:text-3xl">
          MusicFast 상업 라이선스 계약 {LICENSE_CLAUSES.length}조항
        </h2>
        <p className="mt-2 text-xs text-paper-muted">
          라이선스 약관 {LICENSE_VERSION.version} · 시행일 {LICENSE_VERSION.effectiveDate} · 계약 체결 시점의 최신 버전이 적용됩니다. 이
          요약은 이해를 돕기 위한 것이며, 실제 계약서와 다를 경우 계약서가 우선합니다.
        </p>

        <ol className="mt-5 grid gap-3 md:grid-cols-2">
          {LICENSE_CLAUSES.map((clause) => (
            <li key={clause.no} className="card flex gap-4 p-5">
              <span className="font-display text-2xl font-bold text-amber/70">{String(clause.no).padStart(2, "0")}</span>
              <div className="min-w-0">
                <p className="font-semibold text-paper">{clause.title}</p>
                <p className="mt-1 text-sm leading-relaxed text-paper-dim">{clause.body}</p>
              </div>
            </li>
          ))}
        </ol>
      </section>

      {/* Legal notices */}
      <section id="notices" aria-labelledby="notices-heading" className="scroll-mt-24">
        <p className="label text-amber">꼭 확인하실 고지</p>
        <h2 id="notices-heading" className="mt-1 font-display text-2xl font-bold sm:text-3xl">
          청약철회 · 표시광고 · AI 고지
        </h2>
        <div className="mt-5 grid gap-3 md:grid-cols-2">
          {LICENSE_NOTICES.map((notice) => (
            <div key={notice.title} className="card p-5">
              <p className="font-semibold text-paper">{notice.title}</p>
              <p className="mt-1 text-sm leading-relaxed text-paper-dim">{notice.body}</p>
            </div>
          ))}
        </div>
      </section>

      {/* Inquiry */}
      <section id="inquiry" aria-labelledby="inquiry-heading" className="scroll-mt-24">
        <div className="card border-amber/25 p-6 sm:p-8">
          <p className="label text-amber">사전 문의</p>
          <h2 id="inquiry-heading" className="mt-1 font-display text-2xl font-bold sm:text-3xl">
            오픈 준비중인 상품의 사전 문의
          </h2>
          <p className="mt-2 max-w-2xl text-sm leading-relaxed text-paper-dim">
            상업 라이선스 상품은 아직 Polar 체크아웃이 열리지 않았습니다. 오픈 준비중인 상품은 결제가 진행되지 않으며, 결제 전에 가격·허용
            범위·환불 조건을 다시 확인하실 수 있습니다. 사전 문의에는 아래 내용을 알려 주시면 답변이 빠릅니다.
          </p>
          <ul className="mt-4 grid gap-2 text-sm text-paper-dim sm:grid-cols-2">
            {INQUIRY_CHECKLIST.map((item) => (
              <li key={item} className="flex gap-2">
                <CheckIcon className="mt-0.5 h-3.5 w-3.5 shrink-0 text-moss" />
                {item}
              </li>
            ))}
          </ul>

          <div className="mt-5 flex flex-wrap items-center gap-3">
            {inquiryHref ? (
              <a href={inquiryHref} className="btn-gold">
                이메일로 사전 문의하기
              </a>
            ) : (
              <span className="text-sm text-paper-muted">
                사전 문의 이메일 창구는 오픈 준비가 끝나는 대로 이 페이지에 게시됩니다.
              </span>
            )}
            <Link href="/pricing" className="btn-ghost">
              요금제로 돌아가기
            </Link>
          </div>
        </div>
      </section>
    </div>
  );
}
