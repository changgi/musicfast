import type { Metadata } from "next";
import Link from "next/link";
import { CheckoutButton } from "@/components/checkout-button";
import { CheckIcon, CoinIcon } from "@/components/icons";
import { formatKrw, formatUsd, isPassActive } from "@/lib/format";
import { COIN_PACKS, DEFAULT_UNLOCK_COST, PASS_PLANS } from "@/lib/plans";
import { totalCoins } from "@/lib/server/access";
import { getViewer } from "@/lib/server/viewer";

export const metadata: Metadata = {
  title: "요금제",
  description: "MusicFast 요금제 — 곡당 30코인으로 잠금 해제하거나 30일·365일 무제한 패스로 모든 AiM 음원을 스트리밍·다운로드하세요.",
};

export default async function PricingPage() {
  const viewer = await getViewer();
  const wallet = viewer.wallet;
  const passActive = isPassActive(wallet?.passExpiresAt ?? null);

  return (
    <div className="space-y-14 py-2">
      <header>
        <p className="label text-amber">요금제</p>
        <h1 className="mt-1 font-display text-3xl font-bold sm:text-4xl">미리듣기는 무료, 전체 감상과 다운로드는 코인 또는 패스</h1>
        <p className="mt-3 max-w-2xl text-sm leading-relaxed text-paper-dim">
          모든 곡의 첫 42초 미리듣기는 로그인 없이 무료입니다. 잠금 해제한 곡은 계정에 남고, 패스가 있으면 기간 내 모든 곡을
          제한 없이 스트리밍하고 MP3로 내려받을 수 있어요.
        </p>

        {viewer.signedIn && wallet ? (
          <div className="card mt-5 flex flex-wrap items-center gap-x-6 gap-y-2 px-4 py-3 text-sm">
            <span className="text-paper-dim">
              보유 코인 <strong className="text-amber">{totalCoins(wallet).toLocaleString("en-US")}</strong>
              <span className="ml-1 text-xs text-paper-muted">
                (유료 {wallet.paidCoins} · 보너스 {wallet.bonusCoins})
              </span>
            </span>
            <span className="text-paper-dim">
              무제한 패스{" "}
              {passActive ? (
                <strong className="text-moss">이용 중</strong>
              ) : (
                <span className="text-paper-muted">없음</span>
              )}
            </span>
            <Link href="/me" className="text-xs font-semibold text-amber hover:text-amber-soft">
              내 정보 →
            </Link>
          </div>
        ) : (
          <p className="mt-5 text-xs text-paper-muted">
            구매하려면{" "}
            <Link href="/login?next=/pricing" className="font-semibold text-amber underline underline-offset-2">
              로그인
            </Link>
            이 필요합니다. 로그인하면 구매한 코인과 패스가 계정에 저장돼요.
          </p>
        )}
      </header>

      {/* Passes */}
      <section aria-labelledby="pass-heading">
        <p className="label text-amber">무제한 패스</p>
        <h2 id="pass-heading" className="mt-1 font-display text-2xl font-bold sm:text-3xl">
          전곡 무제한 스트리밍 + 다운로드
        </h2>
        <div className="mt-5 grid gap-4 sm:grid-cols-2">
          {PASS_PLANS.map((plan) => (
            <div key={plan.kind} className={`card relative p-6 ${plan.badge ? "border-amber/40" : ""}`}>
              {plan.badge ? (
                <span className="absolute right-5 top-5 rounded-full bg-amber px-2.5 py-0.5 text-[11px] font-bold text-ink-900">
                  {plan.badge}
                </span>
              ) : null}
              <p className="font-display text-2xl font-bold">{plan.name}</p>
              <p className="mt-2 flex items-baseline gap-2">
                <span className="font-display text-3xl font-bold text-amber">{formatKrw(plan.priceKrw)}</span>
                <span className="text-xs text-paper-muted">{formatUsd(plan.priceUsd)} · {plan.days}일</span>
              </p>
              <ul className="mt-4 space-y-2 text-sm text-paper-dim">
                <li className="flex gap-2">
                  <CheckIcon className="mt-0.5 h-3.5 w-3.5 shrink-0 text-moss" /> 모든 곡 전체 감상
                </li>
                <li className="flex gap-2">
                  <CheckIcon className="mt-0.5 h-3.5 w-3.5 shrink-0 text-moss" /> 모든 곡 MP3 다운로드
                </li>
                <li className="flex gap-2">
                  <CheckIcon className="mt-0.5 h-3.5 w-3.5 shrink-0 text-moss" /> {plan.days}일 동안 새 곡도 포함
                </li>
              </ul>
              <div className="mt-5">
                <CheckoutButton
                  kind={plan.kind}
                  label={passActive ? `${plan.name} 추가하기` : `${plan.name} 구매`}
                  variant={plan.badge ? "gold" : "ghost"}
                />
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* Coin packs */}
      <section aria-labelledby="coins-heading">
        <p className="label text-amber">코인 팩</p>
        <h2 id="coins-heading" className="mt-1 font-display text-2xl font-bold sm:text-3xl">
          곡당 {DEFAULT_UNLOCK_COST}코인으로 잠금 해제
        </h2>
        <p className="mt-2 text-sm text-paper-dim">한 곡을 잠금 해제하면 전체 감상과 MP3 다운로드가 계정에 영구히 남습니다.</p>
        <div className="mt-5 grid gap-4 sm:grid-cols-3">
          {COIN_PACKS.map((pack) => (
            <div key={pack.kind} className={`card relative flex flex-col p-6 ${pack.badge ? "border-amber/40" : ""}`}>
              {pack.badge ? (
                <span className="absolute right-5 top-5 rounded-full bg-amber px-2.5 py-0.5 text-[11px] font-bold text-ink-900">
                  {pack.badge}
                </span>
              ) : null}
              <p className="flex items-center gap-2 font-display text-xl font-bold">
                <CoinIcon className="h-5 w-5 text-amber" />
                {pack.name}
              </p>
              <p className="mt-2 flex items-baseline gap-2">
                <span className="font-display text-3xl font-bold text-amber">{formatKrw(pack.priceKrw)}</span>
                <span className="text-xs text-paper-muted">{formatUsd(pack.priceUsd)}</span>
              </p>
              <p className="mt-3 text-sm text-paper-dim">
                잠금 해제 {Math.floor((pack.paidCoins + pack.bonusCoins) / DEFAULT_UNLOCK_COST)}곡 · 곡당 약 {formatKrw(pack.perTrackKrw)}
              </p>
              {pack.bonusCoins > 0 ? (
                <p className="mt-1 text-xs text-moss">
                  보너스 +{pack.bonusCoins}코인 ({pack.bonusPercent}%) 포함
                </p>
              ) : (
                <p className="mt-1 text-xs text-paper-muted">보너스 없음</p>
              )}
              <div className="mt-5 pt-1">
                <CheckoutButton kind={pack.kind} label={`${pack.name} 구매`} variant={pack.badge ? "gold" : "ghost"} />
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* FAQ */}
      <section aria-labelledby="faq-heading" className="card p-6 sm:p-8">
        <p className="label text-amber">자주 묻는 질문</p>
        <h2 id="faq-heading" className="mt-1 mb-5 font-display text-2xl font-bold">
          결제 · 이용 안내
        </h2>
        <dl className="space-y-5 text-sm">
          <div>
            <dt className="font-semibold text-paper">결제는 어떤 통화로 하나요?</dt>
            <dd className="mt-1 leading-relaxed text-paper-dim">
              Polar.sh 보안 체크아웃에서 USD로 청구됩니다. 화면의 원화(₩)는 참고용 표시입니다.
            </dd>
          </div>
          <div>
            <dt className="font-semibold text-paper">코인은 어떤 순서로 차감되나요?</dt>
            <dd className="mt-1 leading-relaxed text-paper-dim">
              잠금 해제 시 보너스 코인이 먼저, 그다음 유료 코인이 차감됩니다. 패스가 유효하면 코인을 쓰지 않고 잠금 해제됩니다.
            </dd>
          </div>
          <div>
            <dt className="font-semibold text-paper">패스가 끝나면 잠금 해제한 곡은 어떻게 되나요?</dt>
            <dd className="mt-1 leading-relaxed text-paper-dim">
              패스 기간에 들은 곡은 패스가 끝나면 다시 미리듣기로 돌아갑니다. 코인으로 직접 잠금 해제한 곡은 계정에 영구히 남습니다.
            </dd>
          </div>
          <div>
            <dt className="font-semibold text-paper">다운로드한 MP3는 어떻게 쓸 수 있나요?</dt>
            <dd className="mt-1 leading-relaxed text-paper-dim">
              개인 감상과 개인 창작물의 배경음악 등 개인용 라이선스입니다. 재판매·음원 등록 등 상업적 재배포는 별도 문의가 필요합니다.
            </dd>
          </div>
          <div>
            <dt className="font-semibold text-paper">환불은 어떻게 하나요?</dt>
            <dd className="mt-1 leading-relaxed text-paper-dim">
              디지털 상품 특성상 잠금 해제·다운로드 전에는 Polar.sh 고객 포털을 통해 환불을 요청할 수 있습니다.
            </dd>
          </div>
        </dl>
      </section>
    </div>
  );
}
