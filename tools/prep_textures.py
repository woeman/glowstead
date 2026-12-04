# Turns Will's Gemini texture photos into game-ready textures (run once when the photos change):
#   python3 tools/prep_textures.py <folder of photos>
# For each photo: trims any border, hides the seams so it repeats cleanly, crops it to the shape
# the game's texture slot expects, and writes a full-size and a phone-size colour map plus a
# grey bump map (fine surface relief, drawn from the photo's own light and shade) into art/tex/.
import sys, os
import numpy as np
from PIL import Image, ImageFilter

SRC = sys.argv[1]
OUT = os.path.join(os.path.dirname(__file__), '..', 'art', 'tex')
os.makedirs(os.path.join(OUT, 'sm'), exist_ok=True)

# name: (source file, width, height). Shapes match the slots in js/world/textures.js.
JOBS = {
    'sandstone': ('sandstone.jpeg', 1024, 1024),
    'brick': ('brick.jpeg', 1024, 1024),
    'iron': ('corrugated-iron.jpeg', 1024, 1024),
    'dirt': ('red-dirt.jpeg', 1024, 1024),
    'timber': ('timber.jpeg', 1024, 256),
    'steel': ('riveted-steel.jpeg', 1024, 512),
    'stainless': ('stainless.jpeg', 1024, 1024),
    'enamel': ('enamel.jpeg', 1024, 1024),
    'concrete': ('conrete.jpeg', 1024, 1024),
    'flagstones': ('flagstones.jpeg', 1024, 1024),
    'soil': ('soil.jpeg', 1024, 1024),
    'bark': ('bark.jpeg', 512, 1024),
    'painted': ('painted-timber.jpeg', 1024, 1024),
    'canvas': ('canvas.jpeg', 1024, 1024),
}

def smooth(t):
    return t * t * (3 - 2 * t)

def seamless(a, band=0.14):
    # Blend in a copy rolled by half: its edges are the photo's middle, so they wrap cleanly.
    h, w = a.shape[:2]
    for axis, n in ((1, w), (0, h)):
        rolled = np.roll(a, n // 2, axis=axis)
        x = np.arange(n) / (n - 1)
        d = np.minimum(x, 1 - x) / band
        wgt = smooth(np.clip(d, 0, 1))
        wgt = wgt[None, :, None] if axis == 1 else wgt[:, None, None]
        a = a * wgt + rolled * (1 - wgt)
    return a

def crop_to(im, w, h):
    W, H = im.size
    want = w / h
    if W / H > want:
        nw = int(H * want); x0 = (W - nw) // 2; im = im.crop((x0, 0, x0 + nw, H))
    else:
        nh = int(W / want); y0 = (H - nh) // 2; im = im.crop((0, y0, W, y0 + nh))
    return im.resize((w, h), Image.LANCZOS)

for name, (fn, w, h) in JOBS.items():
    im = Image.open(os.path.join(SRC, fn)).convert('RGB')
    W, H = im.size
    m = int(min(W, H) * (0.06 if name == 'stainless' else 0.02))
    im = im.crop((m, m, W - m, H - m))
    im = crop_to(im, w, h)
    a = np.asarray(im, dtype=np.float32)
    # Even out the photo's lighting: take away most of the broad light-to-dark sweep, so the
    # repeats don't show as a pattern of bright and dark patches.
    broad = np.asarray(im.filter(ImageFilter.GaussianBlur(max(w, h) / 6)), dtype=np.float32)
    a = a - (broad - broad.reshape(-1, 3).mean(0)) * (0.95 if name == 'stainless' else 0.7)
    a = np.clip(seamless(a), 0, 255)
    if name == 'dirt':
        # The ground paints its own reds; keep only the photo's light and shade, on a pale warm grey.
        L = a @ np.array([0.299, 0.587, 0.114])
        L = L / L.mean()
        a = np.clip(L[..., None] * np.array([214, 203, 189]), 0, 255)
    col = Image.fromarray(a.astype(np.uint8))
    col.save(os.path.join(OUT, f'{name}.jpg'), quality=84, optimize=True, progressive=True)
    col.resize((w // 2, h // 2), Image.LANCZOS).save(os.path.join(OUT, 'sm', f'{name}.jpg'), quality=82, optimize=True)
    # Bump: the photo's brightness with the broad light removed, stretched to fill the range.
    g = col.convert('L')
    lo = np.asarray(g.filter(ImageFilter.GaussianBlur(24)), dtype=np.float32)
    hi = np.asarray(g, dtype=np.float32) - lo
    hi = (hi - hi.mean()) / (hi.std() * 3 + 1e-3)
    b = Image.fromarray(np.clip(128 + hi * 127, 0, 255).astype(np.uint8)).resize((w // 2, h // 2), Image.LANCZOS)
    b.save(os.path.join(OUT, f'{name}-bump.jpg'), quality=85, optimize=True)
    print(name, col.size)
