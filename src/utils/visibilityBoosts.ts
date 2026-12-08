import { supabase } from '../lib/supabaseClient'
import type { VisibilityBoost } from '../types'
import { randomId } from './randomId'

const ANONYMOUS_VIEWER_KEY = 'marketspace-boost-viewer'
const VIEWER_LOCATION_KEY = 'marketspace-viewer-location-id'

/**
 * Returns the signed-in user's id, or creates a saved id for an anonymous visitor.
 */
export function getBoostViewerKey(userId?: string | null) {
  if (userId) {
    return userId
  }

  let viewerKey = window.localStorage.getItem(ANONYMOUS_VIEWER_KEY)

  if (!viewerKey) {
    viewerKey = randomId()
    window.localStorage.setItem(ANONYMOUS_VIEWER_KEY, viewerKey)
  }

  return viewerKey
}

/** Reads the anonymous viewer's saved location id. */
export function getBoostViewerLocation() {
  return window.localStorage.getItem(VIEWER_LOCATION_KEY)
}

/** Saves or clears the viewer's location and notifies the rest of the page. */
export function setBoostViewerLocation(locationId: string | null) {
  if (locationId) {
    window.localStorage.setItem(VIEWER_LOCATION_KEY, locationId)
  } else {
    window.localStorage.removeItem(VIEWER_LOCATION_KEY)
  }

  const locationChangedEvent = new CustomEvent('marketspace:boost-location-changed', {
    detail: locationId,
  })

  window.dispatchEvent(locationChangedEvent)
}

/**
 * Assigns a viewer to a stable number from 0 to 99 for audience percentage checks.
 */
export function boostAudienceBucket(viewerKey: string, targetType: string, targetId: string) {
  const combinedKey = viewerKey + ':' + targetType + ':' + targetId
  let hash = 0

  for (let index = 0; index < combinedKey.length; index += 1) {
    const characterCode = combinedKey.charCodeAt(index)
    hash = (Math.imul(hash, 31) + characterCode) >>> 0
  }

  return hash % 100
}

/** Checks whether a visibility boost should be shown to this viewer right now. */
export function isBoostAudienceMatch(
  boost: Pick<VisibilityBoost, 'target_type' | 'target_id' | 'reach_percent' | 'location_id' | 'starts_at' | 'ends_at' | 'status'>,
  viewerKey: string,
  viewerLocationId: string | null,
  now = Date.now(),
) {
  if (boost.status !== 'active') {
    return false
  }

  const startTime = Date.parse(boost.starts_at)
  const endTime = Date.parse(boost.ends_at)

  if (startTime > now) {
    return false
  }

  if (endTime <= now) {
    return false
  }

  if (boost.location_id && boost.location_id !== viewerLocationId) {
    return false
  }

  const viewerBucket = boostAudienceBucket(viewerKey, boost.target_type, boost.target_id)

  if (viewerBucket >= boost.reach_percent) {
    return false
  }

  return true
}

/**
 * Records an impression or click through the database function.
 * The viewer id is supplied when known; otherwise the current session is checked.
 */
export async function recordBoostEvent(
  boostId: string,
  eventType: 'impression' | 'click',
  viewerKey?: string,
  viewerLocationId = getBoostViewerLocation(),
) {
  let effectiveViewerKey = viewerKey

  if (!effectiveViewerKey) {
    const sessionResult = await supabase.auth.getSession()

    if (sessionResult.error) {
      throw new Error('Viewer session could not be checked: ' + sessionResult.error.message)
    }

    const signedInUserId = sessionResult.data.session?.user.id
    effectiveViewerKey = getBoostViewerKey(signedInUserId)
  }

  const databaseResult = await supabase.rpc('record_boost_event', {
    p_boost_id: boostId,
    p_event_type: eventType,
    p_viewer_key: effectiveViewerKey,
    p_viewer_location_id: viewerLocationId,
  })

  if (databaseResult.error) {
    throw new Error('Boost ' + eventType + ' could not be recorded: ' + databaseResult.error.message)
  }

  return Boolean(databaseResult.data)
}
