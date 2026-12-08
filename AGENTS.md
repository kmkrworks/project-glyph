# Project conventions

- Keep `src/` browser-only. Never send or store custom text outside in-memory browser state. Keep user input out of URLs, analytics, logs and external requests.
- Preserve real byte boundaries. Tokenize as ordinary text and use strict UTF-8 for individual tokens. Represent invalid fragments as hex.
- Use `research/benchmark.py` to regenerate benchmark JSON and authoritative browser fixtures. Preserve archive checks, original row IDs and the cross-language intersection. Review exclusions and benchmark changes together.
- Keep benchmark claims tied to an encoding, dataset, metric and sample size. Keep simulated workload assumptions explicit.
- Run `npm run lint`, `npm test`, `npm run build`, Playwright and the Python integrity tests before releasing behavior or benchmark changes.
- Treat GitHub Pages as a static deployment. Keep pricing configurable and assets local to the host.
