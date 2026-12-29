/**
 * Crop utility for react-easy-crop.
 * Normalizes carousel outputs to consistent HD dimensions (capped at 1920x1080)
 * while preserving exact cropped aspect ratio and clamping sub-pixel bounds
 * so no black/transparent 1px edges ever appear.
 */
export interface CropExportOptions {
  maxWidth?: number
  maxHeight?: number
  quality?: number
}

export const getCroppedImg = async (
  imageSrc: string,
  pixelCrop: { x: number; y: number; width: number; height: number },
  options: CropExportOptions = {},
): Promise<File | null> => {
  const image = await createImage(imageSrc)
  const { maxWidth = 1920, maxHeight = 1080, quality = 0.9 } = options

  // Clamp source rect strictly inside natural image bounds to prevent 1px empty edges
  const sx = Math.max(0, Math.min(Math.round(pixelCrop.x), image.naturalWidth - 1))
  const sy = Math.max(0, Math.min(Math.round(pixelCrop.y), image.naturalHeight - 1))
  const sw = Math.max(1, Math.min(Math.round(pixelCrop.width), image.naturalWidth - sx))
  const sh = Math.max(1, Math.min(Math.round(pixelCrop.height), image.naturalHeight - sy))

  // Cap oversized exports to maxWidth x maxHeight while keeping exact crop aspect ratio
  const scale = Math.min(1, maxWidth / sw, maxHeight / sh)
  const outWidth = Math.max(1, Math.round(sw * scale))
  const outHeight = Math.max(1, Math.round(sh * scale))

  const canvas = document.createElement('canvas')
  canvas.width = outWidth
  canvas.height = outHeight

  const ctx = canvas.getContext('2d')
  if (!ctx) return null

  ctx.imageSmoothingEnabled = true
  ctx.imageSmoothingQuality = 'high'

  ctx.drawImage(image, sx, sy, sw, sh, 0, 0, outWidth, outHeight)

  return new Promise((resolve, reject) => {
    const tryFormat = (format: string, q: number) => {
      canvas.toBlob(
        (blob) => {
          if (blob) {
            const ext = format === 'image/webp' ? 'webp' : 'jpg'
            resolve(
              new File([blob], `cropped-carousel.${ext}`, {
                type: format,
                lastModified: Date.now(),
              }),
            )
          } else if (format === 'image/webp') {
            tryFormat('image/jpeg', q)
          } else {
            reject(new Error('Canvas is empty'))
          }
        },
        format,
        q,
      )
    }
    tryFormat('image/webp', quality)
  })
}

const createImage = (url: string): Promise<HTMLImageElement> =>
  new Promise((resolve, reject) => {
    const image = new Image()
    image.addEventListener('load', () => resolve(image))
    image.addEventListener('error', (error) => reject(error))
    image.setAttribute('crossOrigin', 'anonymous')
    image.src = url
  })
