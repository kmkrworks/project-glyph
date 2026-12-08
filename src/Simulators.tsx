import { Calculator, ScanLine } from 'lucide-react'
import { useState, type ReactNode } from 'react'
import { byLanguage, dataset, featured, TAMIL, type BenchmarkData } from './data'
import { divide, money, number, percent, ratio, workload } from './metrics'
import { EncodingSelect, LanguageSelect, Select } from './ui'
import type { SelectionProps } from './Playground'

type Props = SelectionProps & { data: BenchmarkData }
const presets = [4096, 8192, 32768, 128000]

function Numeric({ label, value, onChange, min, max, step = 1 }: {
  label: string; value: number | ''; onChange: (value: number | '') => void; min: number; max: number; step?: number
}) {
  return <label className="field">
    <span>{label}</span>
    <input type="number" inputMode={step === 1 ? 'numeric' : 'decimal'} min={min} max={max} step={step} value={value}
      onChange={event => {
        const next = event.currentTarget.valueAsNumber
        onChange(Number.isFinite(next) ? next : '')
      }} />
  </label>
}

const valid = (value: number | '', min: number, max: number, integer = true): value is number =>
  value !== '' && value >= min && value <= max && (!integer || Number.isInteger(value))

function Simulator({ title, icon, children }: { title: string; icon: ReactNode; children: ReactNode }) {
  return <div className="panel simulator-panel"><div className="sim-heading">{icon}<h3>{title}</h3></div>{children}</div>
}

function Cost({ data, encoding, setEncoding, baseline, setBaseline }: Props) {
  const [language, setLanguage] = useState(TAMIL)
  const [requests, setRequests] = useState<number | ''>(100_000)
  const [length, setLength] = useState<number | ''>(10)
  const [price, setPrice] = useState<number | ''>(1)
  const [currency, setCurrency] = useState('USD')
  const [days, setDays] = useState<number | ''>(30)
  const [months, setMonths] = useState<number | ''>(12)
  const enabled = valid(requests, 1, 1e9) && valid(length, 1, 1e5) && valid(price, 0, 1e6, false)
    && valid(days, 1, 31) && valid(months, 1, 12)
  const average = data.summary[encoding][language].mean
  const baselineAverage = data.summary[encoding][baseline].mean
  const result = enabled ? workload(average, length, requests, days, months, price) : undefined
  const base = enabled ? workload(baselineAverage, length, requests, days, months, price) : undefined
  const multiple = result && base ? divide(result.annualCost, base.annualCost) : null

  return <Simulator title="AI cost simulator" icon={<Calculator size={20} />}>
    <div className="control-grid">
      <LanguageSelect label="Cost language" value={language} onChange={setLanguage} />
      <LanguageSelect label="Cost baseline" value={baseline} onChange={setBaseline} />
      <EncodingSelect label="Cost tokenizer" value={encoding} onChange={setEncoding} />
      <label className="field"><span>Currency label</span><input maxLength={12} value={currency} onChange={event => setCurrency(event.target.value)} /></label>
      <Numeric label="Requests per day" min={1} max={1e9} value={requests} onChange={setRequests} />
      <Numeric label="Sentences per request" min={1} max={1e5} value={length} onChange={setLength} />
      <Numeric label="Input price per million tokens" min={0} max={1e6} value={price} onChange={setPrice} step={.01} />
      <Numeric label="Operating days per month" min={1} max={31} value={days} onChange={setDays} />
      <Numeric label="Months per year" min={1} max={12} value={months} onChange={setMonths} />
    </div>
    {result && base ? <div aria-live="polite">
      <div className="sim-callout">
        <div><span>Estimated annual input cost</span><strong>{money(result.annualCost, currency)}</strong></div>
        <span className="ratio-badge">{ratio(multiple)} vs. {byLanguage[baseline].name}</span>
      </div>
      <p className="subtle">{number(result.perRequest, 2)} tokens per request. Annual difference from {byLanguage[baseline].name}: {money(result.annualCost - base.annualCost, currency)} ({percent(multiple === null ? null : multiple - 1)}).</p>
      <div className="table-scroll"><table className="compact-table">
        <caption className="sr-only">Estimated input tokens and cost by time period</caption>
        <thead><tr><th scope="col">Period</th><th scope="col">Input tokens</th><th scope="col">Input cost</th></tr></thead>
        <tbody>{(['daily', 'monthly', 'annual'] as const).map(period => <tr key={period}>
          <th scope="row">{period}</th><td>{number(result[period])}</td><td>{money(result[`${period}Cost`], currency)}</td>
        </tr>)}</tbody>
      </table></div>
    </div> : <p role="status" className="subtle">Enter values within the ranges shown by the input controls.</p>}
    <p className="source-note">Uses the benchmark mean. The currency label applies to the entered rate without conversion. Estimates exclude output, caching, reasoning, instructions, tools, history, protocol overhead and discounts.</p>
  </Simulator>
}

function Context({ data, encoding, setEncoding, baseline, setBaseline }: Props) {
  const [language, setLanguage] = useState(TAMIL)
  const [preset, setPreset] = useState('8192')
  const [custom, setCustom] = useState<number | ''>(8192)
  const [rowInput, setRowInput] = useState<number | ''>(featured.example)
  const customBudget = valid(custom, 1, 10_000_000) ? custom : 0
  const budget = preset === 'custom' ? customBudget : Number(preset)
  const index = data.alignedRows.findIndex(row => row.id === rowInput)
  const ids = language === baseline ? [baseline] : [baseline, language]
  const averages = data.summary[encoding]
  const baseAverage = averages[baseline].mean

  return <Simulator title="Context window simulator" icon={<ScanLine size={20} />}>
    <div className="control-grid">
      <LanguageSelect label="Context language" value={language} onChange={setLanguage} />
      <LanguageSelect label="Context baseline" value={baseline} onChange={setBaseline} />
      <EncodingSelect label="Context tokenizer" value={encoding} onChange={setEncoding} />
      <Select label="Token budget" value={preset} onChange={setPreset}>
        {presets.map(value => <option key={value} value={value}>{number(value)} tokens</option>)}<option value="custom">Custom budget</option>
      </Select>
      {preset === 'custom' && <Numeric label="Custom token budget" value={custom} onChange={setCustom} min={1} max={10_000_000} />}
      <Numeric label="FLORES-200 sample row" value={rowInput} onChange={setRowInput} min={1} max={dataset.originalSentences} />
    </div>
    {!budget && <p role="status" className="subtle">Enter a token budget from 1 to 10,000,000.</p>}
    {index < 0 && <p role="status" className="subtle">Choose a retained FLORES-200 row.</p>}
    {!!budget && <div className="context-results" aria-live="polite">
      <p className="eyebrow">{number(budget)} input tokens</p>
      {ids.map(id => {
        const capacity = Math.floor(budget / averages[id].mean)
        const usage = index < 0 ? null : data.counts[encoding][id][index] / budget
        const capacityRatio = baseAverage / averages[id].mean
        return <div className="context-result" key={id}>
          <div><strong>{byLanguage[id].name}</strong><span>{number(capacity)} sentences · {percent(capacityRatio)} of baseline capacity</span></div>
          <div className="bar-track" aria-hidden="true"><span className="bar-fill" style={{ width: (Math.min(1, usage ?? 0) * 100) + '%' }} /></div>
          <p className="source-note">Sample row usage {percent(usage)}</p>
        </div>
      })}
    </div>}
    <p className="source-note">Capacity is the budget divided by mean tokens per sentence and rounded down. Ratios use unrounded means. System and output reservations reduce usable context. The estimate describes text capacity only.</p>
  </Simulator>
}

export function Simulators(props: Props) {
  return <div className="simulator-grid"><Cost {...props} /><Context {...props} /></div>
}
