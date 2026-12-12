import type { SourceKind } from './types'

/** Finds the first http(s) URL inside arbitrary shared text. */
export function extractFirstUrl(text: string | null | undefined): string | null {
  if (!text) return null
  const m = /https?:\/\/[^\s<>"'()]+[^\s<>"'().,;:!?]/i.exec(text)
  if (m) return m[0]
  const bare = /(?:^|\s)((?:www\.)[^\s<>"']+\.[^\s<>"']+)/i.exec(text)
  return bare ? `https://${bare[1]}` : null
}

/** Accepts "www.x.com" or "x.com/abc" too, returning a full https URL, or null. */
export function normalizeUrl(input: string): string | null {
  const trimmed = input.trim()
  if (!trimmed) return null
  const candidate = /^https?:\/\//i.test(trimmed) ? trimmed : `https://${trimmed}`
  try {
    const url = new URL(candidate)
    if (!/^https?:$/.test(url.protocol)) return null
    if (!url.hostname.includes('.') || /\s/.test(trimmed)) return null
    return url.toString()
  } catch {
    return null
  }
}

export function detectSourceKind(url: string): SourceKind {
  let host: string
  try {
    host = new URL(url).hostname.toLowerCase()
  } catch {
    return 'web'
  }
  if (/(^|\.)youtube\.com$|(^|\.)youtu\.be$/.test(host)) return 'youtube'
  if (/(^|\.)tiktok\.com$/.test(host)) return 'tiktok'
  if (/(^|\.)instagram\.com$|(^|\.)instagr\.am$/.test(host)) return 'instagram'
  return 'web'
}

/** Extracts the video id from the many YouTube URL shapes. */
export function youtubeId(url: string): string | null {
  try {
    const u = new URL(url)
    const host = u.hostname.replace(/^www\.|^m\./, '')
    if (host === 'youtu.be') return u.pathname.slice(1).split('/')[0] || null
    if (host.endsWith('youtube.com')) {
      const v = u.searchParams.get('v')
      if (v) return v
      const m = /^\/(?:shorts|embed|live|v)\/([\w-]{6,})/.exec(u.pathname)
      if (m) return m[1]!
    }
  } catch {
    // not a URL
  }
  return null
}

export function youtubeThumbnail(id: string): string {
  return `https://i.ytimg.com/vi/${encodeURIComponent(id)}/hqdefault.jpg`
}

export const SOURCE_LABELS: Record<SourceKind, string> = {
  youtube: 'YouTube',
  tiktok: 'TikTok',
  instagram: 'Instagram',
  web: 'la web',
  text: 'texto',
  photo: 'foto',
}

/** "Ver en YouTube", "Ver en ejemplo.com". */
export function sourceLinkLabel(url: string): string {
  const kind = detectSourceKind(url)
  if (kind !== 'web') return `Ver en ${SOURCE_LABELS[kind]}`
  try {
    return `Ver en ${new URL(url).hostname.replace(/^www\./, '')}`
  } catch {
    return 'Ver receta original'
  }
}
