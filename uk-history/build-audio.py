"""Create one seekable Japanese audiobook and a chapter time index."""
import hashlib
import json
import re
import runpy
import subprocess
import urllib.error
import wave
from pathlib import Path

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

# Generate locally with a neutral narration voice; never silently publish a
# different or lower-quality voice if synthesis fails.
import io
import os
import time
import urllib.parse
import urllib.request

NEMO = "http://127.0.0.1:50021"
VOICE_KEY = os.environ.get("HISTORY_VOICE", "male3")
VOICES = {"male3": (10002, "男声3"), "female1": (10005, "女声1")}
SPEAKER, VOICE_NAME = VOICES[VOICE_KEY]
CREDIT = "VOICEVOX Nemo"
VOICE_SETTINGS = {"speedScale": 0.95, "pitchScale": 0.0, "intonationScale": 1.05,
                  "volumeScale": 1.0, "prePhonemeLength": 0.08,
                  "postPhonemeLength": 0.28, "outputSamplingRate": 24000,
                  "outputStereo": False}
def api(path, params=None, payload=None, post=False):
    url = NEMO + path
    if params:
        url += "?" + urllib.parse.urlencode(params)
    data = json.dumps(payload).encode("utf-8") if payload is not None else (b"" if post else None)
    request = urllib.request.Request(url, data=data,
                                     headers={"Content-Type": "application/json"})
    for attempt in range(3):
        try:
            with urllib.request.urlopen(request, timeout=180) as response:
                return response.read()
        except (OSError, urllib.error.URLError):
            if attempt == 2:
                raise
            time.sleep(2 ** attempt)

engine_version = json.loads(api("/version"))
speakers = json.loads(api("/speakers"))
assert any(style["id"] == SPEAKER for person in speakers for style in person["styles"]), "Nemo speaker unavailable"
voice_signature = json.dumps({"engine": CREDIT, "version": engine_version,
                              "speaker": SPEAKER, "settings": VOICE_SETTINGS,
                              "reading_revision": 1}, sort_keys=True)
cache = Path.home() / ".cache" / "history-audio-nemo" / root.name
cache.mkdir(parents=True, exist_ok=True)
READINGS = {
    "EU":"イーユー", "EEC":"イーイーシー", "EFTA":"エフタ", "UKIP":"ユーキップ",
    "NATO":"ナトー", "AUKUS":"オーカス", "CPTPP":"シーピーティーピーピー",
    "GDP":"ジーディーピー", "NHS":"エヌエイチエス", "OBR":"オービーアール",
    "SNP":"エスエヌピー", "DUP":"ディーユーピー", "UUP":"ユーユーピー",
    "SDLP":"エスディーエルピー", "TUV":"ティーユーブイ", "ERM":"イーアールエム",
    "SFIO":"エスエフアイオー", "PCF":"ペーセーエフ", "LFI":"エルエフアイ",
    "RN":"エールエヌ", "LR":"エルエール", "UMP":"ユーエムペー",
    "NFP":"エヌエフペー", "EELV":"ウーウーエルヴェー", "MoDem":"モデム",
    "SMIC":"スミック", "CSG":"セーエスジェー", "RPR":"エールペーエール",
    "UDR":"ユーデーエール", "GDR":"ジェーデーエール", "LIOT":"リオット",
    "EPR":"ウーペーエール", "PS":"ペーエス"
}
reading_re = re.compile(r"(?<![A-Za-z0-9])(" + "|".join(sorted(READINGS, key=len, reverse=True)) + r")(?![A-Za-z0-9])")
def spoken(text):
    text = text.replace("，", "、").replace("．", "。").replace("％", "パーセント")
    return reading_re.sub(lambda match: READINGS[match.group()], text)

def synthesize(text, heading=False):
    normalized = spoken(text)
    settings = dict(VOICE_SETTINGS)
    if heading:
        settings.update(speedScale=0.92, postPhonemeLength=0.48)
    key = hashlib.sha256((voice_signature + json.dumps(settings, sort_keys=True) + normalized).encode()).hexdigest()
    file = cache / (key + ".wav")
    if file.is_file():
        raw = file.read_bytes()
    else:
        query = json.loads(api("/audio_query", {"text": normalized, "speaker": SPEAKER}, post=True))
        query.update(settings)
        raw = api("/synthesis", {"speaker": SPEAKER}, payload=query, post=True)
    with wave.open(io.BytesIO(raw), "rb") as sample:
        assert sample.getframerate() == 24000 and sample.getnchannels() == 1 and sample.getsampwidth() == 2
        frames = sample.getnframes()
        pcm = sample.readframes(frames)
        assert frames > 0 and len(pcm) == frames * 2
    if not file.is_file():
        tmp = file.with_suffix(".tmp")
        tmp.write_bytes(raw)
        tmp.replace(file)
    return pcm, frames

def chunks(text):
    # Prefer sentence boundaries, then split unusually long sentences at commas.
    for sentence in re.findall(r"[^。．！？!?]+[。．！？!?]*|[。．！？!?]+", text):
        if len(sentence) <= 180:
            if sentence.strip():
                yield sentence
            continue
        parts = re.split(r"(?<=[，、；;])", sentence)
        buf = ""
        for part in parts:
            if buf and len(buf + part) > 180:
                yield buf
                buf = ""
            buf += part
        if buf.strip():
            yield buf

build_fingerprint = runpy.run_path(str(root / "audio-reuse.py"))["fingerprint"]()
digest = hashlib.sha256((build_fingerprint + voice_signature + json.dumps(segments, ensure_ascii=False)).encode()).hexdigest()[:16]
marks = []
paragraphs = []
current_id = None
sample_rate = 24000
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
        for sentence in chunks(item["text"]):
            pcm, frames = synthesize(sentence, heading=bool(item["id"]))
            w.writeframes(pcm)
            count += frames
        silence = int(sample_rate * (0.42 if item["id"] else 0.28))
        w.writeframes(b"\x00\x00" * silence)
        count += silence
assert marks[-1]["id"] == "conclusion"
name = "audiobook-" + digest + ".m4a"
subprocess.run(["ffmpeg", "-y", "-hide_banner", "-loglevel", "error", "-i", str(out / "audio.wav"), "-c:a", "aac", "-b:a", "64k", "-metadata", "comment=" + CREDIT, "-movflags", "+faststart", str(out / name)], check=True)
(out / "audio.wav").unlink()
assert (out / name).stat().st_size > 100000
manifest = {"build_fingerprint": build_fingerprint, "version": digest, "voice": CREDIT + "・" + VOICE_NAME, "voice_key": VOICE_KEY, "engine_version": engine_version, "file": name, "duration": round(count / sample_rate, 3), "chapters": marks, "paragraphs": paragraphs, "html_version": re.search(r"HTML版 v1\.\d+", soup.get_text()).group(0)}
(out / "chapters.json").write_text(json.dumps(manifest, ensure_ascii=False, indent=2), encoding="utf-8")
print(json.dumps({"file": name, "duration": manifest["duration"], "markers": len(marks), "bytes": (out / name).stat().st_size}))
