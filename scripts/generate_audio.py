"""
批量生成「小小昆蟲探險家」自然台灣國語語音檔 (Edge-TTS Neural Voice)
用法：
  py -X utf8 scripts/generate_audio.py
  py -X utf8 scripts/generate_audio.py --voice zh-TW-HsiaoYuNeural
  py -X utf8 scripts/generate_audio.py --voice zh-TW-YunJheNeural
"""

import argparse
import asyncio
import json
import subprocess
from pathlib import Path
import edge_tts

ROOT = Path(__file__).resolve().parent.parent
AUDIO_DIR = ROOT / "assets" / "audio"

INTRO_TEXT = (
    "歡迎來到小小昆蟲探險家！可以先點暖身站認識昆蟲的身體，"
    "再挑一種喜歡的昆蟲看小學堂或繪本故事，挑戰測驗收集六枚昆蟲徽章。"
)

# 台灣國語多音字／破音字自動同音替換表（僅套用於餵給 Edge-TTS 的朗讀稿，不影響畫面顯示）
PRONUNCIATION_MAP = {
    "長大": "掌大",
    "長出": "掌出",
    "長成": "掌成",
    "睡大覺": "睡大叫",
    "睡上一覺": "睡上一叫",
    "打招呼": "打招乎",
    "越長越壯": "越掌越壯",
    "樹葉縫裡": "樹葉鳳裡",
    "黃澄澄": "黃成成",
    "繭殼": "繭咳",
    "卵殼": "卵咳",
    "背殼": "背咳",
    "空殼": "空咳",
    "破殼": "破咳",
}


def apply_pronunciation_fixes(text: str) -> str:
    fixed = text
    for src, dst in PRONUNCIATION_MAP.items():
        fixed = fixed.replace(src, dst)
    return fixed

NODE_EXTRACT_SCRIPT = r"""
const fs = require('fs');
const vm = require('vm');
const sandbox = { globalThis: {} };
sandbox.window = sandbox.globalThis;
vm.runInNewContext(fs.readFileSync('./js/data/curriculum.js', 'utf8'), sandbox);
if (fs.existsSync('./js/data/stories.js')) {
  vm.runInNewContext(fs.readFileSync('./js/data/stories.js', 'utf8'), sandbox);
}
const CURRICULUM = sandbox.globalThis.InsectApp.CURRICULUM || [];
const STORIES = sandbox.globalThis.InsectApp.STORIES || {};
const onlyStories = process.env.ONLY_STORIES === '1';
const items = [];
if (!onlyStories) {
  for (const topic of CURRICULUM) {
    topic.pages.forEach((p, idx) => {
      items.push({ key: `${topic.id}-p${idx}`, text: p.speakText });
      if (p.lifecycle && Array.isArray(p.lifecycle.stages)) {
        p.lifecycle.stages.forEach((st, sIdx) => {
          items.push({ key: `${topic.id}-stage${sIdx}`, text: st.speakText });
        });
      }
    });
    topic.quizzes.forEach((q, idx) => {
      items.push({ key: `${topic.id}-q${idx}`, text: q.speakText });
    });
  }
}
for (const story of Object.values(STORIES)) {
  (story.pages || []).forEach((p, idx) => {
    items.push({ key: `story-${story.topicId}-p${idx}`, text: p.speakText });
  });
  (story.quizzes || []).forEach((q, idx) => {
    items.push({ key: `story-${story.topicId}-q${idx}`, text: q.speakText });
  });
}
console.log(JSON.stringify(items));
"""


def load_curriculum_texts(only_stories=False):
    import os
    env = os.environ.copy()
    env["ONLY_STORIES"] = "1" if only_stories else "0"
    res = subprocess.run(
        ["node", "-e", NODE_EXTRACT_SCRIPT],
        cwd=str(ROOT),
        env=env,
        capture_output=True,
        text=True,
        encoding="utf-8",
        check=True,
    )
    items = json.loads(res.stdout)
    if only_stories:
        return items
    return [{"key": "intro", "text": INTRO_TEXT}] + items


async def generate_one(sem, item, voice, rate):
    out_path = AUDIO_DIR / f"{item['key']}.mp3"
    tts_text = apply_pronunciation_fixes(item["text"])
    async with sem:
        communicate = edge_tts.Communicate(tts_text, voice=voice, rate=rate)
        await communicate.save(str(out_path))
        print(f"OK: {out_path.name} ({out_path.stat().st_size // 1024} KB)")


async def main():
    parser = argparse.ArgumentParser()
    parser.add_argument("--voice", default="zh-TW-HsiaoChenNeural", help="Edge-TTS 語音名稱")
    parser.add_argument("--rate", default="-6%", help="語速調整（預設 -6%% 適合國小二年級）")
    parser.add_argument("--only-stories", action="store_true", help="僅生成繪本故事與繪本測驗語音")
    parser.add_argument("--only-fixed", action="store_true", help="僅重產套用到多音字替換表的語音檔")
    args = parser.parse_args()

    AUDIO_DIR.mkdir(parents=True, exist_ok=True)
    items = load_curriculum_texts(only_stories=args.only_stories)
    if args.only_fixed:
        items = [it for it in items if apply_pronunciation_fixes(it["text"]) != it["text"]]
    print(f"準備使用 {args.voice} (語速 {args.rate}) 生成 {len(items)} 段語音...")

    sem = asyncio.Semaphore(5)
    await asyncio.gather(*(generate_one(sem, item, args.voice, args.rate) for item in items))
    print(f"全部完成！共生成 {len(items)} 個 MP3 語音檔於 {AUDIO_DIR}")


if __name__ == "__main__":
    asyncio.run(main())
