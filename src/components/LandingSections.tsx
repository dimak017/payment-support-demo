import { Banknote, Camera, FileCheck, FileText, Landmark, Package, ScrollText, UserPlus } from 'lucide-react'
import { tl } from '../i18n/landingUi'
import { localeTag } from '../i18n/messages'
import type { Locale } from '../types'

export function LandingSections({ locale }: { locale: Locale }) {
  const tag = localeTag(locale)
  const steps = [
    { icon: UserPlus, title: tl(locale, 'how1Title'), body: tl(locale, 'how1Body') },
    { icon: Camera, title: tl(locale, 'how2Title'), body: tl(locale, 'how2Body') },
    { icon: Package, title: tl(locale, 'how3Title'), body: tl(locale, 'how3Body') },
    { icon: Banknote, title: tl(locale, 'how4Title'), body: tl(locale, 'how4Body') },
  ]
  const pays = [
    { title: tl(locale, 'pay98'), amount: 5_000_000 },
    { title: tl(locale, 'pay306'), amount: 5_524_892.57 },
    { title: tl(locale, 'pay52'), amount: 3_683_261.71 },
  ]
  const needs = [
    { icon: FileText, title: tl(locale, 'needPassport') },
    { icon: FileCheck, title: tl(locale, 'needKinship') },
    { icon: ScrollText, title: tl(locale, 'needDeath') },
    { icon: Landmark, title: tl(locale, 'needPoa') },
  ]

  return (
    <div className="mx-auto w-full max-w-6xl space-y-8 px-4 py-8">
      <section>
        <h2 className="text-2xl font-semibold text-navy sm:text-3xl">{tl(locale, 'howTitle')}</h2>
        <div className="mt-4 grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
          {steps.map((step, index) => (
            <article key={step.title} className="rounded-3xl border border-line bg-card p-4 shadow-sm">
              <div className="flex items-center gap-3">
                <span className="flex h-12 w-12 items-center justify-center rounded-2xl bg-info-soft text-navy">
                  <step.icon size={22} />
                </span>
                <span className="text-sm font-bold text-info">{index + 1}</span>
              </div>
              <h3 className="mt-3 text-lg font-semibold text-navy">{step.title}</h3>
              <p className="mt-1 text-base text-muted">{step.body}</p>
            </article>
          ))}
        </div>
      </section>

      <section>
        <h2 className="text-2xl font-semibold text-navy sm:text-3xl">{tl(locale, 'payTitle')}</h2>
        <p className="mt-2 text-base text-muted">{tl(locale, 'payNote')}</p>
        <div className="mt-4 grid gap-3 md:grid-cols-3">
          {pays.map((item) => (
            <article key={item.title} className="rounded-3xl border border-line bg-card p-4">
              <p className="text-sm font-semibold text-navy">{item.title}</p>
              <p className="mt-2 text-2xl font-semibold text-navy">{formatGuide(item.amount, tag)}</p>
            </article>
          ))}
        </div>
      </section>

      <section>
        <h2 className="text-2xl font-semibold text-navy sm:text-3xl">{tl(locale, 'needTitle')}</h2>
        <p className="mt-2 text-base text-muted">{tl(locale, 'needHint')}</p>
        <div className="mt-4 grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
          {needs.map((item) => (
            <article key={item.title} className="flex min-h-24 items-center gap-3 rounded-3xl border border-line bg-card p-4">
              <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-info-soft text-navy">
                <item.icon size={22} />
              </span>
              <p className="text-base font-semibold text-navy">{item.title}</p>
            </article>
          ))}
        </div>
      </section>
    </div>
  )
}

function formatGuide(amount: number, tag: string): string {
  const digits = Number.isInteger(amount) ? 0 : 2
  return new Intl.NumberFormat(tag, {
    style: 'currency',
    currency: 'RUB',
    minimumFractionDigits: digits,
    maximumFractionDigits: digits,
  }).format(amount)
}
