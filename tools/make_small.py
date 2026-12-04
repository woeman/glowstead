# Half-size copies of every picture in art/tex/ for phones (art/tex/sm/), for any that don't
# have one yet: the cut-outs (PNGs), the glow maps and the rest. Run after prep_crops.py:
#   python3 tools/make_small.py
import os
from PIL import Image
D = os.path.join(os.path.dirname(__file__), '..', 'art', 'tex')
for f in sorted(os.listdir(D)):
    p = os.path.join(D, f)
    if os.path.isdir(p) or f.endswith('-bump.jpg'): continue
    out = os.path.join(D, 'sm', f)
    if os.path.exists(out) and os.path.getmtime(out) >= os.path.getmtime(p): continue
    im = Image.open(p)
    small = im.resize((max(1, im.width // 2), max(1, im.height // 2)), Image.LANCZOS)
    if f.endswith('.png'): small.save(out, optimize=True)
    else: small.convert('RGB').save(out, quality=82, optimize=True)
    print('sm', f, small.size)
