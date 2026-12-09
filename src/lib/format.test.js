import { describe, it, expect } from 'vitest'
import { fmt, legal, dist } from './format.js'

describe('format', () => {
  it('groups thousands with spaces', () => { expect(fmt(18000000)).toBe('18 000 000') })
  it('rates the legal standing from documents', () => {
    expect(legal({ acte: true })).toBe('ok')
    expect(legal({ livret: true, seing: true })).toBe('ok')
    expect(legal({ seing: true })).toBe('bad')
    expect(legal({})).toBe('warn')
  })
  it('formats distances', () => {
    expect(dist(1234)).toBe('1,2 km')
    expect(dist(347)).toBe('350 m')
    expect(dist(null)).toBe(null)
  })
})
