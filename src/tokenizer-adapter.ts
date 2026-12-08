import type { RawToken } from './data'

type TiktokenCore = {
  encode_ordinary(text: string): Uint32Array
  decode_single_token_bytes(token: number): Uint8Array
}

export function readTokens(core: TiktokenCore, text: string): RawToken[] {
  return Array.from(core.encode_ordinary(text), id => [
    id, Array.from(core.decode_single_token_bytes(id), byte => byte.toString(16).padStart(2, '0')).join(''),
  ])
}
