import { describe, it, expect } from 'vitest'
import { fitSize, compressImage } from './image.js'

describe('fitSize', () => {
  it('shrinks landscape photos to 1600px wide', () => { expect(fitSize(4000, 3000)).toEqual({ w: 1600, h: 1200 }) })
  it('shrinks portrait photos to 1600px tall', () => { expect(fitSize(3000, 4000)).toEqual({ w: 1200, h: 1600 }) })
  it('leaves small photos alone', () => { expect(fitSize(800, 600)).toEqual({ w: 800, h: 600 }) })
  it('handles a 12 MP square photo', () => { expect(fitSize(4000, 4000)).toEqual({ w: 1600, h: 1600 }) })
})

describe('compressImage', () => {
  it('passes PDFs through untouched', async () => {
    const pdf = { type: 'application/pdf', name: 'acte.pdf', size: 10 }
    expect(await compressImage(pdf)).toBe(pdf)
  })
  it('returns the original file when decoding is not possible', async () => {
    const img = { type: 'image/jpeg', name: 'x.jpg', size: 10 }
    expect(await compressImage(img)).toBe(img)
  })
})
