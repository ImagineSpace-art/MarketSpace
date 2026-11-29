import { createClient } from 'https://esm.sh/@supabase/supabase-js@2'
import {
  cleanUserDirectorySearch,
  isUserDirectoryRole,
  isUserDirectoryStoreStatus,
  maskPhoneNumber,
} from '../_shared/adminUserDirectory.ts'

const allowedOrigin = Deno.env.get('ALLOWED_ORIGIN') || '*'
const corsHeaders = {
  'Access-Control-Allow-Origin': allowedOrigin,
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
  'Access-Control-Allow-Methods': 'POST, OPTIONS',
  Vary: 'Origin',
}
const PAGE_SIZE = 25
const MAX_PAGE = 1_000_000

type Json = Record<string, unknown>
type Context = {
  admin: ReturnType<typeof createClient>
  userId: string
}

function respond(body: Json, status = 200) {
  return new Response(JSON.stringify(body), {
    status,
    headers: { ...corsHeaders, 'Content-Type': 'application/json' },
  })
}

function fail(message: string, status = 400) {
  return respond({ error: message }, status)
}

async function loadContext(request: Request): Promise<Context | Response> {
  const authorization = request.headers.get('Authorization')
  if (!authorization?.startsWith('Bearer ')) return fail('Sign in to continue.', 401)

  const url = Deno.env.get('SUPABASE_URL')
  const anonKey = Deno.env.get('SUPABASE_ANON_KEY')
  const serviceRoleKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')
  if (!url || !anonKey || !serviceRoleKey) return fail('User directory service is not configured.', 503)

  const authClient = createClient(url, anonKey, { global: { headers: { Authorization: authorization } } })
  const { data, error } = await authClient.auth.getUser()
  if (error || !data.user) return fail('Your sign-in session has expired. Please sign in again.', 401)

  return {
    admin: createClient(url, serviceRoleKey, { auth: { autoRefreshToken: false, persistSession: false } }),
    userId: data.user.id,
  }
}

function isContextResponse(context: Context | Response): context is Response {
  return context instanceof Response
}

function isObject(value: unknown): value is Json {
  return value !== null && typeof value === 'object' && !Array.isArray(value)
}

async function listUsers(context: Context, body: Json) {
  const rawSearch = body.search === undefined ? '' : body.search
  if (typeof rawSearch !== 'string') return fail('Search text must be a string.')
  const search = cleanUserDirectorySearch(rawSearch)
  if (search.length > 100) return fail('Search text must be 100 characters or fewer.')

  const role = body.role === undefined ? 'all' : body.role
  if (!isUserDirectoryRole(role)) return fail('Choose a valid user role filter.')
  const storeStatus = body.storeStatus === undefined ? 'all' : body.storeStatus
  if (!isUserDirectoryStoreStatus(storeStatus)) return fail('Choose a valid store status filter.')

  const page = body.page === undefined ? 1 : body.page
  if (typeof page !== 'number' || !Number.isInteger(page) || page < 1 || page > MAX_PAGE) {
    return fail(`Page number must be between 1 and ${MAX_PAGE}.`)
  }

  const { data, error } = await context.admin.rpc('get_admin_user_directory', {
    p_search: search,
    p_role: role,
    p_store_status: storeStatus,
    p_page: page,
  })
  if (error) throw new Error('User directory could not be loaded.')

  if (!isObject(data) || !Array.isArray(data.users) ||
    typeof data.totalCount !== 'number' || !Number.isSafeInteger(data.totalCount) || data.totalCount < 0) {
    throw new Error('User directory returned an invalid response.')
  }

  const users = data.users.map((value: unknown) => {
    if (!isObject(value) ||
      typeof value.email !== 'string' ||
      typeof value.role !== 'string' ||
      !isUserDirectoryRole(value.role) ||
      value.role === 'all' ||
      typeof value.joinedAt !== 'string' ||
      (value.name !== null && typeof value.name !== 'string') ||
      (value.storeName !== null && typeof value.storeName !== 'string') ||
      (value.storeStatus !== null && typeof value.storeStatus !== 'string') ||
      (value.phoneNumber !== null && typeof value.phoneNumber !== 'string')) {
      throw new Error('User directory returned an invalid user record.')
    }

    let normalizedStoreStatus: Exclude<typeof storeStatus, 'all'>
    if (value.storeStatus === null) {
      normalizedStoreStatus = 'no_store'
    } else if (isUserDirectoryStoreStatus(value.storeStatus) && value.storeStatus !== 'all') {
      normalizedStoreStatus = value.storeStatus
    } else {
      throw new Error('User directory returned an invalid store status.')
    }

    return {
      name: typeof value.name === 'string' ? value.name : '',
      email: value.email,
      role: value.role,
      storeName: typeof value.storeName === 'string' ? value.storeName : 'No store',
      storeStatus: normalizedStoreStatus,
      joinedAt: value.joinedAt,
      maskedPhone: maskPhoneNumber(typeof value.phoneNumber === 'string' ? value.phoneNumber : null),
    }
  })

  return respond({ users, totalCount: data.totalCount, page, pageSize: PAGE_SIZE })
}

Deno.serve(async request => {
  if (request.method === 'OPTIONS') return new Response('ok', { headers: corsHeaders })
  if (request.method !== 'POST') return fail('Method not allowed.', 405)

  try {
    const context = await loadContext(request)
    if (isContextResponse(context)) return context

    const { data: moderator, error: moderatorError } = await context.admin
      .from('store_admins')
      .select('user_id')
      .eq('user_id', context.userId)
      .maybeSingle()
    if (moderatorError) throw new Error('Moderator access could not be checked.')
    if (!moderator) return fail('You are not authorized to view the user directory.', 403)

    let body: Json
    try {
      const parsed = await request.json()
      if (!isObject(parsed)) return fail('Request body must be a JSON object.')
      body = parsed
    } catch {
      return fail('Request body must be valid JSON.')
    }

    return await listUsers(context, body)
  } catch (error) {
    console.error('Admin user directory request failed:', error instanceof Error ? error.message : 'Unknown error')
    return fail('User directory could not be loaded.', 500)
  }
})
