import { NAME_MAX } from '../shared/rules'

export function normalizeName(raw: unknown): { name: string; key: string } | null {
  if (typeof raw !== 'string') return null
  const name = raw.trim().normalize('NFC')
  const length = [...name].length
  if (length === 0 || length > NAME_MAX || /[\p{Cc}\p{Co}\p{Cs}\u3164\u115F\u1160\uFFA0\u2800]|(?!\u200D)\p{Cf}|\p{M}{4,}/u.test(name)) return null
  if (!/[\p{L}\p{N}\p{S}]/u.test(name)) return null
  return { name, key: name.normalize('NFKC').replace(/\u200D/gu, '').toLowerCase() }
}
