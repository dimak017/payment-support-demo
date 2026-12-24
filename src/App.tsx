import { ChevronDown, Menu, RotateCcw, X } from 'lucide-react'
import { useEffect, useRef, useState } from 'react'
import { AdminPanel } from './admin/AdminPanel'
import { BrandFooter } from './components/BrandFooter'
import { LaurelShieldEmblem } from './components/Emblems'
import { StoreProvider, useStore } from './data/store'
import { FamilyCabinet } from './family/FamilyCabinet'
import { brandCopy } from './i18n/brand'
import { LOCALES, t } from './i18n/messages'
import { ta } from './i18n/authUi'

const LANG_NAMES: Record<string, string> = {
  ru: 'Русский',
  fr: 'Français',
  en: 'English',
  mg: 'Malagasy',
}

export default function App() {
  return (
    <StoreProvider>
      <Shell />
    </StoreProvider>
  )
}

function BrandHomeButton({
  name,
  tagline,
  ariaLabel,
}: {
  name: string
  tagline: string
  ariaLabel: string
}) {
  const { goHome } = useStore()
  return (
    <button
      type="button"
      onClick={() => goHome()}
      aria-label={ariaLabel}
      className="group flex min-w-0 flex-1 cursor-pointer items-center gap-2.5 rounded-xl py-1 text-left outline-none transition hover:bg-white/10 focus-visible:ring-2 focus-visible:ring-white/80 focus-visible:ring-offset-2 focus-visible:ring-offset-navy"
    >
      <LaurelShieldEmblem className="h-10 w-10 shrink-0 sm:h-11 sm:w-11" />
      <span className="min-w-0">
        <span className="block truncate text-[13px] font-semibold tracking-[-0.02em] text-white sm:text-sm">{name}</span>
        <span className="mt-0.5 hidden truncate text-[10px] font-medium tracking-[0.01em] text-[#E6C97A] md:block">
          {tagline}
        </span>
      </span>
    </button>
  )
}

function LanguageSelect() {
  const { state, setLocale } = useStore()
  const locale = state.locale
  const [open, setOpen] = useState(false)
  const ref = useRef<HTMLDivElement>(null)

  useEffect(() => {
    const onDoc = (event: MouseEvent) => {
      if (!ref.current?.contains(event.target as Node)) setOpen(false)
    }
    document.addEventListener('mousedown', onDoc)
    return () => document.removeEventListener('mousedown', onDoc)
  }, [])

  return (
    <div className="relative" ref={ref}>
      <button
        type="button"
        onClick={() => setOpen((value) => !value)}
        className="inline-flex h-8 items-center gap-1 rounded-lg bg-white/10 px-2.5 text-xs font-semibold text-white hover:bg-white/15 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white/70"
        aria-label={t(locale, 'language')}
        aria-expanded={open}
      >
        {locale.toUpperCase()}
        <ChevronDown size={14} className={`transition ${open ? 'rotate-180' : ''}`} />
      </button>
      {open ? (
        <div className="absolute right-0 z-40 mt-1.5 min-w-40 overflow-hidden rounded-xl border border-line bg-card shadow-[0_8px_24px_rgba(15,23,42,0.12)]">
          {LOCALES.map((item) => (
            <button
              key={item.id}
              type="button"
              onClick={() => {
                setLocale(item.id)
                setOpen(false)
              }}
              className={`flex w-full items-center justify-between px-3 py-2.5 text-left text-sm ${
                locale === item.id ? 'bg-soft font-semibold text-navy' : 'text-graphite hover:bg-paper'
              }`}
            >
              <span>{LANG_NAMES[item.id]}</span>
              <span className="tabular-nums text-xs text-muted">{item.label}</span>
            </button>
          ))}
        </div>
      ) : null}
    </div>
  )
}

function DemoMenu() {
  const { state, setRole, resetDemo } = useStore()
  const family = state.role === 'family'
  const locale = state.locale
  const [open, setOpen] = useState(false)
  const ref = useRef<HTMLDivElement>(null)

  useEffect(() => {
    const onDoc = (event: MouseEvent) => {
      if (!ref.current?.contains(event.target as Node)) setOpen(false)
    }
    document.addEventListener('mousedown', onDoc)
    return () => document.removeEventListener('mousedown', onDoc)
  }, [])

  return (
    <div className="relative" ref={ref}>
      <button
        type="button"
        onClick={() => setOpen((value) => !value)}
        className="inline-flex h-8 w-8 items-center justify-center rounded-lg bg-white/10 text-white hover:bg-white/15 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white/70"
        aria-label="Демо-меню"
        aria-expanded={open}
      >
        {open ? <X size={16} /> : <Menu size={16} />}
      </button>
      {open ? (
        <div className="absolute right-0 z-40 mt-1.5 w-56 overflow-hidden rounded-xl border border-line bg-card shadow-[0_8px_24px_rgba(15,23,42,0.12)]">
          <button
            type="button"
            onClick={() => {
              setRole('family')
              setOpen(false)
            }}
            className={`flex w-full px-3 py-2.5 text-left text-sm ${family ? 'bg-soft font-semibold text-navy' : 'text-graphite hover:bg-paper'}`}
          >
            {family ? t(locale, 'roleFamily') : 'Кабинет семьи'}
          </button>
          <button
            type="button"
            onClick={() => {
              setRole('admin')
              setOpen(false)
            }}
            className={`flex w-full px-3 py-2.5 text-left text-sm ${!family ? 'bg-soft font-semibold text-navy' : 'text-graphite hover:bg-paper'}`}
          >
            {family ? t(locale, 'roleAdmin') : 'Админ-панель'}
          </button>
          <button
            type="button"
            onClick={() => {
              if (window.confirm(family ? t(locale, 'resetConfirm') : 'Вернуть все демо-дела к исходному состоянию?')) {
                resetDemo()
                setOpen(false)
              }
            }}
            className="flex w-full items-center gap-2 border-t border-line px-3 py-2.5 text-left text-sm text-bad hover:bg-bad-soft"
          >
            <RotateCcw size={14} />
            {family ? t(locale, 'resetDemo') : 'Сбросить демо-данные'}
          </button>
        </div>
      ) : null}
    </div>
  )
}

function Shell() {
  const { state, setRole, resetDemo, stopPreview, exitDemoToRegister } = useStore()
  const locale = state.locale
  const family = state.role === 'family'
  const copy = brandCopy[family ? locale : 'ru']
  const homeLabel = family ? t(locale, 'goHome') : 'На главную'
  const demoPreview = state.session.previewKind === 'demo'
  const adminPreview = Boolean(state.session.previewCaseId) && state.session.previewKind !== 'demo'

  useEffect(() => {
    document.documentElement.lang = locale
  }, [locale])

  return (
    <div className="min-h-dvh bg-paper text-graphite">
      <header className="sticky top-0 z-30 border-b-[2.5px] border-[#C9A24B] bg-navy text-white">
        <div className="mx-auto flex h-14 max-w-6xl items-center gap-2 px-3 sm:px-4">
          <BrandHomeButton name={copy.nameShort} tagline={copy.headerTagline} ariaLabel={homeLabel} />
          <div className="flex shrink-0 items-center gap-1.5">
            <LanguageSelect />
            <div className="md:hidden">
              <DemoMenu />
            </div>
          </div>
        </div>
        <div className="border-t border-white/10 bg-navy-2/40">
          <div className="mx-auto flex h-8 max-w-6xl items-center justify-between gap-2 px-3 text-[11px] text-white/80 sm:px-4">
            <p className="min-w-0 truncate">
              Демо-режим: {family ? 'Семья' : 'Админ'}
            </p>
            <div className="flex shrink-0 items-center gap-1">
              <button
                type="button"
                onClick={() => setRole('family')}
                className={`rounded-md px-2 py-0.5 font-semibold ${family ? 'bg-white text-navy' : 'text-white/80 hover:bg-white/10'}`}
              >
                Семья
              </button>
              <button
                type="button"
                onClick={() => setRole('admin')}
                className={`rounded-md px-2 py-0.5 font-semibold ${!family ? 'bg-white text-navy' : 'text-white/80 hover:bg-white/10'}`}
              >
                Админ
              </button>
              <button
                type="button"
                onClick={() => {
                  if (window.confirm(family ? t(locale, 'resetConfirm') : 'Вернуть все демо-дела к исходному состоянию?')) resetDemo()
                }}
                className="rounded-md px-2 py-0.5 font-semibold text-white/80 hover:bg-white/10"
              >
                Сброс
              </button>
            </div>
          </div>
        </div>
      </header>
      {family && demoPreview ? (
        <div className="border-b border-[#E6C97A]/60 bg-[#FFFBF0] px-3 py-2 text-[#8A6615]">
          <div className="mx-auto flex max-w-6xl flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
            <p className="text-sm font-medium leading-snug">{ta(locale, 'demoBar')}</p>
            <div className="flex shrink-0 flex-wrap items-center gap-2 sm:flex-nowrap">
              <button
                type="button"
                onClick={() => stopPreview()}
                className="inline-flex h-10 items-center whitespace-nowrap rounded-xl border border-[#D4B263] bg-white px-4 text-sm font-semibold text-[#8A6615]"
              >
                {ta(locale, 'demoBackHome')}
              </button>
              <button
                type="button"
                onClick={() => exitDemoToRegister()}
                className="inline-flex h-10 items-center whitespace-nowrap rounded-xl bg-ok px-4 text-sm font-semibold text-white"
              >
                {ta(locale, 'demoRegister')}
              </button>
            </div>
          </div>
        </div>
      ) : null}
      {family && adminPreview ? (
        <div className="border-b border-remain-line bg-remain px-3 py-2 text-navy">
          <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-2">
            <p className="text-sm font-semibold">{ta(locale, 'previewBar')}</p>
            <button type="button" onClick={() => stopPreview()} className="inline-flex h-10 items-center rounded-xl bg-navy px-4 text-sm font-semibold text-white">
              {ta(locale, 'previewBack')}
            </button>
          </div>
        </div>
      ) : null}
      {family ? <FamilyCabinet /> : <AdminPanel />}
      <div className={family ? 'pb-20 lg:pb-0' : ''}>
        <BrandFooter locale={family ? locale : 'ru'} company={state.settings.company} />
      </div>
    </div>
  )
}
