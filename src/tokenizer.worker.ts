import { init, Tiktoken } from 'tiktoken/lite/init'
import wasmURL from 'tiktoken/lite/tiktoken_bg.wasm?url'
import type { Encoding, Tokens } from './data'
import { readTokens } from './tokenizer-adapter'

export type TokenRequest = { id: number; encoding: Encoding; texts: Record<string, string> }
export type TokenResponse =
  | { id: number; tokens: Tokens; error?: never }
  | { id: number; error: string; tokens?: never }

const vocabularies = {
  r50k_base: () => import('tiktoken/encoders/r50k_base'),
  cl100k_base: () => import('tiktoken/encoders/cl100k_base'),
  o200k_base: () => import('tiktoken/encoders/o200k_base'),
}
const loaded = new Map<Encoding, Promise<Tiktoken>>()
let ready: Promise<void> | undefined

async function instantiate(encoding: Encoding) {
  ready ??= init(async imports => {
    const response = await fetch(wasmURL)
    if (!response.ok) throw new Error('Unable to fetch tokenizer')
    if (response.headers.get('Content-Type')?.includes('application/wasm')) {
      return WebAssembly.instantiateStreaming(response, imports)
    }
    return WebAssembly.instantiate(await response.arrayBuffer(), imports)
  }).catch(error => {
    ready = undefined
    throw error
  })
  const [{ default: ranks }] = await Promise.all([vocabularies[encoding](), ready])
  return new Tiktoken(ranks.bpe_ranks, ranks.special_tokens, ranks.pat_str)
}

function getTokenizer(encoding: Encoding) {
  let tokenizer = loaded.get(encoding)
  if (!tokenizer) {
    tokenizer = instantiate(encoding).catch(error => {
      loaded.delete(encoding)
      throw error
    })
    loaded.set(encoding, tokenizer)
  }
  return tokenizer
}

self.addEventListener('message', async ({ data }: MessageEvent<TokenRequest>) => {
  const { id, encoding, texts } = data
  try {
    const core = await getTokenizer(encoding)
    const tokens = Object.fromEntries(Object.entries(texts).map(([code, text]) => [code, readTokens(core, text)]))
    self.postMessage({ id, tokens } satisfies TokenResponse)
  } catch {
    self.postMessage({ id, error: 'The tokenizer could not load. Please try again.' } satisfies TokenResponse)
  }
})
