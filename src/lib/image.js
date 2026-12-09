// Shrinks phone photos before upload so they stay under the 5 MB bucket limit and load fast.

export function fitSize(w, h, max = 1600) {
  if (w <= max && h <= max) return { w, h }
  const k = max / Math.max(w, h)
  return { w: Math.round(w * k), h: Math.round(h * k) }
}

export async function compressImage(file, { max = 1600, quality = 0.8 } = {}) {
  if (!file || !/^image\/(jpeg|png|webp|heic|heif)$/i.test(file.type)) return file
  try {
    const bmp = await createImageBitmap(file)
    const origW = bmp.width
    const { w, h } = fitSize(bmp.width, bmp.height, max)
    const canvas = document.createElement('canvas')
    canvas.width = w; canvas.height = h
    canvas.getContext('2d').drawImage(bmp, 0, 0, w, h)
    bmp.close?.()
    const blob = await new Promise((res) => canvas.toBlob(res, 'image/webp', quality))
    if (!blob || (blob.size >= file.size && w === origW)) return file
    return new File([blob], file.name.replace(/\.[^.]+$/, '') + '.webp', { type: 'image/webp' })
  } catch {
    return file // decoding failed: let the server-side limits decide
  }
}
