import { supabase } from '../lib/supabaseClient'
import { makeMetadataFreeImage } from '../features/marketplace/metadataFreeImage'
import { randomId } from './randomId'

export async function uploadBusinessEvidence(file: File, kind: 'document' | 'endorsement') {
  const { data, error: authError } = await supabase.auth.getUser()
  if (authError || !data.user) throw new Error('Sign in again before submitting verification evidence.')

  const image = await makeMetadataFreeImage(file)
  const path = `${data.user.id}/business/${kind}/${randomId()}.jpg`
  const { error } = await supabase.storage.from('store-private').upload(path, image, {
    contentType: 'image/jpeg',
    upsert: false,
  })
  if (error) throw error
  return path
}
