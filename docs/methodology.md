# GLYPH methodology

## Corpus and alignment

GLYPH uses the original FLORES-200 devtest archive from Meta, sourced from 1,012 existing aligned positions. The [publisher’s documentation](https://github.com/facebookresearch/flores/blob/a6c830c6e1051fb4ac1a44b32358f00463f332bd/flores200/README.md) describes the evaluation dataset. GLYPH uses one fixed set of 63 language varieties selected for writing system and regional coverage, with a dedicated view for Indian languages and English. Script labels follow the archive’s ISO 15924 IDs. Family assignments use broad Glottolog groupings. Regions are editorial filters for common associations. [Allowlist](../research/languages.tsv) · [ISO 15924 registry](https://www.unicode.org/iso15924/iso15924-codes.html) · [Glottolog](https://glottolog.org/)

The pipeline verifies the raw archive SHA-256 `b8b0b76783024b85797e5cc75064eb83fc5288b41e9654dabc7be6ae944011f6`. It strictly decodes UTF-8, removes LF separators, preserves one-based row IDs and rejects unexpected row counts. It drops any row containing an empty, NUL-containing or replacement-character-containing string across the complete language set. Marathi at devtest row 520 contains a replacement character, leaving 1,011 aligned rows. Two Sanskrit rows share the same translation and are retained at their source positions. There are 341 Wikinews, 350 Wikibooks/Wikijunior, and 320 Wikivoyage rows. Unicode normalization, trimming and transliteration are disabled. The playground uses twelve evenly spaced positions in the retained alignment and row 380 as a short familiar example. [Official archive](https://dl.fbaipublicfiles.com/nllb/flores200_dataset.tar.gz)

The translations are publisher-aligned. We spot-checked row 380 in English, Hindi and Tamil for the shared photosynthesis and shade propositions. This is a corpus-based comparison and we have not independently reviewed the accuracy of all translations.

## Tokenizers

| Encoding | Ordinary ranks | Configured special tokens | ID-space upper bound (exclusive) |
| --- | ---: | ---: | ---: |
| `r50k_base` | 50,256 | 1 | 50,257 |
| `cl100k_base` | 100,256 | 5 | 100,277 |
| `o200k_base` | 199,998 | 2 | 200,019 |

Each encoding uses byte-level BPE with its own pretokenization expression and vocabulary. The pipeline runs Python tiktoken 0.12.0 at git revision `97e49cbadd500b5cc9dbb51a486f0b42e6701bee`. The browser uses tiktoken WASM package 1.0.22 from repository revision `4c8b748e07992c00386f3180af5c574b27b65139`. Both use ordinary text mode without message framing or special recognition. Frontend tests compare counts, IDs and exact decoded bytes with the Python fixtures for all three encodings. Incomplete UTF-8 tokens use hex. [Exact encoding configuration](https://github.com/openai/tiktoken/blob/97e49cbadd500b5cc9dbb51a486f0b42e6701bee/tiktoken_ext/openai_public.py) · [WASM upstream](https://github.com/dqbd/tiktoken/tree/4c8b748e07992c00386f3180af5c574b27b65139)

## Definitions and assumptions

- **Unit counts.** A Unicode scalar value counts as one code point. UTF-8 length counts bytes. Python regex 2025.11.3 and browser `Intl.Segmenter` report extended grapheme clusters. Unicode engine versions may differ on some inputs.
- **Aggregate ratio.** Divide aligned total language tokens by aligned total baseline tokens. Ratio one indicates equal totals. Relative overhead is `100 × (ratio − 1)`.
- **Sentence statistics.** Divide the counts within each aligned pair. Zero baseline pairs are excluded from the sentence-ratio distribution and recorded by its sample count. An all-zero baseline produces an undefined aggregate ratio. Report the mean, median, linearly interpolated P10, P25, P75 and P90, and the interquartile range `P75 − P25`.
- **Estimated price.** Multiply unrounded mean tokens per sentence by sentences per request, requests and the price per million input tokens. Workload estimates exclude framing, messages, output, caching, system instructions, reasoning, tools, discounts and currency conversion.
- **Context.** Divide available input tokens by the corpus mean and round down for whole-sentence counts. Relative capacity compares unrounded means. Sample usage uses the exact tokens for the selected retained row.
- **Encoding changes.** Compare absolute token totals, rank and aggregate ratios separately. The same baseline language is re-encoded for each absolute and relative comparison.

The sample consists of professionally translated written text. It does not represent conversation, code-switching, speech, transliteration, all regional variants or all prompt domains. The observed percentiles describe the corpus. They are not confidence intervals. Script and family labels are descriptive. Tokenizer length does not establish task quality, latency, energy use or discrimination.

## Reproducibility and reuse

Run `python -m pip install -r research/requirements.txt` and `python research/benchmark.py`. The processed file publishes raw count vectors, summary statistics, language metadata, source domains, exact vocabulary checksums, excluded row IDs and article URLs. Excerpts retain source attribution and are shared under CC BY-SA 4.0. [Processed JSON](../public/benchmarks/flores200-devtest.json) · [License](https://creativecommons.org/licenses/by-sa/4.0/)
