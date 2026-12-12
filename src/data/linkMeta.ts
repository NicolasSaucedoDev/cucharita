import { detectSourceKind, youtubeId, youtubeThumbnail } from '../domain/links'

/**
 * D-014: best-effort title/thumbnail lookup for a link, straight from the
 * provider's public oEmbed endpoint (no third-party proxy). Never throws.
 */

export interface LinkMeta {
  title?: string
  thumbnailUrl?: string
}

const TIMEOUT_MS = 3000

async function fetchJson(
  url: string,
  signal: AbortSignal,
): Promise<Record<string, unknown> | null> {
  try {
    const res = await fetch(url, { signal, credentials: 'omit', referrerPolicy: 'no-referrer' })
    if (!res.ok) return null
    const data: unknown = await res.json()
    return typeof data === 'object' && data !== null ? (data as Record<string, unknown>) : null
  } catch {
    return null
  }
}

function str(v: unknown): string | undefined {
  return typeof v === 'string' && v.trim() ? v.trim() : undefined
}

export async function fetchLinkMeta(url: string, timeoutMs = TIMEOUT_MS): Promise<LinkMeta> {
  const kind = detectSourceKind(url)
  const meta: LinkMeta = {}
  const controller = new AbortController()
  const timer = setTimeout(() => controller.abort(), timeoutMs)
  try {
    if (kind === 'youtube') {
      const id = youtubeId(url)
      if (id) meta.thumbnailUrl = youtubeThumbnail(id)
      const data = await fetchJson(
        `https://www.youtube.com/oembed?format=json&url=${encodeURIComponent(url)}`,
        controller.signal,
      )
      const title = str(data?.title)
      if (title) meta.title = title
    } else if (kind === 'tiktok') {
      const data = await fetchJson(
        `https://www.tiktok.com/oembed?url=${encodeURIComponent(url)}`,
        controller.signal,
      )
      const title = str(data?.title)
      const thumb = str(data?.thumbnail_url)
      if (title) meta.title = title.slice(0, 200)
      if (thumb) meta.thumbnailUrl = thumb
    }
    // Instagram needs a developer token and generic web pages block CORS:
    // the user types the title (D-014).
  } finally {
    clearTimeout(timer)
  }
  return meta
}
