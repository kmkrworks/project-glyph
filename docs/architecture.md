# Architecture

GLYPH is a static Vite, React and TypeScript application with a separate Python benchmark pipeline. The primary route uses anchors so the same build works on a project subpath on GitHub Pages. Research logic lives in `research/benchmark.py` and `src/metrics.ts`. The benchmark integrity suite checks agreement across both implementations.

The initial bundle contains typed metadata and a featured sample with reference token bytes. Aligned examples and the larger count vectors are separate JSON assets. The application requests the leaderboard vectors near the benchmark section or when a relevant anchor opens. The corpus is measured during artifact generation.

The browser worker loads one encoding on demand using a lazy import and a shared WASM instance. Its adapter returns pairs of integer token ID and raw hex. Request IDs and abort handling discard stale results while the user changes modes, encodings or text. Input is bounded to 4,000 UTF-16 code units per slot and six slots. The client renders ordinary React text, including strings resembling HTML or special tokens. Only a theme preference is stored in local storage.

The Canvas API exports PNGs using the same numerical results the interface displays. Custom exports exclude user text. Share links validate the encoding, language codes and example IDs against the known corpus.

## Extending the benchmark

### Add an encoding

1. Choose a discrete upstream artifact. Record the repository revision, full license, configuration flags and asset checksums.
2. Add its reference adapter in the Python pipeline and a lazy browser loader that produces the same token ID and byte tuples in ordinary mode.
3. Generate the corpus results and parity fixtures. Test model-specific whitespace rules and treatment of special-token-like strings before publishing.
4. Add the identifier to the application’s encoding data and comparison views. Keep historical model mappings separate from the measured identifier.

### Add a corpus

1. Check provenance, age, text license, translation quality and split alignment. Pin a reproducible artifact and document its acquisition.
2. Make a separate corpus configuration and aligned vectors. Keep original row and language IDs, and declare all exclusions and preprocessing.
3. Generate the same output schema and enable a dataset selector. Preserve a fixed row intersection for each displayed comparison.
4. Update licenses, findings and tests. Report corpus-specific estimates with the active dataset and sample size.
