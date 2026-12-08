# GLYPH implementation report

## Delivered

GLYPH is a public static web application for measuring multilingual tokenization. It includes a live aligned-text playground, a byte-level token inspector, a filterable benchmark with sentence-level distributions, an encoding heatmap, an encoding comparison, a dedicated India view, cost and context simulations, result sharing, a downloadable corpus report, and an in-app methodology. The repository also contains the research pipeline, validation suite and launch materials.

React, TypeScript and Vite provide the frontend. Python tiktoken provides authoritative measurements and test fixtures. A WASM adapter runs in a browser worker for custom text and controls the size of input. This design keeps text processing private and supports static hosting at an estimated **USD 0 per month** in mandatory recurring infrastructure costs under GitHub Pages’ public-repository limits.

## Benchmark

The original FLORES-200 devtest archive provides shared alignment, geographic and script coverage, and reproducible access under CC BY-SA 4.0. GLYPH benchmarks 63 language varieties on 1,011 aligned rows per variety after excluding row 520 across the corpus. Each row is run through `r50k_base`, `cl100k_base` and `o200k_base`, for 191,079 language–sentence–encoding measurements.

Under `o200k_base`, the corpus totals were 26,845 tokens for English, 53,159 for Tamil and 220,987 for Lao. Tamil used 1.98× the English token count under `o200k_base` and 15.54× under `r50k_base`. Lao used 8.23× under `o200k_base`. [All seven findings](findings.md) · [Language list](../research/languages.tsv)

## Verification

- Five Node tests, three Python tests and seven Chromium end-to-end tests passed. The browser worker matched all 60 Python fixtures for token count, IDs and exact bytes.
- Production build, TypeScript, ESLint and npm audit passed. The repeated benchmark run regenerated all four files byte-for-byte.
- The browser checks cover responsive layout, keyboard focus, custom-text isolation, share exports, URL restoration, benchmark loading recovery and simulator controls. Automated axe checks found no violations in the covered WCAG 2.0 and 2.1 A/AA rules in both themes. This is not a manual accessibility conformance audit.
- Five cold local Chromium runs at 1440×1000 measured a median **568 ms LCP**, **222 kB initial transfer**, and **870 ms** for the first switch to `r50k_base`, including asset initialization and typing debounce. This is loopback lab data without mobile or network throttling. The initial loads made no benchmark-vector or tokenizer-vocabulary request. The production app JavaScript was approximately 94 kB gzipped and CSS 6.7 kB gzipped. [Measurement script](../scripts/measure.mjs)

## Running and reproducing

```sh
npm ci
npm run dev
python -m pip install -r research/requirements.txt
python research/benchmark.py
```

## Limits and follow-up

The application benchmarks three OpenAI encodings on professionally translated written text. Regional coverage is a subset of the available archive. Public benchmark links and PNG cards contain no custom text. Workload estimates use a user-entered rate and account for input tokens only.

Geographic visualization, additional model families, statistical uncertainty intervals, and experiments with code-switching or transliteration are deferred. A next research step is to replicate the test on an independently selected human-translated Indian language corpus and a pinned non-OpenAI tokenizer.

## Release

The release target is [GLYPH on GitHub Pages](https://kmkrworks.github.io/project-glyph/). Deployments are gated by the [verification workflow](https://github.com/kmkrworks/project-glyph/actions/workflows/pages.yml). [Launch copy and assets](launch.md)
