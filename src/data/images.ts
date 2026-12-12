import type { NewImage } from './repo'

/** D-018: photos are resized and re-encoded before storing. */
export const MAX_IMAGE_SIDE = 1600
export const THUMB_SIDE = 400
const QUALITY = 0.8

export class ImageError extends Error {
  constructor(message = 'No pudimos leer esta imagen. Probá con otra.') {
    super(message)
    this.name = 'ImageError'
  }
}

function fit(w: number, h: number, max: number): { width: number; height: number } {
  const scale = Math.min(1, max / Math.max(w, h))
  return { width: Math.max(1, Math.round(w * scale)), height: Math.max(1, Math.round(h * scale)) }
}

async function decode(file: Blob): Promise<ImageBitmap | HTMLImageElement> {
  if (typeof createImageBitmap === 'function') {
    try {
      return await createImageBitmap(file, { imageOrientation: 'from-image' })
    } catch {
      // Fall through to <img> decoding (older Safari, HEIC on some devices…).
    }
  }
  const url = URL.createObjectURL(file)
  try {
    const img = new Image()
    img.decoding = 'async'
    img.src = url
    await img.decode()
    return img
  } catch {
    throw new ImageError()
  } finally {
    URL.revokeObjectURL(url)
  }
}

function canvasToBlob(canvas: HTMLCanvasElement, type: string): Promise<Blob | null> {
  return new Promise((resolve) => canvas.toBlob(resolve, type, QUALITY))
}

async function render(
  source: ImageBitmap | HTMLImageElement,
  max: number,
): Promise<{ blob: Blob; width: number; height: number }> {
  const sw = 'naturalWidth' in source ? source.naturalWidth : source.width
  const sh = 'naturalHeight' in source ? source.naturalHeight : source.height
  const { width, height } = fit(sw, sh, max)
  const canvas = document.createElement('canvas')
  canvas.width = width
  canvas.height = height
  const ctx = canvas.getContext('2d')
  if (!ctx) throw new ImageError()
  ctx.imageSmoothingQuality = 'high'
  ctx.drawImage(source, 0, 0, width, height)
  // WebP where supported (Chrome/Android, Safari 14+ decodes but may not encode → JPEG).
  let blob = await canvasToBlob(canvas, 'image/webp')
  if (!blob || blob.type !== 'image/webp') blob = await canvasToBlob(canvas, 'image/jpeg')
  if (!blob) throw new ImageError()
  canvas.width = canvas.height = 0 // release memory early on iOS
  return { blob, width, height }
}

export async function compressImage(file: Blob): Promise<NewImage> {
  if (file.type && !file.type.startsWith('image/'))
    throw new ImageError('Ese archivo no es una imagen.')
  const source = await decode(file)
  try {
    const full = await render(source, MAX_IMAGE_SIDE)
    const thumb = await render(source, THUMB_SIDE)
    return { blob: full.blob, thumbBlob: thumb.blob, width: full.width, height: full.height }
  } finally {
    if ('close' in source) source.close()
  }
}
