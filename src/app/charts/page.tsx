import type { Metadata } from "next";
import Link from "next/link";
import { TrackRow } from "@/components/track-row";
import { SERIES, TOTAL_TRACKS, genreLabels, getSeries, queryTracks, toPlayerQueue } from "@/lib/catalog";
import { getViewer } from "@/lib/server/viewer";

export const metadata: Metadata = {
  title: "차트 · 전체 카탈로그",
  description: `AiM이 만든 ${TOTAL_TRACKS}곡 전체를 검색하고 시리즈·장르·무료 여부로 골라 들어 보세요. 42초 미리듣기는 무료입니다.`,
};

type SearchParams = {
  q?: string;
  series?: string;
  genre?: string;
  access?: string;
  sort?: string;
  page?: string;
};

/** Build a /charts href preserving the active filters (empty/default values are omitted). */
function chartsHref(base: SearchParams, patch: Partial<SearchParams> = {}): string {
  const p = { ...base, ...patch };
  const qs = new URLSearchParams();
  if (p.q) qs.set("q", p.q);
  if (p.series) qs.set("series", p.series);
  if (p.genre) qs.set("genre", p.genre);
  if (p.access) qs.set("access", p.access);
  if (p.sort && p.sort !== "order") qs.set("sort", p.sort);
  const page = Number(p.page ?? 1);
  if (Number.isFinite(page) && page > 1) qs.set("page", String(page));
  const s = qs.toString();
  return s ? `/charts?${s}` : "/charts";
}

/** Compact page list: 1 … current-1 current current+1 … last */
function pageWindow(current: number, count: number): (number | "gap")[] {
  if (count <= 9) return Array.from({ length: count }, (_, i) => i + 1);
  const pages = new Set<number>([1, count, current - 1, current, current + 1]);
  if (current <= 4) [2, 3, 4, 5].forEach((n) => pages.add(n));
  if (current >= count - 3) [count - 1, count - 2, count - 3, count - 4].forEach((n) => pages.add(n));
  const sorted = [...pages].filter((n) => n >= 1 && n <= count).sort((a, b) => a - b);
  const out: (number | "gap")[] = [];
  for (const n of sorted) {
    const prev = out[out.length - 1];
    if (typeof prev === "number" && n - prev > 1) out.push("gap");
    out.push(n);
  }
  return out;
}

export default async function ChartsPage({ searchParams }: { searchParams?: Promise<SearchParams> }) {
  const sp = (await searchParams) ?? {};
  const viewer = await getViewer();

  const result = queryTracks({
    q: sp.q,
    series: sp.series,
    genre: sp.genre,
    access: sp.access,
    sort: sp.sort,
    page: Number(sp.page ?? 1),
  });

  const activeSeries = result.series ? getSeries(result.series) : null;
  const genres = genreLabels();
  const queue = toPlayerQueue(result.tracks, viewer.access);
  const base: SearchParams = {
    q: result.q,
    series: result.series,
    genre: result.genre,
    access: result.access,
    sort: result.sort === "order" ? undefined : result.sort,
  };
  const hasFilter = Boolean(result.q || result.series || result.genre || result.access);
  const from = result.total === 0 ? 0 : (result.page - 1) * result.pageSize + 1;
  const to = Math.min(result.total, result.page * result.pageSize);

  return (
    <div className="py-2">
      <p className="label text-amber">카탈로그</p>
      <h1 className="mt-1 font-display text-3xl font-bold sm:text-4xl">
        {activeSeries ? `${activeSeries.label} · ${activeSeries.title}` : "전체 카탈로그"}
      </h1>
      <p className="mt-2 max-w-2xl text-sm leading-relaxed text-paper-dim">
        {activeSeries
          ? `${activeSeries.description} (${activeSeries.genres})`
          : `AiM이 만든 ${TOTAL_TRACKS.toLocaleString("en-US")}곡 전체. 제목·가사·태그 검색과 시리즈·장르·무료 여부 필터, 페이지당 ${result.pageSize}곡으로 골라 들어 보세요.`}
      </p>

      {/* Search + filters (plain GET form — works without JavaScript) */}
      <form action="/charts" method="get" className="card mt-5 grid min-w-0 grid-cols-1 gap-3 p-4 md:grid-cols-[minmax(0,1fr)_repeat(4,auto)] md:items-center">
        <label className="sr-only" htmlFor="catalog-q">
          검색어
        </label>
        <input
          id="catalog-q"
          type="search"
          name="q"
          defaultValue={result.q}
          maxLength={80}
          placeholder="제목 · 가사 · 태그 검색 (예: 새벽, 이별, 시티팝)"
          className="w-full min-w-0 max-w-full rounded-xl border border-white/15 bg-ink-900 px-3.5 py-2.5 text-sm text-paper placeholder:text-paper-muted focus:border-amber focus:outline-none"
        />
        <label className="sr-only" htmlFor="catalog-series">
          시리즈
        </label>
        <select
          id="catalog-series"
          name="series"
          defaultValue={result.series}
          className="w-full min-w-0 max-w-full rounded-xl border border-white/15 bg-ink-900 px-3 py-2.5 text-sm text-paper focus:border-amber focus:outline-none md:w-auto"
        >
          <option value="">전체 시리즈</option>
          {SERIES.map((s) => (
            <option key={s.code} value={s.code}>
              {s.label} · {s.title} ({s.trackCount})
            </option>
          ))}
        </select>
        <label className="sr-only" htmlFor="catalog-genre">
          장르
        </label>
        <select
          id="catalog-genre"
          name="genre"
          defaultValue={result.genre}
          className="w-full min-w-0 max-w-full rounded-xl border border-white/15 bg-ink-900 px-3 py-2.5 text-sm text-paper focus:border-amber focus:outline-none md:w-auto"
        >
          <option value="">전체 장르</option>
          {genres.map((g) => (
            <option key={g} value={g}>
              {g}
            </option>
          ))}
        </select>
        <label className="sr-only" htmlFor="catalog-access">
          이용 조건
        </label>
        <select
          id="catalog-access"
          name="access"
          defaultValue={result.access}
          className="w-full min-w-0 max-w-full rounded-xl border border-white/15 bg-ink-900 px-3 py-2.5 text-sm text-paper focus:border-amber focus:outline-none md:w-auto"
        >
          <option value="">전체 (무료·잠금)</option>
          <option value="free">무료 공개</option>
          <option value="coin">코인 잠금 (30코인)</option>
        </select>
        <div className="flex min-w-0 items-center gap-2">
          <label className="sr-only" htmlFor="catalog-sort">
            정렬
          </label>
          <select
            id="catalog-sort"
            name="sort"
            defaultValue={result.sort}
            className="w-full min-w-0 max-w-full rounded-xl border border-white/15 bg-ink-900 px-3 py-2.5 text-sm text-paper focus:border-amber focus:outline-none md:w-auto"
          >
            <option value="order">아카이브 순</option>
            <option value="new">최신순</option>
            <option value="title">제목순</option>
          </select>
          <button type="submit" className="btn-gold btn-sm shrink-0">
            검색
          </button>
        </div>
      </form>

      {/* Series chips */}
      <nav className="no-scrollbar mt-4 flex gap-2 overflow-x-auto pb-1" aria-label="시리즈 필터">
        <Link
          href={chartsHref({ ...base, series: "", page: undefined })}
          className={`chip ${!result.series ? "border-amber/50 bg-amber/10 text-amber" : "hover:border-white/25"}`}
        >
          전체 {TOTAL_TRACKS.toLocaleString("en-US")}곡
        </Link>
        {SERIES.map((s) => (
          <Link
            key={s.code}
            href={chartsHref({ ...base, series: s.code, page: undefined })}
            className={`chip ${result.series === s.code ? "border-amber/50 bg-amber/10 text-amber" : "hover:border-white/25"}`}
            title={`${s.title} · ${s.trackCount}곡`}
          >
            {s.label}
            <span className="text-paper-muted">{s.trackCount}</span>
          </Link>
        ))}
      </nav>

      {/* Result meta */}
      <div className="mt-5 flex flex-wrap items-center justify-between gap-2 text-sm text-paper-dim">
        <p>
          {result.q ? (
            <>
              <span className="font-semibold text-paper">“{result.q}”</span> 검색 결과{" "}
            </>
          ) : null}
          총 <span className="font-semibold text-amber">{result.total.toLocaleString("en-US")}</span>곡
          {result.total > 0 ? (
            <span className="text-paper-muted">
              {" "}
              · {from.toLocaleString("en-US")}–{to.toLocaleString("en-US")} · {result.page}/{result.pageCount} 페이지
            </span>
          ) : null}
        </p>
        {hasFilter ? (
          <Link href="/charts" className="text-xs font-semibold text-amber hover:text-amber-soft">
            필터 초기화 ×
          </Link>
        ) : null}
      </div>

      {result.tracks.length > 0 ? (
        <ul className="card mt-3 divide-y divide-white/[0.05] p-1.5">
          {result.tracks.map((track, i) => (
            <TrackRow key={track.id} track={track} access={viewer.access} queue={queue} index={i} />
          ))}
        </ul>
      ) : (
        <div className="card mt-3 p-8 text-center">
          <p className="font-display text-lg font-bold text-paper">조건에 맞는 곡이 없어요</p>
          <p className="mt-2 text-sm text-paper-dim">검색어를 바꾸거나 필터를 지워 보세요.</p>
          <Link href="/charts" className="btn-ghost btn-sm mt-4">
            전체 카탈로그 보기
          </Link>
        </div>
      )}

      {/* Pagination */}
      {result.pageCount > 1 ? (
        <nav className="mt-6 flex flex-wrap items-center justify-center gap-1.5" aria-label="페이지 이동">
          <Link
            href={chartsHref(base, { page: String(Math.max(1, result.page - 1)) })}
            aria-disabled={result.page === 1}
            className={`chip ${result.page === 1 ? "pointer-events-none opacity-40" : "hover:border-white/25"}`}
          >
            ← 이전
          </Link>
          {pageWindow(result.page, result.pageCount).map((p, i) =>
            p === "gap" ? (
              <span key={`gap-${i}`} className="px-1 text-xs text-paper-muted">
                …
              </span>
            ) : (
              <Link
                key={p}
                href={chartsHref(base, { page: String(p) })}
                aria-current={p === result.page ? "page" : undefined}
                className={`chip min-w-[2.1rem] justify-center ${
                  p === result.page ? "border-amber/60 bg-amber/10 text-amber" : "hover:border-white/25"
                }`}
              >
                {p}
              </Link>
            ),
          )}
          <Link
            href={chartsHref(base, { page: String(Math.min(result.pageCount, result.page + 1)) })}
            aria-disabled={result.page === result.pageCount}
            className={`chip ${result.page === result.pageCount ? "pointer-events-none opacity-40" : "hover:border-white/25"}`}
          >
            다음 →
          </Link>
        </nav>
      ) : null}
    </div>
  );
}
