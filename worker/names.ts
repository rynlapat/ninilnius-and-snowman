import { NAME_MAX } from '../shared/rules'

export function normalizeName(raw: unknown): { name: string; key: string } | null {
  if (typeof raw !== 'string') return null
  const name = raw.trim().normalize('NFC')
  const length = [...name].length
  if (length === 0 || length > NAME_MAX || /\p{Cc}/u.test(name)) return null
  return { name, key: name.toLowerCase() }
}
