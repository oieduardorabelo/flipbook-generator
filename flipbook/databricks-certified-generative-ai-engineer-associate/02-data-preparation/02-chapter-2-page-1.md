## Chapter 2 — Extraction: pick the package by format

### Page 2.1 — The format → package map

**Left column — the lookup table**

The exam asks "which Python package extracts content from this format?" Memorize:

| Source format | Primary package |
|---|---|
| PDF (text-native) | `pypdf` or `pymupdf` (fitz) |
| PDF (scanned / image-only) | `pytesseract` + `pdf2image` |
| HTML / web pages | `beautifulsoup4` (`bs4`) or `lxml` |
| Microsoft Word `.docx` | `python-docx` |
| PowerPoint `.pptx` | `python-pptx` |
| Excel `.xlsx` | `openpyxl` or `pandas` |
| Scanned image (`.jpg`, `.png`, `.tiff`) | `pytesseract` |
| Markdown | `markdown` or split directly |
| Multi-format / kitchen-sink | `unstructured` |

**Right column — the rules of thumb**

- **Text-native PDFs** (exported from Word, LaTeX) — `pypdf` is the lightweight default; `PyMuPDF` (`fitz`) is faster and preserves layout better for complex pages.
- **Scanned PDFs / images** — text is pixels. You need OCR. `pytesseract` is the Python wrapper around Google's Tesseract engine. The exam often phrases this as: *"scanned `.jpeg` documents"* → answer is `pytesseract`.
- **HTML** — `BeautifulSoup` to walk the DOM and pull `<article>` / `<main>` content; drop nav, ads, scripts.
- **Mixed corpus** — `unstructured.partition.auto` detects file type and routes; one API across formats. Convenient but heavier.

The wrong package gets you empty strings (PDF without OCR) or HTML noise in chunks.
