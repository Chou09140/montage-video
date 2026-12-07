# Couleurs principales d'une image (capture de charte, logo, feed Instagram), avec leur part dans l'image.
# Usage : ~/studio-outils/python/bin/python -I couleurs.py <image> [nombre de couleurs, 8 par défaut]
import sys

from PIL import Image

image = Image.open(sys.argv[1]).convert("RGB")
image.thumbnail((400, 400))
n = int(sys.argv[2]) if len(sys.argv) > 2 else 8
reduite = image.quantize(colors=n, method=Image.Quantize.MEDIANCUT)
palette = reduite.getpalette()
total = image.width * image.height
for compte, i in sorted(reduite.getcolors(), reverse=True):
    r, g, b = palette[i * 3: i * 3 + 3]
    print(f"#{r:02X}{g:02X}{b:02X}  {100 * compte / total:5.1f} %")
