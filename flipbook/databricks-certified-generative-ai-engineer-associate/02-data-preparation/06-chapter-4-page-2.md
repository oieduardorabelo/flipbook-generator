### Page 4.2 — Strategies, from dumb to smart

**Left column — the four strategies you must know**

- **Fixed-size (character or token).** Split every N characters/tokens. Simplest, cheapest, ignores structure. Used as a baseline.
- **Recursive character.** Try the largest separator first (paragraph), fall back through sentence, word, character until each chunk fits. LangChain's `RecursiveCharacterTextSplitter` is the canonical implementation; it's the safe default for most prose.
- **Semantic.** Embed every sentence, then split where adjacent sentences' similarity drops below a threshold. Respects topic shifts; expensive (requires an embedding pass during chunking).
- **Document-structure-aware.** For Markdown / HTML / code: split on `#` headers, `<section>` tags, function definitions. `MarkdownHeaderTextSplitter`, `HTMLHeaderTextSplitter`. Best when structure is reliable.

**Right column — `RecursiveCharacterTextSplitter`**

```python
from langchain_text_splitters import RecursiveCharacterTextSplitter

splitter = RecursiveCharacterTextSplitter(
    chunk_size=1000,        # ~250 tokens, fits 512-token models
    chunk_overlap=150,      # 15% overlap
    separators=["\n\n", "\n", ". ", " ", ""],
)
chunks = splitter.split_text(cleaned_text)
```

The separator list is the trick: it tries `\n\n` (paragraph) first, then `\n` (line), then sentence, word, char. You always end up under `chunk_size` while staying on the largest semantic boundary possible.

Always size `chunk_size` *in tokens of your embedding model*, not characters. A safe rule: target 60–80% of the model's max context to leave headroom for special tokens.
