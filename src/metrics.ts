export function divide(numerator: number, denominator: number) {
  return denominator ? numerator / denominator : null
}

export const sum = (values: number[]) => values.reduce((total, value) => total + value, 0)
export const mean = (values: number[]) => divide(sum(values), values.length)

export function percentile(sorted: number[], p: number): number | null {
  if (!sorted.length) return null
  const offset = (sorted.length - 1) * p
  const index = Math.floor(offset)
  return sorted[index] + (sorted[Math.ceil(offset)] - sorted[index]) * (offset - index)
}

export function ratioStats(counts: number[], baseline: number[]) {
  const ratios = counts.flatMap((count, index) => {
    const ratio = divide(count, baseline[index])
    return ratio === null ? [] : [ratio]
  }).sort((a, b) => a - b)
  const p25 = percentile(ratios, .25)
  const p75 = percentile(ratios, .75)
  return {
    aggregate: divide(sum(counts), sum(baseline)),
    ratioMean: mean(ratios),
    ratioMedian: percentile(ratios, .5),
    p10: percentile(ratios, .1), p25, p75, p90: percentile(ratios, .9),
    iqr: p25 === null || p75 === null ? null : p75 - p25,
    ratioN: ratios.length,
  }
}

export function estimateCost(tokens: number, price: number) {
  return tokens * price / 1_000_000
}

export function workload(average: number, sentences: number, requests: number, days: number, months: number, price: number) {
  const perRequest = average * sentences
  const daily = perRequest * requests
  const monthly = daily * days
  const annual = monthly * months
  return {
    perRequest, daily, monthly, annual,
    dailyCost: estimateCost(daily, price), monthlyCost: estimateCost(monthly, price), annualCost: estimateCost(annual, price),
  }
}

export const number = (value: number, maximumFractionDigits = 0) =>
  new Intl.NumberFormat('en', { maximumFractionDigits }).format(value)

export const ratio = (value: number | null) => value === null ? '—' : value.toFixed(2) + '×'
export const percent = (value: number | null) => value === null ? '—' : (value * 100).toFixed(1) + '%'
export const signed = (value: number, decimals = 1) => (value > 0 ? '+' : '') + number(value, decimals)

export function money(value: number, currency: string, digits = 2) {
  const amount = new Intl.NumberFormat('en', { minimumFractionDigits: digits, maximumFractionDigits: digits }).format(value)
  return (currency.trim() || 'USD') + ' ' + amount
}

export function textStats(text: string) {
  const graphemes = typeof Intl.Segmenter === 'function'
    ? Array.from(new Intl.Segmenter(undefined, { granularity: 'grapheme' }).segment(text)).length : null
  return { bytes: new TextEncoder().encode(text).length, codePoints: Array.from(text).length, graphemes }
}

const decoder = new TextDecoder('utf-8', { fatal: true, ignoreBOM: true })

export function decodeToken(hex: string): string | null {
  try {
    return decoder.decode(Uint8Array.from(hex.match(/../g) ?? [], value => parseInt(value, 16)))
  } catch {
    return null
  }
}

export function byteLabel(hex: string) {
  return hex.toUpperCase().match(/../g)?.join(' ') ?? ''
}

export function visibleToken(text: string) {
  return text.replace(/[ \t\n\r\u200b\u200c\ufeff]|\u200d/gu, character => ({
    ' ': '·', '\t': '⇥', '\n': '↵', '\r': '␍', '\u200b': '⟨ZWSP⟩', '\u200c': '⟨ZWNJ⟩',
    '\u200d': '⟨ZWJ⟩', '\ufeff': '⟨BOM⟩',
  })[character] ?? character)
}
