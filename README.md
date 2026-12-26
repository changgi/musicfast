# MusicFast — AiM 음원 스트리밍 · 라이선스 스토어

AiM(송창기)이 AI로 제작한 1,000곡 아카이브에서 고른 대표 음원 24곡을 **무료 미리듣기 42초 → 코인 잠금 해제(30코인) / 무제한 패스(30일·365일)** 구조로 판매하는 음원 스트리밍 사이트. ShipFast 스택(Next.js 16 · Supabase · Polar.sh · Vercel)을 따릅니다.

- 라이브: **https://musicfast.archives.ai.kr**
- 기본 도메인: https://musicfast-one.vercel.app
- 저장소: https://github.com/changgi/musicfast

## 기능

| 구분 | 내용 |
| --- | --- |
| 콘텐츠 | AiM 대표곡 **24곡**(Vol.01~Vol.10에서 2~4곡씩) · 커버 640px · LRC 가사 싱크 · 플레이리스트 8종 |
| 미리듣기 | 모든 곡 첫 **42초** 무료(로그인 불필요) · 무료 공개곡 4곡은 전체 감상 무료 |
| 잠금 해제 | 곡당 **30코인** — 보너스 코인 먼저, 그다음 유료 코인 차감. 잠금 해제 시 전체 감상 + MP3 다운로드(개인 라이선스) |
| 무제한 패스 | 30일 $9.99 · 365일 $49.99 — 기간 내 전곡 스트리밍·다운로드 |
| 코인 팩 | 100코인 $4.99 · 300+30 $12.99 · 700+140 $24.99 |
| 계정 | Supabase Auth — 매직 링크 + Google OAuth (`/login` → `/auth/callback`) |
| 지갑 | 코인 지갑(유료/보너스), 패스 만료, 잠금 해제 목록, 다운로드 기록, 내 플레이리스트 |
| 플레이리스트 | 큐레이션 8종 + 로그인 사용자의 내 플레이리스트(만들기·담기·빼기·삭제) |
| 플레이어 | 하단 고정 플레이어 바(재생/일시정지·이전/다음·시크·진행률), 가사 실시간 강조 |
| 영문 | (예정) — 현재 UI는 한국어 |

## 아키텍처

```
src/
  app/
    page.tsx                   홈 — 에디터 픽 히어로 · TOP 8 · 플레이리스트 · 무료 공개곡 · 볼륨 레일 · 이용 방법
    charts/page.tsx            차트(24곡) + 볼륨 필터
    tracks/[id]/page.tsx       곡 상세 — 잠금 해제 · 다운로드 · 가사(LRC) · 관련 플레이리스트
    playlists/…                큐레이션 플레이리스트 목록 · 상세(전체 재생)
    pricing/page.tsx           요금제 — 패스 2종 · 코인 팩 3종 · FAQ
    me/page.tsx                내 정보 — 지갑 · 패스 · 잠금 해제한 곡 · 다운로드 · 내 플레이리스트
    login/ · auth/callback/    로그인 · 콜백
    api/
      stream/[id]              오디오 스트림 — 자격 있으면 private-audio/ 전체곡, 없으면 42초 미리듣기 (Range 206 지원)
      download/[id]            MP3 다운로드 — 401/402 가드, 다운로드 기록(music_log_download)
      unlock                   코인/패스 잠금 해제 (music_unlock_track RPC)
      checkout                 Polar 체크아웃 생성 (상품 5종)
      webhook/polar            Polar 웹훅 — 서명 검증(Standard Webhooks) · webhook-id 멱등 · 코인/패스 지급
      wallet · playlists…      지갑 조회 · 내 플레이리스트 CRUD
      health                   {status, service, supabase, admin, polar, webhook}
  components/                  player(Provider/Bar) · PlayButton · TrackRow · LyricsView · LoginForm · UnlockButton · CheckoutButton · AddToPlaylistButton …
  lib/
    catalog.ts                 src/data/catalog.json(24곡·8플레이리스트·10볼륨) 타입 접근
    plans.ts                   상품 5종 정의 · Polar 상품 ID env 매핑
    entitlement.ts             접근 판정(free/pass/unlocked/locked)
    lrc.ts                     LRC 파서 · 현재 가사 인덱스
    server/                    supabase(SSR/admin) · polar(서명·체크아웃) · polar-grants(웹훅 처리) · wallet · viewer · audio
private-audio/                 전체곡 MP3 (public 아님, /api/stream·/api/download 로만 접근)
public/previews/               42초 미리듣기 MP3
public/covers/                 640px JPEG 커버
supabase/migrations/0001_music_init.sql   music_ 접두 테이블·RLS·RPC
```

### 오디오 잠금 설계

- 전체곡은 `public/`이 **아니라** `private-audio/`에 두고, `next.config.ts`의 `outputFileTracingIncludes`로 `/api/stream/[id]`·`/api/download/[id]` 라우트 번들에만 포함한다(검증: `.nft.json`에 24곡 트레이스).
- `/api/stream/[id]`는 요청마다 세션 쿠키로 자격을 판정해 `X-MusicFast-Stream: full|preview` 헤더와 함께 전체곡 또는 미리듣기를 내려준다.
- 잠금 곡의 전체 파일 URL은 따로 존재하지 않으므로 링크 공유만으로 우회할 수 없다.

### Supabase (공유 프로젝트 `oxmahiukcsptjjrufuaz`, `music_` 접두)

| 테이블 | 용도 | RLS |
| --- | --- | --- |
| `music_wallets` | 유료·보너스 코인, 패스 만료 | 본인 SELECT만 |
| `music_coin_ledger` | 코인 증감 원장(ref 멱등) | 본인 SELECT만 |
| `music_pass_grants` | 패스 지급 이력(ref 멱등) | 본인 SELECT만 |
| `music_unlocks` | 잠금 해제 곡(coins/pass/free) | 본인 SELECT만 |
| `music_downloads` | 다운로드 기록 | 본인 SELECT만 |
| `music_polar_events` | Polar 웹훅 멱등 | 정책 없음(service role) |
| `music_user_playlists` / `music_user_playlist_items` | 내 플레이리스트 | 소유자 CRUD |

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
npm run test                 # vitest (33 tests)
npm run typecheck && npm run lint && npm run build
```

### 환경 변수

| 키 | 설명 |
| --- | --- |
| `NEXT_PUBLIC_APP_URL` | 사이트 URL (체크아웃 success_url 기준) |
| `NEXT_PUBLIC_SUPABASE_URL` / `NEXT_PUBLIC_SUPABASE_ANON_KEY` | 공유 shipfast-ai 프로젝트 |
| `SUPABASE_SERVICE_ROLE_KEY` | 서버 전용(지갑·웹훅·다운로드 기록) |
| `POLAR_ACCESS_TOKEN` | Polar org 토큰(checkouts:write) |
| `POLAR_WEBHOOK_SECRET` | 웹훅 서명 검증 |
| `POLAR_PRODUCT_ID_COINS_100` … `POLAR_PRODUCT_ID_PASS_365D` | 상품 ID 5개 |

### DB 적용

```bash
python3 ../_work/sql.py file supabase/migrations/0001_music_init.sql   # Supabase Mgmt API
python3 ../_work/sql.py file ../_work/smoke_db.sql                      # 트랜잭션 롤백 스모크
```

### 콘텐츠 재생성

`../_work/prep_content.py`가 `deliverables/aimchart-1000-20261222`의 원본 WAV/MP3·커버·LRC에서
전체곡(112 kbps) · 미리듣기(42초, 64 kbps) · 커버(640px JPEG) · `src/data/catalog.json`을 만든다.
