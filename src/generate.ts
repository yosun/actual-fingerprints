import { samplePattern, type Pattern } from './pattern'
import { silhouette, kernelIds } from './field'
import { grow } from './grow'
import { extract, type Minutia } from './minutiae'

export interface Fingerprint {
  seed: string
  width: number
  height: number
  pattern: Pattern
  period: number
  pixels: Uint8Array
  mask: Uint8Array
  minutiae: Minutia[]
}

export type FingerprintRaster = Omit<Fingerprint, 'minutiae'>

function render(seed: string | number, { width = 320, height = 400, pattern, hand }: {
  width?: number
  height?: number
  pattern?: Pattern
  hand?: 'left' | 'right'
} = {}, includeRidges = true) {
  const s = String(seed)
  const spec = samplePattern(s, width, height, pattern, hand)
  const mask = silhouette(s, width, height)
  const ids = kernelIds(s, spec, mask, width, height)
  const { gray, ridges } = grow(s, spec, mask, ids, width, height, includeRidges)
  const raster = { seed: s, width, height, pattern: spec.pattern, period: spec.period, pixels: gray, mask }
  return { raster, ridges }
}

export function generateRaster(seed: string | number, options?: {
  width?: number
  height?: number
  pattern?: Pattern
  hand?: 'left' | 'right'
}): FingerprintRaster {
  return render(seed, options, false).raster
}

export function generate(seed: string | number, options?: {
  width?: number
  height?: number
  pattern?: Pattern
  hand?: 'left' | 'right'
}): Fingerprint {
  const { raster, ridges } = render(seed, options)
  if (!ridges) throw new Error('Ridge output unavailable')
  return { ...raster, minutiae: extract(ridges, raster.mask, raster.width, raster.height) }
}

export function toRGBA(p: Fingerprint) {
  const out = new Uint8ClampedArray(p.pixels.length * 4)
  for (let i = 0, j = 0; i < p.pixels.length; i++, j += 4) {
    out[j] = out[j + 1] = out[j + 2] = p.pixels[i]
    out[j + 3] = 255
  }
  return out
}
