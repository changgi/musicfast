# MusicFast — AiM 음원 스트리밍 · 라이선스 스토어

AiM(송창기)이 AI로 만든 **1,117곡 전체**를 **무료 미리듣기 42초 → 코인 잠금 해제(30코인) / 무제한 패스(30일·365일)** 구조로 제공하는 음원 스트리밍 사이트. ShipFast 스택(Next.js 16 · Supabase · Polar.sh · Vercel)을 따릅니다.

- 라이브: **https://musicfast.archives.ai.kr**
- 기본 도메인: https://musicfast-one.vercel.app
- 저장소: https://github.com/changgi/musicfast

## 카탈로그 (1,117곡)

| 시리즈 | 곡 수 | 설명 |
| --- | --- | --- |
| `vol01`~`vol10` | 100 × 10 = 1,000 | AiM 1,000곡 아카이브 (`aimchart-1000-20261222`) · 번호 `0001`~`1000` |
| `aim100` | 100 | AiM 첫 100곡 컬렉션 (`aimchart-100-20261221`) · 번호 `A001`~`A100` |
| `kayo` | 5 | 가요 컬렉션 중 원본이 남은 16~20번 (`aimchart-kayo-20261220`) · 번호 `K16`~`K20` |
| `xmas-eve` | 3 | 크리스마스 이브 찬양 3곡 (`christmas-eve-20261224`) · `X01`~`X03` |
| `xmas-series` | 7 | 성탄 시리즈 「예수님이 주인공」 노래 7곡 (`christmas-series` EP05·10·15·16·17·18·22) · `E05`~`E22` |
| `tunee` | 2 | Tunee A/B 테스트 「남겨 둔 불빛」 (HappyShrimp 2.0 · Mureka V9) · `T01`~`T02` |

- **무료 공개 15곡** — 시리즈마다 1곡씩 (기존 무료 4곡 0001·0101·0601·0701 포함, 나머지 볼륨 첫 곡과 컬렉션 첫 곡 추가). 나머지 1,102곡은 **30코인** 잠금.
- 기존 시범 24곡의 ID(`0001-saebyeok-du-siui-piano` 등)와 편집장 추천 순위(1~24), 구매 내역(`music_unlocks`·`music_downloads`)은 그대로 호환됩니다.
- 가사: 1,105곡 LRC 타임코드(1,000 + 100 + kayo 5) · 새 곡 12곡(xmas-eve · xmas-series · tunee)은 일반 가사.

## 기능

| 구분 | 내용 |
| --- | --- |
| 카탈로그 브라우저 | `/charts` — 1,117곡 **서버 사이드 페이지네이션(24곡/페이지, 47페이지)**, 제목·가사·태그 검색, 시리즈(15)·장르(63)·무료/잠금 필터, 아카이브순·최신순·제목순 정렬 |
| 미리듣기 | 모든 곡 첫 **42초** 무료(로그인 불필요, `musicfast-previews` public 버킷) · 무료 공개곡 15곡은 전체 감상 무료 |
| 잠금 해제 | 곡당 **30코인** — 보너스 코인 먼저, 그다음 유료 코인 차감. 잠금 해제 시 전체 감상 + MP3 다운로드(개인 라이선스) |
| 무제한 패스 | 30일 $9.99 · 365일 $49.99 — 기간 내 전곡 스트리밍·다운로드 |
| 코인 팩 | 100코인 $4.99 · 300+30 $12.99 · 700+140 $24.99 |
| 상업 라이선스 | `/license` — **BGM Creator 패스**($14.99/월 · $99/년) · **BGM Business 패스**($49.99/월 · $399/년) · **플레이리스트 번들 5종**(각 30곡 · $12.99 · 3개 $29.99) · **커스텀 BGM**($149 · 3곡 $390) · **수익배분 라이선스**($49 · 12개월 · 계약 기반 50% 배분) · 계약 12조항 · 청약철회·표시광고·AI 고지. `src/data/commercial-licensing.json`(번들 5×30곡 + 무료 상업용 BGM 3곡 후보). **2026-12-27 Polar 상품 미생성 → 전부 “오픈 준비중 · 사전 문의”(체크아웃 미사용)** |
| 계정 | Supabase Auth — 매직 링크 + Google OAuth (`/login` → `/auth/callback`) |
| 지갑 | 코인 지갑(유료/보너스), 패스 만료, 잠금 해제 목록, 다운로드 기록, 내 플레이리스트 |
| 플레이리스트 | 큐레이션 8종 + 시리즈 자동 플레이리스트 15종 + 로그인 사용자의 내 플레이리스트(만들기·담기·빼기·삭제) |
| 플레이어 | 하단 고정 플레이어 바(재생/일시정지·이전/다음·시크·진행률), 가사 실시간 강조 (같은 시리즈 50곡 큐) |
| 영문 | (예정) — 현재 UI는 한국어 |

## 아키텍처 (2026-12-30 · Cloudflare R2 이전 준비, Supabase 폴백 유지)

1,100여 곡(MP3 약 4.9 GB)은 Vercel Serverless Function 번들 한도(250 MB)에 넣을 수 없어, **오디오·커버·미리듣기를 Supabase Storage에 두고** 서버가 권한을 검증한 뒤 서명 URL로 보냅니다.

```
src/
  app/
    page.tsx                   홈 — 에디터 픽 히어로 · TOP 8 · 플레이리스트 · 무료 공개 15곡 · 볼륨 레일 · 컬렉션 · 이용 방법
    charts/page.tsx            전체 카탈로그 — 검색·시리즈/장르/이용조건 필터·정렬·페이지네이션 (GET 폼, JS 없이 동작)
    tracks/[id]/page.tsx       곡 상세 — 잠금 해제 · 다운로드 · 가사(LRC) · 관련 플레이리스트 · 같은 시리즈 12곡
    playlists/…                큐레이션 8종 · 시리즈 자동 플레이리스트 15종 · 상세(전체 재생)
    pricing/page.tsx           요금제 — 패스 2종 · 코인 팩 3종 · 상업 라이선스 5종 · FAQ
    license/page.tsx           상업 라이선스 — 5종 비교 · 번들 5종 · 무료 3곡 · 계약 12조항 · 고지 · 사전 문의
    me/page.tsx                내 정보 — 지갑 · 패스 · 잠금 해제한 곡 · 다운로드 · 내 플레이리스트
    login/ · auth/callback/    로그인 · 콜백
    api/
      stream/[id]              오디오 — 자격 있으면 private `musicfast-audio` 15분 서명 URL로 302, 없으면 public 42초 미리듣기로 302
      download/[id]            MP3 다운로드 — 401/402 가드 → 120초 서명 URL(attachment, `{no} {제목} (AiM).mp3`) 302 + music_log_download
      unlock                   코인/패스 잠금 해제 (music_unlock_track RPC)
      checkout                 Polar 체크아웃 생성 (상품 5종)
      webhook/polar            Polar 웹훅 — 서명 검증(Standard Webhooks) · webhook-id 멱등 · 코인/패스 지급
      wallet · playlists…      지갑 조회 · 내 플레이리스트 CRUD
      health                   {status, service, version, tracks: 1117, freeTracks: 15, series: 15, audio: "r2-presigned-url" | "supabase-storage-signed-url", …}
  components/                  player(Provider/Bar) · PlayButton · TrackRow · LyricsView · LoginForm · UnlockButton · CheckoutButton · AddToPlaylistButton …
  lib/
    catalog.ts                 src/data/catalog.json(1,117곡·15시리즈·10볼륨·8플레이리스트) 타입 접근 + queryTracks(검색·필터·정렬·페이지)
    plans.ts                   상품 5종 정의 · Polar 상품 ID env 매핑
    commercial-licensing.ts    상업 라이선스 5종 · 번들·무료 3곡 JSON 접근 · 계약 12조항 · 고지 · 사전 문의 mailto 검증
    entitlement.ts             접근 판정(free/pass/unlocked/locked)
    lrc.ts                     LRC 파서 · 현재 가사 인덱스
    server/                    supabase(SSR/admin) · storage(서명 URL) · polar(서명·체크아웃) · polar-grants(웹훅 처리) · wallet · viewer · audio(순수 유틸)
supabase/migrations/0001_music_init.sql     music_ 지갑·플레이리스트 테이블·RLS·RPC
supabase/migrations/0002_music_tracks.sql   music_tracks(1,117곡 카탈로그 미러) · 인덱스 · RLS(공개 읽기)
public/og-image.png          OG·Twitter 공유 카드 이미지 1200×630 — layout metadata `og:image`(/og-image.png) · `scripts/make_og.py`로 재생성
```

### 오디오 잠금 설계 — Storage 서명 URL

| 저장소 | 공개 여부 | 객체 | 용도 |
| --- | --- | --- | --- |
| Supabase `musicfast-audio` **또는** R2 버킷 `musicfast-audio` | **private** | `audio/<id>.mp3` (1,117개, ≈4.9 GB, 192 kbps) | 전체곡 — 공개 URL 없음. 서명 URL만 |
| `musicfast-previews` | public | `previews/<id>.mp3` (42초, 64 kbps, ≈336 KB) | 미리듣기 |
| `musicfast-covers` | public | `covers/<id>.jpg` (640×640 JPEG) | 커버 |

- 원본 음원 백엔드는 `src/lib/server/storage.ts` 하나로 결정된다. `R2_ACCOUNT_ID`·`R2_ACCESS_KEY_ID`·`R2_SECRET_ACCESS_KEY`·`R2_BUCKET`이 모두 있으면 **Cloudflare R2 presigned GET**(SigV4, TTL 900초)을, 없으면 **기존 Supabase Storage 서명 URL**을 그대로 쓴다 — 환경변수를 넣기 전에는 동작이 바뀌지 않는다(무중단 이전).
- `/api/stream/[id]`는 요청마다 세션 쿠키로 자격을 판정한다. 자격이 있으면 서명 URL(TTL 900초)로 302 → 저장소가 `Accept-Ranges: bytes`로 Range(206)를 직접 응답한다(트랙 ≈3분의 시킹·반복 청취를 덮는 TTL). 자격이 없으면 public 미리듣기로 302.
- 미리듣기(42초)·커버는 공개 URL이라 Supabase Storage에 그대로 둔다(≈435 MiB). 음원 원본만 옮기면 조직 Storage가 5.38 GB → 0.46 GB가 된다.
- `/api/download/[id]`는 401/402 가드를 통과한 뒤 TTL 120초 서명 URL로 302하고 `music_log_download`를 남긴다. R2에서는 `response-content-disposition`(UTF-8 파일명 `{no} {제목} (AiM).mp3`)을 서명에 포함해 같은 다운로드 동작을 유지한다.
- 전체곡 파일은 사이트 도메인 밖에 공개되지 않고, 서명 URL은 만료된다. `next.config.ts`의 `outputFileTracingIncludes`·`private-audio/`는 제거했다(함수 번들에 음원 없음).
- Vercel 함수 응답 4.5 MB 한도를 피하려고 전체곡은 프록시하지 않고 302 서명 URL로 보낸다(최대 파일 6.3 MB).

### Supabase (공유 프로젝트 `oxmahiukcsptjjrufuaz`, `music_` 접두)

| 테이블 | 용도 | RLS |
| --- | --- | --- |
| `music_tracks` | 1,117곡 카탈로그 미러 (시리즈·볼륨·장르·가사·LRC·검색어·storage 경로·무료/코인·차트 순위) | 공개 SELECT, 쓰기 service role |
| `music_wallets` | 유료·보너스 코인, 패스 만료 | 본인 SELECT만 |
| `music_coin_ledger` | 코인 증감 원장(ref 멱등) | 본인 SELECT만 |
| `music_pass_grants` | 패스 지급 이력(ref 멱등) | 본인 SELECT만 |
| `music_unlocks` | 잠금 해제 곡(coins/pass/free) | 본인 SELECT만 |
| `music_downloads` | 다운로드 기록 | 본인 SELECT만 |
| `music_polar_events` | Polar 웹훅 멱등 | 정책 없음(service role) |
| `music_user_playlists` / `music_user_playlist_items` | 내 플레이리스트 | 소유자 CRUD |

인덱스: `(series, sort_order)` · `volume` · `genre` · `free` · `chart_rank(부분)` · `gin(to_tsvector('simple', search_text))`.

RPC(security definer, service_role 전용): `music_find_user_by_email`, `music_grant_coins`, `music_grant_pass`, `music_unlock_track`, `music_log_download`, 트리거 `music_handle_new_user`.

### Polar 상품 (Korea Archive 43)

| kind | 이름 | USD | Product ID |
| --- | --- | --- | --- |
| coins_100 | MusicFast · 100 Coins | 4.99 | `5fb65da3-57e7-4517-830f-655d9e40674d` |
| coins_300 | MusicFast · 300 Coins + 30 Bonus | 12.99 | `af664464-5c3e-4866-9882-451be752ff47` |
| coins_700 | MusicFast · 700 Coins + 140 Bonus | 24.99 | `c10b318f-1611-4bb1-95d7-cd6e55f8f57b` |
| pass_30d | MusicFast · 30-Day All-Access Pass | 9.99 | `6f492bc0-e02b-4fe4-bcce-3e0816bac8ee` |
| pass_365d | MusicFast · 365-Day All-Access Pass | 49.99 | `2b732194-6c3d-4abf-b2c9-b37e989ca34d` |

웹훅: endpoint `909370e8-fe0d-4480-8a7c-373bb69b18c8` · `https://musicfast.archives.ai.kr/api/webhook/polar` · Raw · API 2026-10 · `order.paid`.
서명 비밀값은 볼트 `POLAR_WEBHOOK_SECRET_MUSICFAST`에만 있습니다.

## 개발

```bash
npm install
cp .env.example .env.local   # 값 채우기
npm run dev                  # http://localhost:3000
npm run test                 # vitest (77 tests)
npm run typecheck && npm run lint && npm run build
```

### 환경 변수

| 키 | 설명 |
| --- | --- |
| `NEXT_PUBLIC_APP_URL` | 사이트 URL (체크아웃 success_url 기준) |
| `NEXT_PUBLIC_SUPABASE_URL` / `NEXT_PUBLIC_SUPABASE_ANON_KEY` | 공유 shipfast-ai 프로젝트 |
| `SUPABASE_SERVICE_ROLE_KEY` | 서버 전용(지갑·웹훅·다운로드 기록·Storage 폴백 서명 URL) |
| `R2_ACCOUNT_ID` / `R2_ACCESS_KEY_ID` / `R2_SECRET_ACCESS_KEY` / `R2_BUCKET` | (선택) Cloudflare R2 음원 백엔드 — 네 값이 모두 있어야 R2가 켜지고, 없으면 Supabase 폴백. `R2_ENDPOINT`는 생략 시 `https://<R2_ACCOUNT_ID>.r2.cloudflarestorage.com` |
| `R2_ENDPOINT` | (선택) R2 S3 엔드포인트 재정의 |
| `POLAR_ACCESS_TOKEN` | Polar org 토큰(checkouts:write) |
| `POLAR_WEBHOOK_SECRET` | 웹훅 서명 검증 |
| `POLAR_PRODUCT_ID_COINS_100` … `POLAR_PRODUCT_ID_PASS_365D` | 상품 ID 5개 |
| `POLAR_PRODUCT_ID_BGM_CREATOR_MONTHLY` … `POLAR_PRODUCT_ID_REVENUE_SHARE` | 상업 라이선스 상품 ID 6개 — 2026-12-27 미생성(비어 있는 동안 `/pricing`·`/license`는 “오픈 준비중 · 사전 문의”, 체크아웃 미호출) |
| `NEXT_PUBLIC_CONTACT_EMAIL` | (선택) 상업 라이선스 사전 문의 공개 이메일 — 설정하면 사전 문의 버튼이 검증된 `mailto:` 링크로 열림 |

### DB 적용

```bash
python3 ../_work/sql.py file supabase/migrations/0001_music_init.sql   # Supabase Mgmt API
python3 ../_work/sql.py file supabase/migrations/0002_music_tracks.sql
python3 ../_work/sql.py file ../_work/smoke_db.sql                      # 트랜잭션 롤백 스모크
```

### 콘텐츠 파이프라인 (1,117곡) — `../_work/bulk/`

| 스크립트 | 하는 일 |
| --- | --- |
| `build_catalog.py` | 6개 소스(aimchart-1000·aimchart-100·kayo·christmas-eve·christmas-series·tunee)에서 메타·가사·LRC를 모아 중복 제거 → `catalog.json`(앱 `src/data/catalog.json`) · `upload_manifest.json` · `catalog_summary.json` |
| `upload_assets.py` | 커버(ffmpeg 640 JPEG)·미리듣기(42초 64k, 페이드)·전체 MP3를 **임시 파일 없이** ffmpeg 파이프→Storage REST로 업로드 (`upload_state.json`로 재개) |
| `sync_db_tracks.py` | `catalog.json` 1,117행을 PostgREST upsert로 `music_tracks`에 미러 |
| `smoke_local.sh` / `smoke_auth.sh` | 로컬 `next start`/`next dev` 스모크 — 라우트·302 서명 URL·Range 206·401/402 가드·로그인 후 전체 감상·다운로드 |

```bash
python3 ../_work/bulk/build_catalog.py && cp ../_work/bulk/catalog.json src/data/catalog.json
python3 ../_work/bulk/upload_assets.py --threads 16     # 1,117곡 ≈ 5.1 GB, 약 3분
python3 ../_work/bulk/sync_db_tracks.py
```

## 🛡️ 보안 방어 계층 (Firewall Map+ v5.0.0)

[Firewall Map+](https://changgi.github.io/opnsense-firewall-map-plus/) 전 조직 보안 관제와 짝을 이루는 애플리케이션 방어선입니다. `src/proxy.ts`(Next.js 16 proxy)와 `next.config.ts` 가 `src/lib/security/defense.ts` 를 함께 씁니다.

- **보안 헤더 8종** — `Strict-Transport-Security`(max-age=63072000; includeSubDomains; preload) · `Content-Security-Policy`(frame-ancestors 'none') · `X-Frame-Options: DENY` · `X-Content-Type-Options: nosniff` · `Referrer-Policy` · `Permissions-Policy` · `Cross-Origin-Opener-Policy` · `X-DNS-Prefetch-Control`, `poweredByHeader: false`
- **스캐너·공격 차단 8규칙(FMD-01~FMD-08)** — `/.env`·`/.git`·`/wp-login.php`·`*.php`·경로 순회·SQLi/XSS 프로브·민감 백업 파일·스캐너 User-Agent → `403` JSON, 같은 출처가 60초에 30회를 넘으면 `429` + `Retry-After`
- **상태 엔드포인트** — `GET /api/security/status` (적용 헤더·규칙·차단 집계, 비밀값 없음)
- **회귀 시험** — `src/lib/security/defense.test.ts` (14검사)

## 게이트 (자기시험 · 문서 수치)

`.github/workflows/ci.yml` — push·PR `main` 마다 lint·typecheck·test·build 뒤 두 게이트 단계를 돌립니다(Node 22 · Python 3.12).

- 게이트 자기시험 — `python3 scripts/gate_selftest.py`: 코드에 결함을 넣어 `npm test`(vitest 10파일 77검사)가 실제로 0이 아닌 코드로 멈추는지 7케이스(깨끗한 상태 + Polar 체크아웃 URL 허용 목록 제거 · 곡 잠금 코인 단가 변경 · LRC 활성 줄 계산 변경 · 패스 자격 판정 제거 · Polar 웹훅 재전송 창 제거 · 페이지 크기 변경)
- 문서–코드 수치 동기화 — `python3 scripts/verify_doc_sync.py --gate`: README.md 의 수치를 저장소 실물과 대조 — 전체 **1,117**곡 · 무료 공개 **15**곡 · 잠금 해제 **30**코인 · 미리듣기 **42**초 · 시리즈 **15** · 장르 **63** · LRC **1,105**곡 · Vitest **77**검사 · 마이그레이션 **2**개 · 상품 **5**종

> 2026-12-27 탑재 기준: 디스크에 원본이 남아 있지 않은 kayo 01~15(15곡)과 12-16 캐럴 12곡은 이 카탈로그에 포함되지 않았습니다.
