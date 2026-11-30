export type CookieExchangePlatform = 'okx' | 'binance' | 'bitget' | 'fomo'

/** Cookie exchange 码 → 平台；未知返回 null */
export function mapCookieExchangeToPlatform(exchange: unknown): CookieExchangePlatform | null {
  const value = String(exchange ?? '').trim()

  if (value === '1') return 'okx'
  if (value === '2') return 'binance'
  if (value === '4') return 'bitget'
  if (value === '99') return 'fomo'

  return null
}

export function isBitgetCookieProbeUnavailable(exchange: unknown, status: unknown): boolean {
  return mapCookieExchangeToPlatform(exchange) === 'bitget' && status === 'probe_failed'
}

export function prepareManualCookieUpload(exchange: string, value: string): string {
  if (mapCookieExchangeToPlatform(exchange) === 'bitget' || (!value.trim().startsWith('curl') && !value.includes('-H'))) return value

  const quoted = value.match(/-H\s+(['"])[cC]ookie:\s*(.*?)\1/)
  const unquoted = value.match(/-H\s+[cC]ookie:\s*(\S+)/)
  return quoted?.[2] || unquoted?.[1] || value
}
