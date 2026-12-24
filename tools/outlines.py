"""Draw the line maps on the Travels page -> public/outlines.svg (one <symbol> per card's `map` id).

  python tools/outlines.py [cache-dir]     needs npx (mapshaper); downloads ~50 MB of borders once

Borders: Natural Earth (public domain) and geoBoundaries CHN ADM2 (PDDL). Tibet is the three provinces,
Ü-Tsang, Kham and Amdo: the Tibet Autonomous Region plus the Tibetan prefectures of Qinghai, Sichuan,
Gansu and Yunnan. Dots mark the sites a card talks about.
"""
import json, math, pathlib, subprocess, sys, tempfile, urllib.request
from concurrent.futures import ThreadPoolExecutor

NE = 'https://raw.githubusercontent.com/nvkelso/natural-earth-vector/master/geojson/'
SRC = {
    'countries': NE + 'ne_50m_admin_0_countries.geojson',
    'provinces': NE + 'ne_10m_admin_1_states_provinces.geojson',
    'counties': 'https://www.geoboundaries.org/data/snapshots/1c423398df24ddf6e730b116567d2181c9782778d0459c3f3b76ca2f9f12b6bc/gbOpen/CHN/ADM2/geoBoundaries-CHN-ADM2_simplified.geojson',
}
# shape: (min island km2, simplify %, country or province names)
SHAPES = {
    'afghanistan': (5000, 22, 'Afghanistan'), 'pakistan': (5000, 16, 'Pakistan'), 'india': (20000, 7, 'India'),
    'sri-lanka': (300, 45, 'Sri Lanka'), 'japan': (2500, 14, 'Japan'), 'thailand': (900, 16, 'Thailand'),
    'korea': (900, 7, ['South Korea', 'North Korea']),
    'cambodia': (900, 28, 'Cambodia'), 'vietnam': (900, 16, 'Vietnam'), 'indonesia': (3000, 9, 'Indonesia'),
    'china': (20000, 4, 'China'), 'xinjiang': (5000, 4, ['Xinjiang']), 'tibet': (5000, 3, None),
    'java': (1500, 14, ['Jawa Timur', 'Jawa Tengah', 'Jawa Barat', 'Jakarta Raya', 'Banten', 'Yogyakarta']),
    'sumatra': (1500, 7, ['Aceh', 'Sumatera Utara', 'Sumatera Barat', 'Riau', 'Jambi', 'Bengkulu',
                          'Sumatera Selatan', 'Lampung', 'Bangka-Belitung']),
    'gujarat': (1500, 8, ['Gujarat']), 'maharashtra': (1500, 8, ['Maharashtra']), 'odisha': (1500, 8, ['Odisha']),
    'bengal': (1500, 5, ['West Bengal', 'Bangladesh']), 'pala': (1500, 5, ['Bihar', 'West Bengal', 'Bangladesh']),
}
# card id: (shape, [(lat, lon) of each site])
PLACES = {
    'sri-lanka': ('sri-lanka', [(8.335, 80.411)]),                                  # Anurādhapura
    'bamiyan': ('afghanistan', [(34.82, 67.83)]),
    'afghanistan': ('afghanistan', [(34.82, 67.83), (34.99, 69.31), (33.55, 68.42), (34.66, 70.2)]),  # Bamiyan, Kāpiśī, Ghazni, Laghman
    'kucha': ('xinjiang', [(41.71, 82.96), (42.06, 86.57), (41.17, 80.26), (39.47, 75.99)]),  # Kucha, Karashahr, Aksu, Kashgar
    'khotan': ('xinjiang', [(37.11, 79.93), (37.88, 77.41)]),                       # Khotan, Karghalik
    'valabhi': ('gujarat', [(21.89, 71.88)]),
    'ajanta': ('maharashtra', [(20.553, 75.7), (19.208, 72.906)]),                  # Ajanta, Kanheri
    'ellora': ('maharashtra', [(20.553, 75.7), (20.027, 75.177)]),                  # Ajanta, Ellora
    'odisha': ('odisha', [(20.641, 86.335)]),                                       # Ratnagiri
    'bengal': ('bengal', [(23.46, 91.18), (24.13, 88.16), (22.3, 87.92)]),          # Samataṭa, Karṇasuvarṇa, Tāmraliptī
    'pundra': ('bengal', [(24.967, 89.343), (23.46, 91.18)]),                       # Puṇḍravardhana, Samataṭa
    'pala': ('pala', [(25.324, 87.287), (25.031, 88.977), (25.197, 85.518)]),       # Vikramaśīla, Somapura, Odantapurī
    'southern-sea': ('indonesia', [(-2.986, 104.756)]),                             # Palembang
    'sumatra': ('sumatra', [(-2.986, 104.756), (-1.477, 103.668)]),                 # Palembang, Muaro Jambi
    'java': ('java', [(-7.608, 110.204), (-7.752, 110.492)]),                       # Borobudur, Prambanan plain
    'champa': ('vietnam', [(15.822, 108.232)]),                                     # Trà Kiệu
    'china': ('china', [(34.261, 108.942)]),                                        # Chang'an
    'japan': ('japan', [(34.981, 135.748), (34.213, 135.586)]),                     # Tō-ji, Mount Kōya
    'nara': ('japan', [(34.676, 135.785), (35.071, 135.841), (35.382, 138.425)]),   # Tōshōdai-ji, Mount Hiei, Mount Minobu
    'korea': ('korea', [(35.488, 129.065), (35.802, 128.099), (35.002, 127.276)]),  # Tongdosa, Haeinsa, Songgwangsa
    'chaiya': ('thailand', [(9.387, 99.2), (8.436, 99.963)]),                       # Chaiya, Ligor
    'phimai': ('thailand', [(15.221, 102.494)]),
    'cambodia': ('cambodia', [(13.441, 103.859)]),                                  # Angkor
    'swat': ('pakistan', [(34.78, 72.36)]),
    'nalanda': ('india', [(25.136, 85.444)]),
    'tibet': ('tibet', [(29.326, 91.504), (31.484, 79.798), (28.905, 88.018)]),     # Samye, Tholing, Sakya
    'samye': ('tibet', [(29.326, 91.504)]),
    'sarma': ('tibet', [(31.484, 79.798), (28.905, 88.018), (29.758, 91.475)]),     # Tholing, Sakya, Ganden
}
NOT_TIBETAN = set('Xiningshi Datonghuizutuzuzizhixian Huangzhongxian Huangyuanxian Leduxian Huzhutuzuzizhixian '
                  'Pinganxian Minhehuizutuzuzizhixian Hualonghuizuzizhixian Xunhuasalazuzizhixian'.split())
EASTERN = set('''Kangdingxian Ludingxian Danbaxian Jiulongxian Yajiangxian Daofuxian Luohuoxian Ganzhixian Xinlongxian
Degexian Baiyuxian Shiquxian Shedaxian Litangxian Batangxian Xiangchengxian Daochengxian Derongxian Maerkangxian
Wenchuanxian Lixian Maoxian Shongpanxian Nanpingxian Jinchuanxian Xiaojinxian Heishuixian Rangtangxian Abaxian
Ruoergaixian Hongyuanxian Xiahexian Lintanxian Zuonixian Zhouquxian Diebuxian Maquxian Luquxian Zhongdianxian
Deqinxian Naxishulishuzuzizhixian'''.split())

polys = lambda g: g['coordinates'] if g['type'] == 'MultiPolygon' else [g['coordinates']]
fc = lambda feats: {'type': 'FeatureCollection', 'features': feats}


def inside(x, y, g):
    hit = False
    for ring in (p[0] for p in polys(g)):
        for (a, b, *_), (c, d, *_) in zip(ring, ring[-1:] + ring[:-1]):
            if (b > y) != (d > y) and x < (c - a) * (y - b) / (d - b) + a:
                hit = not hit
    return hit


def tibet(counties, prov):
    out = []
    for f in counties:
        name = f['properties']['shapeName'] or ''
        ring = max((p[0] for p in polys(f['geometry'])), key=len)
        x, y = (sum(p[i] for p in ring) / len(ring) for i in (0, 1))
        if (name in EASTERN and 97 < x < 105 and 27 < y < 35) or (
                name not in NOT_TIBETAN and any(inside(x, y, prov[p]) for p in ('Xizang', 'Qinghai'))):
            out.append(f)
    assert sum(f['properties']['shapeName'] in EASTERN for f in out) >= len(EASTERN), 'county names changed'
    return out


def draw(name, feats, tmp):
    area, pct, _ = SHAPES[name]
    src, out = tmp / f'{name}.in.json', tmp / f'{name}.json'
    src.write_text(json.dumps(fc(feats)))
    clip = ['-clip', str(tmp / 'china.in.json')] if name == 'tibet' else []
    subprocess.run(['npx', '-y', 'mapshaper@0.8.27', str(src), 'snap', '-dissolve', *clip, '-filter-islands',
                    f'min-area={area}km2', '-simplify', 'weighted', f'{pct}%', 'keep-shapes', '-clean',
                    '-o', str(out), 'format=geojson', 'geojson-type=FeatureCollection'], check=True, capture_output=True)
    rings = [p[0] for f in json.loads(out.read_text())['features'] for p in polys(f['geometry'])]
    xs, ys = ([p[i] for r in rings for p in r] for i in (0, 1))
    k = math.cos(math.radians((min(ys) + max(ys)) / 2))  # equirectangular, true at the middle latitude
    s = 96 / max((max(xs) - min(xs)) * k, max(ys) - min(ys))
    to = lambda lon, lat: (round((lon - min(xs)) * k * s + 2, 1), round((max(ys) - lat) * s + 2, 1))
    d = ''.join('M' + 'L'.join('%g %g' % to(*p[:2]) for p in r[:-1]) + 'Z' for r in rings)
    w, h = to(max(xs), min(ys))
    return f'0 0 {w + 2:g} {h + 2:g}', d, to


if __name__ == '__main__':
    cache = pathlib.Path(sys.argv[1] if len(sys.argv) > 1 else tempfile.gettempdir()) / 'outlines'
    cache.mkdir(parents=True, exist_ok=True)
    data = {}
    for key, url in SRC.items():
        f = cache / f'{key}.geojson'
        if not f.exists():
            urllib.request.urlretrieve(url, f)
        data[key] = json.loads(f.read_text('utf8'))['features']
    prov = {f['properties']['name']: f['geometry'] for f in data['provinces'] if f['properties']['admin'] == 'China'}

    def pick(name):
        want = SHAPES[name][2]
        if want is None:
            return tibet(data['counties'], prov)
        if isinstance(want, str):
            return [f for f in data['countries'] if f['properties']['ADMIN'] == want]
        return [f for f in data['provinces'] if {f['properties']['name'], f['properties']['admin']} & set(want)]

    with tempfile.TemporaryDirectory() as t, ThreadPoolExecutor(4) as ex:
        tmp = pathlib.Path(t)
        first = draw('china', pick('china'), tmp)  # Tibet is clipped to it
        rest = [n for n in SHAPES if n != 'china']
        shapes = dict(zip(rest, ex.map(lambda n: draw(n, pick(n), tmp), rest)), china=first)
    svg = '<svg xmlns="http://www.w3.org/2000/svg">\n'
    for pid, (shape, sites) in PLACES.items():
        box, d, to = shapes[shape]
        dots = ''.join('<circle cx="%g" cy="%g" r="3.2" fill="currentColor" stroke="none"/>' % to(lon, lat) for lat, lon in sites)
        svg += f'<symbol id="{pid}" viewBox="{box}"><path d="{d}"/>{dots}</symbol>\n'
    out = pathlib.Path(__file__).parent.parent / 'public' / 'outlines.svg'
    out.write_text(svg + '</svg>\n', 'utf8')
    print(len(PLACES), 'maps ->', out, out.stat().st_size, 'bytes')
