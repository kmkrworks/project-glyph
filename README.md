# GLYPH — The AI Language Tax

**Same meaning. Different languages. Different costs.**

Two translations of the same sentence can occupy different amounts of an AI model’s token budget. GLYPH lets you inspect those tokens and measure how much the difference matters for input costs and context capacity.

[Open GLYPH](https://kmkrworks.github.io/project-glyph/) · [Methodology](docs/methodology.md) · [Findings](docs/findings.md) · [Implementation report](docs/implementation-report.md)

![GLYPH desktop screenshot with an interactive English, Hindi and Tamil token comparison](docs/assets/desktop.png)

## Explore

- Compare up to six translations and inspect token IDs, exact bytes, UTF-8 fragments and grapheme counts. The browser processes custom text in a worker.
- Explore 63 language varieties across 1,011 aligned FLORES-200 devtest rows. Switch the baseline, filter by metadata or source domain, and see sentence-level distributions.
- Compare `r50k_base`, `cl100k_base` and `o200k_base` in a heatmap and explore the results for languages of India.
- Simulate token-based workloads and context budgets. Share aligned examples and benchmark summaries as links, text, or PNG.

## Run locally

Node.js 22.12+ is required. CI uses Node.js 24 and Python 3.13.

```sh
npm ci
npm run dev
```

## Reproduce and test

```sh
python -m pip install -r research/requirements.txt
python research/benchmark.py
python -m unittest discover -s research -v
npm run lint
npm test
npm run build
npx playwright install chromium
npm run test:e2e
```

The pipeline checks the upstream archive’s SHA-256, reads the aligned devtest split, and generates the public JSON, featured examples and reference token fixtures. See the [language allowlist](research/languages.tsv) and [methodology](docs/methodology.md).

## Architecture and contribution

The application is a React and TypeScript static bundle built with Vite. Python tiktoken produces the benchmark and reference fixtures. The browser only requests corpus statistics near the benchmark view and loads tokenizer assets on demand. Static hosting requires no API keys, database or paid AI services. Contributions should keep benchmark measurements reproducible and preserve tokenizer parity. [Architecture](docs/architecture.md) · [Adding data or an encoding](docs/architecture.md#extending-the-benchmark) · [Deployment](docs/deployment.md)

FLORES-200 mostly uses English source text. Reported ratios depend on its domains, translations, scripts, and selected encodings. Simulated costs are input-token estimates using an entered price.

## License and attribution

Original code is [MIT](LICENSE). The FLORES-200 excerpts and benchmark data are accompanied by [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0/) attribution to the [FLORES-200 project](https://github.com/facebookresearch/flores/tree/main/flores200). Dependencies and font assets retain their upstream terms. [Third-party notices](public/notices/README.txt)
