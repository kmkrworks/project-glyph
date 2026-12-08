import { useEffect, useMemo, useState } from 'react'
import { DEFAULT_ENCODING, featured, type Encoding, type Tokens } from './data'
import type { TokenRequest, TokenResponse } from './tokenizer.worker'

let worker: Worker | undefined
let nextId = 0

function tokenize(encoding: Encoding, texts: Record<string, string>, signal: AbortSignal): Promise<Tokens> {
  worker ??= new Worker(new URL('./tokenizer.worker.ts', import.meta.url), { type: 'module' })
  const target = worker
  const request = { id: ++nextId, encoding, texts } satisfies TokenRequest
  return new Promise((resolve, reject) => {
    function cleanUp() {
      target.removeEventListener('message', receive)
      target.removeEventListener('error', fail)
      signal.removeEventListener('abort', abort)
    }
    function receive({ data }: MessageEvent<TokenResponse>) {
      if (data.id !== request.id) return
      cleanUp()
      if (data.error !== undefined) reject(new Error(data.error))
      else resolve(data.tokens)
    }
    function fail() {
      cleanUp()
      if (worker === target) {
        target.terminate()
        worker = undefined
      }
      reject(new Error('The tokenizer could not start. Please try again.'))
    }
    function abort() {
      cleanUp()
      reject(new DOMException('Canceled', 'AbortError'))
    }
    target.addEventListener('message', receive)
    target.addEventListener('error', fail)
    signal.addEventListener('abort', abort, { once: true })
    target.postMessage(request)
  })
}

export function useTokenizer(encoding: Encoding, texts: Record<string, string>) {
  const [attempt, setAttempt] = useState(0)
  const [result, setResult] = useState<{ key: string; tokens?: Tokens; error?: string } | null>(null)
  const seeded = useMemo(() => {
    if (encoding !== DEFAULT_ENCODING) return {}
    return Object.fromEntries(Object.entries(texts).flatMap(([id, value]) =>
      featured.texts[id as keyof typeof featured.texts] === value ? [[id, featured.tokens[id]]] : [],
    ))
  }, [encoding, texts])
  const pending = useMemo(() => Object.fromEntries(Object.entries(texts).filter(([id, value]) =>
    !Object.hasOwn(seeded, id) && value !== '',
  )), [seeded, texts])
  const key = JSON.stringify([encoding, attempt, pending])
  const hasPending = Object.keys(pending).length > 0

  useEffect(() => {
    if (!hasPending) return
    const controller = new AbortController()
    const timer = window.setTimeout(() => {
      void tokenize(encoding, pending, controller.signal).then(
        tokens => setResult({ key, tokens }),
        (error: unknown) => {
          if (!controller.signal.aborted) {
            setResult({ key, error: error instanceof Error ? error.message : 'Unable to tokenize the text.' })
          }
        },
      )
    }, 140)
    return () => { window.clearTimeout(timer); controller.abort() }
  }, [encoding, hasPending, key, pending])

  const current = result?.key === key ? result : undefined
  return {
    tokens: { ...Object.fromEntries(Object.keys(texts).filter(id => texts[id] === '').map(id => [id, []])), ...seeded, ...current?.tokens },
    waiting: hasPending && !current,
    error: current?.error,
    retry: () => setAttempt(value => value + 1),
  }
}
