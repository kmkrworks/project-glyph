import { ArrowDown, ArrowUpRight, BarChart3, BookOpen, Calculator, FlaskConical, GitFork, Menu, Moon, Sun, X } from 'lucide-react'
import { useEffect, useRef, useState } from 'react'
import {
  benchmarkFile, byLanguage, dataset, DEFAULT_ENCODING, DEFAULT_LANGUAGES, encodings, ENGLISH,
  featured, isEncoding, isLanguage, MAX_LANGUAGES, REPO, TAMIL, type BenchmarkData,
} from './data'
import { number, ratio } from './metrics'
import { Mark, Loading, EncodingSelect, Select } from './ui'
import { Playground } from './Playground'
import { EncodingComparison, India, Leaderboard } from './Benchmark'
import { Simulators } from './Simulators'
import { useData } from './use-data'

const nav = [
  ['Playground', '#playground'], ['Benchmark', '#benchmark'], ['Simulators', '#simulators'], ['Methodology', '#methodology'],
]

function readLocation() {
  const query = new URLSearchParams(window.location.search)
  const tokenizer = query.get('t')
  const base = query.get('base')
  const language = query.get('lang')
  const requested = query.get('e')
  const exampleID = requested && /^\d{1,4}$/.test(requested) && Number(requested) <= dataset.originalSentences
    ? Number(requested) : featured.example
  const codes = [...new Set((query.get('langs') ?? '').split(',', MAX_LANGUAGES).filter(isLanguage))]
  const baseline = isLanguage(base) ? base : ENGLISH
  if (codes.length > 1 && !codes.includes(baseline)) {
    if (codes.length === MAX_LANGUAGES) codes.pop()
    codes.unshift(baseline)
  }
  const selection = codes.length > 1 ? codes : [...new Set([...DEFAULT_LANGUAGES, baseline])]
  return {
    tokenizer: isEncoding(tokenizer) ? tokenizer : DEFAULT_ENCODING, baseline,
    exampleID, languages: selection, shareLanguage: isLanguage(language) ? language : TAMIL,
    benchmarkLanguage: query.get('view') === 'benchmark' && isLanguage(language) ? language : undefined,
  }
}

function Header({ dark, toggle }: { dark: boolean; toggle: () => void }) {
  const [expanded, setExpanded] = useState(false)
  return <header className="site-header">
    <div className="container header-inner">
      <a className="brand" href="#top" aria-label="GLYPH home"><Mark /><strong>GLYPH</strong></a>
      <nav className={expanded ? 'main-nav is-open' : 'main-nav'} id="main-nav" aria-label="Main navigation">
        {nav.map(([label, href]) => <a href={href} key={href} onClick={() => setExpanded(false)}>{label}</a>)}
      </nav>
      <div className="header-actions">
        <button type="button" className="icon-button theme-toggle" onClick={toggle} aria-label={dark ? 'Use light theme' : 'Use dark theme'}>
          {dark ? <Sun size={19} /> : <Moon size={19} />}
        </button>
        <a href={REPO} aria-label="GitHub repository" className="button secondary small github"><GitFork size={17} /> <span>GitHub</span></a>
        <button type="button" className="icon-button menu-toggle" aria-label={expanded ? 'Close menu' : 'Open menu'}
          aria-expanded={expanded} aria-controls="main-nav" onClick={() => setExpanded(!expanded)}>
          {expanded ? <X size={21} /> : <Menu size={21} />}
        </button>
      </div>
    </div>
  </header>
}

function Hero({ encoding, setEncoding }: Pick<Parameters<typeof Playground>[0], 'encoding' | 'setEncoding'>) {
  const [heroLanguage, setHeroLanguage] = useState(TAMIL)
  const measured = featured.counts[encoding] as Record<string, number>
  const enCount = measured[ENGLISH]
  const heroCount = measured[heroLanguage]
  const rows = [ENGLISH, DEFAULT_LANGUAGES[1], heroLanguage].map((id, index) => ({
    ...byLanguage[id], measured: measured[id], color: ['english', 'hindi', 'tamil'][index],
  }))
  const step = Math.max(1, Math.ceil(Math.max(...rows.map(row => row.measured)) / 40))
  const max = Math.ceil(Math.max(...rows.map(row => row.measured)) / (step * 10)) * step * 10
  const columns = max / step
  const exampleSearch = new URLSearchParams({
    e: String(featured.example), t: encoding, base: ENGLISH, langs: rows.map(row => row.id).join(','), lang: heroLanguage,
  })
  return <>
    <section className="hero container" aria-labelledby="public-title">
      <div className="hero-copy">
        <span className="hero-kicker"><FlaskConical size={15} aria-hidden="true" /> OPEN TOKENIZATION RESEARCH</span>
        <h1 id="public-title">The AI<br /><em>Language Tax</em></h1>
        <p className="tagline">Same meaning. Different languages. Different costs.</p>
        <p className="hero-description">AI reads in tokens. The language you use can change how many it takes to say the same thing. Measure the difference for yourself.</p>
        <div className="hero-actions">
          <a className="button primary" href="#playground"><FlaskConical size={17} /> Open playground</a>
          <a className="button secondary" href="#benchmark"><BarChart3 size={17} /> View benchmark</a>
        </div>
      </div>
      <figure className="hero-figure">
        <figcaption className="hero-figure-header">
          <div><div className="figure-kicker"><span /> TOKEN COUNT</div><strong>One sentence, three languages</strong></div>
          <EncodingSelect value={encoding} onChange={setEncoding} label="Featured tokenizer" compact />
        </figcaption>
        <div className="hero-chart">
          {rows.map((row, position) => <div className="hero-row" key={position}>
            <div className="hero-row-label">
              {position === 2 ? <Select label="Featured comparison language" value={heroLanguage} onChange={setHeroLanguage} compact>
                {dataset.languages.filter(item => !DEFAULT_LANGUAGES.slice(0, 2).includes(item.id)).map(item =>
                  <option key={item.id} value={item.id}>{item.name}</option>)}
              </Select> : <strong>{row.name}</strong>}
              <bdi lang={row.lang}>{row.native}</bdi><span>{row.measured} <small>tokens</small></span>
            </div>
            <div className={'hero-track ' + row.color} aria-hidden="true" style={{ gridTemplateColumns: 'repeat(' + columns + ', minmax(0, 1fr))' }}>
              {Array.from({ length: columns }, (_, index) => {
                const fill = Math.min(1, Math.max(0, (row.measured - index * step) / step))
                return <i key={index}><span style={{ width: (fill * 100) + '%' }} /></i>
              })}
            </div>
          </div>)}
          <div className="chart-axis" aria-hidden="true">{Array.from({ length: columns / 10 + 1 }, (_, i) => <span key={i}>{i * step * 10}</span>)}</div>
        </div>
        <div className="hero-figure-footer">
          <span><strong>{ratio(heroCount / enCount)}</strong> tokens in {byLanguage[heroLanguage].name} vs. English</span>
          <a href={'?' + exampleSearch.toString() + '#playground'}>Inspect example <ArrowUpRight size={14} /></a>
        </div>
      </figure>
    </section>
    <div className="stats-band"><div className="container stats-inner">
      <div><strong>{number(dataset.languages.length)}</strong><span>language varieties</span></div>
      <div><strong>{number(dataset.sentences)}</strong><span>aligned sentences</span></div>
      <div><strong>{encodings.length}</strong><span>tokenizer encodings</span></div>
      <div className="stats-source"><BookOpen size={19} /><span><strong>{dataset.dataset}</strong><small>Benchmark dataset</small></span>
        <a href="#methodology" aria-label="Read benchmark methodology"><ArrowUpRight size={17} /></a></div>
    </div></div>
  </>
}

function ResearchNotes() {
  return <>
    <section className="page-section" id="findings" aria-labelledby="findings-heading">
      <div className="section-heading"><div className="section-icon"><BarChart3 size={21} /></div><div><h2 id="findings-heading">What the benchmark found</h2>
        <p>FLORES-200 devtest · {number(dataset.sentences)} aligned rows per language variety · English baseline</p></div></div>
      <div className="findings">{dataset.findings.map(finding => <article key={finding.title}>
        <h3>{finding.title}</h3><p>{finding.description}</p>
      </article>)}</div>
    </section>
    <section className="page-section" id="methodology" aria-labelledby="method-heading">
      <div className="section-heading"><div className="section-icon"><BookOpen size={21} /></div><div><h2 id="method-heading">Methodology</h2>
        <p>Sources, definitions and reproduction instructions.</p></div></div>
      <div className="panel methods">
        <details open><summary>What is an AI token?</summary><p>A word is a linguistic unit. A code point is an individual Unicode value, while a grapheme groups code points into a user-perceived character. UTF-8 stores these values as bytes. A tokenizer converts text to units from its learned vocabulary. With byte-level BPE, a token may span words, contain one or more characters, or hold part of a multibyte character.</p>
          <p>Scripts, word forms, and the patterns covered by the encoding’s vocabulary can all affect counts. Here “language tax” refers to relative token overhead. It is a measurement on aligned text.</p></details>
        <details><summary>Data, alignment and exclusions</summary><p>We benchmark the original FLORES-200 devtest release. Its professionally translated rows preserve the same source sentence across languages. The source material covers Wikinews, Wikijunior and Wikivoyage.</p>
          <p>Original text was decoded as UTF-8 and kept in published order without Unicode normalization. One row containing a replacement character in Marathi was excluded across all languages. Sanskrit has one duplicate translation across distinct aligned rows, which were retained. The playground uses regularly spaced samples and one short default example.</p>
          <p><a href={dataset.url}>Original dataset and citation</a> · <a href={dataset.licenseUrl}>{dataset.license}</a></p></details>
        <details><summary>Encodings and execution versions</summary>
          <p>We use ordinary text encoding with no chat framing. Special-token spellings in input are treated as literal text. OpenAI’s tiktoken reference generates the benchmark. The browser loads a pinned WASM binding in a worker and verifies its token IDs and bytes against the reference fixtures during testing.</p>
          <ul>{dataset.encodingMetadata.map(item => <li key={item.id}><code>{item.id}</code> · {number(item.ordinaryRanks)} ordinary ranks · {item.specialTokens} special tokens · {item.exampleModels} · {item.algorithm} · {item.license} · Python tiktoken {item.executionVersion}. <a href={item.source}>Pinned configuration</a></li>)}</ul>
          <p>Associated model examples follow the <a href="https://developers.openai.com/cookbook/examples/how_to_count_tokens_with_tiktoken">OpenAI Cookbook</a>. Message formatting and deployed models can have additional token behavior.</p>
        </details>
        <details><summary>Metrics and uncertainty</summary><p>The aggregate ratio divides total tokens in one language by total tokens in the baseline for the same encoding and rows. Sentence-level ratios divide each translated sentence by its aligned baseline, then summarize those values separately. The 10th, 25th, 50th, 75th and 90th percentiles use linear interpolation. The interquartile range is P75 minus P25. An empty baseline makes a ratio undefined.</p>
          <p>Benchmarks depend on the source domains, translations, selected language varieties and encoding. Language family, script and region filters are descriptive groupings. Token counts alone do not measure model quality, translation quality, actual compute or energy.</p></details>
        <details><summary>Simulations, privacy and reproduction</summary><p>Workload estimates multiply mean benchmark sentence counts by the chosen request length and input rate. Context estimates divide the budget by those means. Pricing is provided by the user. Custom text is processed locally without analytics, storage or network transmission. Share links only store public example IDs and selected languages or encodings.</p>
          <p>Run <code>python -m pip install -r research/requirements.txt</code> and <code>python research/benchmark.py</code> to regenerate the artifacts from the hashed upstream archive.</p>
          <p><a href={REPO + '/blob/main/docs/methodology.md'}>Full methodology</a> · <a href={benchmarkFile} download>Download benchmark JSON</a></p>
        </details>
      </div>
    </section>
  </>
}

function Footer() {
  return <footer className="site-footer"><div className="container footer-inner">
    <a className="brand" href="#top"><Mark size="small" /><strong>GLYPH</strong></a>
    <p>Same meaning. Different languages. Different costs.</p>
    <a href={REPO}>Source code <ArrowUpRight size={14} /></a>
    <a href="#top">Back to top <ArrowDown className="point-up" size={14} /></a>
  </div></footer>
}

export function App() {
  const [initial] = useState(readLocation)
  const [encoding, setEncoding] = useState(initial.tokenizer)
  const [baseline, setBaseline] = useState(initial.baseline)
  const [dark, setDark] = useState(() => {
    try { return localStorage.getItem('glyph-theme') === 'dark' } catch { return false }
  })
  const [needData, setNeedData] = useState(Boolean(initial.benchmarkLanguage) || ['#benchmark', '#simulators', '#tokenizers', '#india'].includes(location.hash))
  const scout = useRef<HTMLElement>(null)
  const { data, error, retry } = useData<BenchmarkData>(benchmarkFile, needData)
  useEffect(() => {
    const anchor = location.hash.slice(1)
    if (anchor) document.getElementById(anchor)?.scrollIntoView({ behavior: 'instant' })
  }, [])
  useEffect(() => {
    document.documentElement.dataset.theme = dark ? 'dark' : 'light'
    try { localStorage.setItem('glyph-theme', dark ? 'dark' : 'light') } catch { /* Local preferences are optional. */ }
  }, [dark])
  useEffect(() => {
    if (!scout.current || needData) return
    const observer = new IntersectionObserver(entries => {
      if (entries.some(entry => entry.isIntersecting)) setNeedData(true)
    }, { rootMargin: '500px' })
    observer.observe(scout.current)
    const onHashChange = () => {
      if (['#benchmark', '#simulators', '#tokenizers', '#india'].includes(location.hash)) setNeedData(true)
    }
    addEventListener('hashchange', onHashChange)
    return () => { observer.disconnect(); removeEventListener('hashchange', onHashChange) }
  }, [needData])
  useEffect(() => {
    if (data && ['#simulators', '#tokenizers', '#india'].includes(location.hash)) {
      document.getElementById(location.hash.slice(1))?.scrollIntoView()
    }
  }, [data])
  const shared = { encoding, setEncoding, baseline, setBaseline }

  return <div id="top">
    <a className="skip-link" href="#main">Skip to content</a>
    <Header dark={dark} toggle={() => setDark(!dark)} />
    <main id="main">
      <Hero encoding={encoding} setEncoding={setEncoding} />
      <div className="container sections">
        <Playground {...shared} initialExample={initial.exampleID} initialLanguages={initial.languages} initialShareLanguage={initial.shareLanguage} />
        <section className="page-section" id="benchmark" ref={scout} aria-labelledby="benchmark-heading">
          <div className="section-heading"><div className="section-icon"><BarChart3 size={21} /></div><div><h2 id="benchmark-heading">Global benchmark</h2>
            <p>Compare token counts on {number(dataset.sentences)} aligned sentences from FLORES-200.</p></div></div>
          {data ? <Leaderboard data={data} {...shared} initialLanguage={initial.benchmarkLanguage} /> : <Loading error={error} retry={retry} />}
        </section>
        {data && <EncodingComparison data={data} {...shared} />}
        <section className="page-section" id="simulators" aria-labelledby="simulator-heading">
          <div className="section-heading"><div className="section-icon"><Calculator size={21} /></div><div><h2 id="simulator-heading">Cost and context</h2>
            <p>Translate token counts into input costs and context capacity for your workload.</p></div></div>
          {data ? <Simulators data={data} {...shared} /> : <Loading error={error} retry={retry} />}
        </section>
        {data && <India data={data} {...shared} />}
        <ResearchNotes />
      </div>
    </main>
    <Footer />
  </div>
}
