import { Banknote, Camera, Check, FileCheck, FileText, Landmark, Package, UserPlus } from 'lucide-react'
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
    { title: tl(locale, 'pay98'), hint: tl(locale, 'pay98Hint'), amount: 5_000_000 },
    { title: tl(locale, 'pay306'), hint: tl(locale, 'pay306Hint'), amount: 5_524_892.57 },
    { title: tl(locale, 'pay52'), hint: tl(locale, 'pay52Hint'), amount: 3_683_261.71 },
  ]
  const total = pays.reduce((sum, item) => sum + item.amount, 0)
  const needs = [
    { icon: FileText, title: tl(locale, 'needPassport') },
    { icon: FileCheck, title: tl(locale, 'needKinship') },
    { icon: Landmark, title: tl(locale, 'needDeath') },
    { icon: FileCheck, title: tl(locale, 'needPoa') },
  ]

  return (
    <div className="mx-auto w-full max-w-6xl space-y-6 px-4 py-6 md:space-y-6 lg:space-y-6 lg:py-8">
      <section className="rounded-2xl border border-slate-200/90 bg-card p-4 shadow-[0_1px_2px_rgba(15,23,42,0.04)] sm:p-5">
        <h2 className="text-xl font-bold tracking-[-0.02em] text-navy text-balance sm:text-2xl">{tl(locale, 'howTitle')}</h2>
        <div className="mt-4 md:hidden">
          <ol className="relative space-y-0 pl-0">
            {steps.map((step, index) => (
              <li key={step.title} className="relative flex gap-3 pb-5 last:pb-0">
                {index < steps.length - 1 ? (
                  <span className="absolute top-8 bottom-0 left-[15px] w-px bg-slate-200" aria-hidden />
                ) : null}
                <span className="relative z-10 flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-info-soft text-sm font-bold text-navy">
                  {index + 1}
                </span>
                <div className="min-w-0 flex-1 pt-0.5">
                  <div className="flex items-start gap-2">
                    <step.icon size={16} className="mt-0.5 shrink-0 text-navy" />
                    <div>
                      <h3 className="text-sm font-bold text-graphite">{step.title}</h3>
                      <p className="mt-0.5 max-w-[22rem] text-sm text-muted text-pretty">{step.body}</p>
                    </div>
                  </div>
                </div>
              </li>
            ))}
          </ol>
        </div>
        <div className="mt-5 hidden md:block">
          <div className="relative grid grid-cols-4 gap-4 lg:gap-5">
            <div className="absolute top-4 right-8 left-8 h-px bg-slate-200" aria-hidden />
            {steps.map((step, index) => (
              <article key={step.title} className="relative text-center">
                <span className="relative z-10 mx-auto flex h-8 w-8 items-center justify-center rounded-full bg-navy text-sm font-bold text-white">
                  {index + 1}
                </span>
                <div className="mt-3 flex justify-center text-navy">
                  <step.icon size={18} />
                </div>
                <h3 className="mt-2 text-sm font-bold text-graphite text-balance">{step.title}</h3>
                <p className="mx-auto mt-1 max-w-[11.5rem] text-sm leading-snug text-muted text-balance md:max-w-[12.5rem] lg:max-w-[13.5rem]">
                  {step.body}
                </p>
              </article>
            ))}
          </div>
        </div>
      </section>

      <div className="grid gap-6 lg:grid-cols-2 lg:items-start lg:gap-8">
        <section>
          <h2 className="text-xl font-bold tracking-[-0.02em] text-navy text-balance sm:text-2xl">{tl(locale, 'payTitle')}</h2>
          <p className="mt-1 text-sm text-muted">{tl(locale, 'payNote')}</p>
          <div className="mt-3 space-y-2">
            {pays.map((item) => (
              <article
                key={item.title}
                className="flex items-center justify-between gap-3 rounded-2xl border border-slate-200/90 bg-card px-4 py-3 shadow-[0_1px_2px_rgba(15,23,42,0.04)]"
              >
                <div className="min-w-0">
                  <p className="text-sm font-semibold text-graphite">{item.title}</p>
                  <p className="mt-0.5 text-xs text-muted">{item.hint}</p>
                </div>
                <p className="shrink-0 tabular-nums text-base font-bold text-navy sm:text-lg">{formatGuide(item.amount, tag)}</p>
              </article>
            ))}
            <article className="flex items-center justify-between gap-3 rounded-2xl border border-navy/20 bg-soft px-4 py-3">
              <p className="text-sm font-bold text-navy">{tl(locale, 'payTotal')}</p>
              <p className="tabular-nums text-base font-bold text-navy sm:text-xl">{formatGuide(total, tag)}</p>
            </article>
          </div>
        </section>

        <section>
          <h2 className="text-xl font-bold tracking-[-0.02em] text-navy text-balance sm:text-2xl">{tl(locale, 'needTitle')}</h2>
          <p className="mt-1 text-sm text-muted">{tl(locale, 'needHint')}</p>
          <ul className="mt-3 grid gap-2 rounded-2xl border border-slate-200/90 bg-card p-3 shadow-[0_1px_2px_rgba(15,23,42,0.04)] sm:grid-cols-2 sm:p-4 lg:grid-cols-1 xl:grid-cols-2">
            {needs.map((item) => (
              <li key={item.title} className="flex items-center gap-3 rounded-xl bg-soft/70 px-3 py-2.5">
                <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-ok-soft text-ok">
                  <Check size={14} strokeWidth={2.5} />
                </span>
                <p className="text-sm font-semibold text-graphite text-balance">{item.title}</p>
              </li>
            ))}
          </ul>
        </section>
      </div>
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
