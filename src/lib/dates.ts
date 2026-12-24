export function todayIso(now = new Date()): string {
  return now.toISOString().slice(0, 10)
}

export function parseDay(iso: string): Date {
  return new Date(`${iso.slice(0, 10)}T00:00:00`)
}

export function daysBetween(fromIso: string, toIso: string): number {
  const from = parseDay(fromIso).getTime()
  const to = parseDay(toIso).getTime()
  return Math.max(0, Math.round((to - from) / 86_400_000))
}

export function addDays(iso: string, days: number): string {
  const date = parseDay(iso)
  date.setDate(date.getDate() + days)
  return todayIso(date)
}

export function formatDate(iso: string, localeTag: string): string {
  return new Intl.DateTimeFormat(localeTag, {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  }).format(parseDay(iso))
}

export function formatDateTime(iso: string, localeTag: string): string {
  return new Intl.DateTimeFormat(localeTag, {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  }).format(new Date(iso))
}

export function nowStamp(): string {
  return new Date().toISOString()
}

export function uid(prefix: string): string {
  return `${prefix}-${Math.random().toString(36).slice(2, 8)}${Date.now().toString(36).slice(-4)}`
}
