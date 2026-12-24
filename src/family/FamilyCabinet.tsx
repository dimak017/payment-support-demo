import { useMemo, useRef, useState, type ReactNode } from 'react'
import {
  AlertTriangle,
  Camera,
  Check,
  Circle,
  Download,
  FileText,
  HelpCircle,
  Landmark,
  Lock,
  MessageCircle,
  Upload,
  UserRound,
  Wallet,
} from 'lucide-react'
import { useStore } from '../data/store'
import { ta } from '../i18n/authUi'
import { tl } from '../i18n/landingUi'
import { AuthFlow, ProfilePanel, Questionnaire, SignedInHome } from './AuthFlow'
import { localeTag, t, type MessageKey } from '../i18n/messages'
import { tf } from '../i18n/familyUi'
import { formatDate } from '../lib/dates'
import { downloadText, readUpload } from '../lib/files'
import { formatFileSize, formatRub, splitAmount } from '../lib/money'
import { documentTitle, stepDescription, stepTitle } from '../lib/labels'
import { getFamilyAction, type FamilyAction } from '../lib/familyAction'
import {
  currentStep,
  elapsedDays,
  estimatedCloseDate,
  forecastOffset,
  isOverdue,
  remainingDays,
  stepElapsedDays,
} from '../lib/progress'
import type { CaseDocument, CaseFile, Locale, PaymentBranch } from '../types'

type FamilyTab = 'status' | 'documents' | 'money' | 'help'

const TEMPLATES = ['tpl.mandate', 'tpl.pdn', 'tpl.poa', 'tpl.memo'] as const

function actionButtonLabel(action: FamilyAction, locale: Locale): string {
  if (action.kind === 'reshoot') return tf(locale, 'btnRetake')
  if (action.kind === 'upload') {
    return action.document?.templateKey === 'doc.passport'
      ? tf(locale, 'btnUploadPassport')
      : tf(locale, 'btnUploadDocument')
  }
  if (action.kind === 'notary') return tf(locale, 'btnOpenDocuments')
  return tf(locale, 'btnOpenStatus')
}

export function FamilyCabinet() {
  const { state, familyCase, familyAccount, homeSurface, homeTick } = useStore()
  const locale = state.locale
  const [tab, setTab] = useState<FamilyTab>('status')
  const [profileOpen, setProfileOpen] = useState(false)
  const preview = Boolean(state.session.previewCaseId)

  if (!preview && homeSurface) {
    if (state.session.accountId) return <SignedInHome />
    return <AuthFlow key={homeTick} resetToken={homeTick} />
  }
  if (!preview && !state.session.accountId) return <AuthFlow key={homeTick} resetToken={homeTick} />
  if (!preview && familyAccount && !familyAccount.caseId) return <Questionnaire />
  if (!familyCase) return <AuthFlow key={homeTick} resetToken={homeTick} />
  if (profileOpen) return <ProfilePanel onClose={() => setProfileOpen(false)} />

  const selectedCase = familyCase

  return (
    <div className="mx-auto flex min-h-[calc(100dvh-8rem)] w-full max-w-6xl flex-col">
      <nav className="hidden px-4 pt-4 lg:block">
        <div className="grid grid-cols-4 gap-2 rounded-2xl border border-line bg-card p-2">
          <TabButton active={tab === 'status'} icon={<Landmark size={20} />} label={tf(locale, 'tabStatus')} onClick={() => setTab('status')} />
          <TabButton active={tab === 'documents'} icon={<FileText size={20} />} label={tf(locale, 'tabDocuments')} onClick={() => setTab('documents')} />
          <TabButton active={tab === 'money'} icon={<Wallet size={20} />} label={tf(locale, 'tabMoney')} onClick={() => setTab('money')} />
          <TabButton active={tab === 'help'} icon={<HelpCircle size={20} />} label={tf(locale, 'tabHelp')} onClick={() => setTab('help')} />
        </div>
      </nav>
      <div className="grid flex-1 gap-4 px-4 pb-28 pt-4 lg:grid-cols-[minmax(0,1fr)_20rem] lg:pb-6">
        <div>
        <p className="mb-3 flex items-center gap-1.5 text-xs text-slate-600">
          <Lock size={12} className="shrink-0 text-slate-500" aria-hidden />
          <span className="truncate">{tl(locale, 'privacyShort')}</span>
        </p>
        <div className="mb-4 flex items-center justify-between gap-3">
          <div className="min-w-0">
            <p className="text-sm font-semibold tracking-wide text-info">{selectedCase.trackNumber}</p>
            <h1 className="truncate text-xl font-bold tracking-[-0.02em] text-navy sm:text-3xl">{selectedCase.familyName}</h1>
          </div>
          <button
            type="button"
            onClick={() => setProfileOpen(true)}
            className="inline-flex h-9 shrink-0 items-center gap-1.5 rounded-xl border border-slate-300 px-3 text-sm font-semibold text-slate-700 hover:bg-slate-50"
          >
            <UserRound size={16} />
            {ta(locale, 'profile')}
          </button>
        </div>
        <div className="lg:hidden">
          <ActionCard caseFile={selectedCase} locale={locale} onGo={(next) => setTab(next)} />
        </div>
        {tab === 'status' ? <StatusTab caseFile={selectedCase} locale={locale} /> : null}
        {tab === 'documents' ? <DocumentsTab caseFile={selectedCase} locale={locale} /> : null}
        {tab === 'money' ? <MoneyTab caseFile={selectedCase} locale={locale} /> : null}
        {tab === 'help' ? (
          <div>
            <button
              type="button"
              onClick={() => setProfileOpen(true)}
              className="mb-4 inline-flex h-12 w-full items-center justify-center gap-2 rounded-xl bg-navy px-4 text-base font-semibold text-white"
            >
              <UserRound size={22} />
              {ta(locale, 'profileTitle')}
            </button>
            <HelpTab caseFile={selectedCase} locale={locale} />
          </div>
        ) : null}
        </div>
        <aside className="hidden lg:block">
          <div className="sticky top-[68px] space-y-3">
            <ActionCard caseFile={selectedCase} locale={locale} onGo={(next) => setTab(next)} />
            <CaseAside caseFile={selectedCase} locale={locale} onHelp={() => setTab('help')} />
          </div>
        </aside>
      </div>
      <nav className="fixed inset-x-0 bottom-0 z-20 border-t border-slate-200 bg-card pb-[max(0.5rem,env(safe-area-inset-bottom))] lg:hidden">
        <div className="mx-auto grid max-w-6xl grid-cols-4 gap-1 px-3 pt-1.5">
          <TabButton active={tab === 'status'} icon={<Landmark size={20} />} label={tf(locale, 'tabStatus')} onClick={() => setTab('status')} />
          <TabButton active={tab === 'documents'} icon={<FileText size={20} />} label={tf(locale, 'tabDocuments')} onClick={() => setTab('documents')} />
          <TabButton active={tab === 'money'} icon={<Wallet size={20} />} label={tf(locale, 'tabMoney')} onClick={() => setTab('money')} />
          <TabButton active={tab === 'help'} icon={<HelpCircle size={20} />} label={tf(locale, 'tabHelp')} onClick={() => setTab('help')} />
        </div>
      </nav>
    </div>
  )
}

function CaseAside({
  caseFile,
  locale,
  onHelp,
}: {
  caseFile: CaseFile
  locale: Locale
  onHelp: () => void
}) {
  const { today } = useStore()
  const tag = localeTag(locale)
  const active = currentStep(caseFile)
  return (
    <section className="rounded-2xl border border-line bg-card p-4 shadow-sm">
      <p className="text-sm font-semibold text-info">{tl(locale, 'sideSummary')}</p>
      <p className="mt-2 text-lg font-semibold text-navy">{caseFile.trackNumber}</p>
      <p className="text-base text-graphite">{caseFile.contactName}</p>
      <p className="mt-2 text-base text-navy">
        {active ? stepTitle(active, locale) : t(locale, 'statusClosed')}
      </p>
      <div className="mt-3 grid grid-cols-2 gap-2">
        <div className="rounded-2xl border border-remain-line bg-remain px-3 py-3">
          <p className="text-xs text-muted">{tl(locale, 'sideLeft')}</p>
          <p className="text-2xl font-bold text-navy">
            {remainingDays(caseFile, today)} {t(locale, 'daysUnit')}
          </p>
        </div>
        <div className="rounded-2xl border border-line bg-paper px-3 py-3">
          <p className="text-xs text-graphite">{tl(locale, 'sideFinish')}</p>
          <p className="text-sm font-semibold text-navy">{formatDate(estimatedCloseDate(caseFile, today), tag)}</p>
        </div>
      </div>
      <button
        type="button"
        onClick={onHelp}
        className="mt-3 inline-flex min-h-12 w-full items-center justify-center gap-2 rounded-xl bg-ok px-3 text-base font-semibold text-white"
      >
        <MessageCircle size={18} />
        {tl(locale, 'sideContact')}
      </button>
    </section>
  )
}

function TabButton({
  active,
  icon,
  label,
  onClick,
}: {
  active: boolean
  icon: ReactNode
  label: string
  onClick: () => void
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={`relative flex h-12 flex-col items-center justify-center gap-0.5 rounded-xl px-1 text-[11px] font-semibold leading-tight sm:text-sm ${
        active ? 'bg-info-soft text-navy' : 'text-muted'
      }`}
    >
      {active ? <span className="absolute inset-x-3 top-0 h-0.5 rounded-full bg-[#163A6B]" aria-hidden /> : null}
      {icon}
      <span className="truncate">{label}</span>
    </button>
  )
}

function ActionCard({
  caseFile,
  locale,
  onGo,
}: {
  caseFile: CaseFile
  locale: Locale
  onGo: (tab: FamilyTab) => void
}) {
  const action = getFamilyAction(caseFile)
  if (action.kind === 'none') {
    return (
      <section className="mb-4 rounded-2xl border border-ok bg-ok-soft px-4 py-4 shadow-sm">
        <div className="flex items-start gap-3">
          <span className="mt-0.5 box-border flex h-9 w-9 min-h-9 min-w-9 max-h-9 max-w-9 shrink-0 grow-0 basis-9 aspect-square self-start items-center justify-center overflow-hidden rounded-full bg-ok text-white">
            <Check size={18} className="shrink-0" />
          </span>
          <div className="min-w-0">
            <p className="text-sm font-semibold uppercase tracking-wide text-ok">{tf(locale, 'actionNow')}</p>
            <h2 className="mt-1 text-xl font-semibold text-graphite">{tf(locale, 'actionNoneTitle')}</h2>
            <p className="mt-1 text-base text-muted">{tf(locale, 'actionNoneBody')}</p>
          </div>
        </div>
      </section>
    )
  }

  const title =
    action.kind === 'reshoot'
      ? tf(locale, 'actionRetakeTitle')
      : action.kind === 'notary'
        ? tf(locale, 'actionNotaryTitle')
        : action.kind === 'upload'
          ? tf(locale, 'actionUploadTitle')
          : tf(locale, 'actionExtraTitle')

  const detail = action.document
    ? documentTitle(action.document, locale)
    : action.step
      ? stepTitle(action.step, locale)
      : ''

  const reshoot = action.kind === 'reshoot'
  return (
    <section className={`mb-4 rounded-2xl border px-4 py-4 shadow-sm ${reshoot ? 'border-bad bg-bad-soft' : 'border-warn-line bg-warn-soft'}`}>
      <div className="flex items-start gap-3">
        <span className={`mt-0.5 box-border flex h-9 w-9 min-h-9 min-w-9 max-h-9 max-w-9 shrink-0 grow-0 basis-9 aspect-square self-start items-center justify-center overflow-hidden rounded-full text-white ${reshoot ? 'bg-bad' : 'bg-warn'}`}>
          <AlertTriangle size={18} className="shrink-0" />
        </span>
        <div className="flex-1">
          <p className={`text-sm font-semibold uppercase tracking-wide ${reshoot ? 'text-bad' : 'text-warn-ink'}`}>{tf(locale, 'actionNow')}</p>
          <h2 className={`mt-1 text-xl font-semibold ${reshoot ? 'text-graphite' : 'text-warn-deep'}`}>{title}</h2>
          <p className="mt-1 text-base text-graphite">{detail}</p>
          {action.document?.comment ? (
            <p className="mt-2 rounded-2xl bg-white px-3 py-2 text-base text-graphite">
              {action.document.comment.text}
              <span className="mt-1 block text-sm text-muted">
                {t(locale, 'commentLang')}: {action.document.comment.lang.toUpperCase()}
              </span>
            </p>
          ) : null}
          <button
            type="button"
            onClick={() => onGo(action.kind === 'extra' ? 'status' : 'documents')}
            className={`mt-4 inline-flex h-12 w-full items-center justify-center gap-2 rounded-2xl px-4 text-base font-semibold text-white ${
              reshoot ? 'bg-bad' : 'bg-ok'
            }`}
          >
            <Camera size={22} />
            {actionButtonLabel(action, locale)}
          </button>
        </div>
      </div>
    </section>
  )
}

function StatusTab({ caseFile, locale }: { caseFile: CaseFile; locale: Locale }) {
  const { today } = useStore()
  const tag = localeTag(locale)
  const left = remainingDays(caseFile, today)
  const passed = elapsedDays(caseFile, today)
  const closeDate = estimatedCloseDate(caseFile, today)
  const active = currentStep(caseFile)
  const overdue = isOverdue(caseFile, today)

  return (
    <section>
      <h2 className="text-xl font-bold tracking-[-0.02em] text-navy">{t(locale, 'progressTitle')}</h2>
      <ol className="mt-4 space-y-0">
        {caseFile.steps.map((step, index) => {
          const last = index === caseFile.steps.length - 1
          const extra = step.isExtra
          const done = step.status === 'done'
          const current = step.status === 'active'
          const tone = done ? 'ok' : extra ? 'warn' : current ? 'info' : 'muted'
          return (
            <li key={step.id} className="flex gap-3">
              <div className="flex w-9 flex-col items-center">
                <span
                  className={`flex h-9 w-9 shrink-0 aspect-square items-center justify-center rounded-full text-white ${
                    tone === 'ok'
                      ? 'bg-ok'
                      : tone === 'warn'
                        ? 'bg-warn'
                        : tone === 'info'
                          ? 'bg-info shadow-[0_0_0_6px_rgba(29,78,216,0.22)]'
                          : 'bg-line text-muted'
                  }`}
                >
                  {done ? <Check size={20} /> : extra ? <AlertTriangle size={18} /> : current ? <Circle size={16} fill="currentColor" /> : <Circle size={14} />}
                </span>
                {!last ? <span className={`w-1 flex-1 ${done ? 'bg-ok/40' : 'bg-line'}`} /> : null}
              </div>
              <div className={`mb-4 flex-1 rounded-2xl border px-3 py-3 ${extra ? 'border-warn-line bg-warn-soft' : current ? 'border-info bg-card' : 'border-line bg-card'}`}>
                <div className="flex flex-wrap items-center gap-2">
                  <p className={`text-lg font-semibold ${extra ? 'text-warn-deep' : 'text-navy'}`}>{stepTitle(step, locale)}</p>
                  {current && !extra ? (
                    <span className="rounded-full bg-info-soft px-2 py-0.5 text-xs font-bold text-info-ink">{t(locale, 'statusOpen')}</span>
                  ) : null}
                  {extra ? (
                    <span className="rounded-full bg-white px-2 py-0.5 text-xs font-bold text-warn-ink">{tf(locale, 'extraShort')}</span>
                  ) : null}
                  {extra && step.extraDays ? (
                    <span className="rounded-full bg-white px-2 py-0.5 text-xs font-bold text-warn-ink">+{step.extraDays} {t(locale, 'daysUnit')}</span>
                  ) : null}
                </div>
                <p className="mt-1 text-base text-muted">{stepDescription(step, locale)}</p>
                {done && step.completedAt ? (
                  <p className="mt-2 text-sm font-medium text-ok">{t(locale, 'completedOn', { date: formatDate(step.completedAt, tag) })}</p>
                ) : null}
                {current ? (
                  <p className={`mt-2 text-sm font-medium ${overdue ? 'text-warn-ink' : 'text-info-ink'}`}>
                    {t(locale, 'daysRunning', { n: stepElapsedDays(step, today) })} · {t(locale, 'plannedTerm', { n: step.plannedDays })}
                    {overdue ? ` · ${t(locale, 'overdue')}` : ''}
                  </p>
                ) : null}
                {!done && !current ? (
                  <p className="mt-2 text-sm text-graphite/80">{t(locale, 'forecast', { n: forecastOffset(caseFile, step.id, today) })}</p>
                ) : null}
                {extra && step.addedBy ? (
                  <p className="mt-2 text-sm text-graphite">
                    {t(locale, 'addedBy')}: {step.addedBy}
                    {step.addedAt ? ` · ${formatDate(step.addedAt, tag)}` : ''}
                  </p>
                ) : null}
              </div>
            </li>
          )
        })}
      </ol>
      <div className="mt-2 grid grid-cols-3 gap-2">
        <SummaryTile label={tf(locale, 'elapsedShort')} value={`${passed}`} unit={t(locale, 'daysUnit')} />
        <SummaryTile label={tf(locale, 'remainingShort')} value={`${left}`} unit={t(locale, 'daysUnit')} accent />
        <SummaryTile label={tf(locale, 'closeShort')} value={formatDate(closeDate, tag)} />
      </div>
      <div className="mt-4 rounded-2xl border border-line bg-card p-4">
        <p className="text-sm font-semibold uppercase tracking-wide text-info">{t(locale, 'nowHappening')}</p>
        <p className="mt-2 text-lg text-navy">
          {caseFile.status === 'closed'
            ? t(locale, 'now.closed')
            : active
              ? t(locale, active.isExtra ? 'now.extra' : 'now.step', { step: stepTitle(active, locale) })
              : t(locale, 'closedArchive')}
        </p>
      </div>
    </section>
  )
}

function SummaryTile({ label, value, unit, accent }: { label: string; value: string; unit?: string; accent?: boolean }) {
  return (
    <div className={`rounded-2xl border border-slate-200/90 px-2 py-3 text-center shadow-[0_1px_2px_rgba(15,23,42,0.04)] ${accent ? 'border-remain-line bg-remain text-navy' : 'bg-card text-navy'}`}>
      <p className="text-xs font-semibold text-slate-500">{label}</p>
      <p className={`mt-1 font-bold tabular-nums leading-tight tracking-[-0.02em] ${accent ? 'text-2xl text-navy' : 'text-lg'}`}>{value}</p>
      {unit ? <p className="text-xs text-slate-500">{unit}</p> : null}
    </div>
  )
}

function DocumentsTab({ caseFile, locale }: { caseFile: CaseFile; locale: Locale }) {
  const [preview, setPreview] = useState<(typeof TEMPLATES)[number] | null>(null)

  return (
    <section className="space-y-5">
      <div>
        <h2 className="text-xl font-bold tracking-[-0.02em] text-navy">{tf(locale, 'templatesShort')}</h2>
        <p className="mt-1 text-base text-graphite">{t(locale, 'templatesHint')}</p>
        <div className="mt-3 grid gap-3">
          {TEMPLATES.map((key) => (
            <article key={key} className="rounded-2xl border border-line bg-card p-4">
              <p className="text-lg font-semibold text-navy">{t(locale, key)}</p>
              <div className="mt-3 grid grid-cols-1 gap-2 sm:grid-cols-2">
                <button
                  type="button"
                  onClick={() => setPreview(key)}
                  className="inline-flex h-12 items-center justify-center gap-2 rounded-xl bg-info px-4 text-base font-semibold text-white"
                >
                  <FileText size={20} />
                  {t(locale, 'preview')}
                </button>
                <button
                  type="button"
                  onClick={() => downloadText(`${key}.txt`, `${t(locale, key)}\n\n${t(locale, `tplBody.${key.slice(4)}` as MessageKey)}`)}
                  className="inline-flex h-12 items-center justify-center gap-2 rounded-xl bg-navy px-4 text-base font-semibold text-white"
                >
                  <Download size={20} />
                  {tf(locale, 'btnDownload')}
                </button>
              </div>
            </article>
          ))}
        </div>
      </div>
      <div>
        <h2 className="text-xl font-bold tracking-[-0.02em] text-navy">{tf(locale, 'yourDocs')}</h2>
        <div className="mt-3 grid gap-3">
          {caseFile.documents.map((doc) => (
            <DocumentCard key={doc.id} caseId={caseFile.id} doc={doc} locale={locale} closed={caseFile.status === 'closed'} />
          ))}
        </div>
      </div>
      {preview ? (
        <div className="fixed inset-0 z-30 flex items-end bg-navy/50 p-4 sm:items-center sm:justify-center">
          <div className="w-full max-w-lg rounded-2xl bg-card p-5">
            <h3 className="text-xl font-bold tracking-[-0.02em] text-navy">{t(locale, preview)}</h3>
            <p className="mt-3 text-base leading-relaxed text-graphite">{t(locale, `tplBody.${preview.slice(4)}` as MessageKey)}</p>
            <button
              type="button"
              onClick={() => setPreview(null)}
              className="mt-5 inline-flex h-12 w-full items-center justify-center rounded-xl bg-navy text-base font-semibold text-white"
            >
              {t(locale, 'close')}
            </button>
          </div>
        </div>
      ) : null}
    </section>
  )
}

function DocumentCard({
  caseId,
  doc,
  locale,
  closed,
}: {
  caseId: string
  doc: CaseDocument
  locale: Locale
  closed: boolean
}) {
  const { uploadDocument } = useStore()
  const inputRef = useRef<HTMLInputElement>(null)
  const [error, setError] = useState('')
  const tone =
    doc.status === 'accepted' ? 'bg-ok-soft text-ok' : doc.status === 'reshoot' ? 'bg-bad-soft text-bad' : doc.status === 'review' ? 'bg-warn-soft text-warn-ink' : 'bg-paper text-muted'

  const onFile = async (file?: File) => {
    if (!file) return
    try {
      const stored = await readUpload(file)
      uploadDocument(caseId, doc.id, stored)
      setError('')
    } catch {
      setError(t(locale, 'fileTooLarge'))
    }
  }

  return (
    <article className="rounded-2xl border border-line bg-card p-4">
      <div className="flex items-start justify-between gap-3">
        <h3 className="text-lg font-semibold text-navy">{documentTitle(doc, locale)}</h3>
        <span className={`rounded-full px-3 py-1 text-sm font-semibold ${tone}`}>{t(locale, `docStatus.${doc.status}` as MessageKey)}</span>
      </div>
      {doc.file?.previewDataUrl ? (
        <img src={doc.file.previewDataUrl} alt="" className="mt-3 max-h-48 w-full rounded-2xl object-cover" />
      ) : null}
      {doc.file ? (
        <p className="mt-2 text-sm text-graphite">{t(locale, 'uploadedMeta', { name: doc.file.name, size: formatFileSize(doc.file.size) })}</p>
      ) : null}
      {doc.comment ? (
        <p className="mt-3 rounded-2xl bg-warn-soft px-3 py-2 text-base text-graphite">
          {doc.comment.text}
          <span className="mt-1 block text-sm text-warn">
            {t(locale, 'commentLang')}: {doc.comment.lang.toUpperCase()}
          </span>
        </p>
      ) : null}
      {!closed ? (
        <>
          <input
            ref={inputRef}
            type="file"
            accept="image/*"
            capture="environment"
            className="hidden"
            onChange={(event) => {
              void onFile(event.target.files?.[0])
              event.target.value = ''
            }}
          />
          <input
            id={`file-${doc.id}`}
            type="file"
            accept="image/*,.pdf"
            className="hidden"
            onChange={(event) => {
              void onFile(event.target.files?.[0])
              event.target.value = ''
            }}
          />
          <div className="mt-4 grid gap-2">
            <button
              type="button"
              onClick={() => inputRef.current?.click()}
              className={`inline-flex h-12 w-full items-center justify-center gap-2 rounded-2xl px-4 text-base font-semibold text-white ${
                doc.status === 'reshoot' ? 'bg-bad' : 'bg-ok'
              }`}
            >
              <Camera size={22} />
              {doc.status === 'reshoot' ? tf(locale, 'btnRetake') : tf(locale, 'btnPhoto')}
            </button>
            <button
              type="button"
              onClick={() => document.getElementById(`file-${doc.id}`)?.click()}
              className="inline-flex h-12 w-full items-center justify-center gap-2 rounded-xl bg-info px-4 text-base font-semibold text-white"
            >
              <Upload size={22} />
              {tf(locale, 'btnUpload')}
            </button>
          </div>
        </>
      ) : null}
      {error ? <p className="mt-2 text-base font-medium text-bad">{error}</p> : null}
    </article>
  )
}

function MoneyTab({ caseFile, locale }: { caseFile: CaseFile; locale: Locale }) {
  const { state } = useStore()
  const tag = localeTag(locale)
  return (
    <section className="space-y-4">
      <div className="rounded-2xl border border-line bg-card p-4">
        <h2 className="text-2xl font-semibold text-navy">{t(locale, 'accountTitle')}</h2>
        <p className="mt-2 text-base leading-relaxed text-muted">{tf(locale, 'moneyHint')}</p>
        <p className="mt-2 text-base leading-relaxed text-muted">{t(locale, 'accountBody')}</p>
      </div>
      {caseFile.payments.map((branch) => (
        <PaymentCard key={branch.kind} branch={branch} locale={locale} tag={tag} percent={state.settings.commissionPercent} />
      ))}
      {caseFile.archive ? (
        <div className="rounded-2xl border border-ok bg-ok-soft p-4">
          <p className="text-lg font-semibold text-ok">{t(locale, 'paymentDone')}</p>
          <p className="mt-2 text-base text-graphite">
            {t(locale, 'toFamily')}: {formatRub(caseFile.archive.toFamilyTotal, tag)}
          </p>
        </div>
      ) : null}
    </section>
  )
}

function PaymentCard({
  branch,
  locale,
  tag,
  percent,
}: {
  branch: PaymentBranch
  locale: Locale
  tag: string
  percent: number
}) {
  const received = branch.tranches.reduce((sum, tranche) => sum + (tranche.receivedAt ? tranche.amount : 0), 0)
  const expenses = branch.tranches.reduce((sum, tranche) => sum + tranche.expenses, 0)
  const split = splitAmount(received, expenses, percent)
  const done = branch.status === 'transferred'

  if (!branch.enabled) {
    return (
      <article className="rounded-2xl border border-line bg-card p-4">
        <p className="text-lg font-semibold text-navy">{t(locale, `pay.${branch.kind}` as MessageKey)}</p>
        <p className="mt-1 text-sm font-semibold text-info">{t(locale, 'optional')}</p>
        <p className="mt-2 text-base text-graphite">{t(locale, 'notEnabled')}</p>
      </article>
    )
  }

  return (
    <article className="rounded-2xl border border-line bg-card p-4">
      <div className="flex items-start justify-between gap-3">
        <div>
          <p className="text-lg font-semibold text-navy">{t(locale, `pay.${branch.kind}` as MessageKey)}</p>
          <p className="mt-1 text-xl font-bold text-navy">{formatRub(branch.expectedAmount, tag)}</p>
        </div>
        <span className="rounded-full bg-info-soft px-3 py-1 text-sm font-semibold text-info-ink">
          {t(locale, `payStatus.${branch.status}` as MessageKey)}
        </span>
      </div>
      <div className="mt-3 space-y-2">
        {branch.tranches.map((tranche) => (
          <div key={tranche.index} className="rounded-2xl bg-paper px-3 py-2">
            <p className="font-semibold text-navy">{t(locale, 'tranche', { n: tranche.index })}</p>
            <p className="text-base text-graphite">{tranche.amount ? formatRub(tranche.amount, tag) : '—'}</p>
            {tranche.receiptStub ? (
              <p className="text-sm text-ok">
                {t(locale, 'receiptStub')}: {tranche.receiptStub}
              </p>
            ) : (
              <p className="text-sm text-graphite/70">{t(locale, 'receiptPending')}</p>
            )}
          </div>
        ))}
      </div>
      <div className="mt-3 space-y-1 text-base text-graphite">
        <p>
          {t(locale, 'receivedSum')}: {formatRub(received, tag)}
        </p>
        <p>
          {t(locale, 'commission')}: {formatRub(split.commission, tag)}
        </p>
        <p className="text-sm text-muted">{t(locale, 'commissionExample')}</p>
        <p>
          {t(locale, 'expenses')}: {formatRub(expenses, tag)}
        </p>
        <p className="text-lg font-semibold text-navy">
          {t(locale, 'toFamily')}: {formatRub(Math.max(0, split.toFamily), tag)}
        </p>
      </div>
      <p className={`mt-3 text-base font-semibold ${done ? 'text-ok' : 'text-graphite'}`}>
        {done ? t(locale, 'paymentDone') : t(locale, 'paymentOpen')}
      </p>
    </article>
  )
}

function HelpTab({ caseFile, locale }: { caseFile: CaseFile; locale: Locale }) {
  const { sendFamilyMessage } = useStore()
  const [text, setText] = useState('')
  const tag = localeTag(locale)
  const messages = useMemo(() => caseFile.messages, [caseFile.messages])

  return (
    <section>
      <h2 className="text-xl font-bold tracking-[-0.02em] text-navy">{t(locale, 'chatTitle')}</h2>
      <p className="mt-1 text-base text-graphite">{tf(locale, 'helpHint')}</p>
      <div className="mt-4 space-y-3">
        {messages.map((message) => (
          <article
            key={message.id}
            className={`rounded-2xl px-4 py-3 ${message.from === 'family' ? 'ml-6 bg-info text-white' : 'mr-6 bg-card border border-line'}`}
          >
            <p className={`text-sm font-semibold ${message.from === 'family' ? 'text-white/80' : 'text-navy'}`}>
              {message.from === 'family' ? t(locale, 'you') : message.from === 'curator' ? t(locale, 'curator') : t(locale, 'system')}
            </p>
            <p className="mt-1 text-base leading-relaxed">{message.text}</p>
            {message.from !== 'family' ? (
              <p className="mt-1 text-xs text-graphite/70">
                {t(locale, 'commentLang')}: {message.lang.toUpperCase()} · {formatDate(message.at, tag)}
              </p>
            ) : null}
          </article>
        ))}
      </div>
      <div className="mt-4">
        <textarea
          value={text}
          onChange={(event) => setText(event.target.value)}
          placeholder={t(locale, 'chatPlaceholder')}
          className="min-h-28 w-full rounded-2xl border-2 border-line bg-card px-4 py-3 text-lg outline-none focus:border-navy"
        />
        <button
          type="button"
          onClick={() => {
            if (!text.trim()) return
            sendFamilyMessage(caseFile.id, text.trim())
            setText('')
          }}
          className="mt-3 inline-flex h-12 w-full items-center justify-center gap-2 rounded-xl bg-ok px-4 text-base font-semibold text-white"
        >
          <MessageCircle size={22} />
          {tf(locale, 'btnWrite')}
        </button>
      </div>
    </section>
  )
}
