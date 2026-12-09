import { describe, it, expect } from 'vitest'
import { photoUrl } from './supabase.js'

describe('photoUrl', () => {
  it('serves demo photos from the site itself', () => { expect(photoUrl('demo/villa-1.webp')).toMatch(/\/demo\/villa-1\.webp$/) })
  it('serves user photos from Supabase Storage', () => { expect(photoUrl('abc/1.webp')).toContain('/storage/v1/object/public/listing-photos/abc/1.webp') })
  it('returns null without a path', () => { expect(photoUrl(null)).toBe(null) })
})
