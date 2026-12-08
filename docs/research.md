# Research and feasibility

GLYPH reproduces the aligned-text parity measurement described by [Petrov et al. (NeurIPS 2023)](https://proceedings.neurips.cc/paper_files/paper/2023/hash/74bb24dca8334adce292883b4b651eda-Abstract-Conference.html). The application adds interactive byte inspection, arbitrary baselines, a cross-encoding comparison, and workload estimates. The [OpenAI Tokenizer](https://platform.openai.com/tokenizer) and [Tiktokenizer](https://tiktokenizer.vercel.app/) are useful individual-input tools. [Ali et al.](https://arxiv.org/abs/2310.08754) discuss the limits of tokenizer parity as a predictor of model task performance.

| Candidate | Evaluation |
| --- | --- |
| [FLORES-200](https://github.com/facebookresearch/flores/blob/main/flores200/README.md) | Selected. One common alignment across 200+ language varieties with 1,012 devtest rows. Professionally translated English-source articles cover Wikinews, Wikijunior and Wikivoyage. The original CC BY-SA 4.0 archive is available without credentials and pinned by SHA-256. |
| [FLORES+](https://huggingface.co/datasets/openlanguagedata/flores_plus) | Maintained successor with revisions and wider coverage. The primary Hugging Face repository requests authenticated dataset access. A promising follow-up with a separate provenance record. |
| [Tatoeba](https://tatoeba.org/en/downloads) | Volunteer sentences with explicit links between pairs and weekly exports under CC BY 2.0 FR, with a CC0 subset. Creating a complete common intersection would change the sample and favor languages with more contributors. |
| [FLEURS](https://huggingface.co/datasets/google/fleurs) | The CC BY 4.0 speech dataset offers 102 languages and raw transcripts derived from FLORES-101. Speech-oriented splits and narrower coverage add complexity to this text benchmark. |
| [OPUS](https://opus.nlpl.eu/) | Catalog of parallel corpora with corpus-specific provenance and terms. Domain coverage varies by language pair. A single corpus would be appropriate for a future domain replication. |
| [BPCC](https://github.com/AI4Bharat/IndicTrans2) | Covers all 22 scheduled Indian languages with mined, seed and synthetic components. The published terms differ by component. Its human-translated seed suite is a candidate for a separate replication. |

## Encodings

The initial three encodings share a byte-level BPE architecture. Their exact pretokenization expressions, vocabulary checksums, and special-token configuration are defined in [OpenAI tiktoken 0.12.0](https://github.com/openai/tiktoken/blob/0.12.0/tiktoken_ext/openai_public.py). [The OpenAI Cookbook](https://developers.openai.com/cookbook/examples/how_to_count_tokens_with_tiktoken) records example historical model mappings. The research pipeline uses Python tiktoken as the reference. The browser uses the [tiktoken WASM bindings](https://github.com/dqbd/tiktoken) and loads a single encoding in a worker as needed. ID and raw-byte parity are tested against Python. Both implementations are MIT licensed.

GPT-2 is a lower-priority addition because `r50k_base` shares its mergeable ranks. Llama, Qwen, Mistral, Gemma and DeepSeek span different tokenizer artifacts, revisions, licensing and input conventions. Future integration should qualify discrete releases, review their tokenizer artifact terms, establish plain-text parity and regenerate results on the same alignment before exposure in the UI.
