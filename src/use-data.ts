import { useEffect, useState } from 'react'
import { getJSON } from './data'

const requests = new Map<string, Promise<unknown>>()

function load<T>(url: string): Promise<T> {
  if (!requests.has(url)) {
    requests.set(url, getJSON<T>(url).catch(error => {
      requests.delete(url)
      throw error
    }))
  }
  return requests.get(url) as Promise<T>
}

export function useData<T>(url: string, enabled = true) {
  const [attempt, setAttempt] = useState(0)
  const [state, setState] = useState<{ data?: T; error?: string; attempt: number }>()
  useEffect(() => {
    if (!enabled) return
    let active = true
    void load<T>(url).then(
      data => { if (active) setState({ data, attempt }) },
      () => { if (active) setState({ error: 'The benchmark data could not be loaded.', attempt }) },
    )
    return () => { active = false }
  }, [attempt, enabled, url])
  return { data: state?.data, error: state?.attempt === attempt ? state?.error : undefined, retry: () => setAttempt(value => value + 1) }
}
