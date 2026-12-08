// The main web address that stores live under, set in the environment file (for example marketspace.co.zm).
let configuredStoreDomain = ''
if (import.meta.env.VITE_STORE_DOMAIN) {
  configuredStoreDomain = import.meta.env.VITE_STORE_DOMAIN
}

function isLocalhost(hostname: string) {
  return hostname === 'localhost' || hostname.endsWith('.localhost')
}

/** Reads a domain such as "marketspace.co.zm" or "https://marketspace.co.zm" into a URL object. */
function readDomainUrl(domain: string) {
  const startsWithProtocol = /^https?:\/\//i.test(domain)
  if (startsWithProtocol) {
    return new URL(domain)
  }
  return new URL('http://' + domain)
}

/** Returns ":8080" for a port, or an empty string when there is no port. */
function portText(port: string) {
  if (port === '') return ''
  return ':' + port
}

/**
 * Builds the address a shopper opens for a store.
 * With a store address (subdomain) and a configured domain this is "https://shop.domain/".
 * Otherwise it falls back to a path such as "/store/<userId>".
 */
export function getStoreUrl(
  userId: string,
  subdomain?: string,
  configuredDomain = configuredStoreDomain,
  currentOrigin = window.location.origin,
) {
  const storePath = '/store/' + encodeURIComponent(userId)

  // Clean the store address: no spaces, all lowercase.
  let slug = ''
  if (subdomain) {
    slug = subdomain.trim().toLowerCase()
  }
  const domain = configuredDomain.trim()

  // Without a valid store address or a domain, use the path.
  if (slug === '') return storePath
  if (!/^[a-z0-9-]+$/.test(slug)) return storePath
  if (domain === '') return storePath

  const hasProtocol = /^https?:\/\//i.test(domain)
  const domainUrl = readDomainUrl(domain)
  const hostname = domainUrl.hostname.toLowerCase()
  const localDomain = isLocalhost(hostname)

  // Choose http or https.
  let protocol = 'https:'
  if (hasProtocol) {
    protocol = domainUrl.protocol
  } else if (localDomain) {
    protocol = new URL(currentOrigin).protocol
  }

  // Choose the port. A local domain borrows the port of the page that is open now.
  let port = domainUrl.port
  if (port === '' && localDomain) {
    port = new URL(currentOrigin).port
  }

  return protocol + '//' + slug + '.' + hostname + portText(port) + '/'
}

/**
 * Finds the store address in a web address.
 * For "shop.marketspace.co.zm" with the domain "marketspace.co.zm" it returns "shop".
 * Returns an empty string when there is no store address.
 */
export function getStoreSubdomain(hostname: string, configuredDomain = configuredStoreDomain) {
  const domain = configuredDomain.trim()
  if (domain === '') return ''

  const domainUrl = readDomainUrl(domain)
  const domainHostname = domainUrl.hostname.toLowerCase()
  const lowercaseHostname = hostname.toLowerCase()
  const suffix = '.' + domainHostname

  if (lowercaseHostname.endsWith(suffix)) {
    return lowercaseHostname.slice(0, -suffix.length)
  }
  return ''
}

/** The address of the main marketplace, for example "https://marketspace.co.zm/". */
export function getMarketplaceRootUrl(
  configuredDomain = configuredStoreDomain,
  currentOrigin = window.location.origin,
) {
  const domain = configuredDomain.trim()

  // No domain configured: use the address of the page that is open now, without extra slashes at the end.
  if (domain === '') {
    return currentOrigin.replace(/\/+$/, '') + '/'
  }

  const domainUrl = readDomainUrl(domain)
  const localDomain = isLocalhost(domainUrl.hostname)
  const currentUrl = new URL(currentOrigin)

  let protocol = 'https:'
  if (localDomain) {
    protocol = currentUrl.protocol
  }

  let port = domainUrl.port
  if (port === '' && localDomain) {
    port = currentUrl.port
  }

  return protocol + '//' + domainUrl.hostname + portText(port) + '/'
}
