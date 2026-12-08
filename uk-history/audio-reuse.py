"""Exit 0 only when both published formats can safely be reused; otherwise rebuild."""
import hashlib
import json
import math
import re
import runpy
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parent

def fingerprint(root=ROOT):
    h = hashlib.sha256()
    for p in (root / 'build-audio.py', root.parent / '.github/workflows/uk-history-audio.yml'):
        h.update(p.read_bytes())
        h.update(b'\0')
    return h.hexdigest()

def reusable(expected, voice, signature, pages, release, assets, mp3_size):
    if not expected or mp3_size <= 0 or pages.get('pages_file') != 'audiobook.mp3':
        return False
    for manifest in (pages, release):
        if manifest.get('voice_key') != voice or manifest.get('build_fingerprint') != signature:
            return False
        name = manifest['file']
        if not re.fullmatch(r'audiobook-[0-9a-f]{16}\.m4a', name):
            return False
        duration = manifest['duration']
        if not math.isfinite(duration) or duration <= 0:
            return False
        paragraphs = manifest['paragraphs']
        actual = [(p['id'], re.sub(r'\s+', ' ', p['text']).strip()) for p in paragraphs]
        if actual != expected:
            return False
        times = [p['time'] for p in paragraphs]
        if any(not math.isfinite(t) or t < 0 or t >= duration for t in times) or any(a >= b for a,b in zip(times,times[1:])):
            return False
        chapters = manifest['chapters']
        if not chapters or any(not math.isfinite(c['time']) or c['time'] < 0 or c['time'] >= duration for c in chapters) or any(a['time'] >= b['time'] for a,b in zip(chapters,chapters[1:])):
            return False
    fields = ('file', 'version', 'duration', 'chapters', 'paragraphs')
    if any(pages.get(k) != release.get(k) for k in fields):
        return False
    return any(a.get('name') == release['file'] and a.get('size', 0) > 0 for a in assets)

def main():
    voice, directory, release_path, assets_path = sys.argv[1:]
    directory = Path(directory)
    expected = runpy.run_path(str(ROOT / 'check-audio.py'))['expected_paragraphs']()
    pages = json.loads((directory / 'chapters.json').read_text(encoding='utf-8'))
    release = json.loads(Path(release_path).read_text(encoding='utf-8'))
    assets = json.loads(Path(assets_path).read_text(encoding='utf-8'))['assets']
    return reusable(expected, voice, fingerprint(), pages, release, assets, (directory / 'audiobook.mp3').stat().st_size)

if __name__ == '__main__':
    try:
        ok = main()
    except Exception as exc:
        print(f'Reuse unavailable: {exc}')
        ok = False
    print('Published audio matches; reuse.' if ok else 'Rebuild required.')
    sys.exit(0 if ok else 1)
