import { BarChart3, Download, Globe2, Search, Table2, TrendingDown } from 'lucide-react'
import { useMemo, useState } from 'react'
import { benchmarkFile, byLanguage, dataset, encodings, ENGLISH, languages, TAMIL, type BenchmarkData, type Encoding } from './data'
import { divide, mean, number, percent, percentile, ratio, ratioStats, signed, sum } from './metrics'
import { Share } from './share'
import { EncodingSelect, LanguageSelect, Select } from './ui'
import type { SelectionProps } from './Playground'

type BenchProps = SelectionProps & { data: BenchmarkData }
const filterOptions = (field: 'family' | 'script' | 'region') => [...new Set(languages.map(language => language[field]))].sort()
const rowsPerPage = 10

function Filter({ value, onChange, name, options }: {
  value: string; onChange: (value: string) => void; name: string; options: string[]
}) {
  return <Select label={name} compact value={value} onChange={onChange}>
    <option value="">All {name.toLowerCase()}</option>
    {options.map(option => <option key={option}>{option}</option>)}
  </Select>
}

function Distribution({ stats, language }: {
  stats: { p10: number | null; p25: number | null; ratioMedian: number | null; p75: number | null; p90: number | null }; language: string
}) {
  const { p10, p25, ratioMedian, p75, p90 } = stats
  if (p10 === null || p25 === null || ratioMedian === null || p75 === null || p90 === null) return null
  const max = Math.max(1, Math.ceil(p90 * 1.12))
  const x = (value: number) => (value / max * 100) + '%'
  return <figure className="distribution">
    <figcaption>{language} sentence-level ratios · 10th to 90th percentile</figcaption>
    <div className="distribution-track" aria-hidden="true">
      <i className="distribution-line" style={{ left: x(p10), right: x(max - p90) }} />
      <i className="distribution-box" style={{ left: x(p25), right: x(max - p75) }} />
      <i className="distribution-median" style={{ left: x(ratioMedian) }} />
      <i className="distribution-baseline" style={{ left: x(1) }} />
    </div>
    <div className="distribution-labels" aria-hidden="true"><span>0×</span><span>{max}×</span></div>
    <p className="source-note">P10 {ratio(p10)} · P25 {ratio(p25)} · Median {ratio(ratioMedian)} · P75 {ratio(p75)} · P90 {ratio(p90)}. Dotted line marks the baseline (1×).</p>
  </figure>
}

export function Leaderboard({ data, encoding, setEncoding, baseline, setBaseline, initialLanguage }: BenchProps & { initialLanguage?: string }) {
  const [search, setSearch] = useState('')
  const [script, setScript] = useState('')
  const [region, setRegion] = useState('')
  const [family, setFamily] = useState('')
  const [domain, setDomain] = useState('')
  const [india, setIndia] = useState(false)
  const [sort, setSort] = useState('ratio-desc')
  const [page, setPage] = useState(0)
  const [detail, setDetail] = useState<string | undefined>(initialLanguage)
  const filter = (set: (value: string) => void) => (value: string) => { set(value); setPage(0) }
  const indices = useMemo(() => domain
    ? data.alignedRows.flatMap((row, index) => row.domain === domain ? [index] : []) : undefined, [data, domain])
  const stats = useMemo(() => {
    const pick = (values: number[]) => indices ? indices.map(index => values[index]) : values
    const base = pick(data.counts[encoding][baseline])
    return Object.fromEntries(languages.map(language => {
      const id = language.id
      const current = data.summary[encoding][id]
      if (!indices && baseline === ENGLISH) return [id, current]
      const values = pick(data.counts[encoding][id])
      if (!indices) return [id, { ...current, ...ratioStats(values, base) }]
      const measures = data.textMetrics[id]
      return [id, { ...ratioStats(values, base), n: values.length, total: sum(values), mean: mean(values) ?? 0,
        median: percentile([...values].sort((a, b) => a - b), .5) ?? 0,
        meanBytes: mean(pick(measures.bytes)) ?? 0, meanCodePoints: mean(pick(measures.codePoints)) ?? 0,
        meanGraphemes: mean(pick(measures.graphemes)) ?? 0 }]
    }))
  }, [data, encoding, baseline, indices])
  const improvement = (id: string) => {
    const [older, , newer] = encodings
    const pickSum = (name: Encoding) => indices
      ? sum(indices.map(index => data.counts[name][id][index])) : data.summary[name][id].total
    return 1 - (divide(pickSum(newer), pickSum(older)) ?? 1)
  }
  const filtered = languages.filter(language => {
    const keyword = search.trim().toLocaleLowerCase()
    return (!india || language.india) && (!script || script === language.script)
      && (!region || region === language.region) && (!family || family === language.family)
      && [language.name, language.native, language.id].some(value => value.toLocaleLowerCase().includes(keyword))
  }).sort((a, b) => {
    const difference = sort === 'improvement' ? improvement(b.id) - improvement(a.id)
      : sort === 'total-desc' ? stats[b.id].total - stats[a.id].total
        : sort === 'total-asc' ? stats[a.id].total - stats[b.id].total
          : sort === 'ratio-desc' ? (stats[b.id].aggregate ?? 0) - (stats[a.id].aggregate ?? 0)
            : sort === 'ratio-asc' ? (stats[a.id].aggregate ?? 0) - (stats[b.id].aggregate ?? 0) : 0
    return difference || a.name.localeCompare(b.name)
  })
  const count = filtered.length
  const maxPage = Math.max(0, Math.ceil(count / rowsPerPage) - 1)
  const offset = Math.min(page, maxPage) * rowsPerPage
  const max = Math.max(1, ...filtered.map(({ id }) => stats[id].aggregate ?? 0))
  const focused = detail && filtered.some(language => language.id === detail) ? detail : undefined
  const focusedStats = focused ? stats[focused] : undefined
  const showDetails = (id: string) => setDetail(current => current === id ? undefined : id)

  return <div className="panel bench-panel">
    <div className="panel-top">
      <div className="segmented" aria-label="Language scope">
        <button type="button" aria-pressed={!india} onClick={() => { setIndia(false); setPage(0) }}><Globe2 size={15} /> All languages</button>
        <button type="button" aria-pressed={india} onClick={() => { setIndia(true); setPage(0) }}>Languages of India</button>
      </div>
      <a className="button secondary small" href={benchmarkFile} download><Download size={15} /> Download data</a>
    </div>
    <div className="bench-controls">
      <label className="search-field"><Search size={17} /><span className="sr-only">Search languages</span>
        <input type="search" placeholder="Search languages…" value={search} onChange={event => filter(setSearch)(event.target.value)} />
      </label>
      <EncodingSelect compact value={encoding} onChange={next => { setEncoding(next); setPage(0) }} />
      <Select label="Benchmark baseline" compact value={baseline} onChange={next => { setBaseline(next); setPage(0) }}>
        {languages.map(language => <option key={language.id} value={language.id}>{language.name} baseline</option>)}
      </Select>
      <Select label="Sort languages" compact value={sort} onChange={filter(setSort)}>
        <option value="ratio-desc">Highest ratio</option><option value="ratio-asc">Lowest ratio</option>
        <option value="total-desc">Most tokens</option><option value="total-asc">Fewest tokens</option>
        <option value="alpha">Alphabetical</option><option value="improvement">Largest r50k → o200k reduction</option>
      </Select>
    </div>
    <details className="filter-details">
      <summary>Filter by script, family, region or source</summary>
      <div className="bench-controls extra-filters">
        <Filter name="Scripts" value={script} onChange={filter(setScript)} options={filterOptions('script')} />
        <Filter name="Families" value={family} onChange={filter(setFamily)} options={filterOptions('family')} />
        <Filter name="Regions" value={region} onChange={filter(setRegion)} options={filterOptions('region')} />
        <Filter name="Source domains" value={domain} onChange={filter(setDomain)} options={Object.keys(dataset.domainCounts).sort()} />
      </div>
    </details>
    {focused && focusedStats && <div className="benchmark-detail">
      <div className="benchmark-detail-heading"><h3>{byLanguage[focused].name} vs. {byLanguage[baseline].name}</h3>
        {!domain && <Share result={{ kind: 'benchmark', language: focused, baseline, tokenizer: encoding,
          count: focusedStats.total, baselineCount: stats[baseline].total, value: focusedStats.aggregate }} />}
      </div>
      <dl className="detail-grid">
        <div><dt>Aligned sentences</dt><dd>{number(focusedStats.n)}</dd></div>
        <div><dt>Total tokens</dt><dd>{number(focusedStats.total)}</dd></div>
        <div><dt>Mean tokens</dt><dd>{number(focusedStats.mean, 2)}</dd></div>
        <div><dt>Median tokens</dt><dd>{number(focusedStats.median, 1)}</dd></div>
        <div><dt>Aggregate ratio</dt><dd>{ratio(focusedStats.aggregate)}</dd></div>
        <div><dt>Mean sentence ratio</dt><dd>{ratio(focusedStats.ratioMean)}</dd></div>
        <div><dt>Median sentence ratio</dt><dd>{ratio(focusedStats.ratioMedian)}</dd></div>
        <div><dt>Ratio IQR</dt><dd>{ratio(focusedStats.iqr)}</dd></div>
        <div><dt>Mean UTF-8 bytes</dt><dd>{number(focusedStats.meanBytes, 2)}</dd></div>
        <div><dt>Mean code points</dt><dd>{number(focusedStats.meanCodePoints, 2)}</dd></div>
        <div><dt>Mean graphemes</dt><dd>{number(focusedStats.meanGraphemes, 2)}</dd></div>
        <div><dt>Writing system</dt><dd>{byLanguage[focused].script}</dd></div>
      </dl>
      <Distribution stats={focusedStats} language={byLanguage[focused].name} />
    </div>}
    <div className="table-scroll">
      <table>
        <caption className="sr-only">Aggregate FLORES-200 token ratios with {byLanguage[baseline].name} as baseline. Select a language to view its distribution.</caption>
        <thead><tr><th scope="col">Language</th><th scope="col">Writing system</th><th scope="col">Mean tokens</th><th scope="col">Total tokens</th><th scope="col">Ratio vs. baseline</th></tr></thead>
        <tbody>{filtered.slice(offset, offset + rowsPerPage).map(language => {
          const row = stats[language.id]
          return <tr key={language.id} className={focused === language.id ? 'focused-row' : undefined}>
            <th scope="row"><button type="button" className="table-language" aria-expanded={focused === language.id} onClick={() => showDetails(language.id)}>
              {language.name}<bdi lang={language.lang}>{language.native}</bdi>
            </button></th>
            <td>{language.script}</td><td>{number(row.mean, 2)}</td><td>{number(row.total)}</td>
            <td><div className="benchmark-bar"><div className="bar-track" aria-hidden="true">
              <span className="bar-fill" style={{ width: ((row.aggregate ?? 0) / max * 100) + '%' }} />
              <i className="bar-baseline" style={{ left: (100 / max) + '%' }} />
            </div><strong>{ratio(row.aggregate)}</strong></div></td>
          </tr>
        })}</tbody>
      </table>
    </div>
    {!count && <p className="load-state">No language matches these filters.</p>}
    <div className="panel-bottom bench-bottom">
      <p className="source-note">FLORES-200 devtest{domain ? ' · ' + domain : ''} · {number(indices?.length ?? dataset.sentences)} aligned rows. The bar marker is 1×.</p>
      {count > rowsPerPage && <div className="pagination">
        <span>{offset + 1}–{Math.min(count, offset + rowsPerPage)} of {count}</span>
        <button type="button" className="button secondary small" disabled={!offset} onClick={() => setPage(Math.max(0, page - 1))}>Previous</button>
        <button type="button" className="button secondary small" disabled={page >= maxPage} onClick={() => setPage(page + 1)}>Next</button>
      </div>}
    </div>
  </div>
}

export function EncodingComparison({ data, baseline }: Pick<BenchProps, 'data' | 'baseline'>) {
  const [language, setLanguage] = useState(TAMIL)
  const [previous, setPrevious] = useState<Encoding>('r50k_base')
  const [current, setCurrent] = useState<Encoding>('o200k_base')
  const [scope, setScope] = useState('overview')
  const selected = scope === 'overview' ? [baseline, language, ...['hin_Deva', 'kan_Knda', 'spa_Latn', 'arb_Arab', 'jpn_Jpan']].filter((id, index, array) => array.indexOf(id) === index)
    : scope === 'india' ? languages.filter(item => item.india).map(item => item.id) : languages.map(item => item.id)
  const totals = (name: Encoding, id: string) => data.summary[name][id].total
  const value = (name: Encoding, id: string) => totals(name, id) / totals(name, baseline)
  const efficient = [...encodings].sort((a, b) => totals(a, language) - totals(b, language))[0]
  const previousTotal = totals(previous, language)
  const currentTotal = totals(current, language)
  const oldRatio = value(previous, language)
  const newRatio = value(current, language)
  const changes = languages.map(({ id }) => ({ id, delta: 1 - totals(current, id) / totals(previous, id) }))
    .sort((a, b) => b.delta - a.delta)
  const rank = (name: Encoding) => [...languages].sort((a, b) => totals(name, b.id) - totals(name, a.id)).findIndex(item => item.id === language) + 1
  const max = Math.max(...encodings.map(name => totals(name, language)))
  const onClick = (name: Encoding, id: string) => { setCurrent(name); setLanguage(id) }

  return <section id="tokenizers" className="page-section">
    <div className="section-heading"><div className="section-icon"><Table2 size={21} /></div>
      <div><h2>Tokenizer comparison</h2><p>See how three encodings divide the same aligned corpus.</p></div>
    </div>
    <div className="encoding-grid">
      <div className="panel heat-panel">
        <div className="panel-top"><h3>Language × encoding</h3>
          <Select compact label="Heatmap languages" value={scope} onChange={setScope}>
            <option value="overview">Selected languages</option><option value="india">Languages of India</option><option value="all">All languages</option>
          </Select></div>
        <div className="table-scroll heat-scroll">
          <table className="heat-table">
            <caption className="sr-only">Aggregate token ratios vs {byLanguage[baseline].name}. Select a cell to compare its tokenizer and language.</caption>
            <thead><tr><th scope="col">Language</th>{encodings.map(name => <th scope="col" key={name}>{name}</th>)}</tr></thead>
            <tbody>{selected.map(id => <tr key={id}>
              <th scope="row">{byLanguage[id].name}</th>
              {encodings.map(name => {
                const relative = value(name, id)
                const band = relative <= 1 ? 0 : relative <= 1.5 ? 1 : relative <= 3 ? 2 : relative <= 6 ? 3 : 4
                return <td key={name}><button type="button" className={'heat heat-' + band}
                  aria-label={byLanguage[id].name + ', ' + name + ', ' + ratio(relative)}
                  aria-pressed={id === language && current === name} onClick={() => onClick(name, id)}>{ratio(relative)}</button></td>
              })}
            </tr>)}</tbody>
          </table>
        </div>
        <p className="source-note heat-caption">Token ratio vs. {byLanguage[baseline].name} · FLORES-200 devtest</p>
      </div>
      <div className="panel evolution-panel">
        <div className="evolution-title"><TrendingDown size={21} /><h3>Encoding changes</h3></div>
        <LanguageSelect label="Language to compare" value={language} onChange={setLanguage} />
        <div className="control-grid">
          <EncodingSelect label="From encoding" value={previous} onChange={setPrevious} />
          <EncodingSelect label="To encoding" value={current} onChange={setCurrent} />
        </div>
        <div className="encoding-bars">
          {encodings.map(name => <div className="encoding-bar" key={name}>
            <code>{name}</code><div className="bar-track" aria-hidden="true">
              <span className="bar-fill" style={{ width: (totals(name, language) / max * 100) + '%' }} /></div>
            <strong>{number(totals(name, language))}</strong>
          </div>)}
        </div>
        <dl className="detail-grid">
          <div><dt>Token difference</dt><dd>{signed(currentTotal - previousTotal, 0)} ({signed((currentTotal / previousTotal - 1) * 100)}%)</dd></div>
          <div><dt>Ratio change</dt><dd>{ratio(oldRatio)} → {ratio(newRatio)}</dd></div>
          <div><dt>Absolute token rank</dt><dd>{rank(previous)} → {rank(current)}</dd></div>
          <div><dt>English token difference</dt><dd>{signed(totals(current, ENGLISH) - totals(previous, ENGLISH), 0)}</dd></div>
        </dl>
        <p className="source-note">Fewest tokens for {byLanguage[language].name} in this benchmark under <code>{efficient}</code>.</p>
        <p className="source-note">{previous === current ? 'Select different encodings to compare reductions.' : <>
          Largest reduction: {byLanguage[changes[0].id].name} ({percent(changes[0].delta)}){changes.at(-1)!.delta < 0
            ? ' · Largest increase: ' + byLanguage[changes.at(-1)!.id].name + ' (' + percent(-changes.at(-1)!.delta) + ')' : ''}.</>}</p>
      </div>
    </div>
  </section>
}

export function India({ data, encoding, baseline }: Pick<BenchProps, 'data' | 'baseline' | 'encoding'>) {
  const [view, setView] = useState('relative')
  const base = data.summary[encoding][baseline]
  const india = languages.filter(item => item.india).map(item => ({
    ...item, relative: data.summary[encoding][item.id].total / base.total,
    cost: data.summary[encoding][item.id].mean * 0.1,
    improvement: 1 - data.summary.o200k_base[item.id].total / data.summary.r50k_base[item.id].total,
  })).sort((a, b) => b.relative - a.relative)
  const max = Math.max(...india.map(item => view === 'relative' ? item.relative : view === 'cost' ? item.cost : Math.abs(item.improvement)))
  return <section id="india" className="page-section">
    <div className="section-heading"><div className="section-icon"><BarChart3 size={21} /></div>
      <div><h2>Languages of India</h2><p>Explore South Asian languages and scripts within the same global benchmark.</p></div>
    </div>
    <div className="panel india-panel">
      <div className="panel-top"><h3>{view === 'improvement' ? 'r50k_base to o200k_base' : encoding}</h3>
        <Select compact label="India metric" value={view} onChange={setView}>
          <option value="relative">Token ratio</option><option value="cost">Illustrative input cost</option><option value="improvement">Token reduction</option>
        </Select></div>
      <p className="source-note india-caption">{view === 'relative' ? 'Aggregate ratio vs. ' + byLanguage[baseline].name
        : view === 'cost' ? 'USD per 100,000 benchmark-equivalent sentences at USD 1 per million input tokens' : 'Percentage reduction in total tokens'} · FLORES-200 devtest</p>
      <div className="india-grid">
        {india.map(item => {
          const metric = view === 'relative' ? item.relative : view === 'cost' ? item.cost : item.improvement
          return <div className="india-row" key={item.id}>
            <div><strong>{item.name}</strong> <bdi lang={item.lang}>{item.native}</bdi><span>{item.script} · {item.family}</span></div>
            <div className="bar-track" aria-hidden="true"><span className="bar-fill" style={{ width: (Math.abs(metric) / max * 100) + '%' }} /></div>
            <span className="mono">{view === 'relative' ? ratio(metric) : view === 'cost' ? '$' + metric.toFixed(2) : percent(metric)}</span>
          </div>
        })}
      </div>
    </div>
  </section>
}
