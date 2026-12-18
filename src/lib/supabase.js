import { createClient } from '@supabase/supabase-js'
import { compressImage } from './image.js'

// Public values: the publishable key is designed to ship in the browser.
// Data is protected by row-level security policies in supabase/migrations.
export const SUPABASE_URL = import.meta.env.VITE_SUPABASE_URL || 'https://qbhqtkxpqjdqctmqnmza.supabase.co'
export const SUPABASE_KEY = import.meta.env.VITE_SUPABASE_KEY || 'sb_publishable_R40GPTxIXrz4D_WFnuVGdQ_OJRi5Eq1'

// مشروع Supabase موحّد يستضيف عدة تطبيقات: كل بيانات MELKI في schema خاصة بها (melki) فقط.
export const APP_ID = 'melki'

export const supabase = createClient(SUPABASE_URL, SUPABASE_KEY, {
  db: { schema: APP_ID },
  // مفتاح جلسة خاص بالتطبيق: لا تختلط الجلسات مع تطبيقات أخرى على النطاق نفسه
  auth: { persistSession: true, autoRefreshToken: true, detectSessionInUrl: true, flowType: 'pkce', storageKey: 'sb-melki-auth' },
})

// Demo photos ship with the site (public/demo/); user photos live in Supabase Storage.
export const photoUrl = (path) =>
  !path ? null
    : path.startsWith('demo/') ? (import.meta.env.BASE_URL || './') + path
      : supabase.storage.from('listing-photos').getPublicUrl(path).data.publicUrl

export async function signedUrl(bucket, path) {
  const { data, error } = await supabase.storage.from(bucket).createSignedUrl(path, 600)
  if (error) throw error
  return data.signedUrl
}

export async function uploadFile(bucket, userId, file, prefix = '') {
  file = await compressImage(file) // phone photos are often 5-12 MB
  const ext = (file.name.split('.').pop() || 'bin').toLowerCase().replace(/[^a-z0-9]/g, '')
  const path = `${userId}/${prefix}${Date.now()}-${Math.random().toString(36).slice(2, 8)}.${ext}`
  const { error } = await supabase.storage.from(bucket).upload(path, file, { upsert: false, contentType: file.type })
  if (error) throw error
  return path
}
