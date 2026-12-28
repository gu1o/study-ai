"""The document check for pictures: the figures of a class PDF the summary can point at.

Two kinds, both sent to the model as JPEGs keyed by id:
- embedded images, "p<page>-<n>": photos, screenshots and charts pasted into the PDF;
- rendered pages, "v<page>": pages drawn with many vector paths, where charts and diagrams drawn by the PDF
  itself live (pypdf cannot extract those). The model marks the figure's box and `crop` cuts it out.
"""

import hashlib
import io
import logging

import pypdfium2 as pdfium
import pypdfium2.raw as pdfium_c
from PIL import Image
from pypdf import PdfReader

log = logging.getLogger(__name__)

Images = dict[str, bytes]  # id -> JPEG

MAX_EMBEDDED = 24
MIN_IMAGE_SIDE = 120  # px: smaller ones are icons and bullets
MAX_RENDERED = 8
# ponytail: equations (fraction bars, radicals) and tables are paths too, so this only shortlists pages;
# the model decides whether a page holds a figure. Raise it if plain text pages keep getting sent.
MIN_PATHS = 30
SEND_WIDTH = 1024  # what the model sees
KEEP_WIDTH = 1600  # what crops are cut from


def jpeg(img: Image.Image, width: int = SEND_WIDTH) -> bytes:
    img = img.convert("RGB")
    img.thumbnail((width, width))
    out = io.BytesIO()
    img.save(out, "JPEG", quality=82)
    return out.getvalue()


def embedded_images(pdf: bytes) -> Images:
    """Images pasted into the PDF, minus icons and decoration repeated across pages (a logo on every slide)."""
    found: dict[str, tuple[str, bytes]] = {}  # content hash -> (first id, jpeg)
    pages_seen: dict[str, int] = {}
    for page_no, page in enumerate(PdfReader(io.BytesIO(pdf)).pages, start=1):
        try:
            page_images = list(page.images)
        except Exception:  # pypdf raises assorted errors on odd encodings; a page without figures is fine
            log.warning("could not read the images on page %d", page_no)
            continue
        for n, item in enumerate(page_images, start=1):
            try:
                img = item.image
            except Exception:
                continue
            if min(img.size) < MIN_IMAGE_SIDE:
                continue
            key = hashlib.sha1(img.tobytes()).hexdigest()
            pages_seen[key] = pages_seen.get(key, 0) + 1
            if key not in found:
                found[key] = (f"p{page_no}-{n}", jpeg(img))
    figures = [v for k, v in found.items() if pages_seen[k] <= 2]
    return dict(figures[:MAX_EMBEDDED])  # ponytail: first ones in page order; rank by size if long decks lose late figures


def rendered_pages(pdf: bytes) -> dict[int, Image.Image]:
    """The pages most likely to hold vector drawings, rendered at KEEP_WIDTH, in page order."""
    doc = pdfium.PdfDocument(pdf)
    try:
        counts = []
        for i, page in enumerate(doc):
            n = sum(1 for _ in page.get_objects(filter=[pdfium_c.FPDF_PAGEOBJ_PATH], max_depth=3))
            if n >= MIN_PATHS:
                counts.append((n, i))
        picked = sorted(i for _, i in sorted(counts, reverse=True)[:MAX_RENDERED])
        pages = {}
        for i in picked:
            page = doc[i]
            pages[i + 1] = page.render(scale=KEEP_WIDTH / page.get_width()).to_pil().convert("RGB")
        return pages
    finally:
        doc.close()


def crop(page: Image.Image, box: list[int]) -> bytes | None:
    """Cut a figure out of a rendered page. box is [ymin, xmin, ymax, xmax] on a 0-1000 scale (the model's).

    None when the box is malformed or too small to be a figure; the whole page when it covers nearly all of it.
    """
    if len(box) != 4:
        return None
    ymin, xmin, ymax, xmax = (max(0, min(1000, v)) for v in box)
    if ymax <= ymin or xmax <= xmin or (ymax - ymin) * (xmax - xmin) < 20_000:  # under 2% of the page
        return None
    pad = 40  # a margin of 4%: the model's box tends to stop at the axes and leave their tick labels out
    w, h = page.size
    return jpeg(page.crop((
        int(max(0, xmin - pad) * w / 1000), int(max(0, ymin - pad) * h / 1000),
        int(min(1000, xmax + pad) * w / 1000), int(min(1000, ymax + pad) * h / 1000),
    )))
