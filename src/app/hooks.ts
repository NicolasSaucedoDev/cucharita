import { useLiveQuery } from 'dexie-react-hooks'
import { useCallback, useEffect, useMemo, useState } from 'react'
import { db } from '../data/db'
import type { MetaKey } from '../data/repo'
import type { Recipe } from '../domain/types'

/** All recipes, live. `undefined` while loading. */
export function useRecipes(): Recipe[] | undefined {
  return useLiveQuery(() => db.recipes.toArray(), [])
}

/** One recipe, live. `undefined` while loading, `null` when it does not exist. */
export function useRecipe(id: string | undefined): Recipe | null | undefined {
  return useLiveQuery(async () => (id ? ((await db.recipes.get(id)) ?? null) : null), [id])
}

export function useMeta<T>(key: MetaKey): T | null | undefined {
  return useLiveQuery(async () => ((await db.meta.get(key))?.value as T | undefined) ?? null, [key])
}

// Object URLs are shared per Blob and reference-counted, so StrictMode's
// mount/unmount/mount cycle and many cards showing the same image are safe.
const urlCache = new Map<Blob, { url: string; refs: number }>()

function urlFor(blob: Blob): string {
  let entry = urlCache.get(blob)
  if (!entry) {
    entry = { url: URL.createObjectURL(blob), refs: 0 }
    urlCache.set(blob, entry)
  }
  return entry.url
}

function retain(blob: Blob): () => void {
  urlFor(blob)
  urlCache.get(blob)!.refs++
  return () => {
    const entry = urlCache.get(blob)
    if (!entry) return
    entry.refs--
    setTimeout(() => {
      if (entry.refs <= 0 && urlCache.get(blob) === entry) {
        URL.revokeObjectURL(entry.url)
        urlCache.delete(blob)
      }
    }, 1000)
  }
}

/** Object URL for a stored image (thumbnail or full). */
export function useImageUrl(
  imageId: string | undefined,
  variant: 'thumb' | 'full' = 'thumb',
): string | undefined {
  const image = useLiveQuery(async () => (imageId ? db.images.get(imageId) : undefined), [imageId])
  const blob = image ? (variant === 'thumb' ? image.thumbBlob : image.blob) : undefined
  const url = useMemo(() => (blob ? urlFor(blob) : undefined), [blob])
  useEffect(() => (blob ? retain(blob) : undefined), [blob])
  return url
}

type WakeLockSentinelLike = { release: () => Promise<void>; released?: boolean }

/** D-011: keep the screen on while mounted. Returns whether the lock is active / supported. */
export function useWakeLock(): { supported: boolean; active: boolean } {
  const supported = typeof navigator !== 'undefined' && 'wakeLock' in navigator
  const [active, setActive] = useState(false)
  useEffect(() => {
    if (!supported) return
    let sentinel: WakeLockSentinelLike | null = null
    let cancelled = false
    const request = async () => {
      try {
        const wl = (
          navigator as Navigator & {
            wakeLock: { request: (t: 'screen') => Promise<WakeLockSentinelLike> }
          }
        ).wakeLock
        sentinel = await wl.request('screen')
        if (cancelled) await sentinel.release()
        else setActive(true)
      } catch {
        setActive(false)
      }
    }
    const onVisible = () => {
      if (document.visibilityState === 'visible') void request()
    }
    void request()
    document.addEventListener('visibilitychange', onVisible)
    return () => {
      cancelled = true
      document.removeEventListener('visibilitychange', onVisible)
      void sentinel?.release().catch(() => {})
    }
  }, [supported])
  return { supported, active }
}

/** Small persisted state in localStorage (UI preferences, cook progress). */
export function useLocalState<T>(key: string, initial: T): [T, (v: T | ((p: T) => T)) => void] {
  const [value, setValue] = useState<T>(() => {
    try {
      const raw = localStorage.getItem(key)
      return raw === null ? initial : (JSON.parse(raw) as T)
    } catch {
      return initial
    }
  })
  const set = useCallback(
    (v: T | ((p: T) => T)) => {
      setValue((prev) => {
        const next = typeof v === 'function' ? (v as (p: T) => T)(prev) : v
        try {
          localStorage.setItem(key, JSON.stringify(next))
        } catch {
          // ignore quota/private mode
        }
        return next
      })
    },
    [key],
  )
  return [value, set]
}

export function useOnline(): boolean {
  const [online, setOnline] = useState(() => navigator.onLine)
  useEffect(() => {
    const on = () => setOnline(true)
    const off = () => setOnline(false)
    window.addEventListener('online', on)
    window.addEventListener('offline', off)
    return () => {
      window.removeEventListener('online', on)
      window.removeEventListener('offline', off)
    }
  }, [])
  return online
}
