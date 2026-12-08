"""Build the static benchmark and authoritative browser parity fixtures."""
from __future__ import annotations

import csv
import hashlib
import io
import json
import math
from collections import Counter
from importlib.metadata import version
from pathlib import Path
import statistics
import tarfile
from urllib.request import urlopen

import regex
import tiktoken

ROOT = Path(__file__).resolve().parents[1]
ARCHIVE_URL = "https://dl.fbaipublicfiles.com/nllb/flores200_dataset.tar.gz"
ARCHIVE_SHA = "b8b0b76783024b85797e5cc75064eb83fc5288b41e9654dabc7be6ae944011f6"
FLORES = "https://github.com/facebookresearch/flores/blob/a6c830c6e1051fb4ac1a44b32358f00463f332bd/flores200/README.md"
LICENSE = "https://creativecommons.org/licenses/by-sa/4.0/"
REF = "97e49cbadd500b5cc9dbb51a486f0b42e6701bee"
ENCODINGS = ("r50k_base", "cl100k_base", "o200k_base")
VOCAB_HASHES = {
    "r50k_base": "306cd27f03c1a714eca7108e03d66b7dc042abe8c258b44c199a7ed9838dd930",
    "cl100k_base": "223921b76ee99bde995b7ff738513eef100fb51d18c93597a113bcffe865b2a7",
    "o200k_base": "446a9538cb6c348e3516120d7c08b09f57c36495e2acfffe59a5bf8b0cfb1a2d",
}
MODELS = {"r50k_base": "GPT-3 (davinci)", "cl100k_base": "GPT-4 and GPT-3.5 Turbo", "o200k_base": "GPT-4o and GPT-4o mini"}
N = 1012
ENGLISH = "eng_Latn"
FEATURED = ("eng_Latn", "hin_Deva", "tam_Taml")
DEFAULT_EXAMPLE = (2 * 4 + 1) * N // 24


def verified_archive() -> bytes:
    cache = ROOT / ".cache" / "flores200_dataset.tar.gz"
    data = cache.read_bytes() if cache.exists() else b""
    if hashlib.sha256(data).hexdigest() != ARCHIVE_SHA:
        with urlopen(ARCHIVE_URL, timeout=90) as response:
            data = response.read()
        if hashlib.sha256(data).hexdigest() != ARCHIVE_SHA:
            raise ValueError("FLORES archive does not match its expected SHA-256")
        cache.parent.mkdir(parents=True, exist_ok=True)
        cache.write_bytes(data)
    return data


def invalid_rows(name: str, rows: list[str]) -> list[int]:
    if len(rows) != N:
        raise ValueError(f"{name}: expected {N} aligned rows, found {len(rows)}")
    return [i for i, row in enumerate(rows) if not row.strip() or "\ufffd" in row or "\x00" in row]


def read_corpus(languages):
    with tarfile.open(fileobj=io.BytesIO(verified_archive()), mode="r:gz") as archive:
        def lines(path):
            item = archive.extractfile(f"./flores200_dataset/{path}")
            if item is None:
                raise ValueError(f"Missing archive member {path}")
            return item.read().decode("utf-8").removesuffix("\n").split("\n")

        metadata = list(csv.DictReader(lines("metadata_devtest.tsv"), delimiter="\t"))
        if len(metadata) != N or any(not row["URL"] or not row["domain"] for row in metadata):
            raise ValueError("Invalid aligned metadata")
        corpus = {}
        excluded = {}
        for language in languages:
            code = language["id"]
            rows = lines(f"devtest/{code}.devtest")
            for index in invalid_rows(code, rows):
                excluded.setdefault(index, []).append(code)
            corpus[code] = rows
    indices = [i for i in range(N) if i not in excluded]
    return ({code: [rows[i] for i in indices] for code, rows in corpus.items()},
            [metadata[i] | {"id": i + 1} for i in indices],
            [dict(id=i+1, languages=excluded[i], reason="Empty or contains a replacement or NUL character")
             for i in sorted(excluded)])


def percentile(sorted_values, probability):
    offset = (len(sorted_values) - 1) * probability
    index = math.floor(offset)
    return sorted_values[index] + (sorted_values[math.ceil(offset)] - sorted_values[index]) * (offset - index)


def statistics_for(tokens, baseline):
    if len(tokens) != len(baseline):
        raise ValueError("Ratios require aligned vectors")
    ratios = sorted(count / base for count, base in zip(tokens, baseline) if base)
    summary = {"n": len(tokens), "total": sum(tokens), "mean": statistics.mean(tokens), "median": statistics.median(tokens)}
    summary["aggregate"] = sum(tokens) / sum(baseline) if sum(baseline) else None
    summary["ratioN"] = len(ratios)
    summary["ratioMean"] = statistics.mean(ratios) if ratios else None
    summary["ratioMedian"] = statistics.median(ratios) if ratios else None
    for label, point in [("p10", .1), ("p25", .25), ("p75", .75), ("p90", .9)]:
        summary[label] = percentile(ratios, point) if ratios else None
    summary["iqr"] = summary["p75"] - summary["p25"] if ratios else None
    return summary


def write_json(path, data):
    target = ROOT / path
    target.parent.mkdir(parents=True, exist_ok=True)
    target.write_bytes((json.dumps(data, ensure_ascii=False, separators=(",", ":"), allow_nan=False) + "\n").encode("utf-8"))


def token_details(encoding, text):
    return [[int(token), encoding.decode_single_token_bytes(token).hex()] for token in encoding.encode_ordinary(text)]


def findings_for(summary, languages):
    old, middle, new = ENCODINGS
    name = {item["id"]: item["name"] for item in languages}
    latest = summary[new]
    highest = max(latest, key=lambda code: latest[code]["aggregate"])
    lowest = min(latest, key=lambda code: latest[code]["aggregate"])
    tamil = "tam_Taml"
    english = ENGLISH
    old_tamil, new_tamil = summary[old][tamil], latest[tamil]
    old_en, new_en = summary[old][english], latest[english]
    variation = max(latest, key=lambda code: latest[code]["p90"] - latest[code]["p10"])
    ranges = latest[variation]
    indian = [item["id"] for item in languages if item["india"] and item["id"] != english]
    greatest = max(indian, key=lambda code: 1 - latest[code]["total"]/summary[old][code]["total"])
    reduction = 1 - latest[greatest]["total"]/summary[old][greatest]["total"]
    ranks = {key: sorted(summary[key], key=lambda code: -summary[key][code]["aggregate"]) for key in ENCODINGS}
    shift = max(name, key=lambda code: abs(ranks[old].index(code) - ranks[new].index(code)))
    results = [
        [f"{name[highest]} used the most tokens", f"{latest[highest]['aggregate']:.2f}× English by total token count under {new}, the largest ratio among the {len(name)} benchmarked varieties."],
        [f"{name[lowest]} used the fewest tokens", f"{latest[lowest]['aggregate']:.2f}× English under {new}. The ranking depends on the selected text and encoding."],
        ["Tamil’s relative overhead narrowed", f"Tamil moved from {old_tamil['aggregate']:.2f}× English under {old} to {summary[middle][tamil]['aggregate']:.2f}× under {middle} and {new_tamil['aggregate']:.2f}× under {new}. The ratios use each encoding’s own English total."],
        ["The English baseline also changed", f"English used {old_en['total']:,} tokens under {old} and {new_en['total']:,} under {new}, a {(1 - new_en['total']/old_en['total']):.1%} reduction in total tokens."],
        [f"Individual {name[variation]} sentences varied", f"The 10th–90th percentile range under {new} was {ranges['p10']:.2f}–{ranges['p90']:.2f}× the aligned English sentence count. This describes the observed sample."],
        [f"{name[greatest]} had the largest reduction in the India view", f"Among the {len(indian)} non-English varieties in the India view, {name[greatest]} had the largest total-token reduction between {old} and {new} ({reduction:.1%})."],
        [f"{name[shift]} moved in the ranking", f"It ranked {ranks[old].index(shift) + 1} by aggregate overhead under {old} and {ranks[new].index(shift) + 1} under {new}, with rank 1 indicating the most tokens."],
    ]
    return [dict(title=title, description=description) for title, description in results]


def main():
    with (ROOT / "research/languages.tsv").open(encoding="utf-8", newline="") as stream:
        languages = list(csv.DictReader(stream, delimiter="\t"))
    for language in languages:
        language["india"] = language["india"] == "1"
    if len({row["id"] for row in languages}) != len(languages):
        raise ValueError("Duplicate language IDs")
    corpus, metadata, exclusions = read_corpus(languages)
    size = len(metadata)
    featured_index = next(i for i, row in enumerate(metadata) if row["id"] == DEFAULT_EXAMPLE + 1)
    encodings = {key: tiktoken.get_encoding(key) for key in ENCODINGS}
    counts = {key: {code: [len(enc.encode_ordinary(text)) for text in rows] for code, rows in corpus.items()} for key, enc in encodings.items()}
    text_metrics = {
        code: dict(
            bytes=[len(text.encode("utf-8")) for text in rows],
            codePoints=[len(text) for text in rows],
            graphemes=[len(regex.findall(r"\X", text)) for text in rows],
        ) for code, rows in corpus.items()
    }
    summary = {
        key: {
            code: statistics_for(vector, counts[key][ENGLISH]) |
            {f"mean{measure[0].upper()}{measure[1:]}": statistics.mean(values) for measure, values in text_metrics[code].items()}
            for code, vector in languages_counts.items()
        }
        for key, languages_counts in counts.items()
    }
    indices = sorted({(2 * index + 1) * size // 24 for index in range(12)} | {featured_index})
    samples = [dict(id=metadata[index]["id"], source=metadata[index]["URL"], texts={code: rows[index] for code, rows in corpus.items()}) for index in indices]
    featured = {
        "example": DEFAULT_EXAMPLE + 1,
        "texts": {code: corpus[code][featured_index] for code in FEATURED},
        "tokens": {code: token_details(encodings["o200k_base"], corpus[code][featured_index]) for code in FEATURED},
        "counts": {key: {code: vector[featured_index] for code, vector in vectors.items()} for key, vectors in counts.items()},
    }
    provenance = dict(
        dataset="FLORES-200", split="devtest", sentences=size, originalSentences=N, url=FLORES,
        license="CC BY-SA 4.0", licenseUrl=LICENSE, archive=ARCHIVE_URL, sha256=ARCHIVE_SHA,
        preprocessing="Strict UTF-8 decoding. Removed LF record separators. No Unicode normalization or text changes.",
        duplicates={code: len(rows)-len(set(rows)) for code, rows in corpus.items() if len(rows)!=len(set(rows))},
        exclusions=exclusions, domainCounts=dict(Counter(row["domain"] for row in metadata)),
        encodingMetadata=[
            dict(id=key, algorithm="Byte-level BPE", ordinaryRanks=len(enc.token_byte_values()),
                 specialTokens=len(enc.special_tokens_set), idSpace=enc.n_vocab, vocabularySha256=VOCAB_HASHES[key],
                 revision=REF, source=f"https://github.com/openai/tiktoken/blob/{REF}/tiktoken_ext/openai_public.py",
                 license="MIT", executionVersion=version("tiktoken"), exampleModels=MODELS[key])
            for key, enc in encodings.items()
        ],
        graphemeEngine=f"regex {version('regex')}",
        sampleSelection="Twelve evenly spaced retained devtest row midpoints, plus a short default example on a familiar subject.",
    )
    write_json("src/generated/overview.json", dict(languages=languages, featured=featured,
               findings=findings_for(summary, languages), **provenance))
    write_json("public/benchmarks/examples.json", samples)
    write_json("public/benchmarks/flores200-devtest.json", dict(
        provenance=provenance, languages=languages, summary=summary, counts=counts, textMetrics=text_metrics,
        alignedRows=[dict(id=row["id"], domain=row["domain"], source=row["URL"]) for row in metadata]))
    fixtures = ["", "  \t  line one\r\nline two\n   ", "\ufeffZ\u200b", "Q?'️", "<|endoftext|><|endofprompt|><|fim_prefix|>",
                "Cafe\u0301 café • 👩🏾‍🔬 🏳️‍🌈", "AI भाषा தமிழ் العربية हिन्दी 日本語 １２۳", "hello தமிழ் " * 300]
    fixtures.extend(corpus[code][featured_index] for code in ("eng_Latn","tam_Taml","hin_Deva","tel_Telu","kan_Knda",
                    "mal_Mlym","ben_Beng","arb_Arab","zho_Hans","jpn_Jpan","kor_Hang","tha_Thai"))
    write_json("tests/fixtures/parity.json", [
        dict(encoding=key, text=text, tokens=token_details(enc, text))
        for key, enc in encodings.items() for text in fixtures
    ])
    print(f"Generated {len(languages)} languages × {size} aligned rows × {len(encodings)} encodings.")
    print("Excluded rows:", exclusions)
    print("Identical text on distinct aligned rows retained:", provenance["duplicates"])
    for code in FEATURED:
        print(f"{code}: {counts['o200k_base'][code][featured_index]} tokens (default example)")
    for finding in findings_for(summary, languages):
        print(finding["description"])


if __name__ == "__main__":
    main()
