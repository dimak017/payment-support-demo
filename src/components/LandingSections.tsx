import { Banknote, Camera, Check, Package, UserPlus } from 'lucide-react'
import { ScalesSealEmblem } from './Emblems'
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
    { title: tl(locale, 'needPassport') },
    { title: tl(locale, 'needKinship') },
    { title: tl(locale, 'needDeath') },
    { title: tl(locale, 'needPoa') },
  ]

  return (
    <div className="mx-auto w-full max-w-6xl space-y-5 px-4 pt-5 pb-6">
      <section className="rounded-2xl border border-slate-200/90 bg-card p-4 shadow-[0_1px_2px_rgba(15,23,42,0.04)] sm:p-5">
        <h2 className="text-xl font-bold tracking-[-0.02em] text-navy text-balance sm:text-2xl">{tl(locale, 'howTitle')}</h2>
        <div className="mt-4 md:hidden">
          <ol className="relative space-y-0 pl-0">
            {steps.map((step, index) => (
              <li key={step.title} className="relative flex gap-3 pb-5 last:pb-0">
                {index < steps.length - 1 ? (
                  <span
                    className="absolute top-8 bottom-0 left-[15px] w-px bg-gradient-to-b from-[#C9A24B] via-slate-300 to-[#C9A24B]"
                    aria-hidden
                  />
                ) : null}
                <span className="relative z-10 flex h-8 w-8 shrink-0 items-center justify-center rounded-full border-2 border-[#C9A24B] bg-navy text-sm font-bold text-[#F5E1A4]">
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
            <div
              className="pointer-events-none absolute top-4 right-[12.5%] left-[12.5%] h-[2px] bg-[linear-gradient(90deg,#C9A24B,#CBD5E1,#C9A24B)]"
              aria-hidden
            />
            {steps.map((step, index) => (
              <article key={step.title} className="relative text-center">
                <span className="relative z-10 mx-auto flex h-8 w-8 items-center justify-center rounded-full border-2 border-[#C9A24B] bg-navy text-sm font-bold text-[#F5E1A4]">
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

      <div className="grid grid-cols-1 items-stretch gap-6 lg:grid-cols-2">
        <section className="flex flex-col">
          <h2 className="text-xl font-bold tracking-[-0.02em] text-navy text-balance sm:text-2xl">{tl(locale, 'payTitle')}</h2>
          <p className="mt-1 text-sm text-muted">{tl(locale, 'payNote')}</p>
          <div className="mt-3 flex flex-1 flex-col justify-between gap-2 rounded-2xl border border-slate-200/90 bg-card p-3 shadow-[0_1px_2px_rgba(15,23,42,0.04)] sm:p-4">
            <div className="space-y-2">
              {pays.map((item) => (
                <article
                  key={item.title}
                  className="flex items-center justify-between gap-3 rounded-xl bg-soft/70 px-3 py-3"
                >
                  <div className="min-w-0">
                    <p className="text-sm font-semibold text-graphite">{item.title}</p>
                    <p className="mt-0.5 text-xs text-muted">{item.hint}</p>
                  </div>
                  <p className="shrink-0 tabular-nums text-base font-bold text-navy sm:text-lg">{formatGuide(item.amount, tag)}</p>
                </article>
              ))}
            </div>
            <article className="flex items-center justify-between gap-3 rounded-xl border border-navy/20 bg-soft px-3 py-3">
              <p className="text-sm font-bold text-navy">{tl(locale, 'payTotal')}</p>
              <p className="tabular-nums text-base font-bold text-navy sm:text-xl">{formatGuide(total, tag)}</p>
            </article>
          </div>
        </section>

        <section className="flex flex-col">
          <h2 className="text-xl font-bold tracking-[-0.02em] text-navy text-balance sm:text-2xl">{tl(locale, 'needTitle')}</h2>
          <p className="mt-1 text-sm text-muted">{tl(locale, 'needHint')}</p>
          <div className="mt-3 flex flex-1 flex-col justify-between gap-3 rounded-2xl border border-slate-200/90 bg-card p-3 shadow-[0_1px_2px_rgba(15,23,42,0.04)] sm:p-4">
            <ul className="grid grid-cols-1 gap-2 sm:grid-cols-2">
              {needs.map((item) => (
                <li key={item.title} className="flex items-center gap-3 rounded-xl bg-soft/70 px-3 py-2.5">
                  <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-ok-soft text-ok">
                    <Check size={14} strokeWidth={2.5} />
                  </span>
                  <p className="text-sm font-semibold text-graphite text-balance">{item.title}</p>
                </li>
              ))}
            </ul>
            <article className="flex items-start gap-3 rounded-2xl border-[1.5px] border-[#C9A24B] bg-[linear-gradient(135deg,#163A6B_0%,#102B50_100%)] p-3.5 text-white sm:p-4">
              <ScalesSealEmblem className="h-14 w-14 shrink-0" />
              <div className="min-w-0">
                <h3 className="text-sm font-bold tracking-[-0.01em] text-[#F5E1A4] sm:text-base">{tl(locale, 'legalTitle')}</h3>
                <p className="mt-1.5 text-xs leading-snug text-white/90 sm:text-sm">{tl(locale, 'legalBody')}</p>
              </div>
            </article>
          </div>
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
