export function formatRub(amount: number, localeTag: string): string {
  return new Intl.NumberFormat(localeTag, {
    style: 'currency',
    currency: 'RUB',
    maximumFractionDigits: 2,
  }).format(amount)
}

/** Compact amount for tight KPI cards, e.g. "19,36 млн ₽". */
export function formatRubCompact(amount: number, localeTag: string): string {
  const millions = amount / 1_000_000
  const formatted = new Intl.NumberFormat(localeTag, {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(millions)
  const unit =
    localeTag.startsWith('ru') || localeTag.startsWith('uk')
      ? 'млн ₽'
      : localeTag.startsWith('fr')
        ? 'M ₽'
        : localeTag.startsWith('mg')
          ? 'tapitrisa ₽'
          : 'M ₽'
  return `${formatted} ${unit}`
}

export function formatFileSize(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`
}

export interface MoneySplit {
  received: number
  commission: number
  expenses: number
  toFamily: number
}

export function splitAmount(received: number, expenses: number, commissionPercent: number): MoneySplit {
  const commission = Math.round(received * (commissionPercent / 100) * 100) / 100
  const toFamily = Math.round((received - commission - expenses) * 100) / 100
  return { received, commission, expenses, toFamily }
}
