#!/usr/bin/env python3
"""
Writes Google's Noto emoji into packages/symbols/data/:

- noto-emoji.json: every emoji drawn by the one-colour Noto Emoji font (SIL Open Font
  License 1.1) as a filled outline, for the symbol library.
- noto-color/: Noto Color Emoji's flat vector artwork (googlefonts/noto-emoji, OFL /
  Apache 2.0; flags from the public-domain region-flags set), optimized with SVGO, one JSON
  file per category plus one per skin tone.
- noto-3d/ and noto-3d.json: Google's rendered 3D emoji from the same repository, cut from
  512 px PNG to 256 px WebP.

Names, groups and search tags come from emojibase-data (MIT).

    pip install fonttools uharfbuzz pillow
    python3 tools/fetch-emoji.py [weight] [emojibase-version]

The font is variable (300-700); it is cut at `weight` (default 600) because the heavier
strokes survive printing at coin and keycap sizes. Each emoji is shaped with HarfBuzz, so
ZWJ sequences and keycaps resolve to the font's own ligature glyphs; anything the font draws
as more than one glyph (or not at all) is skipped. The outlines leave out skin tones (the
font draws them the same); the colour and 3D sets keep the five single tones. Downloads are
cached in the system temp folder, so a second run takes minutes, not a quarter of an hour.
"""
import io
import json
import re
import shutil
import subprocess
import sys
import tarfile
import tempfile
import urllib.request
from concurrent.futures import ThreadPoolExecutor
from pathlib import Path

import uharfbuzz as hb
from fontTools.pens.boundsPen import BoundsPen
from fontTools.pens.recordingPen import DecomposingRecordingPen
from fontTools.pens.transformPen import TransformPen
from fontTools.ttLib import TTFont
from PIL import Image
from fontTools.varLib.instancer import instantiateVariableFont

ROOT = Path(__file__).resolve().parent.parent
OUT = ROOT / 'packages/symbols/data'
FONT_URL = 'https://raw.githubusercontent.com/google/fonts/main/ofl/notoemoji/NotoEmoji%5Bwght%5D.ttf'
LICENSE_URL = 'https://raw.githubusercontent.com/google/fonts/main/ofl/notoemoji/OFL.txt'
# The colour artwork: Noto Color Emoji's source SVGs (Apache 2.0) and, for country and
# region flags, the public-domain region-flags SVGs the font is built from.
COLOR_REPO = 'https://raw.githubusercontent.com/googlefonts/noto-emoji/main'
COLOR_CACHE = Path(tempfile.gettempdir()) / 'pf-noto-color-cache'
weight = int(sys.argv[1]) if len(sys.argv) > 1 else 600
base_version = sys.argv[2] if len(sys.argv) > 2 else '18.0.0'

# emojibase group number -> picker category. Group 2 (skin tones, hair parts) is skipped.
GROUPS = {
    0: 'Emoji: smileys & emotion', 1: 'Emoji: people & body', 3: 'Emoji: animals & nature',
    4: 'Emoji: food & drink', 5: 'Emoji: travel & places', 6: 'Emoji: activities',
    7: 'Emoji: objects', 8: 'Emoji: symbols', 9: 'Emoji: flags',
}
HANDS = 'Emoji: hands'
VIEW = 1000  # every glyph is scaled by the same factor into a VIEW square


def compact_path(ops) -> str:
    """Relative path data on a whole-unit grid: a fifth of the size of absolute decimals."""
    out = []
    cx = cy = sx = sy = 0

    def rel(x: float, y: float) -> str:
        nonlocal cx, cy
        x, y = round(x), round(y)
        a, b = x - cx, y - cy
        cx, cy = x, y
        return f'{a} {b}'

    def quads(points):
        # TrueType: an on-curve point is implied halfway between consecutive off-curve ones.
        for i in range(len(points) - 1):
            c, n = points[i], points[i + 1]
            e = n if i == len(points) - 2 else ((c[0] + n[0]) / 2, (c[1] + n[1]) / 2)
            x0, y0 = cx, cy
            ctrl = (round(c[0]) - x0, round(c[1]) - y0)
            out.append(f'q{ctrl[0]} {ctrl[1]} ' + rel(*e))

    for op, args in ops:
        if op == 'moveTo':
            out.append('m' + rel(*args[0]))
            sx, sy = cx, cy
        elif op == 'lineTo':
            out.append('l' + rel(*args[0]))
        elif op == 'qCurveTo' and args[-1] is None:
            # A contour of only off-curve points: start halfway between the last and first.
            off = list(args[:-1])
            start = ((off[-1][0] + off[0][0]) / 2, (off[-1][1] + off[0][1]) / 2)
            out.append('m' + rel(*start))
            sx, sy = cx, cy
            quads(off + [start])
        elif op == 'qCurveTo':
            quads(list(args))
        elif op == 'curveTo':
            out.append('c' + ' '.join(f'{round(x) - cx} {round(y) - cy}' for x, y in args[:2]) + ' ' + rel(*args[2]))
        elif op in ('closePath', 'endPath'):
            out.append('z')
            cx, cy = sx, sy
    return ''.join(out).replace(' -', '-')


def fetch(url: str) -> bytes:
    with urllib.request.urlopen(url) as r:
        return r.read()


def color_path(hexcode: str) -> str:
    """Where the colour SVG of an emoji lives in the noto-emoji repository."""
    cps = [int(c, 16) for c in hexcode.split('-')]
    if len(cps) == 2 and all(0x1F1E6 <= c <= 0x1F1FF for c in cps):
        return 'third_party/region-flags/svg/' + ''.join(chr(c - 0x1F1E6 + 65) for c in cps) + '.svg'
    if cps[0] == 0x1F3F4 and len(cps) > 2 and cps[-1] == 0xE007F:
        tag = ''.join(chr(c - 0xE0000) for c in cps[1:-1]).upper()
        return f'third_party/region-flags/svg/{tag[:2]}-{tag[2:]}.svg'
    return '2D/svg/emoji_u' + '_'.join(f'{c:04x}' for c in cps if c != 0xFE0F) + '.svg'


def fetch_cached(rel: str, name: str) -> bytes:
    """A file from the noto-emoji repository, cached between runs (b'' when missing)."""
    cached = COLOR_CACHE / name
    if cached.exists():
        return cached.read_bytes()
    try:
        data = fetch(f'{COLOR_REPO}/{rel}')
    except Exception:
        data = b''
    cached.write_bytes(data)
    return data


def minify_svg(doc: str, prefix: str) -> str:
    """Drops editor clutter and makes ids unique, so several emoji can share a page."""
    doc = re.sub(r'<\?xml[^>]*\?>|<!--.*?-->|<!DOCTYPE[^>]*>', '', doc, flags=re.S)
    doc = re.sub(r'<(sodipodi|inkscape):[^>]*?(/>|>.*?</\1:[^>]*>)', '', doc, flags=re.S)
    doc = re.sub(r'\s(?:version|x|y|xml:space|enable-background|style)="(?:0px|1\.1|preserve|new[^"]*|enable-background:new[^"]*;?)"', '', doc)
    doc = re.sub(r'(<svg\b[^>]*?)\sid="[^"]*"', r'\1', doc, count=1)
    doc = re.sub(r'\bid="([^"]+)"', lambda m: f'id="{prefix}{m.group(1)}"', doc)
    doc = re.sub(r'url\(\s*#([^)\s]+)\s*\)', lambda m: f'url(#{prefix}{m.group(1)})', doc)
    doc = re.sub(r'href="#([^"]+)"', lambda m: f'href="#{prefix}{m.group(1)}"', doc)
    doc = re.sub(r'>\s+<', '><', doc)
    doc = re.sub(r'\s+', ' ', doc).strip()
    return doc


tmp = Path(tempfile.mkdtemp(prefix='pf-emoji-'))
try:
    subprocess.run(['npm', 'pack', f'emojibase-data@{base_version}', '--silent'], cwd=tmp, check=True, stdout=subprocess.DEVNULL)
    with tarfile.open(tmp / f'emojibase-data-{base_version}.tgz') as t:
        t.extractall(tmp, filter='data')
    data = json.loads((tmp / 'package/en/data.json').read_text())
    messages = json.loads((tmp / 'package/en/messages.json').read_text())
    hand_subgroups = {s['order'] for s in messages['subgroups'] if s['key'].startswith('hand')}

    def category_of(e) -> str:
        return HANDS if e['group'] == 1 and e.get('subgroup') in hand_subgroups else GROUPS[e['group']]

    def tags_of(e) -> list[str]:
        return [t for t in e.get('tags', []) if t != e['label']] + [e['emoji'], 'emoji']

    def slug_of(category: str) -> str:
        return re.sub(r'[^a-z]+', '-', category.lower().replace('emoji:', '')).strip('-')

    font_bytes = fetch(FONT_URL)
    var = TTFont(io.BytesIO(font_bytes))
    font = instantiateVariableFont(var, {'wght': weight})
    buf = io.BytesIO()
    font.save(buf)
    face = hb.Face(buf.getvalue())
    hbfont = hb.Font(face)
    glyphs = font.getGlyphSet()
    order = font.getGlyphOrder()

    def glyph_for(text: str) -> str | None:
        b = hb.Buffer()
        b.add_str(text)
        b.guess_segment_properties()
        hb.shape(hbfont, b, {})
        ids = [i.codepoint for i in b.glyph_infos]
        if len(ids) != 1 or ids[0] == 0:
            return None
        return order[ids[0]]

    found = []
    for e in sorted((e for e in data if e.get('group') in GROUPS), key=lambda e: e['order']):
        name = glyph_for(e['emoji']) or glyph_for(e['emoji'].replace('️', ''))
        if not name:
            continue
        bp = BoundsPen(glyphs)
        glyphs[name].draw(bp)
        if not bp.bounds:
            continue
        found.append((e, name, bp.bounds))

    # One scale for all, so emoji keep their relative weight; each is centred on its own box.
    span = max(max(b[2] - b[0], b[3] - b[1]) for _, _, b in found)
    k = VIEW * 0.96 / span
    symbols = []
    for e, name, (x0, y0, x1, y1) in found:
        pen = DecomposingRecordingPen(glyphs)
        dx = VIEW / 2 - (x0 + x1) / 2 * k
        dy = VIEW / 2 + (y0 + y1) / 2 * k
        glyphs[name].draw(TransformPen(pen, (k, 0, 0, -k, dx, dy)))
        symbols.append({
            'id': f"noto:{e['hexcode'].lower()}",
            'name': e['label'],
            'category': category_of(e),
            'tags': tags_of(e),
            'svg': f'<path d="{compact_path(pen.value)}"/>',
        })

    (OUT / 'noto-emoji.json').write_text(json.dumps({
        'source': f'Noto Emoji (google/fonts, wght {weight}), emojibase-data@{base_version}',
        'license': 'OFL-1.1 (outlines), MIT (names and tags)',
        'viewBox': VIEW,
        'symbols': symbols,
    }, ensure_ascii=False, separators=(',', ':')))
    (OUT / 'NOTO-EMOJI-LICENSE.txt').write_bytes(fetch(LICENSE_URL))
    shutil.copy(tmp / 'package/LICENSE', OUT / 'EMOJIBASE-LICENSE.txt')
    print(f'{len(symbols)} emoji ({sum(1 for s in symbols if s["category"] == HANDS)} hands)')

    # Colour: every emoji in the same groups that the repository has artwork for, one file
    # per category so the picker loads only what it shows. SVGO shrinks them by ~60%.
    COLOR_CACHE.mkdir(exist_ok=True)
    wanted = sorted((e for e in data if e.get('group') in GROUPS), key=lambda e: e['order'])
    raw = tmp / 'svg-raw'
    raw.mkdir()

    def tones_of(e) -> list:
        """The five single-tone variants (light to dark), None where there is none."""
        by_tone = {v['tone']: v for v in e.get('skins', []) if isinstance(v.get('tone'), int)}
        return [by_tone.get(t) for t in range(1, 6)]

    every = [v for e in wanted for v in [e, *tones_of(e)] if v]
    with ThreadPoolExecutor(16) as pool:
        docs = list(pool.map(lambda v: fetch_cached(color_path(v['hexcode']), v['hexcode'] + '.svg'), every))
    for v, doc in zip(every, docs):
        if b'<svg' in doc:
            (raw / f"{v['hexcode']}.svg").write_bytes(doc)
    subprocess.run(['node', str(ROOT / 'tools/optimize-svgs.mjs'), str(raw), str(tmp / 'svg')], check=True)

    def color_svg(v) -> str | None:
        f = tmp / 'svg' / f"{v['hexcode']}.svg" if v else None
        return minify_svg(f.read_text(), f"e{v['hexcode'].lower()}-") if f and f.exists() else None

    color_dir = OUT / 'noto-color'
    shutil.rmtree(color_dir, ignore_errors=True)
    color_dir.mkdir()
    by_category: dict[str, list] = {}
    tones_by_category: dict[str, dict] = {}
    for e in wanted:
        svg = color_svg(e)
        if not svg:
            continue
        hexcode = e['hexcode'].lower()
        item = {'id': f'noto-color:{hexcode}', 'name': e['label'], 'category': category_of(e), 'tags': tags_of(e), 'svg': svg}
        toned = [color_svg(v) for v in tones_of(e)]
        if any(toned):
            item['tones'] = 1
            tones_by_category.setdefault(category_of(e), {})[hexcode] = toned
        by_category.setdefault(category_of(e), []).append(item)
    files = {}
    for category, items in by_category.items():
        files[category] = slug_of(category)
        (color_dir / f'{slug_of(category)}.json').write_text(json.dumps({'symbols': items}, ensure_ascii=False, separators=(',', ':')))
        # One file per skin tone, so choosing a tone loads a fifth of the variants.
        for t in range(5):
            toned = {k: v[t] for k, v in tones_by_category.get(category, {}).items() if v[t]}
            if toned:
                (color_dir / f'{slug_of(category)}-tone{t + 1}.json').write_text(json.dumps(toned, ensure_ascii=False, separators=(',', ':')))
    # The picker's list: names and tags only, and which file holds each category's artwork.
    light = [{k: v for k, v in item.items() if k != 'svg'} for items in by_category.values() for item in items]
    (color_dir / 'index.json').write_text(json.dumps({'files': files, 'symbols': light}, ensure_ascii=False, separators=(',', ':')))

    # 3D: Google's rendered emoji, 512 px PNGs, kept as 256 px WebP files that the app
    # fetches one at a time. Listed with names (and their skin-tone files) in noto-3d.json.
    shade_dir = OUT / 'noto-3d'
    shutil.rmtree(shade_dir, ignore_errors=True)
    shade_dir.mkdir()

    def render_3d(v) -> str | None:
        if not v:
            return None
        name = 'emoji_u' + '_'.join(f'{int(c, 16):04x}' for c in v['hexcode'].split('-') if c.upper() != 'FE0F')
        png = fetch_cached(f'3D/png/512/{name}.png', v['hexcode'] + '.3d.png')
        if not png:
            return None
        im = Image.open(io.BytesIO(png)).convert('RGBA').resize((256, 256), Image.LANCZOS)
        im.save(shade_dir / f"{v['hexcode'].lower()}.webp", 'WEBP', quality=82, method=6)
        return v['hexcode'].lower()

    with ThreadPoolExecutor(16) as pool:
        done = set(h for h in pool.map(render_3d, every) if h)
    shaded = []
    for e in wanted:
        hexcode = e['hexcode'].lower()
        if hexcode not in done:
            continue
        item = {'id': f'noto-3d:{hexcode}', 'name': e['label'], 'category': category_of(e), 'tags': tags_of(e)}
        toned = [v['hexcode'].lower() if v and v['hexcode'].lower() in done else None for v in tones_of(e)]
        if any(toned):
            item['tones'] = toned
        shaded.append(item)
    (OUT / 'noto-3d.json').write_text(json.dumps({'symbols': shaded}, ensure_ascii=False, separators=(',', ':')))
    print(f'{sum(len(v) for v in by_category.values())} colour emoji, {len(shaded)} 3D renders ({len(done)} files with skin tones) of {len(wanted)}')
    (OUT / 'NOTO-COLOR-EMOJI-LICENSE.txt').write_bytes(fetch(f'{COLOR_REPO}/LICENSE'))
    (OUT / 'REGION-FLAGS-LICENSE.txt').write_bytes(fetch(f'{COLOR_REPO}/third_party/region-flags/LICENSE'))

finally:
    shutil.rmtree(tmp, ignore_errors=True)
