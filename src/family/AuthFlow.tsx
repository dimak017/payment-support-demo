import { useState } from 'react'
import { Check, LogIn, UserPlus } from 'lucide-react'
import { LandingSections } from '../components/LandingSections'
import { WaveLogo } from '../components/Logo'
import { useStore } from '../data/store'
import { ta } from '../i18n/authUi'
import { brandCopy } from '../i18n/brand'
import { tl } from '../i18n/landingUi'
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

export function AuthFlow() {
  const { state, authenticateFamily, loginByTrack, suggestLocaleFromDial } = useStore()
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

  const contactValue = () => {
    if ((mode === 'login' ? loginKind : channel) === 'email') return email.trim()
    return `${dial}${phone.replace(/\D/g, '')}`
  }

  const submitAuth = (purpose: 'register' | 'login') => {
    const active = purpose === 'login' ? loginKind : channel
    setShowRegisterCta(false)
    if (active === 'track') {
      if (!loginByTrack(track)) {
        setError(ta(locale, 'notFound'))
        setShowRegisterCta(true)
      }
      return
    }
    const contact = contactValue()
    if (!contact || (active === 'phone' && phone.replace(/\D/g, '').length < 6) || (active === 'email' && !contact.includes('@'))) {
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
        <section className="bg-paper text-graphite">
          <div className="mx-auto grid max-w-6xl gap-4 px-4 py-5 lg:grid-cols-[1.15fr_0.85fr] lg:items-stretch lg:py-6">
            <div className="order-2 rounded-3xl border border-line bg-card p-4 shadow-sm lg:order-1 lg:p-6">
              <WaveLogo className="h-11 w-11" tone="brand" />
              <p className="mt-3 text-xs font-semibold tracking-[0.14em] text-navy">{copy.name}</p>
              <h1 className="mt-3 text-2xl font-semibold leading-tight text-navy lg:text-3xl">{copy.subtitle}</h1>
              <ul className="mt-4 space-y-2">
                {[copy.point1, copy.point2, copy.point3].map((point) => (
                  <li key={point} className="flex items-start gap-2 text-sm text-graphite lg:text-base">
                    <Check size={16} className="mt-1 shrink-0 text-ok" />
                    <span>{point}</span>
                  </li>
                ))}
              </ul>
              <div className="mt-4 flex flex-wrap gap-2">
                {[tl(locale, 'badgeOfficial'), tl(locale, 'badgeAccount'), tl(locale, 'badgeTracker'), tl(locale, 'badgeLangs')].map((badge) => (
                  <span key={badge} className="rounded-full bg-info-soft px-3 py-1 text-xs font-semibold text-info-ink">
                    {badge}
                  </span>
                ))}
              </div>
            </div>
            <section className="order-1 rounded-3xl border border-line bg-card p-4 text-graphite shadow-sm lg:order-2 lg:p-6">
              <h2 className="font-serif text-3xl text-navy">{ta(locale, 'welcomeTitle')}</h2>
              <p className="mt-2 text-base text-graphite">{tl(locale, 'timeHint')}</p>
              <button
                type="button"
                onClick={() => {
                  setMode('register')
                  setError('')
                }}
                className="mt-5 inline-flex min-h-14 w-full items-center justify-center gap-2 rounded-2xl bg-ok px-4 text-lg font-semibold text-white"
              >
                <UserPlus size={22} />
                {ta(locale, 'register')}
              </button>
              <button
                type="button"
                onClick={() => {
                  setMode('login')
                  setError('')
                }}
                className="mt-3 inline-flex min-h-14 w-full items-center justify-center gap-2 rounded-2xl bg-navy px-4 text-lg font-semibold text-white"
              >
                <LogIn size={22} />
                {ta(locale, 'login')}
              </button>
              <p className="mt-4 text-sm text-graphite">{tl(locale, 'privacyShort')}</p>
            </section>
          </div>
        </section>
      ) : null}

      <div className="mx-auto w-full max-w-6xl px-4 pb-4 pt-5">
        {mode !== 'welcome' ? <PrivacyNote locale={locale} /> : null}

        {mode === 'register' || mode === 'login' ? (
          <section className="mt-4 rounded-3xl border border-line bg-card p-4 shadow-sm lg:grid lg:grid-cols-2 lg:items-start lg:gap-8 lg:p-6">
            <div>
            <h1 className="font-serif text-3xl text-navy">{mode === 'register' ? ta(locale, 'register') : ta(locale, 'login')}</h1>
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
                  className={`min-h-14 rounded-2xl px-4 text-lg font-semibold ${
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
                <div className="mt-2 grid grid-cols-2 gap-2">
                  {PHONE_CODES.map((item) => (
                    <button
                      key={item.code}
                      type="button"
                      onClick={() => {
                        setDial(item.code)
                        suggestLocaleFromDial(item.code)
                      }}
                      className={`min-h-12 rounded-2xl px-3 text-base font-semibold ${dial === item.code ? 'bg-navy text-white' : 'bg-paper text-navy'}`}
                    >
                      {item.code} · {ta(locale, item.label)}
                    </button>
                  ))}
                </div>
                <label className="mt-3 block text-base font-semibold text-navy">
                  {ta(locale, 'phoneLabel')}
                  <input
                    value={phone}
                    onChange={(event) => setPhone(event.target.value)}
                    inputMode="tel"
                    className="mt-1 min-h-14 w-full rounded-2xl border-2 border-line bg-card px-4 text-lg"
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
                  className="mt-1 min-h-14 w-full rounded-2xl border-2 border-line bg-card px-4 text-lg"
                />
              </label>
            ) : null}

            {mode === 'login' && loginKind === 'track' ? (
              <label className="mt-4 block text-base font-semibold text-navy">
                {ta(locale, 'trackLabel')}
                <input
                  value={track}
                  onChange={(event) => setTrack(event.target.value)}
                  className="mt-1 min-h-14 w-full rounded-2xl border-2 border-line bg-card px-4 text-lg"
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
                className="mt-3 inline-flex min-h-14 w-full items-center justify-center rounded-2xl bg-info px-4 text-lg font-semibold text-white"
              >
                {ta(locale, 'goRegister')}
              </button>
            ) : null}
            <button
              type="button"
              onClick={() => submitAuth(mode === 'register' ? 'register' : 'login')}
              className="mt-4 inline-flex min-h-14 w-full items-center justify-center rounded-2xl bg-ok px-4 text-lg font-semibold text-white"
            >
              {ta(locale, 'continue')}
            </button>
            <button type="button" onClick={() => setMode('welcome')} className="mt-3 inline-flex min-h-14 w-full items-center justify-center rounded-2xl border-2 border-navy text-lg font-semibold text-navy">
              {ta(locale, 'back')}
            </button>
            </div>
          </section>
        ) : null}
      </div>
      {mode === 'welcome' ? <LandingSections locale={locale} /> : null}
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
      <h1 className="font-serif text-3xl text-navy">{ta(locale, step === 1 ? 'step1' : step === 2 ? 'step2' : 'step3')}</h1>
      <div className="mt-4 grid gap-3 lg:grid-cols-2">
        {step === 1 ? <ApplicantFields locale={locale} profile={profile} patch={patch} /> : null}
        {step === 2 ? <PassportFields locale={locale} profile={profile} patch={patch} /> : null}
        {step === 3 ? <RelativeFields locale={locale} profile={profile} patch={patch} /> : null}
      </div>
      {error ? <p className="mt-3 text-base font-medium text-bad">{error}</p> : null}
      {step < 3 ? (
        <button type="button" onClick={() => next((step + 1) as 2 | 3)} className="mt-4 inline-flex min-h-14 w-full items-center justify-center rounded-2xl bg-ok text-lg font-semibold text-white">
          {ta(locale, 'saveContinue')}
        </button>
      ) : (
        <button
          type="button"
          onClick={() => {
            completeQuestionnaire(profile)
          }}
          className="mt-4 inline-flex min-h-14 w-full items-center justify-center rounded-2xl bg-ok text-lg font-semibold text-white"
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
          className="mt-3 inline-flex min-h-14 w-full items-center justify-center rounded-2xl bg-info text-lg font-semibold text-white"
        >
          {ta(locale, 'fillLater')}
        </button>
      ) : null}
      {step > 1 ? (
        <button type="button" onClick={() => saveQuestionnaire(profile, (step - 1) as 1 | 2)} className="mt-3 inline-flex min-h-14 w-full items-center justify-center rounded-2xl border-2 border-navy text-lg font-semibold text-navy">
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
      <h1 className="mt-4 font-serif text-3xl text-navy">{ta(locale, 'profileTitle')}</h1>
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
        className="mt-4 inline-flex min-h-14 w-full items-center justify-center rounded-2xl bg-ok text-lg font-semibold text-white"
      >
        {ta(locale, 'saveProfile')}
      </button>
      {saved ? <p className="mt-2 text-base font-semibold text-ok">{ta(locale, 'saved')}</p> : null}
      <button type="button" onClick={onClose} className="mt-3 inline-flex min-h-14 w-full items-center justify-center rounded-2xl border-2 border-navy text-lg font-semibold text-navy">
        {ta(locale, 'back')}
      </button>
      <button
        type="button"
        onClick={() => {
          logoutFamily()
          onClose()
        }}
        className="mt-3 inline-flex min-h-14 w-full items-center justify-center rounded-2xl bg-navy text-lg font-semibold text-white"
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
      <input value={value} type={type} onChange={(event) => onChange(event.target.value)} className="mt-1 min-h-14 w-full rounded-2xl border-2 border-line bg-card px-4 text-lg font-normal" />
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
