import { Copy, Download, Link, Share2, X } from 'lucide-react'
import { useId, useRef, useState } from 'react'
import { byLanguage, dataset, type Encoding } from './data'
import { number, ratio } from './metrics'

export type ShareResult = {
  kind: 'example' | 'benchmark' | 'custom'
  language: string; baseline: string; tokenizer: Encoding
  value: number | null; count: number; baselineCount: number
  sentence?: string; example?: number; selected?: string[]
}

function resultUrl(result: ShareResult) {
  const url = new URL(window.location.pathname, window.location.origin)
  const params = url.searchParams
  params.set('t', result.tokenizer)
  params.set('base', result.baseline)
  params.set('lang', result.language)
  if (result.kind === 'benchmark') {
    params.set('view', 'benchmark')
    url.hash = 'benchmark'
  } else if (result.kind === 'example') {
    params.set('e', String(result.example))
    params.set('langs', (result.selected ?? [result.baseline, result.language]).join(','))
    url.hash = 'playground'
  }
  return url.href
}

const labelFor = (result: ShareResult) => result.kind === 'example' ? 'Single aligned example'
  : result.kind === 'benchmark' ? 'Corpus benchmark' : 'Custom comparison'
const sourceFor = (result: ShareResult) => result.kind === 'custom'
  ? 'User-provided text' : result.kind === 'example'
    ? 'FLORES-200 devtest · row ' + result.example
    : 'FLORES-200 devtest · ' + number(dataset.sentences) + ' aligned rows'

function caption(result: ShareResult) {
  const language = byLanguage[result.language].name
  const baseline = byLanguage[result.baseline].name
  const counts = number(result.count) + ' vs ' + number(result.baselineCount) + ' tokens'
  return labelFor(result) + ' · ' + language + ' / ' + baseline + ' · ' + counts + ' (' + ratio(result.value) + ') under '
    + result.tokenizer + '. ' + sourceFor(result) + '.\n' + (result.sentence ? result.sentence + '\n' : '')
    + 'GLYPH — The AI Language Tax\n' + resultUrl(result)
}

function wrap(ctx: CanvasRenderingContext2D, text: string, x: number, y: number, width: number) {
  let line = ''
  for (const word of text.split(' ')) {
    const next = line ? line + ' ' + word : word
    if (ctx.measureText(next).width > width && line) {
      ctx.fillText(line, x, y, width)
      y += 36
      line = word
    } else line = next
  }
  ctx.fillText(line, x, y, width)
}

export async function exportCard(result: ShareResult, square: boolean) {
  await document.fonts.ready
  const canvas = document.createElement('canvas')
  canvas.width = square ? 1080 : 1200
  canvas.height = square ? 1080 : 630
  const ctx = canvas.getContext('2d')
  if (!ctx) throw new Error('Canvas export is unavailable.')
  const w = canvas.width
  const h = canvas.height
  ctx.fillStyle = '#19152f'
  ctx.fillRect(0, 0, w, h)
  ctx.lineWidth = 1
  ctx.strokeStyle = '#32294b'
  for (let x = 0; x < w; x += 48) { ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x, h); ctx.stroke() }
  for (let y = 0; y < h; y += 48) { ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(w, y); ctx.stroke() }
  ctx.fillStyle = '#cbaaFC'
  ctx.font = '500 22px "IBM Plex Mono", monospace'
  ctx.fillText(labelFor(result).toUpperCase() + '  /  ' + result.tokenizer, 64, 76, w - 128)
  ctx.fillStyle = '#ffffff'
  ctx.font = '700 54px "Bricolage Grotesque Variable", sans-serif'
  ctx.fillText(byLanguage[result.language].name + ' / ' + byLanguage[result.baseline].name, 60, 164, w - 120)
  ctx.fillStyle = '#c6a5ff'
  ctx.font = '800 148px "Bricolage Grotesque Variable", sans-serif'
  ctx.fillText(ratio(result.value), 54, square ? 390 : 318)
  ctx.fillStyle = '#ffffff'
  ctx.font = '500 31px "Inter Variable", sans-serif'
  ctx.fillText(number(result.count) + ' vs ' + number(result.baselineCount) + ' tokens', 64, square ? 460 : 380)
  ctx.fillStyle = '#dbcff0'
  ctx.font = '25px "Inter Variable", sans-serif'
  if (result.sentence) wrap(ctx, result.sentence, 64, square ? 530 : 428, w - 128)
  ctx.fillStyle = '#fff'
  ctx.font = '700 26px "Inter Variable", sans-serif'
  ctx.fillText('GLYPH — The AI Language Tax', 64, h - 106)
  ctx.fillStyle = '#d8c7f6'
  ctx.font = '19px "IBM Plex Mono", monospace'
  ctx.fillText(sourceFor(result), 64, h - 73)
  ctx.fillText(resultUrl(result), 64, h - 42, w - 128)
  const png = await new Promise<Blob | null>(resolve => canvas.toBlob(resolve, 'image/png'))
  if (!png) throw new Error('PNG export is unavailable.')
  const url = URL.createObjectURL(png)
  const link = document.createElement('a')
  link.href = url
  link.download = 'glyph-' + result.kind + '-' + (square ? 'square' : 'landscape') + '.png'
  link.click()
  window.setTimeout(() => URL.revokeObjectURL(url), 10_000)
}

export function Share({ result, className = 'button secondary small' }: { result: ShareResult; className?: string }) {
  const dialog = useRef<HTMLDialogElement>(null)
  const id = useId()
  const [message, setMessage] = useState('')
  const [copyValue, setCopyValue] = useState('')
  async function copy(value: string) {
    try {
      await navigator.clipboard.writeText(value)
      setMessage('Copied to clipboard.')
      setCopyValue('')
    } catch {
      setCopyValue(value)
      setMessage('Select and copy the text below.')
    }
  }
  return <>
    <button type="button" className={className} onClick={() => { setMessage(''); setCopyValue(''); dialog.current?.showModal() }}><Share2 size={15} /> Share result</button>
    <dialog ref={dialog} className="share-dialog" aria-labelledby={id}>
      <div className="dialog-heading"><h3 id={id}>Share this result</h3>
        <form method="dialog"><button className="icon-button" aria-label="Close share dialog"><X size={20} /></button></form>
      </div>
      <p>{result.kind === 'custom' ? 'Only language names, counts and encoding appear in the export.' : sourceFor(result)}</p>
      <div className="share-actions">
        {result.kind !== 'custom' && <button type="button" className="button secondary" onClick={() => void copy(resultUrl(result))}><Link size={16} /> Copy link</button>}
        <button type="button" className="button secondary" onClick={() => void copy(caption(result))}><Copy size={16} /> Copy text</button>
        {[false, true].map(square => <button key={String(square)} type="button" className="button secondary" onClick={() => {
          void exportCard(result, square).then(() => setMessage('PNG ready.'), () => setMessage('Could not export the card.'))
        }}><Download size={16} /> {square ? 'Square PNG' : 'Landscape PNG'}</button>)}
      </div>
      {copyValue && <textarea aria-label="Copyable result" readOnly value={copyValue} onFocus={event => event.target.select()} />}
      <p role="status">{message}</p>
    </dialog>
  </>
}
