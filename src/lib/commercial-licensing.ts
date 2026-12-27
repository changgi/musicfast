/**
 * MusicFast commercial licensing catalogue — BGM passes, playlist bundles,
 * custom BGM, and the revenue-share license.
 *
 * `plans.ts` covers personal-use purchases (coin packs + 30/365-day passes).
 * The commercial line below is separate: as of 2026-12-27 no Polar product ids
 * exist for it, so every call-to-action renders as "오픈 준비중 · 사전 문의"
 * and never calls /api/checkout. The existing checkout flow stays untouched.
 * When Polar products are created, add their ids to the env vars named by
 * each product's `polarProductEnv`.
 *
 * Wording rules (표시광고법 · 전자상거래법):
 *  - This is a contract-based permission to use ("계약에 의한 사용 허락"),
 *    not a copyright transfer or registration.
 *  - The revenue-share product is a "수익배분 라이선스(계약 기반 50% 배분)";
 *    do not call it or describe it as any statutory neighboring right.
 *  - No earnings guarantees, no "lifetime unlimited" claims.
 */

import raw from "@/data/commercial-licensing.json";
import { TRACKS, getTrack, type Track } from "@/lib/catalog";

const LIBRARY_SIZE = TRACKS.length.toLocaleString("en-US");

/* -------------------------------------------------------------------------- */
/* Commercial passes (subscription: monthly / yearly)                         */
/* -------------------------------------------------------------------------- */

export type CommercialPassKey = "creator" | "business";

export type CommercialPass = {
  key: CommercialPassKey;
  name: string;
  audience: string;
  seats: number;
  monthlyUsd: number;
  monthlyKrw: number;
  yearlyUsd: number;
  yearlyKrw: number;
  features: readonly string[];
  badge?: string;
  /** Polar product id env vars — unset until the products are created. */
  polarProductEnv: { monthly: string; yearly: string };
};

export const COMMERCIAL_PASSES: readonly CommercialPass[] = [
  {
    key: "creator",
    name: "BGM Creator 패스",
    audience: "1인 크리에이터 · 유튜버 · 숏폼 · 팟캐스트 · 소규모 의뢰",
    seats: 1,
    monthlyUsd: 14.99,
    monthlyKrw: 14900,
    yearlyUsd: 99,
    yearlyKrw: 99000,
    features: [
      `1석 · 카탈로그 ${LIBRARY_SIZE}곡 상업 이용`,
      "수익화 채널(YouTube · TikTok · Instagram · Facebook) · 팟캐스트",
      "클라이언트 작업 월 4건",
      "이용 증명서(라이선스 증서) 발급",
      "구독 중 게시한 콘텐츠는 구독 종료 후에도 영구 사용",
      "출처 표기 불필요",
    ],
    polarProductEnv: {
      monthly: "POLAR_PRODUCT_ID_BGM_CREATOR_MONTHLY",
      yearly: "POLAR_PRODUCT_ID_BGM_CREATOR_YEARLY",
    },
  },
  {
    key: "business",
    name: "BGM Business 패스",
    audience: "매장 · 기업 · 광고 · 앱 · 게임 · 행사",
    seats: 5,
    monthlyUsd: 49.99,
    monthlyKrw: 49900,
    yearlyUsd: 399,
    yearlyKrw: 399000,
    features: [
      `5석 · 카탈로그 ${LIBRARY_SIZE}곡 상업 이용`,
      "Creator 패스의 허용 범위 전체 포함",
      "오프라인 매장 재생",
      "광고 · 영상 · 앱 · 게임 · 행사",
      "클라이언트 작업 무제한",
      "우선 지원",
    ],
    badge: "매장·기업용",
    polarProductEnv: {
      monthly: "POLAR_PRODUCT_ID_BGM_BUSINESS_MONTHLY",
      yearly: "POLAR_PRODUCT_ID_BGM_BUSINESS_YEARLY",
    },
  },
];

/* -------------------------------------------------------------------------- */
/* Curated playlist bundles (5 × 30 tracks) + free lead magnet                 */
/* -------------------------------------------------------------------------- */

export type PlaylistBundle = {
  slug: string;
  title: string;
  series: string;
  volume: number;
  tagline: string;
  description: string;
  priceUsd: number;
  priceKrw: number;
  trackIds: readonly string[];
};

export type LeadMagnetEntry = {
  id: string;
  role: string;
  useCase: string;
};

type CommercialCuration = {
  schemaVersion: number;
  updatedAt: string;
  source: string;
  leadMagnet: {
    status: string;
    slug: string;
    title: string;
    summary: string;
    downloadNote: string;
    tracks: LeadMagnetEntry[];
  };
  bundles: PlaylistBundle[];
  bundleMulti: { quantity: number; priceUsd: number; priceKrw: number; note: string };
};

const curation = raw as unknown as CommercialCuration;

export const BUNDLE_TRACK_COUNT = 30;
export const BUNDLES: readonly PlaylistBundle[] = curation.bundles;
export const BUNDLE_MULTI = curation.bundleMulti;
export const LEAD_MAGNET = curation.leadMagnet;
export const COMMERCIAL_CURATION_UPDATED_AT = curation.updatedAt;

const trackById = new Map<string, Track>(TRACKS.map((t) => [t.id, t]));

export function getBundle(slug: string): PlaylistBundle | undefined {
  return BUNDLES.find((b) => b.slug === slug);
}

/** Bundle track ids resolved to catalog tracks, in bundle order. */
export function bundleTracks(bundle: PlaylistBundle): Track[] {
  return bundle.trackIds.map((id) => trackById.get(id)).filter((t): t is Track => Boolean(t));
}

export function bundleCover(bundle: PlaylistBundle): string {
  return bundleTracks(bundle)[0]?.cover ?? "";
}

export type ResolvedLeadMagnetTrack = LeadMagnetEntry & { track: Track };

/** Free commercial BGM lead-magnet candidates resolved to catalog tracks. */
export function leadMagnetTracks(): ResolvedLeadMagnetTrack[] {
  return LEAD_MAGNET.tracks
    .map((entry) => {
      const track = getTrack(entry.id);
      return track ? { ...entry, track } : null;
    })
    .filter((e): e is ResolvedLeadMagnetTrack => e !== null);
}

/* -------------------------------------------------------------------------- */
/* Custom BGM & revenue-share license                                          */
/* -------------------------------------------------------------------------- */

export type CustomBgmProduct = {
  name: string;
  audience: string;
  description: string;
  oneTrackUsd: number;
  oneTrackKrw: number;
  threeTrackUsd: number;
  threeTrackKrw: number;
  features: readonly string[];
  polarProductEnv: string;
};

export const CUSTOM_BGM: CustomBgmProduct = {
  name: "커스텀 BGM 제작",
  audience: "가게 · 브랜드 · 앱 · 영상",
  description: "원하는 분위기와 길이를 알려 주시면 MusicFast의 음원 제작 파이프라인으로 새로 만듭니다.",
  oneTrackUsd: 149,
  oneTrackKrw: 149000,
  threeTrackUsd: 390,
  threeTrackKrw: 390000,
  features: [
    "30~60초 길이",
    "2회 수정",
    "WAV + MP3 + 커버",
    "해당 프로젝트 영구 라이선스",
    "3영업일 납품",
    "결제 전 상담",
  ],
  polarProductEnv: "POLAR_PRODUCT_ID_CUSTOM_BGM",
};

export type RevenueShareLicense = {
  name: string;
  shortName: string;
  audience: string;
  description: string;
  priceUsd: number;
  priceKrw: number;
  termMonths: number;
  sharePercent: number;
  features: readonly string[];
  polarProductEnv: string;
};

export const REVENUE_SHARE_LICENSE: RevenueShareLicense = {
  name: "수익배분 라이선스 (1곡 · 12개월)",
  shortName: "수익배분 라이선스",
  audience: "내 음원을 유통·판매하려는 창작자",
  description:
    "MusicFast가 유통하는 지정 1곡의 순수령액(net receipts) 중 50%를 12개월간 배분하는 계약 기반 라이선스입니다.",
  priceUsd: 49,
  priceKrw: 49000,
  termMonths: 12,
  sharePercent: 50,
  features: [
    "지정 1곡 · 계약 기간 12개월",
    "순수령액의 50% 배분 (계약 기반)",
    "서면 라이선스 계약서 발급",
    "권리 양도·등록·독점을 주장하지 않음",
    "지급 기준·정산 주기는 계약서에 명시",
  ],
  polarProductEnv: "POLAR_PRODUCT_ID_REVENUE_SHARE",
};

/* -------------------------------------------------------------------------- */
/* Availability & inquiry                                                      */
/* -------------------------------------------------------------------------- */

/**
 * Commercial checkout is not wired yet: the Polar products do not exist and
 * /api/checkout only accepts the five personal-use product kinds. Every UI
 * surface therefore shows "오픈 준비중 · 사전 문의" instead of a checkout
 * button. Flip this together with adding the Polar products + checkout kinds.
 */
export const COMMERCIAL_CHECKOUT_READY = false;

/** "$14.99" / "$99" — drops ".00" for whole-dollar commercial prices. */
export function formatUsdShort(value: number): string {
  return Number.isInteger(value) ? `$${value}` : `$${value.toFixed(2)}`;
}

const CONTACT_EMAIL_PATTERN = /^[A-Za-z0-9._%+-]+@[A-Za-z0-9-]+(\.[A-Za-z0-9-]+)+$/;

/**
 * Optional public contact email for pre-order inquiries (`NEXT_PUBLIC_CONTACT_EMAIL`).
 * Returns a validated mailto: link (subject fixed, no user input), or null when
 * no usable email is configured — the UI then links to /license#inquiry.
 */
export function commercialInquiryHref(
  env: Record<string, string | undefined> = process.env,
): string | null {
  const email = (env.NEXT_PUBLIC_CONTACT_EMAIL ?? "").trim();
  if (!CONTACT_EMAIL_PATTERN.test(email)) return null;
  return `mailto:${email}?subject=${encodeURIComponent("MusicFast 상업 라이선스 사전 문의")}`;
}

/* -------------------------------------------------------------------------- */
/* License agreement summary (v1, 2026-12-27) — 12 clauses                     */
/* -------------------------------------------------------------------------- */

export type LicenseClause = { no: number; title: string; body: string };

export const LICENSE_VERSION = { version: "v1", effectiveDate: "2026-12-27" } as const;

export const LICENSE_CLAUSES: readonly LicenseClause[] = [
  {
    no: 1,
    title: "정의",
    body: "“Library”는 MusicFast 카탈로그의 1,117곡을 말합니다. “Licensor”는 AiM(송창기 · MusicFast 운영자), “Licensee”는 구매자, “Licensed Work”는 Licensee가 실제로 사용한 곡을 말합니다.",
  },
  {
    no: 2,
    title: "부여",
    body: "Licensor는 Licensee에게 비독점·전 세계·양도 불가·재라이선스 불가의 상업 사용 허락을 부여합니다. 구독 또는 패스 기간 중에 게시·제작된 콘텐츠는 같은 기간이 끝난 뒤에도 계속 사용할 수 있습니다.",
  },
  {
    no: 3,
    title: "허용 범위",
    body: "등급에 따라 다릅니다. Creator: 1석, 수익화 채널·팟캐스트, 클라이언트 작업 월 4건. Business: 5석, 오프라인 매장 재생, 광고·영상·앱·게임·행사, 클라이언트 작업 무제한.",
  },
  {
    no: 4,
    title: "금지",
    body: "① 원음(스텀 포함)을 그대로 재판매·재배포·업로드하거나 음원 스트리밍 플랫폼에 등록하는 행위 ② Content ID·유사 권리 등록 ③ AI 학습·데이터셋 구축 ④ 상표·로고·회사명 등록 ⑤ 불법·혐오·허위 광고 ⑥ 저작권을 양도받았다고 표시하는 행위.",
  },
  {
    no: 5,
    title: "귀속",
    body: "곡의 권리와 파일은 Licensor에게 남습니다. Licensee는 이 계약이 정한 범위에서 사용 허락만 받습니다.",
  },
  {
    no: 6,
    title: "AI 고지",
    body: "곡은 생성형 AI로 제작되었습니다. Licensee는 게시하는 플랫폼의 AI 고지 규칙(예: YouTube의 ‘AI use’ 설정)이 요구되면 그에 따릅니다.",
  },
  {
    no: 7,
    title: "보증의 범위와 한계",
    body: "Licensor는 이 라이선스를 부여할 권한이 있음을 보증합니다. 다만 완전 AI 생성 음원의 저작권 보호, 독점성, 제3자의 권리 주장에 대한 방어를 보증하지 않습니다.",
  },
  {
    no: 8,
    title: "책임 한도",
    body: "Licensor의 총 책임은 해당 주문 금액 또는 최근 12개월 구독료를 넘지 않습니다.",
  },
  {
    no: 9,
    title: "정산·청약철회·환불",
    body: "즉시 다운로드·사용 개시 시 청약철회가 제한된다는 사실을 결제 전에 고지합니다(전자상거래법 제17조). 42초 미리듣기와 무료 상업용 BGM 3곡으로 먼저 확인할 수 있으며, 제공이 개시된 뒤에는 환불이 제한됩니다.",
  },
  {
    no: 10,
    title: "해지",
    body: "Licensee가 중대한 조항을 위반하면 Licensor는 통보 후 7일 안에 계약을 해지하고 사용 중지를 요청할 수 있습니다.",
  },
  {
    no: 11,
    title: "준거법·관할",
    body: "이 계약은 대한민국 법을 따르며, 분쟁은 대한민국 법원의 관할로 합니다.",
  },
  {
    no: 12,
    title: "증명서",
    body: "주문 번호·상품명·구매일·허용 범위를 담은 라이선스 증명서(PDF)를 자동 발급합니다. Licensee는 광고주·플랫폼에 제출할 수 있습니다.",
  },
];

export type LicenseNotice = { title: string; body: string };

export const LICENSE_NOTICES: readonly LicenseNotice[] = [
  {
    title: "청약철회 · 환불 (전자상거래법 제17조)",
    body: "결제 후 7일 안에 청약철회를 요청할 수 있습니다. 다만 MP3 다운로드·이용 개시처럼 디지털 콘텐츠 제공이 시작되면 청약철회가 제한되며, 이 사실을 결제 전에 명확히 고지합니다. 무료인 42초 미리듣기와 무료 상업용 BGM 3곡으로 먼저 확인하실 수 있습니다.",
  },
  {
    title: "표시 · 광고 (표시광고법 제3조 · 제5조)",
    body: "수익이나 플랫폼 심사 통과를 약속하지 않습니다. 가격·이용 범위·기간은 실제 계약 조건과 같게 표시하며, 확인되지 않은 실적이나 경쟁사 비방을 쓰지 않습니다.",
  },
  {
    title: "AI 제작 고지",
    body: "모든 음원은 생성형 AI로 제작되었습니다. YouTube 등 플랫폼의 AI 고지 의무는 콘텐츠를 게시할 때 이용자가 플랫폼 설정에서 확인해야 합니다.",
  },
  {
    title: "결제 · 세금 · 사업자 정보",
    body: "결제·영수증·세금 처리는 Polar.sh(Merchant of Record)를 통해 USD로 청구되며, 화면의 원화(₩)는 참고 표시입니다. 상호·대표자·사업자등록번호·주소·연락처는 유료 판매 개시 전에 이 페이지와 결제 화면에 표시합니다.",
  },
];

/** What to include in a pre-order inquiry (shown on /license#inquiry). */
export const INQUIRY_CHECKLIST: readonly string[] = [
  "관심 상품(예: BGM Creator 패스, Business 패스, 번들 3개, 커스텀 BGM)",
  "사용할 매체와 목적(유튜브·광고·매장·앱 등)",
  "예상 사용 기간과 좌석 수",
  "필요한 분위기·장르·곡 수",
];
