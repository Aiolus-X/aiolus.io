"""Generate web delivery copies; never overwrite the original photos or figures.

Run locally with Pillow installed, then update the HTML from the printed manifest.
Portraits use high-quality WebP; logos and scientific figures stay pixel-identical.
"""

from hashlib import sha256
from io import BytesIO
import json
from pathlib import Path

from PIL import Image

ROOT = Path(__file__).resolve().parents[1]
OUTPUT = ROOT / "assets" / "optimized"


def encode(image, stem, *, lossless=True):
    data = BytesIO()
    image.save(data, "WEBP", lossless=lossless, quality=88, method=6)
    payload = data.getvalue()
    if lossless:
        assert Image.open(BytesIO(payload)).convert("RGBA").tobytes() == image.convert("RGBA").tobytes()
    filename = f"{stem}.{sha256(payload).hexdigest()[:12]}.webp"
    destination = OUTPUT / filename
    if destination.exists():
        assert destination.read_bytes() == payload
    else:
        destination.write_bytes(payload)
    return {"src": destination.relative_to(ROOT).as_posix(), "width": image.width, "height": image.height, "bytes": len(payload), "lossless": lossless}


def main():
    OUTPUT.mkdir(exist_ok=True)
    manifest = {}
    for source, stem in [("logo.png", "logo-mask"), ("aiolus.png", "wordmark-mask")]:
        with Image.open(ROOT / source) as image:
            manifest[source] = [encode(image, stem)]
    source = "assets/aiolus-new.jpg"
    with Image.open(ROOT / source) as image:
        image = image.convert("RGB")
        manifest[source] = [
            encode(image.resize((width, round(width * image.height / image.width)), Image.Resampling.LANCZOS), f"portrait-v3-{width}", lossless=False)
            for width in (480, 768, image.width)
        ]
    for source in [
        "assets/kernelagent-loop.png", "assets/kernelagent-scaling.png",
        "assets/project-refresh/kernelagent-performance-branded-v2.png",
        "assets/RIPO.PNG", "assets/GPPO.png", "assets/TAPO.png",
    ]:
        with Image.open(ROOT / source) as image:
            manifest[source] = [encode(image, Path(source).stem.lower())]
    (OUTPUT / "manifest.json").write_text(json.dumps(manifest, indent=2) + "\n")
    print(json.dumps(manifest, indent=2), flush=True)


if __name__ == "__main__":
    main()
