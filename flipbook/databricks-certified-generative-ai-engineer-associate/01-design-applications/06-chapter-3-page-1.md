## Chapter 3 — Selecting the model task

### Page 3.1 — Map the requirement to a named task

**Left column — the task taxonomy**

The exam treats NLP tasks as a controlled vocabulary. Match the *output shape*, not the input:

- **Summarization** — long text → shorter text preserving intent. The "single sentence gist of a paragraph memo" sample question maps here, *not* `text2text Generation`.
- **Classification** — text → one label from a fixed set. `ai_classify`.
- **Extraction** — text → typed fields. `ai_extract` or Information Extraction.
- **Generation** — open-ended text from a prompt. `ai_gen`.
- **Translation** — text in language A → language B. `ai_translate`.
- **Masking / redaction** — text → text with PII removed. `ai_mask`.
- **Similarity** — two strings → score. `ai_similarity`.
- **Q&A over docs** — query + corpus → grounded answer. RAG.

**Right column — Databricks AI functions, verbatim**

From the AI Functions docs:

- `ai_classify` — *"Classify input text according to labels you provide."*
- `ai_extract` — *"Extract structured fields from documents or text using a schema you define."*
- `ai_summarize` — *"Generate a summary of text using SQL and a state-of-the-art generative AI model."*
- `ai_translate` — *"Translate text to a specified target language."*
- `ai_gen` — *"Answer a user-provided prompt using a state-of-the-art generative AI model."*
- `ai_mask` — *"Mask specified entities in text."*
- `ai_similarity` — *"Compare two strings and compute the semantic similarity score."*
- `ai_parse_document` — *"Parse structured content (text, tables, figure descriptions) and layout from unstructured documents."*
- `ai_query` — general-purpose call to any served model with a custom prompt.
