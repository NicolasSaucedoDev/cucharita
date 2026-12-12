import { useNavigate, useSearchParams } from 'react-router'

/** Scale factor kept in the URL (?x=0.5) so reloads, back and cook mode keep it. */
export function useScaleFactor(): [number, (f: number) => void] {
  const [params, setParams] = useSearchParams()
  const raw = Number(params.get('x'))
  const factor = Number.isFinite(raw) && raw > 0 ? raw : 1
  const set = (f: number) => {
    const p = new URLSearchParams(params)
    if (Math.abs(f - 1) < 1e-9) p.delete('x')
    else p.set('x', String(Math.round(f * 10000) / 10000))
    setParams(p, { replace: true })
  }
  return [factor, set]
}

/** Goes back in history when there is somewhere to go, else to `fallback`. */
export function useGoBack(fallback = '/') {
  const navigate = useNavigate()
  return () => {
    const idx = (window.history.state as { idx?: number } | null)?.idx ?? 0
    if (idx > 0) navigate(-1)
    else navigate(fallback, { replace: true })
  }
}
