import { brandCopy } from '../i18n/brand'
import type { CompanyDetails, Locale } from '../types'
import { WaveLogo } from './Logo'

export function BrandFooter({ locale, company }: { locale: Locale; company: CompanyDetails }) {
  const copy = brandCopy[locale]
  const contacts = [company.phone, company.telegram, company.whatsapp].filter(Boolean).join(' · ')

  return (
    <footer className="mt-6 border-t border-line bg-card px-4 py-4 text-graphite">
      <div className="mx-auto flex max-w-6xl flex-col gap-3 sm:flex-row sm:items-start sm:justify-between sm:gap-6">
        <div className="flex min-w-0 items-start gap-2">
          <WaveLogo className="mt-0.5 h-7 w-7 shrink-0" tone="brand" />
          <div className="min-w-0">
            <p className="text-sm font-semibold tracking-[-0.02em] text-navy">{copy.nameShort}</p>
            <p className="mt-0.5 text-xs leading-snug text-slate-500 text-pretty sm:max-w-md">{copy.trust}</p>
          </div>
        </div>
        <div className="min-w-0 text-xs leading-snug text-slate-500 sm:max-w-xs sm:text-right">
          <p className="break-words">{company.legalName || copy.requisites}</p>
          <p className="mt-0.5 break-words">
            {copy.innLabel}: {company.inn || '—'}
            {contacts ? ` · ${contacts}` : ` · ${copy.contacts}`}
          </p>
        </div>
      </div>
    </footer>
  )
}
