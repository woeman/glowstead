# Turns Will's Gemini crop, clothing and kelpie photos (Priority 1 and 2 of the prompt page) into
# game-ready pictures in art/tex/ (run once when the photos change):
#   python3 tools/prep_crops.py <farm-game folder>
# Two kinds:
#  - surfaces (skins, stalks, soil, cloth, fur): evened out and made seamless, like prep_textures.py
#  - cut-outs (leaves, flowers, a seedling): shot on black, so the black becomes see-through. Each
#    is trimmed to the shape, turned so its stalk points down, and saved as a PNG with transparency.
import sys, os
import numpy as np
from PIL import Image, ImageFilter

SRC = sys.argv[1]
OUT = os.path.join(os.path.dirname(__file__), '..', 'art', 'tex')
os.makedirs(os.path.join(OUT, 'sm'), exist_ok=True)

def smooth(t):
    return t * t * (3 - 2 * t)

def seamless(a, band=0.16):
    h, w = a.shape[:2]
    for axis, n in ((1, w), (0, h)):
        rolled = np.roll(a, n // 2, axis=axis)
        x = np.arange(n) / (n - 1)
        wgt = smooth(np.clip(np.minimum(x, 1 - x) / band, 0, 1))
        wgt = wgt[None, :, None] if axis == 1 else wgt[:, None, None]
        a = a * wgt + rolled * (1 - wgt)
    return a

def even(im, amount=0.7):
    a = np.asarray(im, dtype=np.float32)
    broad = np.asarray(im.filter(ImageFilter.GaussianBlur(max(im.size) / 6)), dtype=np.float32)
    return a - (broad - broad.reshape(-1, 3).mean(0)) * amount

def save_surface(name, im, size, rotate=0, bump=True):
    W, H = im.size
    m = int(min(W, H) * 0.03)
    im = im.crop((m, m, W - m, H - m))
    if rotate: im = im.rotate(rotate, expand=True)
    w, h = size
    im = im.resize((w, h), Image.LANCZOS)
    a = np.clip(seamless(even(im)), 0, 255)
    col = Image.fromarray(a.astype(np.uint8))
    col.save(os.path.join(OUT, f'{name}.jpg'), quality=84, optimize=True, progressive=True)
    col.resize((w // 2, h // 2), Image.LANCZOS).save(os.path.join(OUT, 'sm', f'{name}.jpg'), quality=82, optimize=True)
    if bump:
        g = col.convert('L')
        lo = np.asarray(g.filter(ImageFilter.GaussianBlur(24)), dtype=np.float32)
        hi = np.asarray(g, dtype=np.float32) - lo
        hi = (hi - hi.mean()) / (hi.std() * 3 + 1e-3)
        Image.fromarray(np.clip(128 + hi * 127, 0, 255).astype(np.uint8)).resize((w // 2, h // 2), Image.LANCZOS) \
            .save(os.path.join(OUT, f'{name}-bump.jpg'), quality=85, optimize=True)
    print('surface', name, col.size)

def cutout(name, im, size, crop=None, lo=0.07, hi=0.17):
    # crop: (x0, y0, x1, y1) as fractions, to pick one piece out of a picture.
    if crop:
        W, H = im.size
        im = im.crop((int(crop[0] * W), int(crop[1] * H), int(crop[2] * W), int(crop[3] * H)))
    a = np.asarray(im, dtype=np.float32) / 255
    v = a.max(axis=2)
    alpha = smooth(np.clip((v - lo) / (hi - lo), 0, 1))
    # Lift the dark fringe left by the black backdrop: spread the colour of solid pixels outwards.
    rgb = a.copy()
    solid = alpha > 0.9
    img = Image.fromarray((rgb * 255).astype(np.uint8))
    for r in (2, 4, 8):
        bl = np.asarray(img.filter(ImageFilter.GaussianBlur(r)), dtype=np.float32) / 255
        wt = np.asarray(Image.fromarray((solid * 255).astype(np.uint8)).filter(ImageFilter.GaussianBlur(r)), dtype=np.float32) / 255
        fill = bl / np.maximum(wt[..., None], 1e-3)
        edge = (alpha < 0.9)[..., None]
        rgb = np.where(edge & (wt[..., None] > 0.02), np.clip(fill, 0, 1), rgb)
    ys, xs = np.where(alpha > 0.3)
    pad = 4
    box = (max(0, xs.min() - pad), max(0, ys.min() - pad), min(a.shape[1], xs.max() + pad), min(a.shape[0], ys.max() + pad))
    out = np.dstack([rgb, alpha])[box[1]:box[3], box[0]:box[2]]
    o = Image.fromarray((out * 255).astype(np.uint8), 'RGBA').resize(size, Image.LANCZOS)
    o.save(os.path.join(OUT, f'{name}.png'), optimize=True)
    print('cutout', name, o.size, 'from', box)

P = lambda *p: Image.open(os.path.join(SRC, *p)).convert('RGB')

# Priority 1: crops (farm-game/crops, numbered in prompt order).
cutout('leaf-beet', P('crops', '1.jpeg'), (256, 512))
cutout('leaf-potato', P('crops', '7.jpeg'), (384, 512))
cutout('leaf-gourd', P('crops', '12.jpeg'), (384, 384))
cutout('flower-potato', P('crops', '8.jpeg'), (384, 512))
cutout('flower-gourd', P('crops', '15.jpeg'), (256, 256))
# One seedling, cut off at the soil line (the roots stay underground).
cutout('seedling', P('crops', '18.jpeg'), (128, 192), crop=(92 / 1024, 332 / 1024, 228 / 1024, 530 / 1024))
save_surface('beet-skin', P('crops', 'b3.jpeg'), (512, 512))
save_surface('beet-stalk', P('crops', 'b5.jpeg'), (256, 512), rotate=90)
save_surface('gourd-skin', P('crops', '13.jpeg'), (512, 512))
save_surface('gourd-stem', P('crops', '16.jpeg').crop((330, 100, 700, 700)), (256, 256), bump=False)
save_surface('potato-skin', P('crops', '9.jpeg'), (256, 256), bump=False)

# The beds: rich soil with straw mulch laid through it in drifts.
soil = P('crops', '20.jpeg').resize((1024, 1024), Image.LANCZOS)
mulch = P('crops', '19.jpeg').resize((1024, 1024), Image.LANCZOS)
s = np.asarray(soil, dtype=np.float32)
mu = np.asarray(mulch, dtype=np.float32)
straw = smooth(np.clip((mu.mean(2) - 95) / 70, 0, 1))
rs = np.random.RandomState(3)
drift = np.asarray(Image.fromarray((rs.rand(16, 16) * 255).astype(np.uint8)).resize((1024, 1024), Image.BICUBIC), dtype=np.float32) / 255
k = straw * smooth(np.clip((drift - 0.35) / 0.35, 0, 1))
save_surface('bed-soil', Image.fromarray(np.clip(s * (1 - k[..., None]) + mu * k[..., None], 0, 255).astype(np.uint8)), (1024, 1024))

# Priority 2: Nell and the kelpie (farm-game/gemini 1 to 9, in prompt order).
for i, name in enumerate(['linen', 'batik', 'brown-canvas', 'jeans', 'dark-hair', 'boot-leather', 'kelpie-coat'], 1):
    save_surface(name, P('gemini', f'{i}.jpeg'), (512, 512))
save_surface('galvanised', P('gemini', '9.jpeg'), (512, 512))

# Nell's fine cloth detail: the light and shade of three of the cloth photos, one in each colour
# channel (red: apron canvas, green: jeans, blue: shirt linen). js/world/sculpt.js mixes these over
# her painted colours from three sides, so the weave shows without any texture coordinates.
def detail(name, size=256, reps=2):
    g = Image.open(os.path.join(OUT, f'{name}.jpg')).convert('L')
    # Shrink so a couple of repeats of the weave fit, then keep only the fine relief.
    g = g.resize((size // reps * reps, size // reps * reps), Image.LANCZOS)
    a = np.asarray(g, dtype=np.float32)
    a = a - np.asarray(g.filter(ImageFilter.GaussianBlur(10)), dtype=np.float32)
    a = 0.5 + a / (a.std() * 6 + 1e-3)
    return np.clip(a, 0, 1)
ch = [detail('brown-canvas', reps=1), detail('jeans', reps=1), detail('linen', reps=1)]
Image.fromarray((np.dstack(ch) * 255).astype(np.uint8)).save(os.path.join(OUT, 'nell-detail.jpg'), quality=90)
print('nell-detail')

# Blocks 1 to 6 of the prompt list (docs/gemini-prompts.md). Gemini's numbering runs across both
# folders: gemini 10-18, crops 21-36, gemini 19-37. (crops/32 repeats crops/31, gemini/14 repeats 13;
# shade-cloth is still to come.)
G, K = (lambda n: P('gemini', f'{n}.jpeg')), (lambda n: P('crops', f'{n}.jpeg'))
cutout('grass-green', G(10), (256, 256))
cutout('grass-dry', G(11), (256, 256))
cutout('spinifex', G(12), (384, 256), crop=(0, 0.1, 1, 0.74))
cutout('geranium', G(13), (384, 384))
cutout('rose-flowers', G(15), (384, 384))
cutout('rose-leaves', G(16), (384, 384))
cutout('wisteria', G(17), (160, 448))
cutout('wisteria-leaves', G(18), (384, 384))
cutout('grape-leaf', K(21), (256, 256), crop=(0.0, 0.2, 0.34, 0.8))
cutout('grapes', K(22), (256, 320))
cutout('daisies', K(23), (384, 384))
cutout('saltbush', K(24), (384, 384))
cutout('gum-spray', K(25), (512, 512))
for name, im, size in [
    ('awning', K(26), (512, 512)), ('white-paint', K(27), (512, 512)), ('green-door', K(28), (512, 512)),
    ('cast-iron', K(29), (512, 512)), ('vinyl', K(30), (512, 512)), ('river-rocks', K(31), (1024, 1024)),
    ('checker', K(33), (1024, 1024)), ('chrome', K(34), (512, 512)), ('terracotta', K(35), (512, 512)),
    ('copper', K(36), (512, 512)), ('brass', G(19), (512, 512)), ('red-drum', G(20), (512, 512)),
    ('rivets', G(21), (512, 512)), ('container', G(22), (1024, 1024)), ('corrugated', G(23), (1024, 1024)),
    ('solar', G(24), (512, 512)), ('tyre', G(25), (512, 512)), ('asphalt', G(26), (1024, 1024)),
    ('road-line', G(27), (512, 512)), ('red-rock', G(28), (1024, 1024)), ('pole', G(29), (512, 1024)),
    ('ghost-bark', G(30), (512, 1024)), ('dead-wood', G(31), (512, 1024)), ('caravan', G(32), (1024, 1024)),
    ('rusty-paint', G(33), (512, 512)), ('claypan', G(34), (1024, 1024)), ('gibber', G(35), (1024, 1024)),
    ('leaf-litter', G(36), (1024, 1024)), ('creek-sand', G(37), (1024, 1024)),
]:
    save_surface(name, im, size)

# Block 7: the glow pack (crops 37-43 and 48, gemini 38). Each glowing picture gives two files from
# the same crop: the colour picture, and a "-glow" picture that is black except where the plant
# shines (its veins, edges, nodes or caps). The game lights the -glow picture at night.
import colorsys
def hsv(a):
    mx, mn = a.max(2), a.min(2)
    s = (mx - mn) / np.maximum(mx, 1e-3)
    r, g, b = a[..., 0], a[..., 1], a[..., 2]
    d = np.maximum(mx - mn, 1e-3)
    h = np.where(mx == r, (g - b) / d % 6, np.where(mx == g, (b - r) / d + 2, (r - g) / d + 4)) * 60
    return h, s, mx

def glow_of(a, hues, smin=0.35, vmin=0.45, local=0.0):
    # a: float RGB 0-1. hues: list of (centre, width) in degrees. local: how much brighter than its
    # surroundings a pixel must be (veins are), as a fraction.
    h, s, v = hsv(a)
    hm = np.zeros_like(h)
    for c0, w in hues:
        dd = np.abs((h - c0 + 180) % 360 - 180)
        hm = np.maximum(hm, smooth(np.clip(1 - dd / w, 0, 1)))
    m = hm * smooth(np.clip((s - smin) / 0.25, 0, 1)) * smooth(np.clip((v - vmin) / 0.3, 0, 1))
    if local:
        im = Image.fromarray((v * 255).astype(np.uint8))
        blur = np.asarray(im.filter(ImageFilter.GaussianBlur(6)), dtype=np.float32) / 255
        m = m * smooth(np.clip((v - blur * (1 + local)) / 0.08 + 0.5, 0, 1))
    return np.clip(a * m[..., None] * 1.6, 0, 1)

def glow_pair(name, im, size, hues, rotate=0, crop=None, **kw):
    if rotate: im = im.rotate(rotate, expand=True, resample=Image.BICUBIC)
    if crop:
        W, H = im.size
        im = im.crop((int(crop[0] * W), int(crop[1] * H), int(crop[2] * W), int(crop[3] * H)))
    a = np.asarray(im, dtype=np.float32) / 255
    v = a.max(2)
    alpha = smooth(np.clip((v - 0.07) / 0.1, 0, 1))
    ys, xs = np.where(alpha > 0.3)
    box = (max(0, xs.min() - 4), max(0, ys.min() - 4), min(a.shape[1], xs.max() + 4), min(a.shape[0], ys.max() + 4))
    cutout(name, im.crop(box), size)
    g = glow_of(a, hues, **kw)[box[1]:box[3], box[0]:box[2]]
    Image.fromarray((g * 255).astype(np.uint8)).resize(size, Image.LANCZOS).save(os.path.join(OUT, f'{name}-glow.jpg'), quality=86)
    print('glow', name)

# Leaf of the sparkbeet: magenta veins. Turned so the stalk points down.
glow_pair('leaf-beet', K(37), (256, 512), [(325, 40)], rotate=-45, smin=0.4, vmin=0.4, local=0.12)
# Potato flowers with cyan-lit edges (the dusk spud).
glow_pair('flower-potato', K(48), (384, 512), [(185, 40)], smin=0.15, vmin=0.3)
# Pumpkin flower: the glowing gold throat.
glow_pair('flower-gourd', K(39), (256, 256), [(45, 20)], smin=0.45, vmin=0.75, local=0.05)
# A curling tendril with teal nodes, for the lantern gourd's vine.
glow_pair('tendril', K(40), (192, 384), [(175, 35)], smin=0.35, vmin=0.4)
# Blue glowing mushrooms, which come up round the beds as the paddock heals.
glow_pair('mushrooms', K(41), (384, 384), [(205, 30)], smin=0.25, vmin=0.35)
# Eucalyptus leaf with lime veins (fallen leaves on the healed ground).
glow_pair('gum-leaf', K(42), (192, 384), [(80, 45)], rotate=45, smin=0.12, vmin=0.45, local=0.04)

# The lantern gourd's skin, with amber veins that glow: a patch from the middle of the pumpkin.
pk = K(38).crop((300, 330, 724, 754))
save_surface('gourd-skin', pk, (512, 512))
pa = np.asarray(pk.resize((512, 512), Image.LANCZOS), dtype=np.float32) / 255
pg = seamless(glow_of(pa, [(32, 22)], smin=0.5, vmin=0.6, local=0.18) * 255)
Image.fromarray(np.clip(pg, 0, 255).astype(np.uint8)).save(os.path.join(OUT, 'gourd-skin-glow.jpg'), quality=86)
print('glow gourd-skin')

# Shade cloth over the pergola.
save_surface('shade-cloth', G(38), (512, 512))
