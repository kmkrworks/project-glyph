import { ChevronDown } from 'lucide-react'
import type { ReactNode } from 'react'
import { encodings, languages, type Encoding } from './data'

export function Mark({ size = 'normal' }: { size?: 'normal' | 'small' }) {
  return <span className={'mark mark-' + size} aria-hidden="true"><i /><i /><i /><i /></span>
}

export function Select({ label, value, onChange, children, compact = false, id }: {
  label: string; value: string; onChange: (value: string) => void; children: ReactNode; compact?: boolean; id?: string
}) {
  return <label className={'field' + (compact ? ' compact' : '')}>
    <span className={compact ? 'sr-only' : ''}>{label}</span>
    <span className="select-wrap">
      <select id={id} value={value} onChange={event => onChange(event.target.value)}>{children}</select>
      <ChevronDown size={15} strokeWidth={1.8} aria-hidden="true" />
    </span>
  </label>
}

export function EncodingSelect({ value, onChange, label = 'Tokenizer', compact = false }: {
  value: Encoding; onChange: (value: Encoding) => void; label?: string; compact?: boolean
}) {
  return <Select label={label} value={value} onChange={value => onChange(value as Encoding)} compact={compact}>
    {[...encodings].reverse().map(name => <option key={name}>{name}</option>)}
  </Select>
}

export function LanguageSelect({ value, onChange, label, only, exclude = [] }: {
  value: string; onChange: (value: string) => void; label: string; only?: string[]; exclude?: string[]
}) {
  return <Select label={label} value={value} onChange={onChange}>
    {!value && <option value="">Choose a language</option>}
    {languages.filter(language => (!only || only.includes(language.id)) && !exclude.includes(language.id))
      .map(language => <option value={language.id} key={language.id}>{language.name}</option>)}
  </Select>
}

export function Loading({ error, retry, children = 'Loading benchmark…' }: {
  error?: string; retry: () => void; children?: ReactNode
}) {
  return <div className="load-state" role="status">
    {error ? <>{error} <button type="button" className="button secondary small" onClick={retry}>Try again</button></> : children}
  </div>
}
