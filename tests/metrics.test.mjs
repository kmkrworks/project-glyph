import assert from 'node:assert/strict'
import test from 'node:test'
import { readFileSync } from 'node:fs'
import { get_encoding } from 'tiktoken'
import { byteLabel, decodeToken, divide, percentile, ratioStats, textStats, visibleToken, workload } from '../src/metrics.ts'
import { readTokens } from '../src/tokenizer-adapter.ts'

const fixtures = JSON.parse(readFileSync(new URL('./fixtures/parity.json', import.meta.url), 'utf8'))
const data = JSON.parse(readFileSync(new URL('../public/benchmarks/flores200-devtest.json', import.meta.url), 'utf8'))

test('aggregate ratio is distinct from the mean of aligned sentence ratios', () => {
  const stats = ratioStats([10, 10], [2, 10])
  assert.equal(stats.aggregate, 20 / 12)
  assert.equal(stats.ratioMean, 3)
  assert.equal(stats.p10, 1.4)
  assert.equal(stats.p90, 4.6)
  assert.equal(stats.iqr, 2)
  assert.equal(divide(1, 0), null)
  assert.equal(ratioStats([8], [0]).aggregate, null)
  assert.equal(ratioStats([8], [0]).ratioN, 0)
  assert.equal(percentile([], .5), null)
})

test('workload keeps fractional expected token counts through cost calculations', () => {
  assert.deepEqual(workload(9.25, 2, 1000, 30, 12, 2), {
    perRequest: 18.5, daily: 18500, monthly: 555000, annual: 6660000,
    dailyCost: .037, monthlyCost: 1.11, annualCost: 13.32,
  })
})

test('byte fragments, marks and combining characters are represented accurately', () => {
  assert.deepEqual(textStats('e\u0301👍🏽'), { bytes: 11, codePoints: 4, graphemes: 2 })
  assert.equal(decodeToken('f09f'), null)
  assert.equal(decodeToken('efbbbf'), '\ufeff')
  assert.equal(byteLabel('f09f'), 'F0 9F')
  assert.equal(visibleToken(' \t\n\u200d'), '·⇥↵⟨ZWJ⟩')
})

test('all encoders reproduce authoritative fixtures byte for byte', () => {
  for (const encoding of Object.keys(data.counts)) {
    const core = get_encoding(encoding)
    try {
      for (const fixture of fixtures.filter(item => item.encoding === encoding)) {
        assert.deepEqual(readTokens(core, fixture.text), fixture.tokens, encoding + ' · ' + fixture.text.slice(0, 30))
        assert.equal(Buffer.from(fixture.tokens.map(([, hex]) => hex).join(''), 'hex').toString(), fixture.text)
      }
    } finally {
      core.free()
    }
  }
})

test('Python and browser aggregate and distribution statistics agree for every benchmarked pair against English', () => {
  for (const [encoding, counts] of Object.entries(data.counts)) {
    for (const [id, entries] of Object.entries(counts)) {
      const stats = ratioStats(entries, counts.eng_Latn)
      const expected = data.summary[encoding][id]
      for (const [metric, value] of Object.entries(stats)) {
        assert.ok(Math.abs(expected[metric] - value) < 1e-12, encoding + ' / ' + id + ' / ' + metric)
      }
    }
  }
})
