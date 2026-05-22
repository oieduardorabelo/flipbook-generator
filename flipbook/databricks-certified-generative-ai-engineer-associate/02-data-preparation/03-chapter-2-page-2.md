### Page 2.2 — `unstructured` and OCR tradeoffs

**Left column — `partition_pdf` strategies**

`unstructured` exposes one API with four strategies, and the exam expects you to know when each fits:

```python
from unstructured.partition.pdf import partition_pdf

elements = partition_pdf(
    filename="report.pdf",
    strategy="hi_res",           # layout model + OCR
    infer_table_structure=True,  # tables → HTML
    chunking_strategy="by_title",
    max_characters=1500,
    overlap=100,
)
```

- **`fast`** — `pdfminer` text extraction; cheapest; fails silently on scanned PDFs.
- **`hi_res`** — uses `detectron2` for layout detection. Best for documents where structure (titles, tables, columns) matters.
- **`ocr_only`** — runs every page through Tesseract. Use for scanned multi-column docs where `hi_res` mis-orders text.
- **`auto`** — picks `fast` if text is extractable, else `ocr_only`.

**Right column — when OCR is mandatory**

`pytesseract` reads `jpeg, png, gif, bmp, tiff` plus PDFs (via `pdf2image` → image-per-page). Required for:

- Scanned receipts, contracts, legacy archives.
- Image-embedded text in slide decks.
- Photographs of documents.

Costs to budget for:

- **Latency** — OCR is 10–100× slower than text extraction.
- **Errors** — character recognition errors propagate into chunks and into embeddings. Post-OCR cleaning (regex for common Tesseract garbage like `rn`→`m`) helps.
- **Tables** — Tesseract loses cell structure. For table-heavy scanned PDFs, prefer Azure Document Intelligence, AWS Textract, or `unstructured`'s `hi_res` with `infer_table_structure=True`.
