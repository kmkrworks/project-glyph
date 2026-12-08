# GLYPH launch materials

## LinkedIn draft

How many AI tokens does the same idea take in Tamil and English?

I built **GLYPH — The AI Language Tax** to make the difference visible. Pick an aligned sentence, switch encodings, and inspect the bytes inside each token. A benchmark and two simulators show what the counts can mean for input cost and context capacity.

Across 1,011 aligned FLORES-200 rows, Tamil used 15.54× the English token count under `r50k_base` and 1.98× under `o200k_base`. In that same `o200k_base` benchmark, Lao used 8.23× the English total. These figures describe the corpus and encodings measured.

Try your language at https://kmkrworks.github.io/project-glyph/. The benchmark and implementation are open source at https://github.com/kmkrworks/project-glyph.

## Demo video script · approximately 40 seconds

| Time | Screen | Voiceover |
| --- | --- | --- |
| 0–5s | GLYPH home and hero chart | “Does the same idea use the same number of AI tokens in every language?” |
| 5–12s | Inspect the default English, Hindi and Tamil example | “This aligned example uses 16 English tokens, 26 Hindi tokens and 36 Tamil tokens under `o200k_base`.” |
| 12–18s | Open the Tamil token inspector and select a token | “You can inspect every token, down to the exact bytes.” |
| 18–24s | Switch to `r50k_base`, then return to `o200k_base` | “Switch the encoding and the counts change, even though the translations stay the same.” |
| 24–33s | Set the workload to 100,000 requests each day and change the input price | “Use the same benchmark to estimate input cost for your workload.” |
| 33–40s | Show the leaderboard and application URL | “Across 1,011 aligned sentences, Lao used 8.23 times the English token count under `o200k_base`. Explore your language with GLYPH.” |

## Social assets

- [Open Graph preview](../public/assets/social-preview.png)
- [Square benchmark card](assets/tamil-benchmark-card.png)
- [GLYPH mark](../public/assets/glyph.svg)
- [Desktop screenshot](assets/desktop.png) and [mobile screenshot](assets/mobile.png)

**Project description**  
GLYPH measures multilingual AI tokenization with aligned translations, client-side token inspection and reproducible cost and context simulations.

**GitHub description**  
GLYPH — The AI Language Tax. An open, reproducible multilingual tokenization benchmark and interactive explorer.
