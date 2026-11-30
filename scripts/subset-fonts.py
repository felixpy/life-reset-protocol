#!/usr/bin/env python3
"""Generate compact WOFF2 display-serif subsets for CJK locales (zh, ja, ko).

Run with:
  uv run --with fonttools --with brotli python scripts/subset-fonts.py
"""

from __future__ import annotations

import glob
import os
import re
import sys
from pathlib import Path
from fontTools import subset
from fontTools.ttLib import TTFont

ROOT = Path(__file__).resolve().parent.parent
OUT_DIR = ROOT / "public" / "fonts"

TARGETS = [
    (
        "zh",
        "noto-serif-sc",
        "noto-serif-sc-700.woff2",
        "简体中文确认取消",
        [
            ROOT / "src/i18n/messages/zh.ts",
            ROOT / "src/i18n/messages/visuals.ts",
        ],
    ),
    (
        "ja",
        "noto-serif-jp",
        "noto-serif-jp-700.woff2",
        "日本語確認キャンセル",
        [
            ROOT / "src/i18n/messages/ja.ts",
            ROOT / "src/i18n/messages/visuals.ts",
        ],
    ),
    (
        "ko",
        "noto-serif-kr",
        "noto-serif-kr-700.woff2",
        "한국어확인취소",
        [
            ROOT / "src/i18n/messages/ko.ts",
            ROOT / "src/i18n/messages/visuals.ts",
        ],
    ),
]


def extract_locale_block(text: str, locale: str) -> str:
    match = re.search(rf"^\s{{2}}{locale}:\s*\{{(.*?)^\s{{2}}\}},", text, re.MULTILINE | re.DOTALL)
    return match.group(1) if match else text


def extract_chars(locale: str, files: list[Path]) -> set[int]:
    chars: set[int] = set()
    # Always include basic ASCII printable & common punctuation
    for cp in range(0x20, 0x7F):
        chars.add(cp)
    for ch in "—–…·•「」『』“”‘’《》【】（）()、。，：；！？％¥€":
        chars.add(ord(ch))
    for path in files:
        text = path.read_text(encoding="utf-8")
        if path.name == "visuals.ts":
            text = extract_locale_block(text, locale)
        for ch in text:
            if ord(ch) >= 0x80:
                chars.add(ord(ch))
    return chars


def build_subset(pkg: str, out_name: str, wanted: set[int]) -> None:
    pattern = str(ROOT / "node_modules" / "@fontsource" / pkg / "files" / "*-700-normal.woff2")
    woff2_files = sorted(glob.glob(pattern))
    if not woff2_files:
        print(f"ERROR: no woff2 files found for {pkg}", file=sys.stderr)
        sys.exit(1)

    # Check which slice files contain at least one wanted codepoint
    matched_fonts: list[tuple[str, set[int]]] = []
    remaining = set(wanted)
    for path in woff2_files:
        font = TTFont(path)
        cmap = font.getBestCmap() or {}
        overlap = remaining.intersection(cmap.keys())
        font.close()
        if overlap:
            matched_fonts.append((path, overlap))
            remaining -= overlap

    print(f"[{pkg}] matched {len(matched_fonts)}/{len(woff2_files)} slices, covering {len(wanted) - len(remaining)}/{len(wanted)} codepoints")

    # Subset each matched slice to only its unique assigned codepoints, then merge cleanly
    from fontTools.merge import Merger

    tmp_paths: list[Path] = []
    tmp_dir = OUT_DIR / f".tmp-{pkg}"
    tmp_dir.mkdir(parents=True, exist_ok=True)
    try:
        for idx, (src_path, cps) in enumerate(matched_fonts):
            dst = tmp_dir / f"part-{idx:03d}.ttf"
            options = subset.Options()
            options.flavor = None  # TTF for clean merging
            options.desubroutinize = True
            options.layout_features = ["*"]
            options.hinting = False
            font = subset.load_font(src_path, options)
            subsetter = subset.Subsetter(options=options)
            subsetter.populate(unicodes=cps)
            subsetter.subset(font)
            font.save(str(dst))
            font.close()
            tmp_paths.append(dst)

        merger = Merger()
        merged = merger.merge([str(p) for p in tmp_paths])
        merged.flavor = "woff2"
        out_path = OUT_DIR / out_name
        merged.save(str(out_path))
        merged.close()
        size_kb = out_path.stat().st_size / 1024
        print(f"  -> wrote {out_path.relative_to(ROOT)} ({size_kb:.1f} KB)")
    finally:
        for p in tmp_paths:
            if p.exists():
                p.unlink()
        if tmp_dir.exists():
            tmp_dir.rmdir()


def main() -> None:
    OUT_DIR.mkdir(parents=True, exist_ok=True)
    for locale, pkg, out_name, extra, files in TARGETS:
        wanted = extract_chars(locale, files) | {ord(ch) for ch in extra}
        build_subset(pkg, out_name, wanted)


if __name__ == "__main__":
    main()
