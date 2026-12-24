import { Check } from 'lucide-react'
import { brandCopy } from '../i18n/brand'
import type { Locale } from '../types'
import { WaveLogo } from './Logo'

export function BrandBanner({ locale }: { locale: Locale }) {
  const copy = brandCopy[locale]
  return (
    <section className="border-b border-line bg-card px-4 py-5 text-center text-graphite sm:py-6">
      <div className="mx-auto flex max-w-3xl flex-col items-center">
        <WaveLogo className="h-12 w-12" tone="brand" />
        <p className="mt-3 text-xs font-semibold tracking-[0.16em] text-navy">{copy.name}</p>
        <h1 className="mt-4 text-2xl leading-tight text-navy sm:text-4xl">{copy.subtitle}</h1>
        <ul className="mt-5 w-full max-w-xl space-y-3 text-left">
          {[copy.point1, copy.point2, copy.point3].map((point) => (
            <li key={point} className="flex items-start gap-3 text-base text-graphite">
              <span className="mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-info-soft text-navy">
                <Check size={16} />
              </span>
              <span>{point}</span>
            </li>
          ))}
        </ul>
        <p className="mt-4 text-base text-muted">{copy.trust}</p>
      </div>
    </section>
  )
}
