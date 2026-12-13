#!/usr/bin/env python3
"""
将物理学史评书 Markdown 转为纪录片播音稿，并用 Microsoft Neural TTS (zh-CN-YunjianNeural)
合成深沉、有激情的央视科教 / 《动物世界》风格有声配音 MP3。
"""
import asyncio
import re
import sys
from pathlib import Path
import edge_tts

ROOT = Path(__file__).resolve().parent
AUDIO_DIR = ROOT / "audio"
VOICE = "zh-CN-YunjianNeural"
RATE = "-6%"
PITCH = "-5Hz"

PRONUNCIATION_MAP = {
    "Atomos": "阿托莫斯",
    "Eureka": "尤里卡",
    "Opticks": "光学",
}


def md_to_narration(md_text: str, is_prologue: bool = False) -> str:
    lines = md_text.splitlines()
    out_paragraphs = []

    if is_prologue:
        out_paragraphs.append("宇宙的底层代码。")

    i = 0
    while i < len(lines):
        line = lines[i].strip()
        i += 1
        if not line or line == "---":
            continue
        # Skip markdown images
        if re.match(r"^!\[.*\]\(.*\)$", line):
            continue
        # Skip pure math blocks
        if line.startswith("$$"):
            continue
        # Skip foreign-language italic quote lines in blockquotes (keep the Chinese translation line right below)
        if line.startswith(">") and re.search(r">\s*\*[^*]+\*\s*（[^）]+）", line):
            continue
        if line == ">":
            continue

        # Clean headings into dignified spoken transitions
        if line.startswith("# "):
            title = line[2:].strip().replace("——", "，")
            out_paragraphs.append(title + "。")
            continue
        if line.startswith("## "):
            title = line[3:].strip().replace("——", "，")
            out_paragraphs.append(title + "。")
            continue
        if line.startswith("### "):
            title = line[4:].strip()
            title = re.sub(r"^[一二三四五六七八九十]+、\s*", "", title)
            title = title.replace("【", "").replace("】", "")
            out_paragraphs.append("。" + title + "。")
            continue

        # Strip blockquote prefix
        if line.startswith(">"):
            line = re.sub(r"^>\s*", "", line)

        # Strip numbered list markers gracefully
        line = re.sub(r"^(\d+)\.\s+", r"第\1条，", line)
        line = re.sub(r"^-\s+", "", line)

        # Strip markdown bold/italic/inline code
        line = re.sub(r"\*\*([^*]+)\*\*", r"\1", line)
        line = re.sub(r"\*([^*]+)\*", r"\1", line)

        # Convert math symbols for natural speech
        line = line.replace("×", "乘以").replace("=", "等于")
        line = line.replace("——", "，")
        line = line.replace("（", "，").replace("）", "，")

        # Apply natural Chinese documentary pronunciation replacements
        for src, dst in PRONUNCIATION_MAP.items():
            line = line.replace(src, dst)

        # Collapse redundant punctuation
        line = re.sub(r"[，,]{2,}", "，", line)
        line = re.sub(r"，。", "。", line)
        out_paragraphs.append(line)

    return "\n\n".join(out_paragraphs)


async def synthesize(md_path: Path, out_mp3: Path, is_prologue: bool = False):
    raw = md_path.read_text(encoding="utf-8")
    script = md_to_narration(raw, is_prologue=is_prologue)
    script_path = out_mp3.with_suffix(".txt")
    script_path.write_text(script, encoding="utf-8")
    print(f"Prepared narration script ({len(script)} chars) -> {script_path.name}")

    communicate = edge_tts.Communicate(script, VOICE, rate=RATE, pitch=PITCH)
    await communicate.save(str(out_mp3))
    print(f"Saved audio -> {out_mp3} ({out_mp3.stat().st_size / 1024:.1f} KB)")


def main():
    AUDIO_DIR.mkdir(parents=True, exist_ok=True)
    md_file = ROOT / (sys.argv[1] if len(sys.argv) > 1 else "00-序幕-仰望星空.md")
    out_name = sys.argv[2] if len(sys.argv) > 2 else "00-prologue.mp3"
    is_prologue = out_name.startswith("00-")
    asyncio.run(synthesize(md_file, AUDIO_DIR / out_name, is_prologue=is_prologue))


if __name__ == "__main__":
    main()
