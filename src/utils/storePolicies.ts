export type StorePolicy = {
  id: string
  title: string
  content: string
}

/**
 * Reads the policies saved on a store and returns a clean list.
 * Newer stores keep a list called "policies". Older stores kept a delivery policy and a return policy.
 */
export function normalizeStorePolicies(customerCare: unknown): StorePolicy[] {
  const policies: StorePolicy[] = []

  // Nothing saved, or not an object: there are no policies.
  if (!customerCare || typeof customerCare !== 'object') return policies

  const care = customerCare as Record<string, unknown>
  const savedPolicies = care.policies

  // Newer format: a list of policies.
  if (Array.isArray(savedPolicies)) {
    for (let index = 0; index < savedPolicies.length; index += 1) {
      const value = savedPolicies[index]
      if (!value || typeof value !== 'object') continue

      const policy = value as Record<string, unknown>

      let title = ''
      if (typeof policy.title === 'string') {
        title = policy.title
      }

      let content = ''
      if (typeof policy.content === 'string') {
        content = policy.content
      }

      // Skip policies with an empty title or empty content.
      if (title.trim() === '' || content.trim() === '') continue

      // Use the saved id, or make one from the position in the list.
      let id = 'policy-' + index
      if (typeof policy.id === 'string' && policy.id !== '') {
        id = policy.id
      }

      policies.push({ id: id, title: title, content: content })
    }
    return policies
  }

  // Older format: a delivery policy and a return policy.
  const oldPolicies = [
    { title: 'Delivery', content: care.deliveryPolicy },
    { title: 'Returns and exchanges', content: care.returnPolicy },
  ]

  for (let index = 0; index < oldPolicies.length; index += 1) {
    const oldPolicy = oldPolicies[index]

    if (typeof oldPolicy.content === 'string' && oldPolicy.content.trim() !== '') {
      policies.push({
        id: 'legacy-policy-' + index,
        title: oldPolicy.title,
        content: oldPolicy.content,
      })
    }
  }

  return policies
}

/** Returns an error message, or an empty string when the policies are fine. */
export function validateStorePolicies(policies: StorePolicy[]) {
  if (policies.length > 20) return 'Add no more than 20 store policies.'

  // Titles already used, in lowercase, so "Returns" and "returns" count as the same title.
  const usedTitles = new Set<string>()

  for (const policy of policies) {
    const title = policy.title.trim()
    const content = policy.content.trim()

    if (title === '' || content === '') return 'Complete or remove each policy you add.'
    if (title.length > 80) return 'Policy titles must be 80 characters or fewer.'
    if (content.length > 2000) return 'Each policy must be 2,000 characters or fewer.'

    const lowercaseTitle = title.toLocaleLowerCase()
    if (usedTitles.has(lowercaseTitle)) return 'Each policy must have a different title.'
    usedTitles.add(lowercaseTitle)
  }

  return ''
}
