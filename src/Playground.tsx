import { Braces, ChevronDown, Code2, FlaskConical, LockKeyhole, Plus, X } from 'lucide-react'
import { useMemo, useState, type KeyboardEvent } from 'react'
import {
  byLanguage, dataset, examplesFile, featured, MAX_LANGUAGES, MAX_TEXT,
  type Encoding, type Example, type Language, type RawToken,
} from './data'
import { byteLabel, decodeToken, divide, estimateCost, money, number, ratio, signed, textStats, visibleToken } from './metrics'
import { useData } from './use-data'
import { useTokenizer } from './use-tokenizer'
import { EncodingSelect, LanguageSelect, Loading, Select } from './ui'
import { Share } from './share'

const CHUNK = 128
const PRICE = 1
const PALETTES = 6
export type SelectionProps = {
  encoding: Encoding; setEncoding: (encoding: Encoding) => void
  baseline: string; setBaseline: (id: string) => void
}

function TokenList({ tokens, language }: { tokens: RawToken[]; language: Language }) {
  const [active, setActive] = useState(0)
  const [hover, setHover] = useState<number>()
  const [expanded, setExpanded] = useState(CHUNK)
  const visible = Math.min(tokens.length, expanded)
  const index = Math.min(hover ?? active, tokens.length - 1)
  const current = tokens[index]
  if (!current) return <p className="subtle">No tokens in this input.</p>
  const decoded = decodeToken(current[1])
  function onKeys(event: KeyboardEvent<HTMLButtonElement>, position: number) {
    const next = { ArrowLeft: position - 1, ArrowRight: position + 1, Home: 0, End: visible - 1 }[event.key]
    if (next === undefined) return
    event.preventDefault()
    const target = Math.max(0, Math.min(visible - 1, next))
    const grid = event.currentTarget.parentElement
    grid?.querySelector<HTMLButtonElement>('[data-token-index="' + target + '"]')?.focus()
  }
  return <div className="token-explorer">
    <div className="tokens" aria-label={language.name + ' token boundaries'} role="group" onMouseLeave={() => setHover(undefined)}>
      {tokens.slice(0, visible).map(([id, hex], position) => {
        const token = decodeToken(hex)
        return <button type="button" key={position} className={'chip color-' + position % PALETTES}
          data-token-index={position} onKeyDown={event => onKeys(event, position)}
          tabIndex={position === Math.min(active, visible - 1) ? 0 : -1}
          aria-label={'Token ' + (position + 1) + ', ID ' + id + ', ' + (token === null ? 'UTF-8 fragment ' + byteLabel(hex) : visibleToken(token))}
          aria-pressed={active === position}
          onFocus={() => { setHover(undefined); setActive(position) }}
          onClick={() => setActive(position)}
          onMouseEnter={() => setHover(position)}>
          {token === null ? <code>{byteLabel(hex)}</code> : <bdi lang={language.lang}>{visibleToken(token)}</bdi>}
        </button>
      })}
    </div>
    {visible < tokens.length && <button className="button secondary small" type="button" onClick={() => setExpanded(count => count + CHUNK)}>Show more tokens ({number(visible)} of {number(tokens.length)})</button>}
    <dl className="token-detail" aria-label={language.name + ' token detail'}>
      <div><dt>Position</dt><dd>{index + 1}</dd></div>
      <div><dt>ID</dt><dd>{current[0]}</dd></div>
      <div><dt>UTF-8</dt><dd>{decoded === null ? 'Fragment' : <bdi lang={language.lang}>{visibleToken(decoded)}</bdi>}</dd></div>
      <div><dt>Bytes · {current[1].length / 2}</dt><dd>{byteLabel(current[1])}</dd></div>
      <div><dt>Type</dt><dd>Ordinary</dd></div>
    </dl>
  </div>
}

export function Playground({ encoding, setEncoding, baseline, setBaseline, initialExample, initialLanguages, initialShareLanguage }: SelectionProps & {
  initialExample: number; initialLanguages: string[]; initialShareLanguage: string
}) {
  const [exampleID, setExampleID] = useState(initialExample)
  const [chosen, setChosen] = useState(initialLanguages)
  const [mode, setMode] = useState<'aligned' | 'custom'>('aligned')
  const [custom, setCustom] = useState<Record<string, string>>({})
  const [shareLanguage, setShareLanguage] = useState(initialShareLanguage)
  const [adding, setAdding] = useState(false)
  const [useExamples, setUseExamples] = useState(initialExample !== featured.example || initialLanguages.some(id => !Object.hasOwn(featured.texts, id)))
  const examples = useData<Example[]>(examplesFile, useExamples)
  const sample = examples.data?.find(example => example.id === exampleID) ?? {
    id: featured.example, texts: featured.texts as Record<string, string>, source: '',
  }
  const text = useMemo(() => Object.fromEntries(chosen.flatMap(id => {
    if (mode === 'custom') return [[id, custom[id] ?? '']]
    return Object.hasOwn(sample.texts, id) ? [[id, sample.texts[id]]] : []
  })), [chosen, custom, mode, sample.texts])
  const { tokens, waiting, error, retry } = useTokenizer(encoding, text)
  const localBaseline = chosen.includes(baseline) ? baseline : chosen[0]
  const baseCount = tokens[localBaseline]?.length
  const selected = chosen.includes(shareLanguage) && shareLanguage !== localBaseline ? shareLanguage
    : chosen.find(id => id !== localBaseline) ?? localBaseline
  const compareCount = tokens[selected]?.length
  const countMax = Math.max(1, ...chosen.map(id => tokens[id]?.length ?? 0))
  const showShare = compareCount !== undefined && baseCount !== undefined && selected !== localBaseline && baseCount > 0
  const optionLabel = (example: Example) => 'Row ' + example.id + ' · ' + example.texts.eng_Latn.slice(0, 61)
    + (example.texts.eng_Latn.length > 61 ? '…' : '')

  function replace(id: string, next: string) {
    setUseExamples(true)
    setChosen(chosen.map(code => code === id ? next : code))
    if (localBaseline === id) setBaseline(next)
    if (shareLanguage === id) setShareLanguage(next)
  }

  return <section className="page-section" id="playground" aria-labelledby="playground-heading">
    <div className="section-heading">
      <div className="section-icon"><FlaskConical size={21} /></div>
      <div><h2 id="playground-heading">Language playground</h2>
        <p>Compare the same sentence across languages, then look inside each token.</p></div>
    </div>
    <div className="panel playground-panel">
      <div className="panel-top">
        <div className="segmented" aria-label="Text source">
          <button type="button" aria-pressed={mode === 'aligned'} onClick={() => setMode('aligned')}>Aligned examples</button>
          <button type="button" aria-pressed={mode === 'custom'} onClick={() => setMode('custom')}><Code2 size={15} /> Custom text</button>
        </div>
        <div className="toolbar-encoding"><span>Tokenizer</span><EncodingSelect compact value={encoding} onChange={setEncoding} /></div>
      </div>
      <div className="playground-content">
        <div className="control-grid playground-controls">
          {mode === 'aligned' ? <Select label="Aligned sentence" value={examples.data ? String(sample.id) : String(featured.example)}
            onChange={value => setExampleID(Number(value))} id="example-select">
            {examples.data ? examples.data.map(example => <option value={example.id} key={example.id}>{optionLabel(example)}</option>)
              : <option value={featured.example}>{optionLabel({ ...sample, texts: featured.texts })}</option>}
          </Select> : <p className="field-note"><LockKeyhole size={15} /> Enter equivalent translations for a meaningful comparison. Your text stays in this browser.</p>}
          <LanguageSelect label="Baseline language" only={chosen} value={localBaseline} onChange={setBaseline} />
        </div>
        {mode === 'aligned' && !useExamples && <button type="button" className="text-button" onClick={() => setUseExamples(true)}><ChevronDown size={14} /> Load more aligned examples</button>}
        {mode === 'aligned' && examples.error && <Loading error={examples.error} retry={examples.retry} />}
        {mode === 'aligned' && sample.source && <p className="source-note"><a href={sample.source}>Original source for row {sample.id}</a> · <a href={dataset.licenseUrl}>{dataset.license}</a></p>}
        {waiting && <span role="status" className="sr-only">Counting tokens…</span>}
        {error && <Loading error={error} retry={retry} />}
        <div className="sample-grid">
          {chosen.map((id, position) => {
            const language = byLanguage[id]
            const sampleText = text[id]
            const measured = sampleText === undefined ? undefined : textStats(sampleText)
            const total = tokens[id]?.length
            const relative = total !== undefined && baseCount !== undefined ? divide(total, baseCount) : null
            const isBase = id === localBaseline
            const direction = ['Arab', 'Hebr'].includes(id.split('_')[1]) ? 'rtl' : 'ltr'
            return <article className={'sample-card' + (isBase ? ' is-baseline' : '')} key={id} aria-label={language.name + ' comparison'}>
              <div className="sample-header">
                <div><div className="language-title">{language.name}</div><bdi lang={language.lang}>{language.native}</bdi></div>
                {isBase && <span className="baseline-tag">Baseline</span>}
                {chosen.length > 2 && !isBase && <button type="button" className="icon-button remove-slot" aria-label={'Remove ' + language.name} onClick={() => setChosen(chosen.filter(code => code !== id))}><X size={15} /></button>}
              </div>
              {mode === 'custom' ? <textarea maxLength={MAX_TEXT} aria-label={language.name + ' text'} lang={language.lang} dir="auto"
                value={custom[id] ?? ''} placeholder="Enter your text…" onChange={event => setCustom({ ...custom, [id]: event.target.value })} />
                : <p className="sentence" lang={language.lang} dir={direction}>{sampleText ?? 'Loading translation…'}</p>}
              <div className="token-count-line"><strong>{total === undefined ? '—' : number(total)}</strong><span>tokens</span>
                {relative !== null && !isBase && <span className="ratio-badge">{ratio(relative)}</span>}
              </div>
              <div className="bar-track" aria-hidden="true"><span className={'bar-fill sample-' + position % 3} style={{ width: ((total ?? 0) / countMax * 100) + '%' }} /></div>
              <dl className="text-metrics">
                <div><dt>Code points</dt><dd>{measured ? number(measured.codePoints) : '—'}</dd></div>
                <div><dt>Graphemes</dt><dd>{measured?.graphemes == null ? '—' : number(measured.graphemes)}</dd></div>
                <div><dt>UTF-8 bytes</dt><dd>{measured ? number(measured.bytes) : '—'}</dd></div>
                <div><dt>vs. baseline</dt><dd>{relative === null ? '—' : signed((relative - 1) * 100) + '%'}</dd></div>
                <div><dt>Input cost¹</dt><dd>{total === undefined ? '—' : money(estimateCost(total, PRICE), 'USD', 6)}</dd></div>
              </dl>
              <details className="token-disclosure" open={undefined}>
                <summary><Braces size={15} /> Inspect tokens</summary>
                {tokens[id] && <TokenList key={encoding + ':' + sampleText} tokens={tokens[id]} language={language} />}
              </details>
              <LanguageSelect label={'Change ' + language.name} value={id} exclude={chosen.filter(code => code !== id)} onChange={next => replace(id, next)} />
            </article>
          })}
        </div>
        <div className="panel-bottom">
          <div className="add-controls">
            {chosen.length < MAX_LANGUAGES && (adding
              ? <LanguageSelect label="Add a language" value="" exclude={chosen} onChange={id => { setChosen([...chosen, id]); setAdding(false); setUseExamples(true) }} />
              : <button type="button" className="button secondary small" onClick={() => setAdding(true)}><Plus size={16} /> Add language</button>)}
            <p className="source-note">¹ Illustrative input rate of USD 1 per million tokens.</p>
          </div>
          {showShare && <div className="share-toolbar">
            <Select label="Result to share" compact value={selected} onChange={setShareLanguage}>
              {chosen.filter(id => id !== localBaseline).map(id => <option value={id} key={id}>{byLanguage[id].name}</option>)}
            </Select>
            <Share result={{ kind: mode === 'aligned' ? 'example' : 'custom', baseline: localBaseline, language: selected,
              tokenizer: encoding, count: compareCount, baselineCount: baseCount, value: divide(compareCount, baseCount),
              example: sample.id, selected: chosen, sentence: mode === 'aligned' ? sample.texts.eng_Latn : undefined }} />
          </div>}
        </div>
      </div>
    </div>
    <p className="micro-note"><Braces size={15} /> A token can be a word, part of a word, or part of a character. Byte fragments are shown in hexadecimal.</p>
  </section>
}
