import { describe, expect, it } from "vitest";
import { TOTAL_TRACKS, getSeries, getTrack } from "@/lib/catalog";
import {
  BUNDLES,
  BUNDLE_MULTI,
  BUNDLE_TRACK_COUNT,
  COMMERCIAL_CHECKOUT_READY,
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
  getBundle,
  leadMagnetTracks,
} from "@/lib/commercial-licensing";

/** All user-facing copy from the commercial-license catalogue, joined for word checks. */
function allCopy(): string {
  return JSON.stringify(
    {
      passes: COMMERCIAL_PASSES,
      bundles: BUNDLES,
      leadMagnet: LEAD_MAGNET,
      custom: CUSTOM_BGM,
      revenueShare: REVENUE_SHARE_LICENSE,
      clauses: LICENSE_CLAUSES,
      notices: LICENSE_NOTICES,
      checklist: INQUIRY_CHECKLIST,
    },
    null,
    0,
  );
}

describe("commercial licensing — passes", () => {
  it("offers exactly 2 commercial passes with the planned USD/KRW prices", () => {
    expect(COMMERCIAL_PASSES.map((p) => p.key)).toEqual(["creator", "business"]);

    expect(COMMERCIAL_PASSES[0]).toMatchObject({
      name: "BGM Creator 패스",
      seats: 1,
      monthlyUsd: 14.99,
      monthlyKrw: 14900,
      yearlyUsd: 99,
      yearlyKrw: 99000,
    });
    expect(COMMERCIAL_PASSES[1]).toMatchObject({
      name: "BGM Business 패스",
      seats: 5,
      monthlyUsd: 49.99,
      monthlyKrw: 49900,
      yearlyUsd: 399,
      yearlyKrw: 399000,
    });
  });

  it("keeps yearly below 12× monthly and lists the full 1,117-track library", () => {
    expect(TOTAL_TRACKS).toBe(1117);
    for (const pass of COMMERCIAL_PASSES) {
      expect(pass.yearlyUsd).toBeLessThan(pass.monthlyUsd * 12);
      expect(pass.yearlyKrw).toBeLessThan(pass.monthlyKrw * 12);
      expect(pass.features.length).toBeGreaterThanOrEqual(5);
      expect(pass.features.some((f) => f.includes("1,117곡"))).toBe(true);
      expect(pass.audience.length).toBeGreaterThan(0);
      expect(pass.monthlyUsd).toBeGreaterThan(0);
    }
  });

  it("names a Polar product env var for every monthly/yearly pass (not yet created)", () => {
    const envNames = COMMERCIAL_PASSES.flatMap((p) => [p.polarProductEnv.monthly, p.polarProductEnv.yearly]);
    expect(new Set(envNames).size).toBe(4);
    for (const name of envNames) {
      expect(name).toMatch(/^POLAR_PRODUCT_ID_[A-Z0-9_]+$/);
    }
  });
});

describe("commercial licensing — playlist bundles (5 × 30 tracks)", () => {
  it("maps 5 bundles of 30 catalog tracks each, 150 unique tracks in total", () => {
    expect(BUNDLES.length).toBe(5);
    expect(BUNDLE_TRACK_COUNT).toBe(30);

    const seen = new Set<string>();
    for (const bundle of BUNDLES) {
      expect(bundle.trackIds.length).toBe(BUNDLE_TRACK_COUNT);
      expect(new Set(bundle.trackIds).size).toBe(BUNDLE_TRACK_COUNT);
      expect(bundle.priceUsd).toBe(12.99);
      expect(bundle.priceKrw).toBe(12900);
      expect(bundle.title.length).toBeGreaterThan(0);
      expect(bundle.tagline.length).toBeGreaterThan(0);
      expect(bundle.description.length).toBeGreaterThan(10);
      for (const id of bundle.trackIds) {
        expect(seen.has(id)).toBe(false);
        seen.add(id);
      }
    }
    expect(seen.size).toBe(150);
  });

  it("every bundle track exists in the catalog and belongs to the bundle's volume", () => {
    for (const bundle of BUNDLES) {
      expect(getSeries(bundle.series)).toBeTruthy();
      expect(getSeries(bundle.series)?.group).toBe("volumes");
      for (const id of bundle.trackIds) {
        const track = getTrack(id);
        expect(track, `${bundle.slug} → ${id}`).toBeTruthy();
        expect(track?.series).toBe(bundle.series);
        expect(track?.volume).toBe(bundle.volume);
      }
      const resolved = bundleTracks(bundle);
      expect(resolved.length).toBe(BUNDLE_TRACK_COUNT);
      expect(resolved.map((t) => t.id)).toEqual([...bundle.trackIds]);
      expect(bundleCover(bundle)).toBe(resolved[0].cover);
      expect(bundleCover(bundle)).toMatch(/musicfast-covers\/covers\//);
      // Every bundle includes its volume's free representative track (0001, 0101, 0601, 0701, 0901).
      expect(resolved.some((t) => t.free)).toBe(true);
    }
  });

  it("uses the five planned moods/volumes and their titles", () => {
    expect(BUNDLES.map((b) => [b.slug, b.series, b.volume, b.title])).toEqual([
      ["dawn-radio-30", "vol01", 1, "새벽 라디오 30"],
      ["commute-citypop-30", "vol02", 2, "출근길 시티팝 30"],
      ["cafe-jazz-30", "vol07", 7, "카페 재즈 30"],
      ["cinematic-ost-30", "vol08", 8, "시네마틱 OST 30"],
      ["gospel-healing-30", "vol10", 10, "가스펠·힐링 30"],
    ]);
    expect(getBundle("cafe-jazz-30")?.title).toBe("카페 재즈 30");
    expect(getBundle("nope")).toBeUndefined();
    expect(BUNDLE_MULTI).toMatchObject({ quantity: 3, priceUsd: 29.99, priceKrw: 29900 });
  });
});

describe("commercial licensing — free commercial BGM lead magnet", () => {
  it("proposes 3 free catalog tracks from 3 different volumes", () => {
    const lead = leadMagnetTracks();
    expect(lead.length).toBe(3);
    expect(new Set(LEAD_MAGNET.tracks.map((t) => t.id)).size).toBe(3);
    expect(lead.map((l) => l.id)).toEqual([
      "0001-saebyeok-du-siui-piano",
      "0201-beotkkotgil-cheotbeonjjae",
      "0701-geu-jangmyeoneseo-dasi-manna",
    ]);
    expect(new Set(lead.map((l) => l.track.volume)).size).toBe(3);
    expect(new Set(lead.map((l) => l.track.series)).size).toBe(3);
    for (const entry of lead) {
      // Already full-length free in the catalog (not just the 42s preview).
      expect(entry.track.free).toBe(true);
      expect(entry.track.coinPrice).toBe(0);
      expect(entry.role.length).toBeGreaterThan(0);
      expect(entry.useCase.length).toBeGreaterThan(0);
    }
    expect(LEAD_MAGNET.status).toBe("candidate");
    expect(LEAD_MAGNET.title).toBe("무료 상업용 BGM 3곡");
  });
});

describe("commercial licensing — bespoke products & revenue share", () => {
  it("custom BGM is $149 for one track and $390 for three", () => {
    expect(CUSTOM_BGM).toMatchObject({
      oneTrackUsd: 149,
      oneTrackKrw: 149000,
      threeTrackUsd: 390,
      threeTrackKrw: 390000,
    });
    expect(CUSTOM_BGM.features).toContain("2회 수정");
    expect(CUSTOM_BGM.features).toContain("3영업일 납품");
  });

  it("revenue-share license is $49 / 12 months with a 50% contract-based share", () => {
    expect(REVENUE_SHARE_LICENSE).toMatchObject({
      priceUsd: 49,
      priceKrw: 49000,
      termMonths: 12,
      sharePercent: 50,
    });
    expect(REVENUE_SHARE_LICENSE.name).toContain("수익배분 라이선스");
    expect(REVENUE_SHARE_LICENSE.description).toContain("50%");
    expect(REVENUE_SHARE_LICENSE.description).toContain("계약 기반");
  });
});

describe("commercial licensing — contract summary & compliance copy", () => {
  it("summarises 12 numbered clauses with date/version metadata", () => {
    expect(LICENSE_VERSION).toEqual({ version: "v1", effectiveDate: "2026-12-27" });
    expect(LICENSE_CLAUSES.length).toBe(12);
    expect(LICENSE_CLAUSES.map((c) => c.no)).toEqual(Array.from({ length: 12 }, (_, i) => i + 1));
    for (const clause of LICENSE_CLAUSES) {
      expect(clause.title.length).toBeGreaterThan(0);
      expect(clause.body.length).toBeGreaterThan(10);
    }
    const titles = LICENSE_CLAUSES.map((c) => c.title);
    expect(titles).toContain("금지");
    expect(titles).toContain("AI 고지");
    expect(titles).toContain("증명서");
  });

  it("carries e-commerce, advertising and AI disclosures", () => {
    const text = LICENSE_NOTICES.map((n) => `${n.title} ${n.body}`).join("\n");
    expect(LICENSE_NOTICES.length).toBe(4);
    expect(text).toContain("전자상거래법 제17조");
    expect(text).toContain("7일");
    expect(text).toContain("청약철회");
    expect(text).toContain("표시광고법");
    expect(text).toContain("AI");
    expect(text).toContain("Polar.sh");
    expect(text).toContain("사업자");
    expect(INQUIRY_CHECKLIST.length).toBeGreaterThanOrEqual(3);
  });

  it("uses 계약 기반 wording and avoids prohibited/unsupported claims", () => {
    const copy = allCopy();
    // Requested terminology: "수익배분 라이선스(계약 기반 50% 배분)" — never the statutory-right label.
    expect(copy).toContain("수익배분 라이선스");
    expect(copy).toContain("계약 기반");
    expect(copy).not.toContain("저작인접권");
    // No earnings guarantees / stale hype from the benchmark.
    expect(copy).not.toContain("수익 보장");
    expect(copy).not.toContain("평생 무제한");
    expect(copy).not.toContain("월 300");
    expect(copy).not.toContain("수익화 98");
    // Warranty limits must be present and stated as non-guarantees.
    expect(copy).toContain("보증하지 않습니다");
  });

  it("keeps commercial checkout off until Polar products exist", () => {
    expect(COMMERCIAL_CHECKOUT_READY).toBe(false);
  });

  it("formats whole-dollar prices without cents and keeps cents otherwise", () => {
    expect(formatUsdShort(14.99)).toBe("$14.99");
    expect(formatUsdShort(99)).toBe("$99");
    expect(formatUsdShort(399)).toBe("$399");
    expect(formatUsdShort(12.99)).toBe("$12.99");
    expect(formatUsdShort(29.99)).toBe("$29.99");
  });
});

describe("commercial licensing — inquiry link", () => {
  it("returns null when no usable contact email is configured", () => {
    expect(commercialInquiryHref({})).toBeNull();
    expect(commercialInquiryHref({ NEXT_PUBLIC_CONTACT_EMAIL: "" })).toBeNull();
    expect(commercialInquiryHref({ NEXT_PUBLIC_CONTACT_EMAIL: "not-an-email" })).toBeNull();
    expect(commercialInquiryHref({ NEXT_PUBLIC_CONTACT_EMAIL: "a@b.com?cc=evil@x.com" })).toBeNull();
    expect(commercialInquiryHref({ NEXT_PUBLIC_CONTACT_EMAIL: "a@b.com\r\nBcc: x@y.com" })).toBeNull();
  });

  it("builds a fixed-subject mailto link from a valid email", () => {
    const href = commercialInquiryHref({ NEXT_PUBLIC_CONTACT_EMAIL: " hello@example.com " });
    expect(href).toMatch(/^mailto:hello@example\.com\?subject=/);
    const subject = decodeURIComponent(href!.split("subject=")[1]);
    expect(subject).toBe("MusicFast 상업 라이선스 사전 문의");
    expect(href).not.toMatch(/\s/);
  });
});
