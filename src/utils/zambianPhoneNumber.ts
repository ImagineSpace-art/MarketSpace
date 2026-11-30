export function formatZambianPhoneNumber(phone: string | undefined): string | undefined {
  if (!phone) return undefined
  const digits = phone.replace(/\D/g, '')
  if (!digits) return undefined
  if (digits.startsWith('260')) return `+${digits}`
  return `+260${digits.replace(/^0/, '')}`
}
