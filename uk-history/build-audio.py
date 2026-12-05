"""Create one seekable Japanese audiobook and a chapter time index."""
import hashlib
import json
import re
import subprocess
import wave
from pathlib import Path

import numpy as np
import pyopenjtalk
from bs4 import BeautifulSoup

root = Path(__file__).resolve().parent
out = root / "audio-build"
out.mkdir(exist_ok=True)
soup = BeautifulSoup((root / "index.html").read_text(encoding="utf-8"), "html.parser")
article = soup.find("article")
assert article is not None
segments = []
reading = False
for tag in article.find_all(["h2", "h3", "p"], recursive=False):
    if tag.name == "h2":
        title = tag.get_text(strip=True)
        reading = bool(re.match(r"^(序|第\d+章|終章)", title))
    elif tag.name == "h3" and reading and not re.match(r"^\d+\.\d+[　\s]", tag.get_text(strip=True)):
        reading = False
    if not reading:
        continue
    if tag.name == "p" and set(tag.get("class", [])) & {"reference", "toc-entry", "table-source", "table-caption"}:
        continue
    for item in tag.select(".cite,.tts-heading-button,button,script,style,[aria-hidden='true']"):
        item.decompose()
    txt = re.sub(r"\s+", " ", tag.get_text()).strip()
    if txt:
        segments.append({"id": tag.get("id") if tag.name in ("h2", "h3") else None, "text": txt})
assert segments and segments[-1]["text"]
expected = [t.get("id") for t in article.find_all(["h2", "h3"], recursive=False) if (t.name == "h2" and re.match(r"^(序|第\d+章|終章)", t.get_text(strip=True))) or (t.name == "h3" and re.match(r"^\d+\.\d+[　\s]", t.get_text(strip=True)))]
assert [s["id"] for s in segments if s["id"]] == expected
assert len(expected) >= 2 and len(set(expected)) == len(expected)
digest = hashlib.sha256(json.dumps(segments, ensure_ascii=False).encode()).hexdigest()[:16]
marks = []
paragraphs = []
current_id = None
sample_rate = 48000
count = 0
with wave.open(str(out / "audio.wav"), "wb") as w:
    w.setnchannels(1)
    w.setsampwidth(2)
    w.setframerate(sample_rate)
    for item in segments:
        if item["id"]:
            current_id = item["id"]
            marks.append({"id": current_id, "title": item["text"], "time": round(count / sample_rate, 3)})
        paragraphs.append({"id": current_id, "text": item["text"], "time": round(count / sample_rate, 3)})
        # Small sentence chunks avoid excessive synthesis memory use.
        for sentence in re.findall(r"[^。．！？!?]+[。．！？!?]*|[。．！？!?]+", item["text"]):
            if not sentence.strip():
                continue
            audio, sr = pyopenjtalk.tts(sentence)
            assert sr == sample_rate and len(audio) > 0
            pcm = np.clip(audio, -32768, 32767).astype("<i2")
            w.writeframes(pcm.tobytes())
            count += len(pcm)
        silence = int(sample_rate * 0.20)
        w.writeframes(np.zeros(silence, dtype="<i2").tobytes())
        count += silence
assert marks[-1]["id"] == "conclusion"
name = "audiobook-" + digest + ".m4a"
subprocess.run(["ffmpeg", "-y", "-hide_banner", "-loglevel", "error", "-i", str(out / "audio.wav"), "-c:a", "aac", "-b:a", "48k", "-movflags", "+faststart", str(out / name)], check=True)
(out / "audio.wav").unlink()
assert (out / name).stat().st_size > 100000
manifest = {"version": digest, "file": name, "duration": round(count / sample_rate, 3), "chapters": marks, "paragraphs": paragraphs, "html_version": re.search(r"HTML版 v1\.\d+", soup.get_text()).group(0)}
(out / "chapters.json").write_text(json.dumps(manifest, ensure_ascii=False, indent=2), encoding="utf-8")
print(json.dumps({"file": name, "duration": manifest["duration"], "markers": len(marks), "bytes": (out / name).stat().st_size}))
