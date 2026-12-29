#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""make_og.py — MusicFast OG 이미지(public/og-image.png, 1200x630)를 만든다.

왜 있나
  2026-12-28 감사에서 홈·/charts의 `og:image`가 없어 공유 카드가 빈 상자로 나왔다
  (`/opengraph-image` 404). 레이아웃 metadata가 가리키는 정적 OG 파일을 이 스크립트로
  재현 가능하게 만든다.

쓰는 법
  python3 scripts/make_og.py            # public/og-image.png 생성
"""
from __future__ import annotations

import pathlib

from PIL import Image, ImageDraw, ImageFont

ROOT = pathlib.Path(__file__).resolve().parents[1]
OUT = ROOT / "public" / "og-image.png"

W, H = 1200, 630
INK = (8, 7, 11)
INK_800 = (21, 19, 29)
PAPER = (242, 238, 228)
PAPER_DIM = (201, 196, 183)
MUTED = (143, 138, 158)
AMBER = (232, 163, 61)
AMBER_SOFT = (242, 194, 116)
INK_900 = (20, 18, 27)

FONT_DIR = pathlib.Path("/workspace/.fonts")
SANS_REG = FONT_DIR / "NotoSansKR-400.ttf"
SANS_MID = FONT_DIR / "NotoSansKR-500.ttf"
SANS_BOLD = FONT_DIR / "NotoSansKR-700.ttf"
SERIF = FONT_DIR / "NotoSerifKR-Regular.otf"


def font(path: pathlib.Path, size: int) -> ImageFont.FreeTypeFont:
    return ImageFont.truetype(str(path), size)


def glow(img: Image.Image, cx: int, cy: int, radius: int, color: tuple[int, int, int], strength: float) -> None:
    """중앙이 밝고 가장자리로 사라지는 원형 빛무리(알파 합성)."""
    layer = Image.new("RGBA", img.size, (0, 0, 0, 0))
    px = layer.load()
    r2 = radius * radius
    for y in range(max(0, cy - radius), min(img.height, cy + radius)):
        for x in range(max(0, cx - radius), min(img.width, cx + radius)):
            d2 = (x - cx) ** 2 + (y - cy) ** 2
            if d2 < r2:
                t = 1.0 - (d2 / r2) ** 0.5
                a = int(255 * strength * (t ** 2))
                px[x, y] = (color[0], color[1], color[2], a)
    img.alpha_composite(layer)


def note_mark(size: int) -> Image.Image:
    """icon.svg의 음표 마크를 같은 비율로 그린다(모서리 둥근 앰버 사각형 + 잉크 음표)."""
    s = 4  # supersample
    big = size * s
    tile = Image.new("RGBA", (big, big), (0, 0, 0, 0))
    d = ImageDraw.Draw(tile)
    d.rounded_rectangle((0, 0, big - 1, big - 1), radius=int(big * 8 / 32), fill=AMBER + (255,))
    # 32x32 viewBox 기준 좌표를 s배로 옮긴다.
    def P(x: float, y: float) -> tuple[float, float]:
        return (x * big / 32, y * big / 32)

    # 두 음표 머리(타원) — 왼쪽 11.5, 20.4 / 오른쪽 19.1, 19.5
    for (cx, cy) in ((11.5, 20.4), (19.1, 19.5)):
        rx, ry = 2.9 * big / 32, 2.15 * big / 32
        x0, y0 = P(cx, cy)
        d.ellipse((x0 - rx, y0 - ry, x0 + rx, y0 + ry), fill=INK_900 + (255,))
    # 기둥 두 개
    stem_w = 1.7 * big / 32
    for (x, y_top, y_bot) in ((12.65, 9.2, 20.4), (20.3, 7.5, 19.5)):
        x0, y0 = P(x, y_top)
        x1, y1 = P(x + 1.7, y_bot)
        d.rectangle((x0, y0, x1, y1), fill=INK_900 + (255,))
    # 위쪽 빔(두 기둥을 잇는 기울어진 막대)
    d.polygon(
        [P(13.2, 9.2), P(21.9, 7.5), P(22.0, 9.9), P(13.3, 11.6)],
        fill=INK_900 + (255,),
    )
    return tile.resize((size, size), Image.LANCZOS)


def build() -> Image.Image:
    img = Image.new("RGBA", (W, H), INK + (255,))
    glow(img, 1010, 90, 420, AMBER, 0.20)
    glow(img, 90, 600, 360, (111, 191, 143), 0.07)

    d = ImageDraw.Draw(img)
    # 카드 바탕 — 은은한 경계
    d.rounded_rectangle((28, 28, W - 29, H - 29), radius=28, outline=(45, 40, 60, 255), width=2)

    # 왼쪽 위 로고 + 이름
    mark = note_mark(84)
    img.alpha_composite(mark, (76, 76))
    d.text((182, 86), "MusicFast", font=font(SERIF, 56), fill=PAPER)
    d.text((184, 152), "BY AIM", font=font(SANS_BOLD, 20), fill=AMBER)

    # 메인 문장
    d.text((76, 224), "AiM 음원 스트리밍 ·", font=font(SANS_BOLD, 72), fill=PAPER)
    d.text((76, 316), "라이선스 스토어", font=font(SANS_BOLD, 72), fill=AMBER_SOFT)

    # 설명 한 줄
    d.text(
        (80, 424),
        "1,117곡 전체 · 42초 미리듣기 무료 · 코인 잠금 해제 · MP3 다운로드",
        font=font(SANS_MID, 27),
        fill=PAPER_DIM,
    )

    # 아래 칩 4개
    chips = ["1,117곡 카탈로그", "15곡 전체 무료", "30일·365일 무제한 패스", "상업 라이선스"]
    x = 76
    y = 486
    f = font(SANS_MID, 21)
    for label in chips:
        tw = d.textlength(label, font=f)
        w = int(tw + 40)
        d.rounded_rectangle((x, y, x + w, y + 44), radius=22, fill=INK_800 + (255,), outline=(60, 53, 78, 255), width=1)
        d.text((x + 20, y + 9), label, font=f, fill=PAPER_DIM)
        x += w + 12

    # 바닥 URL
    d.text((76, 562), "musicfast.archives.ai.kr", font=font(SANS_BOLD, 24), fill=AMBER)
    d.text((W - 76, 564), "AI 음원 · 라이선스", font=font(SANS_REG, 20), fill=MUTED, anchor="ra")

    return img.convert("RGB")


def main() -> int:
    OUT.parent.mkdir(parents=True, exist_ok=True)
    img = build()
    img.save(OUT, "PNG", optimize=True)
    print(f"{OUT.relative_to(ROOT)} {img.size[0]}x{img.size[1]} {OUT.stat().st_size:,} bytes")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
