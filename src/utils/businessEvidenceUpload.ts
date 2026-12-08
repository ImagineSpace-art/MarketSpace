import { supabase } from '../lib/supabaseClient'
import { makeMetadataFreeImage } from '../features/marketplace/metadataFreeImage'
import { randomId } from './randomId'

/**
 * Uploads a business document or endorsement to the private evidence bucket.
 * The file is converted to a metadata-free image before it is uploaded.
 */
export async function uploadBusinessEvidence(file: File, kind: 'document' | 'endorsement') {
  const userResult = await supabase.auth.getUser()
  const currentUser = userResult.data.user

  if (userResult.error || !currentUser) {
    throw new Error('Sign in again before submitting verification evidence.')
  }

  const imageWithoutMetadata = await makeMetadataFreeImage(file)
  const fileName = randomId() + '.jpg'
  const storagePath = currentUser.id + '/business/' + kind + '/' + fileName

  const uploadResult = await supabase.storage
    .from('store-private')
    .upload(storagePath, imageWithoutMetadata, {
      contentType: 'image/jpeg',
      upsert: false,
    })

  if (uploadResult.error) {
    throw uploadResult.error
  }

  return storagePath
}
