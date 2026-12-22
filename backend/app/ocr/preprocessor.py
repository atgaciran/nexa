import os
import pymupdf
from PIL import Image
from typing import BinaryIO, List
import logging

logger = logging.getLogger("nexa.ocr.preprocessor")

PDF_RENDER_ZOOM = 2.0
MAX_PAGE_PIXELS = 16_000_000


class DocumentLimitError(ValueError):
    pass


class DocumentPreprocessor:
    """
    Preprocesses uploaded documents (PDFs, images) into a sequence of
    page images compatible with Baidu Unlimited-OCR's `list_pages` and `infer_multi`.
    """

    @staticmethod
    def validate_upload(source: BinaryIO, extension: str, max_bytes: int, max_pages: int) -> int:
        try:
            size = source.seek(0, os.SEEK_END)
            if size > max_bytes:
                raise DocumentLimitError(f"CV exceeds the {max_bytes // (1024 * 1024)} MiB upload limit.")
            source.seek(0)
            if extension == ".pdf":
                with pymupdf.open(stream=source.read(max_bytes), filetype="pdf") as doc:
                    if doc.needs_pass or not doc.page_count:
                        raise ValueError("CV must be a readable, non-empty PDF.")
                    if doc.page_count > max_pages:
                        raise DocumentLimitError(f"CV exceeds the {max_pages}-page limit.")
                    for page in doc:
                        bounds = (page.rect * PDF_RENDER_ZOOM).irect
                        if bounds.width * bounds.height > MAX_PAGE_PIXELS:
                            raise DocumentLimitError("A CV page exceeds the image size limit.")
                    return doc.page_count
            else:
                with Image.open(source) as image:
                    if image.width * image.height > MAX_PAGE_PIXELS:
                        raise DocumentLimitError("The CV image exceeds the image size limit.")
                    image.verify()
                    return 1
        finally:
            source.seek(0)

    @staticmethod
    def extract_pdf_layout_text(file_path: str) -> str:
        """Recover the reading order of native PDF text blocks."""
        with pymupdf.open(file_path) as doc:
            return "\n".join(
                block[4]
                for page in doc
                for block in page.get_text("blocks", sort=True)
                if block[6] == 0
            )

    @staticmethod
    def prepare_document_pages(file_path: str, output_dir: str) -> List[str]:
        """
        Converts the document at file_path to page_1.jpg, page_2.jpg, ...
        Returns a sorted list of page image file paths.
        """
        os.makedirs(output_dir, exist_ok=True)
        ext = os.path.splitext(file_path)[1].lower()
        page_paths = []

        if ext == ".pdf":
            try:
                doc = pymupdf.open(file_path)
                for page_idx in range(len(doc)):
                    page = doc[page_idx]
                    mat = pymupdf.Matrix(PDF_RENDER_ZOOM, PDF_RENDER_ZOOM)
                    pix = page.get_pixmap(matrix=mat)
                    
                    page_filename = f"page_{page_idx + 1}.jpg"
                    page_path = os.path.join(output_dir, page_filename)
                    pix.save(page_path)
                    page_paths.append(page_path)
                doc.close()
                logger.info(f"Rendered {len(page_paths)} pages from PDF: {file_path}")
            except Exception as e:
                logger.error(f"Failed to render PDF {file_path}: {e}")
                raise
        elif ext in [".png", ".jpg", ".jpeg", ".webp"]:
            # Single image document
            img = Image.open(file_path)
            rgb_img = img.convert("RGB")
            page_filename = "page_1.jpg"
            page_path = os.path.join(output_dir, page_filename)
            rgb_img.save(page_path, format="JPEG")
            page_paths.append(page_path)
        else:
            raise ValueError(f"Unsupported file format for OCR: {ext}")

        return page_paths
