"""Draw the line pictures on the landing, Teachings and Canon pages -> public/drawings.svg (one <symbol> per `art` id).

  python tools/drawings.py

Every picture is a list of strokes in a 100 x 100 box, back to front. A solid stroke hides what lies behind it, so
the finished lines need no fill and sit on any theme's background.
"""
import math, pathlib, re

# ---------- strokes: every shape is a list of points ----------
def path(d, dx=0, dy=0, s=1, rot=0):
    """Points along an SVG path (absolute M L C Z only), scaled, rotated in degrees, then moved."""
    pts, cur, start = [], None, None
    for cmd, args in re.findall(r'([MLCZ])([^MLCZ]*)', d):
        n = [float(v) for v in re.findall(r'-?[\d.]+', args)]
        p = list(zip(n[::2], n[1::2]))
        if cmd == 'M': cur = start = p[0]; pts.append(cur); p = p[1:]
        if cmd == 'Z': p = [start]
        if cmd == 'C':
            for a, b, c in zip(p[::3], p[1::3], p[2::3]):
                pts += [tuple((1-t)**3*w + 3*(1-t)**2*t*x + 3*(1-t)*t*t*y + t**3*z for w, x, y, z in zip(cur, a, b, c))
                        for t in (i / 40 for i in range(1, 41))]
                cur = c
        else:
            for q in p:
                pts.append(q); cur = q
    k, r = math.radians(rot), pts
    return [(dx + s*(x*math.cos(k) - y*math.sin(k)), dy + s*(x*math.sin(k) + y*math.cos(k))) for x, y in r]

def arc(cx, cy, r, ry=None, a=0, b=360):
    n = max(8, int(abs(b - a) / 4))
    return [(cx + r*math.cos(math.radians(a + (b-a)*i/n)), cy + (ry or r)*math.sin(math.radians(a + (b-a)*i/n))) for i in range(n + 1)]

def petal(x, y, length, width, rot=0, tip=.62):
    """A leaf from (x, y), pointing up when rot is 0."""
    l, w = length, width / 2 * 1.33
    return path(f'M0 0 C{-w*.75} {-l*.18} {-w} {-l*tip} 0 {-l} C{w} {-l*tip} {w*.75} {-l*.18} 0 0Z', x, y, 1, rot)

def wave(x0, x1, y, step=10, amp=2.2):
    d, x = f'M{x0} {y}', x0
    while x + step <= x1 + .01:
        d += f'C{x+step*.3} {y-amp*1.6} {x+step*.7} {y-amp*1.6} {x+step} {y}'; x += step
    return path(d)

def dense(pts, step=.3):
    out = [pts[0]]
    for (x1, y1), (x2, y2) in zip(pts, pts[1:]):
        n = max(1, math.ceil(math.dist((x1, y1), (x2, y2)) / step))
        out += [(x1 + (x2-x1)*i/n, y1 + (y2-y1)*i/n) for i in range(1, n + 1)]
    return out

def flip(stroke, cx=50):
    pts, solid = stroke
    return [(2*cx - x, y) for x, y in pts], solid

S = lambda pts: (pts, True)     # solid: hides what is behind
L = lambda pts: (pts, False)    # line only
P = lambda d, **k: L(path(d, **k))
PS = lambda d, **k: S(path(d, **k))

# ---------- parts used more than once ----------
def lotus(x, y, size, spread=(80, 54, 27, 0), width=.46):
    out = []
    for a in spread:
        for r in ({a, -a}):
            out.append(S(petal(x, y, size * (1 - abs(a) / 420), size * width, r)))
    return out

def vajra(x, y, h):
    half = [L(petal(x, y - .1*h, .42*h, .07*h))]
    for m in (1, -1):
        half.append(L([(x + m*(px - x), py) for px, py in path('M4 -13 C20 -15 25 -34 3 -47 C15 -34 12 -22 4 -19', x, y, h/100)]))
    half += [S(petal(x, y - .03*h, .13*h, .09*h, r)) for r in (62, -62, 0)]
    return half + [([(px, 2*y - py) for px, py in p], s) for p, s in half] + [S(arc(x, y, .055*h))]

def wheel(x, y, r):
    out = [L(arc(x, y, r)), L(arc(x, y, r*.84))]
    out += [L(petal(x + r*.17*math.sin(math.radians(a)), y - r*.17*math.cos(math.radians(a)), r*.67, r*.13, a)) for a in range(0, 360, 45)]
    return out + [S(arc(x, y, r*.2)), L(arc(x, y, r*.08))]

def flame(x, y, s, rot=0):
    return S(path('M0 0 C-13 -6 -15 -20 -6 -32 C-2 -38 -3 -46 -1 -56 C5 -45 15 -34 13 -17 C12 -6 7 0 0 0Z', x, y, s, rot))

def basket():
    out = [PS('M17 55 C19 80 25 95 34 95 L66 95 C75 95 81 80 83 55Z')]
    for i, y in enumerate((67, 75, 83, 90)):
        w = (31.3, 29.3, 26.2, 21.5)[i]
        out.append(P(f'M{50-w} {y-2} C{50-w*.5} {y+2} {50+w*.5} {y+2} {50+w} {y-2}'))
        if i < 3:
            out += [P(f'M{50+k*8+(i%2)*4} {y+1} L{50+k*7.7+(i%2)*4} {y+7.6}') for k in range(-3, 4) if abs(k*8+(i%2)*4) < w - 4]
    return out + [PS('M15 52 C30 58 70 58 85 52 L84.5 58 C70 64 30 64 15.5 58Z')]

rim = L(arc(50, 52, 35, 5, 180, 360))    # the far edge of the basket's mouth

def pothi(x, y, w, h, rot):              # a palm-leaf book standing on end, tied twice
    out = [PS(f'M{-w/2} {-h/2} L{w/2} {-h/2} L{w/2} {h/2} L{-w/2} {h/2}Z', dx=x, dy=y, rot=rot)]
    out += [P(f'M{k*w/4} {-h/2} L{k*w/4} {h/2}', dx=x, dy=y, rot=rot) for k in (-1, 0, 1)]
    return out + [PS(f'M{-w/2-1} {-h*.3} L{w/2+1} {-h*.3} L{w/2+1} {-h*.3+4} L{-w/2-1} {-h*.3+4}Z', dx=x, dy=y, rot=rot)]

DEER = [PS('M5 80 C3 70 9 64 17 64 C23 64 25 60 25 54 C25 49 26 46 28 43 C30 40 34 41 36 44 L41 48 C42 50 40 52 37 51 L33 51 C34 59 33 66 31 72 '
           'C30 77 31 80 33 82 L40 82 C43 82 43 86 40 86 L11 87 C7 87 5 84 5 80Z'),
        PS('M29 44 C25 40 21 40 19 42 C21 46 26 47 28 46'), P('M30 41 C30 35 25 33 25 27 M30 41'), P('M29 35 C33 33 34 30 33 26'),
        P('M22 87 C11 87 9 76 16 73 C21 71 26 75 24 80'), P('M31 73 C25 75 23 81 27 86'), L(arc(34, 45.4, .5))]

# ---------- the pictures ----------
D = {}

# Teachings, Śrāvaka: images from the suttas quoted on each card
D['island'] = [P('M47 56 C49 48 48 43 46 37'), P('M54 56 C52 48 53 43 56 36'),
    PS('M31 38 C20 37 19 24 30 23 C29 11 45 7 51 14 C58 5 74 11 71 23 C82 24 81 39 70 38 C67 45 57 44 53 40 C48 46 38 45 37 39 C35 40 32 40 31 38Z'),
    PS('M14 71 C24 58 37 54 50 54 C63 54 76 58 86 71Z'), P('M33 63 C38 60 43 59 48 59'),
    L(wave(6, 94, 73, 11)), L(wave(14, 86, 82, 12)), L(wave(26, 74, 91, 12))]
D['harp'] = [PS('M8 66 C10 83 26 90 46 90 C64 90 77 82 80 66Z'), P('M15 72 C30 76 58 76 74 72'),
    P('M80 66 C98 48 92 18 64 8 C58 6 54 11 59 14 C80 22 86 46 71 66')] + \
    [P(f'M{a} {b} L{c} 66') for a, b, c in ((79.5, 40, 60), (77.5, 32, 48), (73.5, 24.5, 36), (67.5, 18.6, 24))] + \
    [L(arc(x, 82, 1)) for x in (40, 47, 54)]
D['flight'] = [P('M22 12 C9 13 6 30 19 34 C13 27 13 18 22 12Z'), L(arc(83, 20, 7.5))] + \
    [P('M0 -10.5 L0 -14', dx=83, dy=20, rot=a) for a in range(0, 360, 45)] + \
    [S(arc(50, 27, 7.5)), PS('M42 38 C46 35 54 35 58 38 C65 39 69 36 72 28 C74 26 77 27 76 30 C74 42 69 47 62 49 L63 66 L37 66 L38 50 C35 45 37 40 42 38Z'),
     P('M58 38 C52 45 45 52 38 56'), P('M39 48 C36 54 40 62 50 62'),
     PS('M24 73 C24 63 40 60 50 66 C60 60 76 63 76 73 C70 79 58 77 50 73 C42 77 30 79 24 73Z'),
     PS('M14 88 C8 87 9 79 16 80 C18 74 28 74 30 79 C34 74 44 74 46 79 C50 74 60 75 62 80 C67 75 76 76 77 81 C85 78 91 86 84 89Z'), P('M30 95 C44 97 58 97 70 95')]
D['roof'] = [P(f'M50 17 L{x} 54') for x in (8, 36, 64, 92)] + [P('M8 54 L92 54'), P('M8 54 L8 58 L92 58 L92 54'),
    P('M31 34 L69 34')] + [P(f'M{x} 58 L{x} 88 M{x} 58') for x in (18, 22, 78, 82)] + [P('M42 88 L42 68 L58 68 L58 88'),
    PS('M43 23 C45 18 47 14 50 6 C53 14 55 18 57 23Z'), PS('M10 88 L90 88 L94 94 L6 94Z')]
D['mountain'] = [P('M3 30 L22 30 C31 30 31 19 24 20'), P('M3 38 L30 38'), P('M8 46 L24 46'), P('M70 22 L88 22 C96 22 96 12 89 13'), P('M74 30 L95 30'),
    PS('M4 88 L27 52 L33 56 L52 14 L64 36 L69 33 L82 60 L86 58 L97 88Z'), P('M52 14 L48 34 L55 44 L50 60 L56 70'), P('M69 33 L67 48 L73 58'), P('M27 52 L29 64 L24 72'),
    P('M42 36 L38 52 L42 62'), P('M82 60 L80 72'), P('M2 88 L98 88'), P('M14 94 L86 94')]
D['fire'] = [flame(50, 76, *f) for f in ((.62, -58), (.62, 58), (.82, -37), (.82, 37), (1.02, -17), (1.02, 17), (1.2, 0))] + \
    [L(petal(50, 75, 30, 12))] + \
    [PS('M14 88 L78 72 L80 79 L16 95Z'), PS('M22 72 L86 88 L84 95 L20 79Z'), S(arc(15, 91.5, 2.6, 3.7)), S(arc(85, 91.5, 2.6, 3.7))]
D['wheel'] = wheel(50, 50, 42) + [S(arc(50 + 45*math.sin(math.radians(a)), 50 - 45*math.cos(math.radians(a)), 3)) for a in range(0, 360, 45)]

# Teachings, Mahāyāna
D['deer-wheel'] = wheel(50, 32, 26) + [PS('M42 66 L58 66 L61 71 L39 71Z'), P('M46 58 L45 66'), P('M54 58 L55 66')] + \
    [st for d in DEER for st in (d, flip(d))] + [P('M4 91 L96 91')]
D['book'] = [P(f'M0 {-a} L0 {-b}', dx=50, dy=46, rot=r) for r, a, b in ((-60, 34, 43), (-36, 27, 38), (-12, 25, 38), (12, 25, 38), (36, 27, 38), (60, 34, 43))] + \
    lotus(50, 94, 34, (84, 60, 34, 0)) + [PS('M9 50 L21 38 L93 38 L81 50Z'), PS('M81 50 L93 38 L93 50 L81 62Z'), PS('M9 50 L81 50 L81 62 L9 62Z')] + \
    [P(f'M9 {y} L81 {y} L93 {y-12}') for y in (54, 58)] + [PS(f'M{x} 62 L{x} 50 L{x+12} 38 L{x+16} 38 L{x+4} 50 L{x+4} 62Z') for x in (24, 58)]
D['lotus-jewel'] = [P('M0 -27 L0 -35', dx=50, dy=39, rot=r) for r in (-105, -75, -45, 45, 75, 105)] + \
    [PS('M50 5 C48 17 31 26 31 42 C31 54 39 61 50 61 C61 61 69 54 69 42 C69 26 52 17 50 5Z'), P('M37 43 C37 34 43 29 47 24'), P('M38 49 C40 54 44 56 49 56')] + lotus(50, 94, 42, (86, 62, 34, 0))
D['boat'] = [P('M49 66 L49 10'), P('M52 66 L52 10'), P('M49 10 C49 7 52 7 52 10'), PS('M52 14 C70 18 82 34 84 54 C74 50 62 51 52 57Z'), PS('M49 20 C37 25 27 38 23 56 C32 52 41 53 49 58Z'),
    P('M52 36 C62 33 71 34 79 38'), P('M49 40 C42 38 36 39 30 41'), L(wave(4, 96, 82, 11.5)), L(wave(16, 84, 91, 11.33)),
    PS('M5 56 C12 78 28 86 50 86 C72 86 88 78 95 52 C84 63 70 67 50 67 C30 67 16 65 5 56Z'), P('M13 68 C24 75 36 77 50 77 C64 77 77 74 88 66')]
def net():
    at = lambda r, c: (10 + 16*c + 8*(r % 2), 12 + 13*r + 9*math.sin(math.pi * (10 + 16*c + 8*(r % 2)) / 100) * r / 5)
    out, rows = [P('M4 12 L96 12')], 6
    nodes = [(r, c) for r in range(rows) for c in range(6 - r % 2)]
    for r, c in nodes:
        for c2 in ((c - 1, c) if r % 2 == 0 else (c, c + 1)):
            if r + 1 < rows and 0 <= c2 < 6 - (r + 1) % 2: out.append(L([at(r, c), at(r + 1, c2)]))
    out += [S(arc(*at(r, c), 2.6)) for r, c in nodes if r]
    return out + [S(petal(at(5, c)[0], at(5, c)[1] + 3, -11, 7)) for c in range(5)]
D['net'] = net()
def pagoda():
    out = [P('M50 3 L50 20'), S(arc(50, 5, 1.8)), L(arc(50, 11, 4, 1.4)), L(arc(50, 15, 5.5, 1.6))]
    for i in range(4, -1, -1):
        y, w, b = 20 + 14*i, 15 + 5.4*i, 8 + 3.6*i
        out += [PS(f'M{50-b} {y+6} L{50+b} {y+6} L{50+b} {y+15} L{50-b} {y+15}Z')] + \
               [P(f'M{50+b*k} {y+7} L{50+b*k} {y+14}') for k in ((-.35, .35) if i < 4 else (-.55, -.25, .25, .55))]
        out.append(PS(f'M{50-w} {y+5} C{50-w+4} {y+7} {50-b*.8} {y+5} {50-b*.55} {y} L{50+b*.55} {y} C{50+b*.8} {y+5} {50+w-4} {y+7} {50+w} {y+5} L{50+w-2} {y+9} L{50-w+2} {y+9}Z'))
    return out + [PS('M22 91 L78 91 L82 96 L18 96Z')]
D['pagoda'] = pagoda()
def circle_of_ink():
    n = 90; t = [i / n for i in range(n + 1)]
    ang = lambda u: math.radians(-62 + 332*u)
    thick = lambda u: 6.5 * math.sin(math.pi * min(1, u*1.08 + .06)) ** .6 if u < .87 else 6.5 * math.sin(math.pi * min(1, .87*1.08 + .06)) ** .6 * (1 - u) / .13
    outer = [(50 + 46*math.cos(ang(u)), 50 + 46*math.sin(ang(u))) for u in t]
    inner = [(50 + (46 - thick(u))*math.cos(ang(u)), 50 + (46 - thick(u))*math.sin(ang(u))) for u in reversed(t)]
    return outer + inner + outer[:1]
D['flower'] = [L(circle_of_ink()), P('M49 80 C52 70 51 58 50 46'), P('M52 80 C55 70 53 58 52 46'), PS('M53 68 C60 57 70 57 75 62 C70 70 61 72 53 68Z'), P('M53 68 C61 65 68 63 75 62')] + lotus(51, 49, 27, (72, 46, 23, 0), .5)
D['sunset'] = [P('M0 -23 L0 -30', dx=50, dy=36, rot=r) for r in range(-90, 91, 22)] + [L(arc(50, 36, 18)), P('M4 62 L96 62')] + \
    [P(f'M{50-w} {y} L{50+w} {y}') for y, w in ((67, 17), (72, 12))] + [P('M8 70 L26 70'), P('M74 70 L92 70'), P('M12 80 L24 80'), P('M78 82 L90 82')] + \
    lotus(50, 95, 20, (82, 55, 27, 0)) + [P('M28 95 L72 95')]

# Teachings, Vajrayāna
D['vase'] = [S(petal(50, 36, l, 12, r)) for r, l in ((78, 24), (-78, 24), (42, 28), (-42, 28), (0, 31))] + \
    [PS('M41 36 L42 48 L58 48 L59 36Z'), PS('M35 34 C40 30 60 30 65 34 C65 39 35 39 35 34Z'), PS('M42 46 C17 50 15 77 39 87 L61 87 C85 77 83 50 58 46Z'),
     P('M42 46 C46 49 54 49 58 46'), P('M25 60 C38 66 62 66 75 60'), P('M24 66 C38 72 62 72 76 66'), PS('M38 87 L62 87 L68 95 L32 95Z')] + \
    lotus(50, 86, 14, (52, 26, 0), .5)
def eight():
    out = [S(petal(50 + 12*math.sin(math.radians(a)), 50 - 12*math.cos(math.radians(a)), 31, 15, a)) for a in [22.5 + 45*k for k in range(8)]]
    for k in range(8):
        a = math.radians(45*k); x, y = 50 + 9*math.sin(a), 50 - 9*math.cos(a)
        out += [S(petal(x, y, 38, 25, 45*k, .72)), L(petal(x, y, 27, 12, 45*k, .72))]
    return out + [S(arc(50, 50, 15)), L(arc(50, 50, 6))] + [L(arc(50 + 10.5*math.cos(math.radians(a)), 50 + 10.5*math.sin(math.radians(a)), 1.1)) for a in range(0, 360, 45)]
D['eight-petals'] = eight()
D['moon-vajra'] = [L(arc(50, 50, 46)), L(arc(50, 50, 42.5))] + vajra(50, 50, 76)
def mandala():
    turn = lambda st, k: ([(50 + (x-50)*math.cos(k*math.pi/2) - (y-50)*math.sin(k*math.pi/2), 50 + (x-50)*math.sin(k*math.pi/2) + (y-50)*math.cos(k*math.pi/2)) for x, y in st[0]], st[1])
    side = [P('M22 22 L43 22 L43 17 L35 17 L35 12 L65 12 L65 17 L57 17 L57 22 L78 22'), P('M26 26 L46 26 L46 21 M46 21'), P('M54 21 L54 26 L74 26'), P('M26 26 L40 40'), P('M41 14.5 L59 14.5')]
    return [L(arc(50, 50, 47)), L(arc(50, 50, 43.5))] + [turn(s, k) for s in side for k in range(4)] + \
        [S(arc(50, 50, 18))] + [S(petal(50, 50, 15, 9, 45*k, .72)) for k in range(8)] + [S(arc(50, 50, 5))]
D['mandala'] = mandala()
D['three-vows'] = vajra(50, 31, 56) + lotus(50, 78, 28, (84, 60, 33, 0)) + \
    [PS('M20 74 C19 90 34 97 50 97 C66 97 81 90 80 74 C66 80 34 80 20 74Z'), P('M22 81 C36 87 64 87 78 81')]

# Canon: one basket each
D['basket-sutra'] = [rim] + pothi(33, 36, 17, 54, -15) + pothi(68, 37, 17, 52, 14) + pothi(50, 32, 18, 54, 0) + basket()
D['basket-vinaya'] = [rim, P('M72 56 L72 26 M72 26'), P('M75 56 L75 26'), L(arc(73.5, 15, 8.5, 10)), L(arc(73.5, 15, 6, 7.5)), S(arc(64, 24, 3.6)), S(arc(83, 24, 3.6)), PS('M71 27 L76 27 L75.5 22 L71.5 22Z'),
    PS('M20 32 C18 48 28 58 42 58 C56 58 66 48 64 32Z'), S(arc(42, 32, 22, 4.5)), L(arc(42, 32, 18.5, 2.8))] + basket() + \
    [PS('M24 52 C34 56 48 57 56 56 L54 84 L27 81Z'), P('M34 55 L35 82'), P('M45 56.5 L45 83'), P('M25 66 L35 67'), P('M35 72 L45 73'), P('M45 65 L55 65')]
D['basket-abhidharma'] = [P(f'M0 -20 L0 -27', dx=50, dy=28, rot=r) for r in (-100, -70, -40, 40, 70, 100)] + \
    [rim, PS('M46 44 L54 44 L55 58 L45 58Z'), PS('M30 32 C31 43 40 48 50 48 C60 48 69 43 70 32Z'), S(arc(50, 32, 20, 4)), flame(50, 33, .52), L(petal(50, 32, 13, 6))] + basket()
D['basket-vidyadhara'] = [rim] + vajra(50, 34, 62) + basket()

# Landing page: one for each page that has no picture of its own
def stupa(x, y, k):
    return [PS(f'M{-18} 0 L18 0 L18 -5 L-18 -5Z', dx=x, dy=y, s=k), PS('M-14 -5 C-17 -24 -8 -30 0 -30 C8 -30 17 -24 14 -5Z', dx=x, dy=y, s=k),
            PS('M-4.5 -30 L4.5 -30 L4.5 -36 L-4.5 -36Z', dx=x, dy=y, s=k), PS('M-3.5 -36 L3.5 -36 L0 -52Z', dx=x, dy=y, s=k), P('M-14.5 -12 L14.5 -12', dx=x, dy=y, s=k)]
def route():
    way = dense(path('M36 78 C62 84 78 70 60 60 C44 51 34 40 66 34'), .5)
    return [L(way[i:i + 9]) for i in range(0, len(way), 17)] + stupa(22, 80, 1) + stupa(78, 36, .62) + \
        [P('M2 80 L42 80 C46 80 47 84 51 84'), P('M62 36 L96 36'), P('M62 36 C59 36 58 39 55 39'), L(wave(56, 96, 92, 10)), L(wave(66, 96, 82, 10)), L(wave(4, 44, 10, 10)), L(wave(4, 34, 20, 10))]
D['footprint'] = [PS('M28 42 C26 33 38 30 50 30 C62 30 74 33 72 42 C70 54 68 62 68 74 C68 88 61 96 50 96 C39 96 32 88 32 74 C32 62 30 54 28 42Z')] + \
    [S(arc(x, y, 4.3, 7.6)) for x, y in ((29.5, 21), (39.5, 16), (50, 14.5), (60.5, 16), (70.5, 21))] + wheel(50, 52, 14.5) + [P('M41 82 C46 86 54 86 59 82')]
D['leaf'] = [PS('M50 24 C44 10 20 9 13 29 C6 52 32 64 45 77 C49 82 50 90 53 99 C52 90 53 82 56 77 C68 64 94 52 87 29 C80 9 56 10 50 24Z'), P('M50 24 C49 15 51 8 56 2'), P('M50 24 C51 42 51 60 50.5 80')] + \
    [P(f'M50.6 {y} C{50+k*14} {y-3} {50+k*24} {y-9} {50+k*r} {y-h}') for k in (-1, 1) for y, r, h in ((36, 30, 13), (49, 33, 13), (62, 24, 11))]
D['route'] = route()
D['moon-water'] = [L(arc(50, 27, 19)), P('M42 13 C34 22 34 34 43 42'), P('M4 58 L96 58')] + \
    [L(wave(50 - w, 50 + w, y, w / 2, 1.3)) for y, w in ((64, 18), (70, 20), (76, 18), (82, 13), (88, 7))] + \
    [P(f'M{a} {y} L{b} {y}') for a, b, y in ((10, 24, 68), (76, 90, 66), (14, 26, 80), (72, 86, 78), (24, 34, 90), (64, 76, 90))]

# ---------- hidden lines out, short path data in ----------
def inside(p, poly):
    x, y, hit = *p, False
    for (x1, y1), (x2, y2) in zip(poly, poly[1:] + poly[:1]):
        if (y1 > y) != (y2 > y) and x < (x2 - x1) * (y - y1) / (y2 - y1) + x1: hit = not hit
    return hit

def thin(pts, tol=.09):     # Douglas-Peucker
    if len(pts) < 3: return pts
    (x1, y1), (x2, y2) = pts[0], pts[-1]
    base = math.dist(pts[0], pts[-1])
    off = [abs((x2-x1)*(y1-y) - (x1-x)*(y2-y1)) / base if base > .01 else math.dist(pts[0], (x, y)) for x, y in pts]
    i = max(range(len(pts)), key=off.__getitem__)
    return [pts[0], pts[-1]] if off[i] < tol else thin(pts[:i+1], tol)[:-1] + thin(pts[i:], tol)

def draw(strokes):
    d = ''
    for i, (pts, _) in enumerate(strokes):
        front = [p for p, solid in strokes[i+1:] if solid]
        run = []
        for p in dense(pts) + [None]:
            if p and not any(inside(p, f) for f in front): run.append(p); continue
            if len(run) > 3: d += 'M' + 'L'.join(f'{x:.1f} {y:.1f}'.replace('.0 ', ' ').removesuffix('.0') for x, y in thin(run))
            run = []
    return d

if __name__ == '__main__':
    svg = '<svg xmlns="http://www.w3.org/2000/svg">\n'
    for name, strokes in D.items():
        assert all(-3 < v < 103 for pts, _ in strokes for p in pts for v in p), f'{name} leaves its box'
        svg += f'<symbol id="{name}" overflow="visible" viewBox="0 0 100 100"><path d="{draw(strokes)}"/></symbol>\n'
    out = pathlib.Path(__file__).parent.parent / 'public' / 'drawings.svg'
    out.write_text(svg + '</svg>\n', 'utf8')
    print(f'{len(D)} drawings, {out.stat().st_size // 1024} KB')
