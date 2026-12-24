import { useEffect, useState } from 'react'
import { Check, Eye, Lock, LogIn, ShieldCheck, UserPlus } from 'lucide-react'
import { LaurelShieldEmblem } from '../components/Emblems'
import { LandingSections } from '../components/LandingSections'
import { useStore } from '../data/store'
import { ta } from '../i18n/authUi'
import { brandCopy } from '../i18n/brand'
import { tl } from '../i18n/landingUi'
import { t } from '../i18n/messages'
import type { AuthChannel, CountryCode, FamilyProfile, FamilyRelation, Locale } from '../types'
import { EMPTY_PROFILE } from '../types'

const PHONE_CODES = [
  { code: '+261', label: 'madagascar' },
  { code: '+237', label: 'cameroon' },
  { code: '+221', label: 'senegal' },
  { code: '+977', label: 'nepal' },
  { code: '+7', label: 'russia' },
  { code: '+33', label: 'france' },
] as const

const COUNTRIES: CountryCode[] = ['MDG', 'CMR', 'SEN', 'NPL']

export function AuthFlow({ resetToken = 0 }: { resetToken?: number }) {
  const { state, authenticateFamily, loginByTrack, suggestLocaleFromDial, startDemoPreview, consumePendingAuthMode } =
    useStore()
  const locale = state.locale
  const [mode, setMode] = useState<'welcome' | 'register' | 'login'>('welcome')
  const [channel, setChannel] = useState<AuthChannel>('phone')
  const [loginKind, setLoginKind] = useState<'phone' | 'email' | 'track'>('phone')
  const [dial, setDial] = useState('+261')
  const [phone, setPhone] = useState('')
  const [email, setEmail] = useState('')
  const [track, setTrack] = useState('')
  const [error, setError] = useState('')
  const [showRegisterCta, setShowRegisterCta] = useState(false)

  useEffect(() => {
    const pending = consumePendingAuthMode()
    setMode(pending ?? 'welcome')
    setError('')
    setShowRegisterCta(false)
    // Only remount/reset when homeTick / resetToken changes.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [resetToken])

  const contactValue = () => {
    if ((mode === 'login' ? loginKind : channel) === 'email') return email.trim()
    return `${dial}${phone.replace(/\D/g, '')}`
  }

  const submitAuth = (purpose: 'register' | 'login') => {
    const active = purpose === 'login' ? loginKind : channel
    setShowRegisterCta(false)
    if (active === 'track') {
      if (!track.trim()) {
        setError(ta(locale, 'needTrack'))
        return
      }
      if (!loginByTrack(track)) {
        setError(ta(locale, 'notFound'))
        setShowRegisterCta(true)
      }
      return
    }
    if (active === 'phone') {
      if (phone.replace(/\D/g, '').length < 6) {
        setError(ta(locale, 'needPhone'))
        return
      }
    } else if (active === 'email') {
      if (!email.trim() || !email.includes('@')) {
        setError(ta(locale, 'needEmail'))
        return
      }
    }
    const contact = contactValue()
    if (!contact) {
      setError(ta(locale, 'needContact'))
      return
    }
    const result = authenticateFamily(active, contact, purpose)
    if (result === 'not-found') {
      setError(ta(locale, 'notFound'))
      setShowRegisterCta(true)
      return
    }
    if (result === 'exists') {
      setError(ta(locale, 'exists'))
      return
    }
    setError('')
  }

  const copy = brandCopy[locale]

  return (
    <div>
      {mode === 'welcome' ? (
        <section className="relative overflow-hidden border-b border-slate-200/70 bg-[linear-gradient(180deg,#EAF0F8_0%,#F8FAFD_48%,#F4F7FB_100%)] text-graphite">
          <div className="pointer-events-none absolute inset-0 flex items-center justify-center" aria-hidden>
            <LaurelShieldEmblem className="h-[340px] w-[340px] opacity-[0.065]" />
          </div>
          <div className="relative mx-auto grid max-w-6xl gap-3 px-4 pt-3 pb-4 lg:grid-cols-[1.15fr_0.85fr] lg:items-stretch lg:gap-8 lg:py-7">
            <div className="contents lg:order-1 lg:flex lg:flex-col lg:justify-between lg:gap-4">
              <div className="order-1 self-start lg:order-none lg:pt-5">
                <span className="inline-flex max-w-full self-start rounded-lg border border-[#163A6B]/20 bg-[#E8F0FA] px-2.5 py-1 text-xs font-semibold leading-snug text-info-ink text-balance">
                  {tl(locale, 'badgeOfficial')}
                </span>
                <h1 className="mt-2.5 text-[26px] font-bold leading-[1.15] tracking-[-0.02em] text-navy sm:mt-3 sm:text-3xl lg:text-4xl lg:leading-[1.12]">
                  {copy.subtitle}
                </h1>
                <p className="mt-1.5 max-w-xl text-sm leading-snug text-muted sm:mt-2 sm:text-base sm:leading-normal">
                  {copy.point1}. {copy.point2}.
                </p>
              </div>
              <div className="order-3 grid grid-cols-1 gap-2 sm:grid-cols-3 sm:gap-2.5 lg:order-none">
                {(
                  [
                    { title: tl(locale, 'badgeAccount'), hint: tl(locale, 'badgeAccountHint') },
                    { title: tl(locale, 'badgeTracker'), hint: tl(locale, 'badgeTrackerHint') },
                    { title: tl(locale, 'badgeLangs'), hint: tl(locale, 'badgeLangsHint') },
                  ] as const
                ).map((fact) => (
                  <div
                    key={fact.title}
                    className="h-full rounded-2xl border border-slate-200/90 bg-card px-3 py-2.5 shadow-[0_1px_2px_rgba(15,23,42,0.04)] sm:py-3"
                  >
                    <div className="flex items-start gap-2">
                      <span className="mt-0.5 flex h-5 w-5 shrink-0 aspect-square items-center justify-center rounded-full bg-ok text-white">
                        <Check size={12} strokeWidth={2.5} />
                      </span>
                      <div className="min-w-0">
                        <p className="text-sm font-semibold text-graphite">{fact.title}</p>
                        <p className="mt-0.5 text-xs leading-snug text-muted">{fact.hint}</p>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </div>
            <section className="order-2 flex flex-col justify-between overflow-hidden rounded-2xl border border-slate-200/90 border-t-[3px] border-t-[#C9A24B] bg-card p-4 shadow-[0_1px_2px_rgba(15,23,42,0.04)] lg:order-2 lg:p-5">
              <div>
                <h2 className="text-lg font-bold tracking-[-0.02em] text-navy sm:text-xl">{ta(locale, 'welcomeTitle')}</h2>
                <p className="mt-1 text-sm text-muted">{tl(locale, 'timeHint')}</p>
                <button
                  type="button"
                  onClick={() => {
                    setMode('register')
                    setError('')
                  }}
                  className="mt-3 inline-flex h-11 w-full items-center justify-center gap-2 rounded-xl bg-ok px-4 text-base font-semibold text-white lg:mt-4 lg:h-12"
                >
                  <UserPlus size={18} />
                  {ta(locale, 'register')}
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setMode('login')
                    setError('')
                  }}
                  className="mt-2 inline-flex h-11 w-full items-center justify-center gap-2 rounded-xl bg-navy px-4 text-base font-semibold text-white lg:h-12"
                >
                  <LogIn size={18} />
                  {ta(locale, 'login')}
                </button>
                <button
                  type="button"
                  onClick={() => startDemoPreview()}
                  className="mt-2 inline-flex h-11 w-full items-center justify-center gap-2 rounded-xl border border-[#D4B263] bg-[#FFFBF0] px-4 text-[15px] font-semibold text-[#8A6615] lg:h-12 lg:text-base"
                >
                  <Eye size={18} />
                  {tl(locale, 'viewDemoCabinet')}
                </button>
              </div>
              <ul className="mt-3 space-y-2 border-t border-slate-100 pt-2.5 lg:mt-4 lg:space-y-2.5 lg:pt-3">
                <li className="flex items-start gap-2 text-xs leading-snug text-muted">
                  <ShieldCheck size={14} className="mt-0.5 shrink-0 text-ok" aria-hidden />
                  <span>{tl(locale, 'trustConsult')}</span>
                </li>
                <li className="flex items-start gap-2 text-xs leading-snug text-muted">
                  <Lock size={14} className="mt-0.5 shrink-0 text-navy" aria-hidden />
                  <span>{tl(locale, 'trustSafe')}</span>
                </li>
              </ul>
            </section>
          </div>
        </section>
      ) : null}

      {mode !== 'welcome' ? (
      <div className="mx-auto w-full max-w-6xl px-4 pb-4 pt-5">
        <PrivacyNote locale={locale} />

        {mode === 'register' || mode === 'login' ? (
          <section className="mt-4 rounded-2xl border border-line bg-card p-4 shadow-sm lg:grid lg:grid-cols-2 lg:items-start lg:gap-8 lg:p-6">
            <div>
            <h1 className="text-2xl font-bold tracking-[-0.02em] text-navy">{mode === 'register' ? ta(locale, 'register') : ta(locale, 'login')}</h1>
            <div className="mt-4 grid gap-2">
              {(mode === 'login' ? (['phone', 'email', 'track'] as const) : (['phone', 'email'] as const)).map((item) => (
                <button
                  key={item}
                  type="button"
                  onClick={() => {
                    if (mode === 'login') setLoginKind(item)
                    else if (item !== 'track') setChannel(item)
                    setError('')
                  }}
                  className={`h-12 rounded-2xl px-4 text-lg font-semibold ${
                    (mode === 'login' ? loginKind : channel) === item ? 'bg-navy text-white' : 'bg-paper text-navy'
                  }`}
                >
                  {item === 'phone' ? ta(locale, 'byPhone') : item === 'email' ? ta(locale, 'byEmail') : ta(locale, 'byTrack')}
                </button>
              ))}
            </div>
            </div>
            <div>

            {(mode === 'login' ? loginKind : channel) === 'phone' ? (
              <div className="mt-4">
                <p className="text-base font-semibold text-navy">{ta(locale, 'countryCode')}</p>
                <div className="mt-2 grid grid-cols-3 gap-1.5 sm:grid-cols-3 sm:gap-2">
                  {PHONE_CODES.map((item) => (
                    <button
                      key={item.code}
                      type="button"
                      onClick={() => {
                        setDial(item.code)
                        suggestLocaleFromDial(item.code)
                      }}
                      className={`flex min-h-11 flex-col items-center justify-center rounded-xl px-1.5 py-1.5 text-center ${
                        dial === item.code ? 'bg-navy text-white' : 'bg-paper text-navy'
                      }`}
                    >
                      <span className="text-sm font-bold tabular-nums leading-none">{item.code}</span>
                      <span className="mt-0.5 max-w-full truncate text-[10px] font-medium leading-tight opacity-90 sm:text-xs">
                        {ta(locale, item.label)}
                      </span>
                    </button>
                  ))}
                </div>
                <label className="mt-3 block text-base font-semibold text-navy">
                  {ta(locale, 'phoneLabel')}
                  <input
                    value={phone}
                    onChange={(event) => setPhone(event.target.value)}
                    inputMode="tel"
                    className="mt-1 h-12 w-full rounded-2xl border-2 border-line bg-card px-4 text-lg"
                  />
                </label>
              </div>
            ) : null}

            {(mode === 'login' ? loginKind : channel) === 'email' ? (
              <label className="mt-4 block text-base font-semibold text-navy">
                {ta(locale, 'emailLabel')}
                <input
                  value={email}
                  onChange={(event) => setEmail(event.target.value)}
                  inputMode="email"
                  className="mt-1 h-12 w-full rounded-2xl border-2 border-line bg-card px-4 text-lg"
                />
              </label>
            ) : null}

            {mode === 'login' && loginKind === 'track' ? (
              <label className="mt-4 block text-base font-semibold text-navy">
                {ta(locale, 'trackLabel')}
                <input
                  value={track}
                  onChange={(event) => setTrack(event.target.value)}
                  className="mt-1 h-12 w-full rounded-2xl border-2 border-line bg-card px-4 text-lg"
                />
              </label>
            ) : null}

            {error ? <p className="mt-3 text-base font-medium text-bad">{error}</p> : null}
            {showRegisterCta && mode === 'login' ? (
              <button
                type="button"
                onClick={() => {
                  setMode('register')
                  setError('')
                  setShowRegisterCta(false)
                }}
                className="mt-3 inline-flex h-12 w-full items-center justify-center rounded-xl bg-info px-4 text-base font-semibold text-white"
              >
                {ta(locale, 'goRegister')}
              </button>
            ) : null}
            <button
              type="button"
              onClick={() => submitAuth(mode === 'register' ? 'register' : 'login')}
              className="mt-4 inline-flex h-12 w-full items-center justify-center rounded-xl bg-ok px-4 text-base font-semibold text-white"
            >
              {ta(locale, 'continue')}
            </button>
            <button type="button" onClick={() => setMode('welcome')} className="mt-3 inline-flex h-12 w-full items-center justify-center rounded-2xl border-2 border-navy text-lg font-semibold text-navy">
              {ta(locale, 'back')}
            </button>
            </div>
          </section>
        ) : null}
      </div>
      ) : null}
      {mode === 'welcome' ? <LandingSections locale={locale} /> : null}
    </div>
  )
}

export function SignedInHome() {
  const { state, familyAccount, familyCase, openCabinet } = useStore()
  const locale = state.locale
  const copy = brandCopy[locale]
  const continueForm = Boolean(familyAccount && !familyAccount.caseId)

  return (
    <div>
      <section className="relative overflow-hidden border-b border-slate-200/70 bg-[linear-gradient(180deg,#EAF0F8_0%,#F8FAFD_48%,#F4F7FB_100%)] text-graphite">
        <div className="pointer-events-none absolute inset-0 flex items-center justify-center" aria-hidden>
          <LaurelShieldEmblem className="h-[340px] w-[340px] opacity-[0.065]" />
        </div>
        <div className="relative mx-auto grid max-w-6xl gap-3 px-4 pt-3 pb-4 lg:grid-cols-[1.15fr_0.85fr] lg:items-stretch lg:gap-8 lg:py-7">
          <div className="contents lg:order-1 lg:flex lg:flex-col lg:justify-between lg:gap-4">
            <div className="order-1 self-start lg:order-none lg:pt-5">
              <span className="inline-flex max-w-full self-start rounded-lg border border-[#163A6B]/20 bg-[#E8F0FA] px-2.5 py-1 text-xs font-semibold leading-snug text-info-ink text-balance">
                {tl(locale, 'badgeOfficial')}
              </span>
              <h1 className="mt-2.5 text-[26px] font-bold leading-[1.15] tracking-[-0.02em] text-navy sm:mt-3 sm:text-3xl lg:text-4xl lg:leading-[1.12]">
                {copy.subtitle}
              </h1>
              <p className="mt-1.5 max-w-xl text-sm leading-snug text-muted sm:mt-2 sm:text-base sm:leading-normal">
                {t(locale, 'signedInHomeHint')}
              </p>
            </div>
            <div className="order-3 grid grid-cols-1 gap-2 sm:grid-cols-3 sm:gap-2.5 lg:order-none">
              {(
                [
                  { title: tl(locale, 'badgeAccount'), hint: tl(locale, 'badgeAccountHint') },
                  { title: tl(locale, 'badgeTracker'), hint: tl(locale, 'badgeTrackerHint') },
                  { title: tl(locale, 'badgeLangs'), hint: tl(locale, 'badgeLangsHint') },
                ] as const
              ).map((fact) => (
                <div
                  key={fact.title}
                  className="h-full rounded-2xl border border-slate-200/90 bg-card px-3 py-2.5 shadow-[0_1px_2px_rgba(15,23,42,0.04)] sm:py-3"
                >
                  <div className="flex items-start gap-2">
                    <span className="mt-0.5 flex h-5 w-5 shrink-0 aspect-square items-center justify-center rounded-full bg-ok text-white">
                      <Check size={12} strokeWidth={2.5} />
                    </span>
                    <div className="min-w-0">
                      <p className="text-sm font-semibold text-graphite">{fact.title}</p>
                      <p className="mt-0.5 text-xs leading-snug text-muted">{fact.hint}</p>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>
          <section className="order-2 flex flex-col justify-between overflow-hidden rounded-2xl border border-slate-200/90 border-t-[3px] border-t-[#C9A24B] bg-card p-4 shadow-[0_1px_2px_rgba(15,23,42,0.04)] lg:order-2 lg:p-5">
            <div>
              <h2 className="text-lg font-bold tracking-[-0.02em] text-navy sm:text-xl">{ta(locale, 'welcomeTitle')}</h2>
              {familyCase ? (
                <p className="mt-2 text-sm font-semibold tabular-nums text-info">
                  {familyCase.trackNumber}
                  {familyAccount?.profile.fullName ? ` · ${familyAccount.profile.fullName}` : ''}
                </p>
              ) : null}
              <button
                type="button"
                onClick={() => openCabinet()}
                className="mt-3 inline-flex h-11 w-full items-center justify-center gap-2 rounded-xl bg-ok px-4 text-base font-semibold text-white lg:mt-4 lg:h-12"
              >
                <LogIn size={18} />
                {continueForm ? t(locale, 'continueForm') : t(locale, 'openCabinet')}
              </button>
            </div>
            <ul className="mt-3 space-y-2 border-t border-slate-100 pt-2.5 lg:mt-4 lg:space-y-2.5 lg:pt-3">
              <li className="flex items-start gap-2 text-xs leading-snug text-muted">
                <ShieldCheck size={14} className="mt-0.5 shrink-0 text-ok" aria-hidden />
                <span>{tl(locale, 'trustConsult')}</span>
              </li>
              <li className="flex items-start gap-2 text-xs leading-snug text-muted">
                <Lock size={14} className="mt-0.5 shrink-0 text-navy" aria-hidden />
                <span>{tl(locale, 'trustSafe')}</span>
              </li>
            </ul>
          </section>
        </div>
      </section>
      <LandingSections locale={locale} />
    </div>
  )
}

export function Questionnaire() {
  const { state, familyAccount, saveQuestionnaire, completeQuestionnaire } = useStore()
  const locale = state.locale
  const [profile, setProfile] = useState<FamilyProfile>(familyAccount?.profile ?? EMPTY_PROFILE)
  const [error, setError] = useState('')
  const step = state.session.questionnaireStep

  const patch = (partial: Partial<FamilyProfile>) => setProfile((prev) => ({ ...prev, ...partial }))

  const next = (to: 1 | 2 | 3) => {
    if (step === 1 && !profile.fullName.trim()) {
      setError(ta(locale, 'needName'))
      return
    }
    saveQuestionnaire(profile, to)
    setError('')
  }

  return (
    <div className="mx-auto w-full max-w-6xl px-4 pb-8 pt-4">
      <PrivacyNote locale={locale} />
      <p className="mt-4 text-sm font-semibold text-info">{ta(locale, 'stepOf', { n: step })}</p>
      <h1 className="text-2xl font-bold tracking-[-0.02em] text-navy">{ta(locale, step === 1 ? 'step1' : step === 2 ? 'step2' : 'step3')}</h1>
      <div className="mt-4 grid gap-3 lg:grid-cols-2">
        {step === 1 ? <ApplicantFields locale={locale} profile={profile} patch={patch} /> : null}
        {step === 2 ? <PassportFields locale={locale} profile={profile} patch={patch} /> : null}
        {step === 3 ? <RelativeFields locale={locale} profile={profile} patch={patch} /> : null}
      </div>
      {error ? <p className="mt-3 text-base font-medium text-bad">{error}</p> : null}
      {step < 3 ? (
        <button type="button" onClick={() => next((step + 1) as 2 | 3)} className="mt-4 inline-flex h-12 w-full items-center justify-center rounded-xl bg-ok text-base font-semibold text-white">
          {ta(locale, 'saveContinue')}
        </button>
      ) : (
        <button
          type="button"
          onClick={() => {
            completeQuestionnaire(profile)
          }}
          className="mt-4 inline-flex h-12 w-full items-center justify-center rounded-xl bg-ok text-base font-semibold text-white"
        >
          {ta(locale, 'finish')}
        </button>
      )}
      {step === 2 ? (
        <button
          type="button"
          onClick={() => {
            const deferred = { ...profile, passportDeferred: true }
            setProfile(deferred)
            saveQuestionnaire(deferred, 3)
          }}
          className="mt-3 inline-flex h-12 w-full items-center justify-center rounded-xl bg-info text-base font-semibold text-white"
        >
          {ta(locale, 'fillLater')}
        </button>
      ) : null}
      {step > 1 ? (
        <button type="button" onClick={() => saveQuestionnaire(profile, (step - 1) as 1 | 2)} className="mt-3 inline-flex h-12 w-full items-center justify-center rounded-2xl border-2 border-navy text-lg font-semibold text-navy">
          {ta(locale, 'back')}
        </button>
      ) : null}
    </div>
  )
}

export function ProfilePanel({ onClose }: { onClose: () => void }) {
  const { state, familyAccount, updateFamilyProfile, logoutFamily, setLocale } = useStore()
  const locale = state.locale
  const [profile, setProfile] = useState<FamilyProfile>(familyAccount?.profile ?? EMPTY_PROFILE)
  const [saved, setSaved] = useState(false)
  const patch = (partial: Partial<FamilyProfile>) => {
    setSaved(false)
    setProfile((prev) => ({ ...prev, ...partial }))
  }

  return (
    <div className="mx-auto w-full max-w-6xl px-4 pb-28 pt-4">
      <PrivacyNote locale={locale} />
      <h1 className="mt-4 text-2xl font-bold tracking-[-0.02em] text-navy">{ta(locale, 'profileTitle')}</h1>
      <p className="mt-2 text-lg text-graphite">{ta(locale, 'profileHint')}</p>
      <div className="mt-4 grid gap-3 lg:grid-cols-2">
        <ApplicantFields locale={locale} profile={profile} patch={patch} />
        <PassportFields locale={locale} profile={profile} patch={patch} />
        <RelativeFields locale={locale} profile={profile} patch={patch} />
      </div>
      <p className="mt-4 text-base font-semibold text-navy">{ta(locale, 'nativeLanguage')}</p>
      <div className="mt-2 grid grid-cols-4 gap-2">
        {(['ru', 'fr', 'en', 'mg'] as Locale[]).map((item) => (
          <button
            key={item}
            type="button"
            onClick={() => setLocale(item)}
            className={`min-h-12 rounded-2xl font-bold ${locale === item ? 'bg-navy text-white' : 'bg-paper text-navy'}`}
          >
            {item.toUpperCase()}
          </button>
        ))}
      </div>
      <button
        type="button"
        onClick={() => {
          updateFamilyProfile(profile)
          setSaved(true)
        }}
        className="mt-4 inline-flex h-12 w-full items-center justify-center rounded-xl bg-ok text-base font-semibold text-white"
      >
        {ta(locale, 'saveProfile')}
      </button>
      {saved ? <p className="mt-2 text-base font-semibold text-ok">{ta(locale, 'saved')}</p> : null}
      <button type="button" onClick={onClose} className="mt-3 inline-flex h-12 w-full items-center justify-center rounded-2xl border-2 border-navy text-lg font-semibold text-navy">
        {ta(locale, 'back')}
      </button>
      <button
        type="button"
        onClick={() => {
          logoutFamily()
          onClose()
        }}
        className="mt-3 inline-flex h-12 w-full items-center justify-center rounded-xl bg-navy text-base font-semibold text-white"
      >
        {ta(locale, 'logout')}
      </button>
    </div>
  )
}

function PrivacyNote({ locale }: { locale: Locale }) {
  return <p className="rounded-2xl border border-remain-line bg-remain px-4 py-3 text-base text-navy">{ta(locale, 'privacy')}</p>
}

function Field({ label, value, onChange, type = 'text' }: { label: string; value: string; onChange: (value: string) => void; type?: string }) {
  return (
    <label className="block text-base font-semibold text-navy">
      {label}
      <input value={value} type={type} onChange={(event) => onChange(event.target.value)} className="mt-1 h-12 w-full rounded-2xl border-2 border-line bg-card px-4 text-lg font-normal" />
    </label>
  )
}

function ApplicantFields({
  locale,
  profile,
  patch,
}: {
  locale: Locale
  profile: FamilyProfile
  patch: (partial: Partial<FamilyProfile>) => void
}) {
  return (
    <>
      <Field label={ta(locale, 'fullName')} value={profile.fullName} onChange={(fullName) => patch({ fullName })} />
      <p className="text-base font-semibold text-navy">{ta(locale, 'country')}</p>
      <div className="grid grid-cols-2 gap-2">
        {COUNTRIES.map((code) => (
          <button
            key={code}
            type="button"
            onClick={() => patch({ country: code })}
            className={`min-h-12 rounded-2xl px-3 font-semibold ${profile.country === code ? 'bg-navy text-white' : 'bg-paper text-navy'}`}
          >
            {ta(locale, code === 'MDG' ? 'madagascar' : code === 'CMR' ? 'cameroon' : code === 'SEN' ? 'senegal' : 'nepal')}
          </button>
        ))}
      </div>
      <Field label={ta(locale, 'city')} value={profile.city} onChange={(city) => patch({ city })} />
      <Field label={ta(locale, 'nativeLanguage')} value={profile.nativeLanguage} onChange={(nativeLanguage) => patch({ nativeLanguage })} />
      <Field label={ta(locale, 'phone')} value={profile.phone} onChange={(phone) => patch({ phone })} />
      <Field label={ta(locale, 'whatsapp')} value={profile.whatsapp} onChange={(whatsapp) => patch({ whatsapp })} />
      <Field label={ta(locale, 'telegram')} value={profile.telegram} onChange={(telegram) => patch({ telegram })} />
      <Field label={ta(locale, 'email')} value={profile.email} onChange={(email) => patch({ email })} />
      <p className="text-base font-semibold text-navy">{ta(locale, 'relation')}</p>
      <div className="grid gap-2">
        {(['spouse', 'mother', 'father', 'child', 'other'] as FamilyRelation[]).map((relation) => (
          <button
            key={relation}
            type="button"
            onClick={() => patch({ relation })}
            className={`min-h-12 rounded-2xl px-3 text-left font-semibold ${profile.relation === relation ? 'bg-navy text-white' : 'bg-paper text-navy'}`}
          >
            {ta(locale, relation)}
          </button>
        ))}
      </div>
    </>
  )
}

function PassportFields({
  locale,
  profile,
  patch,
}: {
  locale: Locale
  profile: FamilyProfile
  patch: (partial: Partial<FamilyProfile>) => void
}) {
  return (
    <>
      <Field label={ta(locale, 'passportNumber')} value={profile.passportNumber} onChange={(passportNumber) => patch({ passportNumber, passportDeferred: false })} />
      <Field label={ta(locale, 'passportIssuedAt')} value={profile.passportIssuedAt} onChange={(passportIssuedAt) => patch({ passportIssuedAt })} type="date" />
      <Field label={ta(locale, 'passportIssuedBy')} value={profile.passportIssuedBy} onChange={(passportIssuedBy) => patch({ passportIssuedBy })} />
      <Field label={ta(locale, 'passportExpiresAt')} value={profile.passportExpiresAt} onChange={(passportExpiresAt) => patch({ passportExpiresAt })} type="date" />
      <Field label={ta(locale, 'birthDate')} value={profile.birthDate} onChange={(birthDate) => patch({ birthDate })} type="date" />
      <Field label={ta(locale, 'address')} value={profile.address} onChange={(address) => patch({ address })} />
    </>
  )
}

function RelativeFields({
  locale,
  profile,
  patch,
}: {
  locale: Locale
  profile: FamilyProfile
  patch: (partial: Partial<FamilyProfile>) => void
}) {
  return (
    <>
      <p className="text-base text-graphite">{ta(locale, 'optional')}</p>
      <Field label={ta(locale, 'deceasedName')} value={profile.deceasedName} onChange={(deceasedName) => patch({ deceasedName })} />
      <Field label={ta(locale, 'deceasedBirthDate')} value={profile.deceasedBirthDate} onChange={(deceasedBirthDate) => patch({ deceasedBirthDate })} type="date" />
      <Field label={ta(locale, 'deceasedCircumstances')} value={profile.deceasedCircumstances} onChange={(deceasedCircumstances) => patch({ deceasedCircumstances })} />
      <Field label={ta(locale, 'unitNumber')} value={profile.unitNumber} onChange={(unitNumber) => patch({ unitNumber })} />
    </>
  )
}
