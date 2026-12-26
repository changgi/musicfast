export const site = {
  name: "MusicFast",
  tagline: "AiM 음원 스트리밍 · 라이선스 스토어",
  description:
    "MusicFast — AiM이 만든 1,000곡 아카이브에서 고른 대표 음원. 42초 미리듣기는 무료, 코인으로 잠금 해제하면 전체 감상과 MP3 다운로드. 30일·365일 무제한 패스.",
  locale: "ko_KR",
  author: "송창기",
  artist: "AiM",
  url: process.env.NEXT_PUBLIC_APP_URL ?? "http://localhost:3000",
} as const;
