import overview from './generated/overview.json'

export const encodings = ['r50k_base', 'cl100k_base', 'o200k_base'] as const
export type Encoding = typeof encodings[number]
export type Language = typeof overview.languages[number]
export type LanguageID = string
export type RawToken = [id: number, bytes: string]
export type Tokens = Record<LanguageID, RawToken[]>
export type Example = { id: number; source: string; texts: Record<LanguageID, string> }
export type SampleSummary = { n: number; total: number; mean: number; median: number }
export type RatioSummary = {
  aggregate: number | null; ratioMean: number | null; ratioMedian: number | null; p10: number | null
  p25: number | null; p75: number | null; p90: number | null; iqr: number | null; ratioN: number
}
export type BenchmarkSummary = SampleSummary & RatioSummary & {
  meanBytes: number; meanCodePoints: number; meanGraphemes: number
}
export type BenchmarkData = {
  summary: Record<Encoding, Record<LanguageID, BenchmarkSummary>>
  counts: Record<Encoding, Record<LanguageID, number[]>>
  textMetrics: Record<LanguageID, Record<'bytes' | 'codePoints' | 'graphemes', number[]>>
  alignedRows: { id: number; domain: string; source: string }[]
}

export const languages = overview.languages
export const byLanguage = Object.fromEntries(languages.map(language => [language.id, language]))
export const ENGLISH = 'eng_Latn'
export const TAMIL = 'tam_Taml'
export const HINDI = 'hin_Deva'
export const DEFAULT_LANGUAGES = [ENGLISH, HINDI, TAMIL]
export const DEFAULT_ENCODING: Encoding = 'o200k_base'
export const MAX_TEXT = 4_000
export const MAX_LANGUAGES = 6
export const REPO = 'https://github.com/kmkrworks/project-glyph'
export const dataset = overview
export const featured = { ...overview.featured, tokens: overview.featured.tokens as unknown as Tokens }
export const benchmarkFile = import.meta.env.BASE_URL + 'benchmarks/flores200-devtest.json'
export const examplesFile = import.meta.env.BASE_URL + 'benchmarks/examples.json'

export function isEncoding(value: string | null): value is Encoding {
  return encodings.some(encoding => encoding === value)
}

export function isLanguage(value: string | null): value is LanguageID {
  return value !== null && Object.hasOwn(byLanguage, value)
}

export async function getJSON<T>(url: string): Promise<T> {
  const response = await fetch(url)
  if (!response.ok) throw new Error('The data could not be loaded. Please try again.')
  return response.json() as Promise<T>
}
