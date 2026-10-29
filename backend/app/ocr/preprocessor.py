import os
import pymupdf
from PIL import Image
from typing import List
import logging

logger = logging.getLogger("nexa.ocr.preprocessor")


class DocumentPreprocessor:
    """
    Preprocesses uploaded documents (PDFs, images) into a sequence of
    page images compatible with Baidu Unlimited-OCR's `list_pages` and `infer_multi`.
    """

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
                    # Render page at 200 DPI for optimal OCR resolution
                    zoom = 2.0
                    mat = pymupdf.Matrix(zoom, zoom)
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
