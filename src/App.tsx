import { RotateCcw } from 'lucide-react'
import { AdminPanel } from './admin/AdminPanel'
import { BrandFooter } from './components/BrandFooter'
import { WaveLogo } from './components/Logo'
import { StoreProvider, useStore } from './data/store'
import { FamilyCabinet } from './family/FamilyCabinet'
import { brandCopy } from './i18n/brand'
import { LOCALES, t } from './i18n/messages'
import { tf } from './i18n/familyUi'
import { ta } from './i18n/authUi'
import { useEffect } from 'react'

export default function App() {
  return (
    <StoreProvider>
      <Shell />
    </StoreProvider>
  )
}

function Shell() {
  const { state, setRole, setLocale, resetDemo, stopPreview } = useStore()
  const locale = state.locale
  const family = state.role === 'family'
  const copy = brandCopy[family ? locale : 'ru']

  useEffect(() => {
    document.documentElement.lang = locale
  }, [locale])

  return (
    <div className="min-h-dvh bg-paper text-graphite">
      <header className="sticky top-0 z-30 bg-navy text-white">
        <div className="mx-auto hidden h-[52px] max-w-6xl items-center gap-3 px-4 lg:flex">
          <WaveLogo className="h-9 w-9" />
          <p className="min-w-0 flex-1 truncate text-xs font-semibold tracking-[0.08em] text-white">{copy.name}</p>
          <div className="flex shrink-0 items-center gap-1.5">
            <button
              type="button"
              onClick={() => setRole('family')}
              className={`h-9 rounded-lg px-3 text-sm font-semibold ${family ? 'bg-white text-navy' : 'bg-white/10 text-white hover:bg-navy-2'}`}
            >
              {family ? t(locale, 'roleFamily') : 'Кабинет семьи'}
            </button>
            <button
              type="button"
              onClick={() => setRole('admin')}
              className={`h-9 rounded-lg px-3 text-sm font-semibold ${!family ? 'bg-white text-navy' : 'bg-white/10 text-white hover:bg-navy-2'}`}
            >
              {family ? t(locale, 'roleAdmin') : 'Админ-панель'}
            </button>
            {family
              ? LOCALES.map((item) => (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => setLocale(item.id)}
                    className={`h-9 min-w-9 rounded-lg px-2 text-sm font-bold ${
                      locale === item.id ? 'bg-white text-navy' : 'bg-white/10 text-white hover:bg-navy-2'
                    }`}
                    aria-label={`${tf(locale, 'langShort')} ${item.label}`}
                  >
                    {item.label}
                  </button>
                ))
              : null}
            <span className="rounded-full bg-white px-2.5 py-1 text-[11px] font-semibold whitespace-nowrap text-navy">
              {family ? t(locale, 'demoBadge').split(' · ')[0] : 'Демо-прототип'}
            </span>
            <button
              type="button"
              onClick={() => {
                if (window.confirm(family ? t(locale, 'resetConfirm') : 'Вернуть все демо-дела к исходному состоянию?')) resetDemo()
              }}
              className="inline-flex h-9 items-center gap-1.5 rounded-lg bg-white/10 px-3 text-sm font-semibold whitespace-nowrap text-white hover:bg-navy-2"
              aria-label={family ? t(locale, 'resetDemo') : 'Сбросить демо-данные'}
            >
              <RotateCcw size={15} />
              {family ? t(locale, 'resetDemo').split(' ')[0] : 'Сбросить'}
            </button>
          </div>
        </div>
        <div className="space-y-2 px-3 py-2 lg:hidden">
          <div className="flex items-center gap-2">
            <WaveLogo className="h-10 w-10" />
            <p className="min-w-0 flex-1 text-[11px] font-semibold leading-tight tracking-[0.06em] text-white">{copy.name}</p>
            <button
              type="button"
              onClick={() => {
                if (window.confirm(family ? t(locale, 'resetConfirm') : 'Вернуть все демо-дела к исходному состоянию?')) resetDemo()
              }}
              className="inline-flex min-h-12 min-w-12 shrink-0 items-center justify-center rounded-xl bg-white/10 text-white"
              aria-label={family ? t(locale, 'resetDemo') : 'Сбросить демо-данные'}
            >
              <RotateCcw size={18} />
            </button>
          </div>
          <div className="grid grid-cols-2 gap-2">
            <button
              type="button"
              onClick={() => setRole('family')}
              className={`min-h-12 rounded-xl px-2 text-sm font-semibold leading-tight ${family ? 'bg-white text-navy' : 'bg-white/10 text-white'}`}
            >
              {family ? t(locale, 'roleFamily') : 'Кабинет семьи'}
            </button>
            <button
              type="button"
              onClick={() => setRole('admin')}
              className={`min-h-12 rounded-xl px-2 text-sm font-semibold leading-tight ${!family ? 'bg-white text-navy' : 'bg-white/10 text-white'}`}
            >
              {family ? t(locale, 'roleAdmin') : 'Админ-панель'}
            </button>
          </div>
          {family ? (
            <div className="grid grid-cols-4 gap-2">
              {LOCALES.map((item) => (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setLocale(item.id)}
                  className={`min-h-12 rounded-xl text-sm font-bold ${
                    locale === item.id ? 'bg-white text-navy' : 'bg-white/10 text-white'
                  }`}
                  aria-label={`${tf(locale, 'langShort')} ${item.label}`}
                >
                  {item.label}
                </button>
              ))}
            </div>
          ) : null}
        </div>
      </header>
      {family && state.session.previewCaseId ? (
        <div className="border-b border-remain-line bg-remain px-3 py-2 text-navy">
          <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-2">
            <p className="text-sm font-semibold">{ta(locale, 'previewBar')}</p>
            <button type="button" onClick={() => stopPreview()} className="min-h-12 rounded-2xl bg-navy px-4 text-sm font-semibold text-white lg:min-h-9">
              {ta(locale, 'previewBack')}
            </button>
          </div>
        </div>
      ) : null}
      {family ? <FamilyCabinet /> : <AdminPanel />}
      <div className={family ? 'pb-24 lg:pb-0' : ''}>
        <BrandFooter locale={family ? locale : 'ru'} company={state.settings.company} />
      </div>
    </div>
  )
}
