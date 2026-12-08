# Findings on FLORES-200 devtest

All findings use 1,011 shared rows for each of 63 language varieties. English is the baseline. Token totals cover ordinary text only. [Processed benchmark](../public/benchmarks/flores200-devtest.json)

| Observation | Evidence |
| --- | --- |
| Lao had the highest count under `o200k_base`. | 220,987 Lao tokens / 26,845 English tokens = **8.23×** by aggregate count. |
| English had the lowest count under `o200k_base` among this selection. | 26,845 tokens and **1.00×** by aggregate count. |
| Tamil’s aggregate overhead narrowed across the three encodings. | **15.54×** under `r50k_base`, **7.65×** under `cl100k_base`, **1.98×** under `o200k_base`. |
| Tamil had the largest total-token reduction among the 14 non-English varieties in the India view. | **419,875 → 53,159** tokens (**87.3% less**) from `r50k_base` to `o200k_base`. |
| The English total also changed. | **27,014 → 26,845** tokens (**0.6% less**) from `r50k_base` to `o200k_base`. |
| Lao showed wide sentence-level variation under `o200k_base`. | The observed P10–P90 range was **6.21–10.62×** against paired English rows. |
| Simplified Mandarin moved 26 positions in the count ranking. | It moved from **34th** under `r50k_base` to **60th** under `o200k_base`, counting downward from most tokens. |

The findings describe measured length on this corpus. Applying these patterns to another domain requires a separate benchmark.
