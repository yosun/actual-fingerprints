import { generateRaster } from './generate'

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
const RENDER_WIDTH = 64
const RENDER_HEIGHT = 80

function dimension(value: number, name: string) {
  if (!Number.isSafeInteger(value) || value < 8 || value > 128) {
    throw new RangeError(`${name} must be an integer between 8 and 128`)
  }
}

export function createFingerprintCursor(
  username: string | number,
  {
    root = document.documentElement,
    width = 24,
    height = 30,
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
  if (!doc.head) throw new Error('Document head is unavailable')

  const sourceCanvas = doc.createElement('canvas')
  sourceCanvas.width = RENDER_WIDTH
  sourceCanvas.height = RENDER_HEIGHT
  const sourceContext = sourceCanvas.getContext('2d')
  if (!sourceContext) throw new Error('Canvas 2D context is unavailable')

  let canvas = sourceCanvas
  let context: CanvasRenderingContext2D | undefined
  if (width !== RENDER_WIDTH || height !== RENDER_HEIGHT) {
    canvas = doc.createElement('canvas')
    canvas.width = width
    canvas.height = height
    context = canvas.getContext('2d') ?? undefined
    if (!context) throw new Error('Canvas 2D context is unavailable')
  }

  const fingerprint = generateRaster(String(username), { width: RENDER_WIDTH, height: RENDER_HEIGHT })
  const image = sourceContext.createImageData(RENDER_WIDTH, RENDER_HEIGHT)
  const { pixels, mask } = fingerprint
  for (let i = 0, j = 0; i < pixels.length; i++, j += 4) {
    image.data[j] = image.data[j + 1] = image.data[j + 2] = pixels[i]
    image.data[j + 3] = mask[i] ? 255 : 0
  }
  sourceContext.putImageData(image, 0, 0)

  if (context) context.drawImage(sourceCanvas, 0, 0, width, height)
  const source = canvas.toDataURL('image/png')

  const className = `af-fingerprint-cursor-${cursorId++}`
  const style = doc.createElement('style')
  style.textContent = `.${className}, .${className} * { cursor: url("${source}") ${hotspotX} ${hotspotY}, auto !important; }`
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
