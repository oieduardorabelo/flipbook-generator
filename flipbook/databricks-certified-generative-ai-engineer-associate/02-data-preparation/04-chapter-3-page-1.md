## Chapter 3 — Cleaning: filter what dilutes retrieval

### Page 3.1 — Boilerplate is the enemy

**Left column — what to strip**

The exam objective: *"Filter extraneous content in source documents that degrades quality of a RAG application."* "Extraneous" almost always means repeated, low-information text that appears across many chunks and confuses the embedding model:

- **Page headers / footers** — company name, doc title, "Confidential," date stamps. Repeating across every page makes every chunk look similar.
- **Page numbers** — pure noise in an embedding.
- **Navigation menus, sidebars, breadcrumbs** in HTML.
- **Cookie banners, ads, social sharing widgets.**
- **Boilerplate legal** — repeated disclaimers, "this email is confidential."
- **Tables of contents, indexes, bibliographies** — structural, not informational.

**Right column — how to strip it**

- **HTML** — use BeautifulSoup with semantic selectors:

```python
from bs4 import BeautifulSoup
soup = BeautifulSoup(html, "lxml")
for tag in soup(["nav", "footer", "script", "style", "aside"]):
    tag.decompose()
text = soup.get_text(separator=" ", strip=True)
```

- **PDFs** — detect headers/footers by frequency: any line that appears on >70% of pages is boilerplate.
- **Repeated phrases** — compute n-gram frequencies across the corpus; drop the top tail.
- **Whitespace, hyphenation, ligatures** — normalize before chunking. `\xad` soft hyphens, ` ` non-breaking spaces, and Tesseract artifacts all need scrubbing.

Rule of thumb: clean *before* chunking. Otherwise the boilerplate is permanently baked into every chunk's embedding.
