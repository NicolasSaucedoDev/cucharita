import {
  BACKUP_APP,
  BACKUP_FORMAT_VERSION,
  backupFileName,
  type BackupFile,
} from '../domain/backup'
import { db } from './db'
import { setMeta } from './repo'

/** Blob → data URL without FileReader (works the same in browsers and tests). */
export async function blobToDataUrl(blob: Blob): Promise<string> {
  const bytes = new Uint8Array(await blob.arrayBuffer())
  let binary = ''
  const CHUNK = 0x8000
  for (let i = 0; i < bytes.length; i += CHUNK) {
    binary += String.fromCharCode(...bytes.subarray(i, i + CHUNK))
  }
  return `data:${blob.type || 'application/octet-stream'};base64,${btoa(binary)}`
}

export async function buildBackup(now = Date.now()): Promise<BackupFile> {
  const [recipes, images] = await Promise.all([db.recipes.toArray(), db.images.toArray()])
  const backupImages = []
  for (const img of images) {
    backupImages.push({
      id: img.id,
      recipeId: img.recipeId,
      dataUrl: await blobToDataUrl(img.blob),
      thumbDataUrl: await blobToDataUrl(img.thumbBlob),
      width: img.width,
      height: img.height,
      createdAt: img.createdAt,
    })
  }
  return {
    app: BACKUP_APP,
    formatVersion: BACKUP_FORMAT_VERSION,
    exportedAt: now,
    recipes,
    images: backupImages,
  }
}

export interface ExportResult {
  recipes: number
  images: number
  bytes: number
  method: 'share' | 'download'
}

/**
 * Creates the backup file and hands it to the user: the system share sheet on
 * phones that support sharing files, otherwise a regular download.
 */
export async function exportBackup(): Promise<ExportResult> {
  const data = await buildBackup()
  const json = JSON.stringify(data)
  const name = backupFileName()
  const blob = new Blob([json], { type: 'application/json' })
  let method: ExportResult['method'] = 'download'
  const file = new File([blob], name, { type: 'application/json' })
  const nav = navigator as Navigator & { canShare?: (d: ShareData) => boolean }
  const coarse =
    typeof window.matchMedia === 'function' && window.matchMedia('(pointer: coarse)').matches
  if (coarse && nav.canShare?.({ files: [file] }) && nav.share) {
    try {
      await nav.share({ files: [file], title: name })
      method = 'share'
    } catch (e) {
      if ((e as Error).name === 'AbortError') throw e
      method = 'download'
    }
  }
  if (method === 'download') {
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = name
    document.body.appendChild(a)
    a.click()
    a.remove()
    setTimeout(() => URL.revokeObjectURL(url), 10_000)
  }
  await setMeta('lastBackupAt', Date.now())
  return { recipes: data.recipes.length, images: data.images.length, bytes: blob.size, method }
}

export function formatBytes(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`
  if (bytes < 1024 * 1024) return `${Math.round(bytes / 1024)} KB`
  return `${(bytes / 1024 / 1024).toFixed(1).replace('.', ',')} MB`
}
