"""Check whether published UK history audiobook metadata matches the readable HTML.

Run from any directory: python uk-history/check-audio.py
Requires beautifulsoup4, as does build-audio.py.
Exit 0 when both voices match, 1 for missing or stale audio.
No network access, audio generation, or repository mutation.
"""
import json
import re
from pathlib import Path
from bs4 import BeautifulSoup

ROOT = Path(__file__).resolve().parent
SKIP = {"reference", "toc-entry", "table-source", "table-caption"}
REMOVE = ".cite,.tts-heading-button,button,script,style,[aria-hidden='true']"

def normalize(text):
    return re.sub(r"\s+", " ", text).strip()

def expected_paragraphs():
    soup = BeautifulSoup((ROOT / "index.html").read_text(encoding="utf-8"), "html.parser")
    article = soup.find("article")
    if article is None:
        raise ValueError("Missing article")
    reading = False
    current = None
    result = []
    for node in article.find_all(["h2", "h3", "p"], recursive=False):
        if node.name == "h2":
            reading = bool(re.match(r"^(序|第\d+章|終章)", node.get_text(strip=True)))
        elif node.name == "h3" and reading and not re.match(r"^\d+\.\d+[　\s]", node.get_text(strip=True)):
            reading = False
        if not reading or (node.name == "p" and SKIP.intersection(node.get("class", []))):
            continue
        if node.name in ("h2", "h3"):
            current = node.get("id")
        for child in node.select(REMOVE):
            child.decompose()
        txt = normalize(node.get_text())
        if txt:
            result.append((current, txt))
    if not result or result[-1][0] != "conclusion":
        raise ValueError("Unexpected reading range")
    return result

def check_voice(directory, voice, expected):
    try:
        manifest = json.loads((directory / "chapters.json").read_text(encoding="utf-8"))
        if manifest.get("voice_key") != voice:
            raise ValueError("Incorrect voice key")
        actual = [(p["id"], normalize(p["text"])) for p in manifest["paragraphs"]]
        if actual != expected:
            sections = list(dict.fromkeys(k for k, _ in expected + actual))
            mismatches = [k for k in sections if [t for i, t in expected if i == k] != [t for i, t in actual if i == k]]
            print(f"{voice}: STALE ({manifest.get('html_version', '?')}); sections: {', '.join(str(k) for k in mismatches)}")
            return False
        if manifest.get("pages_file") != "audiobook.mp3" or not (directory / "audiobook.mp3").is_file() or (directory / "audiobook.mp3").stat().st_size == 0:
            raise ValueError("Missing Pages MP3")
        duration = manifest["duration"]
        times = [p["time"] for p in manifest["paragraphs"]]
        if not times or times[0] < 0 or any(a >= b for a, b in zip(times, times[1:])) or times[-1] >= duration:
            raise ValueError("Invalid paragraph timestamps")
        print(f"{voice}: MATCH ({manifest.get('html_version', '?')}); {len(actual)} paragraphs")
        return True
    except (OSError, KeyError, TypeError, ValueError) as exc:
        print(f"{voice}: ERROR: {exc}")
        return False

if __name__ == "__main__":
    expected = expected_paragraphs()
    results = [check_voice(ROOT / "audio", "male3", expected),
               check_voice(ROOT / "audio" / "female1", "female1", expected)]
    raise SystemExit(0 if all(results) else 1)
