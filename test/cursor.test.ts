import { afterEach, expect, test, vi } from 'vitest'
import { createFingerprintCursor } from '../src/cursor'

afterEach(() => vi.unstubAllGlobals())

test('creates a native cursor image and removes its styles on destroy', () => {
  const classes = new Set<string>()
  const root = {
    classList: {
      add: (value: string) => classes.add(value),
      remove: (value: string) => classes.delete(value),
    },
  }
  const style = { textContent: '', remove: vi.fn() }
  const head = { appendChild: vi.fn() }
  const context = {
    createImageData: (width: number, height: number) => ({
      data: new Uint8ClampedArray(width * height * 4),
    }),
    putImageData: vi.fn(),
  }
  const doc = {
    documentElement: root,
    head,
    createElement: (tag: string) => {
      if (tag === 'style') return style
      return {
        width: 0,
        height: 0,
        getContext: () => context,
        toDataURL: () => 'data:image/png;base64,fingerprint',
      }
    },
  }
  Object.assign(root, { ownerDocument: doc })
  vi.stubGlobal('document', doc)

  const cursor = createFingerprintCursor('alice', { hotspotX: 2, hotspotY: 3 })
  expect(head.appendChild).toHaveBeenCalledWith(style)
  expect(classes.size).toBe(1)
  expect(style.textContent).toContain('data:image/png;base64,fingerprint')
  expect(style.textContent).toContain('2 3, auto !important')

  cursor.destroy()
  cursor.destroy()
  expect(classes.size).toBe(0)
  expect(style.remove).toHaveBeenCalledOnce()
})

test('rejects invalid cursor dimensions and hotspots', () => {
  vi.stubGlobal('document', { documentElement: {} })
  expect(() => createFingerprintCursor('alice', { width: 129 })).toThrow(RangeError)
  expect(() => createFingerprintCursor('alice', { hotspotX: 32 })).toThrow(RangeError)
})
