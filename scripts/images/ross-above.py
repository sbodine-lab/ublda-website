"""Makes the footer's view down on Ross from the enlarged overhead picture.
The enlargement is ross-overhead-1672.webp through Real-ESRGAN x4plus, halved.
python scripts/images/ross-above.py enlarged.png"""
import sys
from PIL import Image

OUT = 'public/consulting/'
wide = Image.open(sys.argv[1]).convert('RGB')
k = wide.width / 1672
# Phones get the building and the street beside it. Clouds.tsx has the same numbers.
phone = wide.crop((round(680 * k), 0, round(1520 * k), wide.height))
for im, name, size, q in ((wide, 'ross-above', (2560, 1441), 42), (phone, 'ross-above-mobile', (1080, 1210), 42)):
    im = im.resize(size, Image.LANCZOS)
    im.save(f'{OUT}{name}.avif', quality=q, speed=4)
    im.save(f'{OUT}{name}.webp', quality=66, method=5)
