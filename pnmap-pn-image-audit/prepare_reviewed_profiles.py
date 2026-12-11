#!/usr/bin/env python3
"""Generate a review-approved profile patch, never edit or publish the app."""
import argparse, hashlib, io, json, re, zipfile
from pathlib import Path
from PIL import Image


def merge_unregistered_profile(old, new):
    """Explicitly merge only a profile with no reviewed survey or release."""
    if old.get('surveys') != [] or old.get('releases'):
        raise ValueError('Existing reviewed survey or release must be preserved; manual review required')
    if new.get('surveys') != ['release'] or len(new.get('releases', [])) != 1:
        raise ValueError('Unexpected new profile shape')
    # Preserve existing overview framing and fallback metadata.
    merged = dict(old)
    merged.update(surveys=['release'], releases=new['releases'], limited=True)
    return merged


def prepare(archive, approvals, app, merge_empty=False):
    if not isinstance(approvals, dict) or not approvals:
        raise ValueError('Explicit nonempty ID-to-review-note approval map required')
    match = re.search(r'^const pnOverviewProfiles=\{\r?\n([\s\S]*?)^\};', app, re.M)
    if not match:
        raise ValueError('Missing profile registry')
    existing = {}
    for key, value in re.findall(r'^\s*(\d+)\s*:\s*(\{.*\}),?\s*$', match[1], re.M):
        if key in existing:
            raise ValueError(f'Duplicate profile ID: {key}')
        existing[key] = json.loads(value)
    if len(existing) != len(re.findall(r'^\s*(\d+)\s*:', match[1], re.M)):
        raise ValueError('Cannot parse all existing profiles')
    with zipfile.ZipFile(archive) as z:
        names = z.namelist()
        if len(names) != len(set(names)):
            raise ValueError('Duplicate archive entries')
        manifest = json.loads(z.read('candidate-profiles.json'))
        if manifest['status'] != 'PENDING_MANUAL_REVIEW_NOT_APPROVED':
            raise ValueError('Unexpected candidate status')
        results = json.loads(z.read('results.json'))
        records = {(str(r['target']['id']), r['source']): r for r in results}
        if len(records) != len(results):
            raise ValueError('Duplicate results')
        profiles = {}
        for id_, note in approvals.items():
            if not re.fullmatch(r'[1-9]\d*', id_) or not isinstance(note, str) or not note.strip():
                raise ValueError('Invalid approval ID or empty review note')
            if id_ in existing and not merge_empty:
                raise ValueError(f'Already has a profile: {id_}')
            c = manifest['candidates'][id_ + ':vphas']
            r = records[id_, 'vphas']
            p = c['profile']
            release, = p['releases']
            if (str(c['id']) != id_ or c['source'] != 'vphas' or not c['review_required']
                    or r['state'] != 'review_pending' or r['image'] != c['image']
                    or c['image'] != id_ + '-vphas.png' or c['png'] != r['target']['png']
                    or release['url'] != r['url'] or release['source'] != r['evidence']
                    or release['reviewedSha256'] != r['quality']['sha256']
                    or not release['surveyGenerated'] or not p['limited']
                    or r['license'] != 'CC BY 4.0' or 'CC BY 4.0' not in release['credit']):
                raise ValueError(f'Candidate metadata mismatch: {id_}')
            raw = z.read(c['image'])
            if hashlib.sha256(raw).hexdigest() != release['reviewedSha256']:
                raise ValueError(f'Image hash mismatch: {id_}')
            with Image.open(io.BytesIO(raw)) as im:
                if im.format != 'PNG' or im.size != (640, 640):
                    raise ValueError(f'Image dimensions or format mismatch: {id_}')
                im.load()
            release['label'] += ' · reviewed: ' + note.strip()
            profiles[id_] = merge_unregistered_profile(existing[id_], p) if id_ in existing else p
    return profiles


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('artifact', type=Path)
    parser.add_argument('approvals', type=Path, help='JSON object mapping explicitly approved HASH IDs to review notes')
    parser.add_argument('app', type=Path, help='Latest app JS for duplicate checking')
    parser.add_argument('output', type=Path)
    parser.add_argument('--merge-empty', action='store_true', help='Allow explicit merge into an existing empty-survey profile; never overwrite reviewed surveys or releases')
    args = parser.parse_args()
    profiles = prepare(args.artifact, json.loads(args.approvals.read_text()), args.app.read_text(), merge_empty=args.merge_empty)
    args.output.write_text(json.dumps({'status': 'REVIEW_APPROVED_PATCH_NOT_PUBLISHED', 'profiles': profiles}, ensure_ascii=False, indent=2) + '\n')
    print(f'{len(profiles)} verified profiles; no app changes')


if __name__ == '__main__':
    main()
