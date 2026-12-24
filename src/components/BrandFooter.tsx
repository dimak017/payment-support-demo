import { brandCopy } from '../i18n/brand'
import type { CompanyDetails, Locale } from '../types'
import { WaveLogo } from './Logo'

export function BrandFooter({ locale, company }: { locale: Locale; company: CompanyDetails }) {
  const copy = brandCopy[locale]
  const contacts = [company.phone, company.telegram, company.whatsapp].filter(Boolean).join(' · ')

  return (
    <footer className="mt-8 border-t border-line bg-card px-4 py-6 text-center text-graphite">
      <div className="mx-auto flex max-w-6xl flex-col items-center">
        <WaveLogo className="h-10 w-10" tone="brand" />
        <p className="mt-2 text-xs font-semibold tracking-[0.14em] text-navy">{copy.name}</p>
        <p className="mt-3 text-sm text-muted">{copy.trust}</p>
        <div className="mt-4 h-px w-40 bg-line" />
        <p className="mt-4 text-base text-graphite">{company.legalName || copy.requisites}</p>
        <p className="mt-1 text-sm text-muted">
          {copy.innLabel}: {company.inn || '—'}
        </p>
        <p className="mt-2 text-base text-navy">{contacts || copy.contacts}</p>
      </div>
    </footer>
  )
}
