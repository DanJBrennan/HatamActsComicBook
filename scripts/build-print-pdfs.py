from __future__ import annotations

import argparse
import json
import re
import shutil
import tempfile
from pathlib import Path

from reportlab.lib.utils import ImageReader
from reportlab.pdfgen import canvas
from pypdf import PdfReader, PdfWriter
from PIL import Image


PAGE_RE = re.compile(r"^page-(\d{3})")


def parse_args() -> argparse.Namespace:
    root = Path(__file__).resolve().parent.parent
    parser = argparse.ArgumentParser(description="Assemble A4 comic pages into print PDFs.")
    parser.add_argument(
        "--source-root",
        type=Path,
        default=root / "print-prep" / "a4",
        help="Root folder containing language subfolders of prepared A4 page PNGs.",
    )
    parser.add_argument(
        "--output-root",
        type=Path,
        default=root / "output" / "pdf",
        help="Folder where finished PDFs should be written.",
    )
    parser.add_argument(
        "--language",
        choices=["both", "english", "hatam"],
        default="both",
        help="Which language set to build.",
    )
    return parser.parse_args()


def image_pixels_to_points(image_path: Path) -> tuple[float, float]:
    with Image.open(image_path) as image:
        dpi = image.info.get("dpi", (300, 300))
        dpi_x = dpi[0] or 300
        dpi_y = dpi[1] or 300
        width_pt = image.width * 72 / dpi_x
        height_pt = image.height * 72 / dpi_y
        return width_pt, height_pt


def page_number_from_name(name: str) -> int:
    match = PAGE_RE.match(name)
    if not match:
        raise ValueError(f"Folder name is missing a page number: {name}")
    return int(match.group(1))


def collect_pages(language_root: Path) -> list[dict]:
    pages: list[dict] = []
    for page_dir in sorted([p for p in language_root.iterdir() if p.is_dir()], key=lambda p: p.name):
        page_number = page_number_from_name(page_dir.name)
        image_candidates = sorted(page_dir.glob("*-a4.png"))
        if not image_candidates:
            raise FileNotFoundError(f"No prepared A4 PNG found in {page_dir}")
        pages.append(
            {
                "page_number": page_number,
                "page_dir": page_dir,
                "image_path": image_candidates[0],
            }
        )
    return pages


def write_pdf(output_path: Path, pages: list[dict], temp_root: Path) -> None:
    output_path.parent.mkdir(parents=True, exist_ok=True)
    temp_root.mkdir(parents=True, exist_ok=True)
    with tempfile.NamedTemporaryFile(prefix="comic-", suffix=".pdf", dir=temp_root, delete=False) as temp_file:
        temp_path = Path(temp_file.name)

    page_width_pt, page_height_pt = image_pixels_to_points(Path(pages[0]["image_path"]))
    pdf = canvas.Canvas(str(temp_path), pagesize=(page_width_pt, page_height_pt), pageCompression=1)
    total_pages = len(pages)
    print(f"Writing {output_path.name} ({total_pages} pages)", flush=True)
    for index, page in enumerate(pages, start=1):
        image = ImageReader(str(page["image_path"]))
        pdf.setPageSize(image_pixels_to_points(Path(page["image_path"])))
        page_width_pt, page_height_pt = image_pixels_to_points(Path(page["image_path"]))
        pdf.drawImage(image, 0, 0, width=page_width_pt, height=page_height_pt, preserveAspectRatio=False, mask="auto")
        pdf.showPage()
        if index == 1 or index == total_pages or index % 10 == 0:
            print(f"  page {index}/{total_pages}: {page['image_path'].name}", flush=True)
    pdf.save()
    shutil.move(str(temp_path), str(output_path))


def validate_pdf(pdf_path: Path, expected_pages: int) -> int:
    reader = PdfReader(str(pdf_path))
    page_count = len(reader.pages)
    if page_count != expected_pages:
        raise ValueError(f"{pdf_path.name} has {page_count} pages, expected {expected_pages}")
    return page_count


def write_interior_from_full(full_pdf: Path, interior_pdf: Path) -> None:
    reader = PdfReader(str(full_pdf))
    writer = PdfWriter()
    for page in reader.pages[1:-1]:
        writer.add_page(page)
    with interior_pdf.open("wb") as handle:
        writer.write(handle)


def build_language_set(source_root: Path, output_root: Path, temp_root: Path, language: str) -> dict:
    language_root = source_root / language
    if not language_root.exists():
        raise FileNotFoundError(f"Prepared language folder not found: {language_root}")

    pages = collect_pages(language_root)
    full_pages = pages
    interior_pages = [page for page in pages if page["page_number"] not in (0, 44)]

    full_pdf = output_root / f"acts-{language}-full-a4.pdf"
    interior_pdf = output_root / f"acts-{language}-interior-a4.pdf"

    write_pdf(full_pdf, full_pages, temp_root)
    write_interior_from_full(full_pdf, interior_pdf)

    full_count = validate_pdf(full_pdf, len(full_pages))
    interior_count = validate_pdf(interior_pdf, len(interior_pages))

    return {
        "language": language,
        "full_pdf": str(full_pdf),
        "interior_pdf": str(interior_pdf),
        "full_pages": full_count,
        "interior_pages": interior_count,
        "page_numbers": [page["page_number"] for page in pages],
    }


def main() -> None:
    args = parse_args()
    source_root = args.source_root.resolve()
    output_root = args.output_root.resolve()
    temp_root = output_root.parent.parent / "tmp" / "pdfs"
    output_root.mkdir(parents=True, exist_ok=True)

    languages = ["english", "hatam"] if args.language == "both" else [args.language]
    results = [build_language_set(source_root, output_root, temp_root, language) for language in languages]

    manifest_path = output_root / "print-pdf-manifest.json"
    manifest_path.write_text(json.dumps(results, indent=2), encoding="utf-8")

    print(f"Wrote manifest: {manifest_path}")
    for result in results:
        print(
            f"{result['language']}: full={result['full_pages']} pages, "
            f"interior={result['interior_pages']} pages"
        )


if __name__ == "__main__":
    main()
