import { generate } from './generate'

export interface FingerprintCursorOptions {
  root?: HTMLElement
  width?: number
  height?: number
  hotspotX?: number
  hotspotY?: number
}

export interface FingerprintCursorController {
  destroy(): void
}

let cursorId = 0

function dimension(value: number, name: string) {
  if (!Number.isSafeInteger(value) || value < 8 || value > 128) {
    throw new RangeError(`${name} must be an integer between 8 and 128`)
  }
}

export function createFingerprintCursor(
  username: string | number,
  {
    root = document.documentElement,
    width = 32,
    height = 40,
    hotspotX = Math.floor(width / 2),
    hotspotY = 0,
  }: FingerprintCursorOptions = {},
): FingerprintCursorController {
  dimension(width, 'width')
  dimension(height, 'height')
  if (!Number.isSafeInteger(hotspotX) || hotspotX < 0 || hotspotX >= width) {
    throw new RangeError('hotspotX must be an integer within the cursor width')
  }
  if (!Number.isSafeInteger(hotspotY) || hotspotY < 0 || hotspotY >= height) {
    throw new RangeError('hotspotY must be an integer within the cursor height')
  }

  const doc = root.ownerDocument
  const canvas = doc.createElement('canvas')
  canvas.width = width
  canvas.height = height
  const context = canvas.getContext('2d')
  if (!context) throw new Error('Canvas 2D context is unavailable')

  const image = context.createImageData(width, height)
  const fingerprint = generate(String(username), { width, height })
  const { pixels, mask } = fingerprint
  for (let i = 0, j = 0; i < pixels.length; i++, j += 4) {
    image.data[j] = image.data[j + 1] = image.data[j + 2] = pixels[i]
    image.data[j + 3] = mask[i] ? 255 : 0
  }
  context.putImageData(image, 0, 0)
  const source = canvas.toDataURL('image/png')

  const className = `af-fingerprint-cursor-${cursorId++}`
  const style = doc.createElement('style')
  style.textContent = `.${className}, .${className} * { cursor: url("${source}") ${hotspotX} ${hotspotY}, auto !important; }`
  if (!doc.head) throw new Error('Document head is unavailable')
  doc.head.appendChild(style)
  root.classList.add(className)

  let destroyed = false
  return {
    destroy() {
      if (destroyed) return
      destroyed = true
      root.classList.remove(className)
      style.remove()
    },
  }
}
