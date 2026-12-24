import { useEffect, useMemo, useState } from 'react'
import { AlertTriangle, Briefcase, Eye, FileWarning, Percent, Wallet, type LucideIcon } from 'lucide-react'
import {
  Cell,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
} from 'recharts'
import { useStore } from '../data/store'
import { formatDate, formatDateTime } from '../lib/dates'
import { formatRub, formatRubCompact, splitAmount } from '../lib/money'
import { documentTitle, stepTitle } from '../lib/labels'
import { hasExtraSteps, isOverdue, remainingDays } from '../lib/progress'
import { COUNTRY_LANGUAGE_GROUPS } from '../i18n/detectLanguage'
import type { CaseFile, CountryCode, DocStatus, NotifyChannel, PaymentKind, Settings, StepStatus } from '../types'

type AdminView = 'dashboard' | 'cases' | 'settings'
type CaseTab = 'tracker' | 'documents' | 'payments' | 'chat'

const COUNTRIES: CountryCode[] = ['MDG', 'CMR', 'NPL', 'SEN']
const COUNTRY_RU: Record<CountryCode, string> = {
  MDG: 'Мадагаскар',
  CMR: 'Камерун',
  NPL: 'Непал',
  SEN: 'Сенегал',
}
const PIE_COLORS = ['#163A6B', '#15803D', '#1D4ED8', '#D97706']
const DOC_STATUS_RU: Record<string, string> = {
  missing: 'Не загружено',
  review: 'На проверке',
  accepted: 'Принято',
  reshoot: 'Переснять',
}
const PAY_RU: Record<PaymentKind, string> = {
  decree98: 'Указ Президента № 98',
  law306: 'Закон № 306-ФЗ',
  insurance52: 'Страховая выплата (52-ФЗ)',
  regional: 'Региональная / ежемесячная выплата',
}

export function AdminPanel() {
  const [view, setView] = useState<AdminView>('dashboard')
  const [openCaseId, setOpenCaseId] = useState<string | null>(null)

  return (
    <div className="mx-auto flex min-h-[calc(100dvh-10rem)] w-full max-w-6xl flex-col lg:flex-row">
      <aside className="border-b border-line bg-card px-4 py-3 lg:w-56 lg:border-b-0 lg:border-r lg:py-4">
        <div className="flex h-10 items-stretch rounded-xl bg-slate-200/60 p-1 lg:h-auto lg:flex-col lg:gap-1">
          <NavBtn active={view === 'dashboard'} onClick={() => { setView('dashboard'); setOpenCaseId(null) }} label="Дашборд" />
          <NavBtn active={view === 'cases'} onClick={() => { setView('cases'); setOpenCaseId(null) }} label="Дела" />
          <NavBtn active={view === 'settings'} onClick={() => { setView('settings'); setOpenCaseId(null) }} label="Настройки" />
        </div>
      </aside>
      <main className="flex-1 px-4 py-5">
        {openCaseId ? (
          <CaseManage caseId={openCaseId} onBack={() => setOpenCaseId(null)} />
        ) : view === 'dashboard' ? (
          <Dashboard onOpen={(id) => { setView('cases'); setOpenCaseId(id) }} />
        ) : view === 'cases' ? (
          <CaseList onOpen={setOpenCaseId} />
        ) : (
          <SettingsScreen />
        )}
      </main>
    </div>
  )
}

function NavBtn({ active, onClick, label }: { active: boolean; onClick: () => void; label: string }) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={`flex flex-1 items-center justify-center rounded-lg px-2 text-sm font-semibold transition-colors lg:w-full lg:min-h-10 ${
        active ? 'bg-white text-navy shadow-sm' : 'text-slate-600 hover:text-navy'
      }`}
    >
      {label}
    </button>
  )
}

function waitingOnRu(waitingOn: CaseFile['waitingOn']): string {
  if (waitingOn === 'family') return 'Семья'
  if (waitingOn === 'authority') return 'Ведомство'
  if (waitingOn === 'closed') return 'Архив'
  return 'Бюро'
}

function stepProgress(item: CaseFile) {
  const done = item.steps.filter((step) => step.status === 'done').length
  const total = item.steps.length
  return { done, total, pct: total ? Math.round((done / total) * 100) : 0 }
}

function CaseRemainingBadge({ item, today }: { item: CaseFile; today: string }) {
  if (item.status === 'closed') {
    return <span className="shrink-0 rounded-md bg-slate-100 px-2 py-0.5 text-xs font-semibold text-slate-600">Закрыто</span>
  }
  const days = remainingDays(item, today)
  if (isOverdue(item, today)) {
    return (
      <span className="shrink-0 rounded-md bg-red-100 px-2 py-0.5 text-xs font-semibold tabular-nums text-red-700" title="Просрочен текущий этап">
        {days} дн.
      </span>
    )
  }
  if (hasExtraSteps(item) || days <= 14) {
    return (
      <span className="shrink-0 rounded-md bg-amber-100 px-2 py-0.5 text-xs font-semibold tabular-nums text-amber-800" title={hasExtraSteps(item) ? 'Есть допшаги' : 'Скоро дедлайн'}>
        {days} дн.
      </span>
    )
  }
  return <span className="shrink-0 rounded-md bg-slate-100 px-2 py-0.5 text-xs font-semibold tabular-nums text-slate-700">{days} дн.</span>
}

function Dashboard({ onOpen }: { onOpen: (id: string) => void }) {
  const { state, today } = useStore()
  const open = state.cases.filter((item) => item.status === 'open')
  const waitingDocs = open.filter((item) => item.waitingOn === 'family')
  const delayed = open.filter((item) => hasExtraSteps(item) || isOverdue(item, today))
  const received = state.cases.reduce(
    (sum, item) => sum + item.payments.reduce((inner, branch) => inner + branch.tranches.reduce((s, tranche) => s + (tranche.receivedAt ? tranche.amount : 0), 0), 0),
    0,
  )
  const commission = splitAmount(received, 0, state.settings.commissionPercent).commission
  const closed = state.cases.filter((item) => item.status === 'closed' && item.closedAt)
  const avgClose =
    closed.length === 0
      ? 0
      : Math.round(
          closed.reduce((sum, item) => sum + Math.max(0, (new Date(item.closedAt!).getTime() - new Date(item.openedAt).getTime()) / 86_400_000), 0) /
            closed.length,
        )

  const funnel = useMemo(() => {
    const counts = new Map<string, number>()
    for (const item of open) {
      const active = item.steps.find((step) => step.status === 'active')
      const label = active ? stepTitle(active, 'ru') : 'Без этапа'
      counts.set(label, (counts.get(label) ?? 0) + 1)
    }
    return [...counts.entries()]
      .map(([name, value]) => ({
        name,
        short: name.length > 18 ? `${name.slice(0, 16)}…` : name,
        value,
      }))
      .sort((a, b) => b.value - a.value)
  }, [open])

  const byCountry = COUNTRIES.map((code) => ({
    name: COUNTRY_RU[code],
    value: state.cases.filter((item) => item.country === code).length,
  }))

  const nearest = useMemo(() => {
    return [...open]
      .sort((a, b) => remainingDays(a, today) - remainingDays(b, today))
      .slice(0, 4)
  }, [open, today])

  return (
    <div className="space-y-4">
      <h1 className="text-xl font-bold tracking-[-0.02em] text-navy sm:text-2xl">Дашборд</h1>
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-5">
        <Kpi
          label="Дел в работе"
          value={String(open.length)}
          icon={Briefcase}
          iconClassName="bg-blue-100 text-blue-700"
        />
        <Kpi
          label="Ждут документы"
          value={String(waitingDocs.length)}
          icon={FileWarning}
          iconClassName="bg-amber-100 text-amber-700"
        />
        <Kpi
          label="С допшагами / задержкой"
          value={String(delayed.length)}
          icon={AlertTriangle}
          iconClassName="bg-orange-100 text-orange-700"
        />
        <Kpi
          label="Получено"
          value={formatRubCompact(received, 'ru-RU')}
          icon={Wallet}
          iconClassName="bg-emerald-100 text-emerald-700"
          valueClassName="text-lg whitespace-nowrap sm:text-xl"
          title={formatRub(received, 'ru-RU')}
        />
        <Kpi
          label={`Комиссия ${state.settings.commissionPercent}%`}
          value={formatRubCompact(commission, 'ru-RU')}
          icon={Percent}
          iconClassName="bg-slate-100 text-slate-700"
          valueClassName="text-lg whitespace-nowrap sm:text-xl"
          title={formatRub(commission, 'ru-RU')}
          className="col-span-2 lg:col-span-1"
        />
      </div>
      <p className="text-xs text-slate-500 sm:text-sm">
        Средний срок закрытия: <span className="font-semibold tabular-nums text-slate-700">{avgClose} дн.</span>
      </p>
      <div className="grid gap-3 lg:grid-cols-2">
        <section className="rounded-2xl border border-slate-200/90 bg-card p-3 shadow-[0_1px_2px_rgba(15,23,42,0.04)] sm:p-4">
          <h2 className="text-sm font-semibold text-navy sm:text-base">Воронка по этапам</h2>
          <div className="mt-3 space-y-2.5">
            {funnel.length === 0 ? (
              <p className="text-sm text-slate-500">Нет открытых дел</p>
            ) : (
              funnel.map((item) => {
                const max = Math.max(...funnel.map((row) => row.value), 1)
                const width = Math.max(8, Math.round((item.value / max) * 100))
                return (
                  <div key={item.name} className="min-w-0">
                    <div className="mb-1 flex items-baseline justify-between gap-2">
                      <p className="truncate text-xs font-medium text-slate-700 sm:text-sm" title={item.name}>
                        {item.name}
                      </p>
                      <span className="shrink-0 text-xs font-bold tabular-nums text-navy">{item.value}</span>
                    </div>
                    <div className="h-2 overflow-hidden rounded-full bg-slate-100">
                      <div className="h-full rounded-full bg-navy" style={{ width: `${width}%` }} />
                    </div>
                  </div>
                )
              })
            )}
          </div>
        </section>
        <section className="hidden rounded-2xl border border-slate-200/90 bg-card p-3 shadow-[0_1px_2px_rgba(15,23,42,0.04)] sm:block sm:p-4 lg:hidden xl:block">
          <h2 className="text-sm font-semibold text-navy sm:text-base">Разбивка по странам</h2>
          <div className="mt-2 h-48">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie data={byCountry} dataKey="value" nameKey="name" outerRadius={64} label={({ percent }) => `${Math.round((percent ?? 0) * 100)}%`}>
                  {byCountry.map((item, index) => (
                    <Cell key={item.name} fill={PIE_COLORS[index % PIE_COLORS.length]} />
                  ))}
                </Pie>
                <Tooltip />
              </PieChart>
            </ResponsiveContainer>
          </div>
        </section>
      </div>
      <section className="rounded-2xl border border-slate-200/90 bg-card p-3 shadow-[0_1px_2px_rgba(15,23,42,0.04)] sm:p-4">
        <h2 className="text-sm font-semibold text-navy sm:text-base">Ближайшие дела</h2>
        <div className="mt-2 grid gap-2">
          {nearest.map((item) => (
            <button
              key={item.id}
              type="button"
              onClick={() => onOpen(item.id)}
              className={`flex min-h-10 items-center justify-between gap-2 rounded-xl px-3 text-left transition-colors ${
                isOverdue(item, today)
                  ? 'bg-red-50 hover:bg-red-100/80'
                  : hasExtraSteps(item) || remainingDays(item, today) <= 14
                    ? 'bg-amber-50 hover:bg-amber-100/80'
                    : 'bg-slate-50 hover:bg-slate-100'
              }`}
            >
              <span className="truncate text-sm font-semibold text-navy">
                <span className="tabular-nums">{item.trackNumber}</span> · {item.familyName}
              </span>
              <CaseRemainingBadge item={item} today={today} />
            </button>
          ))}
        </div>
      </section>
    </div>
  )
}

function Kpi({
  label,
  value,
  icon: Icon,
  iconClassName,
  valueClassName,
  className,
  title,
}: {
  label: string
  value: string
  icon: LucideIcon
  iconClassName: string
  valueClassName?: string
  className?: string
  title?: string
}) {
  return (
    <article
      className={`rounded-2xl border border-slate-200/90 bg-card p-3 shadow-[0_1px_2px_rgba(15,23,42,0.04)] ${className ?? ''}`}
      title={title}
    >
      <div className={`mb-2 flex h-8 w-8 items-center justify-center rounded-lg ${iconClassName}`}>
        <Icon className="h-4 w-4" aria-hidden />
      </div>
      <p className="text-xs leading-tight text-slate-500">{label}</p>
      <p className={`mt-0.5 font-bold tabular-nums text-xl text-slate-900 sm:text-2xl ${valueClassName ?? ''}`}>{value}</p>
    </article>
  )
}

function FilterChip({
  active,
  onClick,
  children,
}: {
  active: boolean
  onClick: () => void
  children: string
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={`h-8 shrink-0 whitespace-nowrap rounded-lg px-3 text-xs font-semibold sm:text-sm ${
        active ? 'bg-navy text-white' : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
      }`}
    >
      {children}
    </button>
  )
}

function CaseList({ onOpen }: { onOpen: (id: string) => void }) {
  const { state, today, createCase, startPreview } = useStore()
  const [query, setQuery] = useState('')
  const [country, setCountry] = useState('')
  const [manager, setManager] = useState('')
  const [stage, setStage] = useState('')
  const [extraOnly, setExtraOnly] = useState(false)
  const [overdueOnly, setOverdueOnly] = useState(false)
  const [closedOnly, setClosedOnly] = useState(false)
  const [creating, setCreating] = useState(false)
  const [filtersOpen, setFiltersOpen] = useState(false)
  const managers = [...new Set(state.cases.map((item) => item.manager))]
  const stages = [...new Set(state.settings.templateSteps.map((item) => item.key))]

  const filtered = state.cases.filter((item) => {
    const hay = `${item.trackNumber} ${item.familyName} ${item.contactName}`.toLowerCase()
    if (query && !hay.includes(query.toLowerCase())) return false
    if (country && item.country !== country) return false
    if (manager && item.manager !== manager) return false
    if (stage && item.steps.find((step) => step.status === 'active')?.templateKey !== stage) return false
    if (extraOnly && !hasExtraSteps(item)) return false
    if (overdueOnly && !isOverdue(item, today)) return false
    if (closedOnly && item.status !== 'closed') return false
    if (!closedOnly && item.status === 'closed' && !query) return false
    return true
  })

  const selectFilters = (
    <>
      <select value={country} onChange={(e) => setCountry(e.target.value)} className="h-10 w-full rounded-xl border border-slate-200/90 bg-card px-3 text-sm">
        <option value="">Все страны</option>
        {COUNTRIES.map((code) => (
          <option key={code} value={code}>
            {COUNTRY_RU[code]}
          </option>
        ))}
      </select>
      <select value={manager} onChange={(e) => setManager(e.target.value)} className="h-10 w-full rounded-xl border border-slate-200/90 bg-card px-3 text-sm">
        <option value="">Все менеджеры</option>
        {managers.map((item) => (
          <option key={item}>{item}</option>
        ))}
      </select>
      <select value={stage} onChange={(e) => setStage(e.target.value)} className="h-10 w-full rounded-xl border border-slate-200/90 bg-card px-3 text-sm">
        <option value="">Все этапы</option>
        {stages.map((key) => (
          <option key={key} value={key}>
            {stepTitle({ id: key, templateKey: key, status: 'pending', plannedDays: 0, isExtra: false }, 'ru')}
          </option>
        ))}
      </select>
    </>
  )

  return (
    <div className="space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h1 className="text-xl font-bold tracking-[-0.02em] text-navy sm:text-2xl">Все дела</h1>
        <button type="button" onClick={() => setCreating(true)} className="h-10 whitespace-nowrap rounded-xl bg-navy px-4 text-sm font-semibold text-white">
          + Новое дело
        </button>
      </div>
      <input
        value={query}
        onChange={(e) => setQuery(e.target.value)}
        placeholder="Трек-номер или семья"
        className="h-10 w-full rounded-xl border border-slate-200/90 bg-card px-3 text-sm"
      />
      <div className="space-y-2">
        <div className="flex flex-wrap gap-2">
          <FilterChip active={extraOnly} onClick={() => setExtraOnly((v) => !v)}>
            С допшагами
          </FilterChip>
          <FilterChip active={overdueOnly} onClick={() => setOverdueOnly((v) => !v)}>
            Просрочено
          </FilterChip>
          <FilterChip active={closedOnly} onClick={() => setClosedOnly((v) => !v)}>
            Закрытые
          </FilterChip>
          <button
            type="button"
            onClick={() => setFiltersOpen((v) => !v)}
            className="h-8 whitespace-nowrap rounded-lg border border-slate-200/90 bg-card px-3 text-xs font-semibold text-navy md:hidden"
          >
            Ещё {filtersOpen ? '▴' : '▾'}
          </button>
        </div>
      </div>
      <div className={`grid gap-2 md:grid-cols-3 ${filtersOpen ? '' : 'hidden md:grid'}`}>{selectFilters}</div>
      <div className="space-y-2 md:hidden">
        {filtered.map((item) => {
          const active = item.steps.find((step) => step.status === 'active')
          const { done, total, pct } = stepProgress(item)
          const stageLabel = active ? stepTitle(active, 'ru') : item.status === 'closed' ? 'Закрыто' : '—'
          return (
            <article
              key={item.id}
              className="rounded-2xl border border-slate-200/90 bg-card p-3 shadow-[0_1px_2px_rgba(15,23,42,0.04)]"
            >
              <div className="flex items-start justify-between gap-2">
                <div className="min-w-0">
                  <p className="truncate text-sm font-bold tabular-nums text-navy">
                    {item.trackNumber}
                    <span className="font-semibold text-slate-500"> · {COUNTRY_RU[item.country]}</span>
                  </p>
                  <p className="truncate text-sm text-slate-700">{item.familyName}</p>
                </div>
                <CaseRemainingBadge item={item} today={today} />
              </div>
              <div className="mt-2 space-y-1.5">
                <p className="truncate text-xs text-slate-600">{stageLabel}</p>
                <div className="h-1 overflow-hidden rounded-full bg-slate-100">
                  <div className="h-full rounded-full bg-navy transition-all" style={{ width: `${pct}%` }} />
                </div>
                <p className="text-xs text-slate-500">
                  {done}/{total} · сейчас у {waitingOnRu(item.waitingOn)} · {item.manager}
                </p>
              </div>
              <div className="mt-3 grid grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={() => onOpen(item.id)}
                  className="h-10 whitespace-nowrap rounded-xl border border-navy bg-white px-2 text-xs font-semibold text-navy sm:text-sm"
                >
                  Открыть дело
                </button>
                <button
                  type="button"
                  onClick={() => startPreview(item.id)}
                  className="inline-flex h-10 items-center justify-center gap-1 whitespace-nowrap rounded-xl bg-navy px-2 text-xs font-semibold text-white sm:text-sm"
                >
                  <Eye className="h-3.5 w-3.5 shrink-0" aria-hidden />
                  Как семья
                </button>
              </div>
            </article>
          )
        })}
      </div>
      <div className="hidden overflow-x-auto rounded-2xl border border-slate-200/90 bg-card shadow-[0_1px_2px_rgba(15,23,42,0.04)] md:block">
        <table className="min-w-full text-left text-sm">
          <thead className="bg-slate-50 text-xs text-slate-500">
            <tr>
              <th className="whitespace-nowrap px-3 py-2.5 font-semibold">Дело</th>
              <th className="whitespace-nowrap px-3 py-2.5 font-semibold">Страна</th>
              <th className="whitespace-nowrap px-3 py-2.5 font-semibold">Ведёт</th>
              <th className="whitespace-nowrap px-3 py-2.5 font-semibold">Сейчас у</th>
              <th className="whitespace-nowrap px-3 py-2.5 font-semibold">Этап</th>
              <th className="whitespace-nowrap px-3 py-2.5 font-semibold">Осталось</th>
              <th className="whitespace-nowrap px-3 py-2.5 font-semibold">Действия</th>
            </tr>
          </thead>
          <tbody>
            {filtered.map((item) => {
              const active = item.steps.find((step) => step.status === 'active')
              const { done, total, pct } = stepProgress(item)
              return (
                <tr key={item.id} className="border-t border-slate-100">
                  <td className="whitespace-nowrap px-3 py-2.5">
                    <button type="button" onClick={() => onOpen(item.id)} className="font-semibold tabular-nums text-info">
                      {item.trackNumber}
                    </button>
                    <div className="text-slate-600">{item.familyName}</div>
                  </td>
                  <td className="whitespace-nowrap px-3 py-2.5">{COUNTRY_RU[item.country]}</td>
                  <td className="whitespace-nowrap px-3 py-2.5">{item.manager}</td>
                  <td className="whitespace-nowrap px-3 py-2.5">{waitingOnRu(item.waitingOn)}</td>
                  <td className="max-w-[14rem] px-3 py-2.5">
                    <p className="truncate">{active ? stepTitle(active, 'ru') : item.status === 'closed' ? 'Закрыто' : '—'}</p>
                    <div className="mt-1 h-1 overflow-hidden rounded-full bg-slate-100">
                      <div className="h-full rounded-full bg-navy" style={{ width: `${pct}%` }} />
                    </div>
                    <p className="mt-0.5 text-[11px] text-slate-500">
                      {done}/{total}
                    </p>
                  </td>
                  <td className="whitespace-nowrap px-3 py-2.5">
                    <CaseRemainingBadge item={item} today={today} />
                  </td>
                  <td className="whitespace-nowrap px-3 py-2.5">
                    <div className="flex gap-2">
                      <button
                        type="button"
                        onClick={() => onOpen(item.id)}
                        className="h-9 whitespace-nowrap rounded-lg border border-navy px-3 text-xs font-semibold text-navy"
                      >
                        Открыть
                      </button>
                      <button
                        type="button"
                        onClick={() => startPreview(item.id)}
                        className="inline-flex h-9 items-center gap-1 whitespace-nowrap rounded-lg bg-navy px-3 text-xs font-semibold text-white"
                      >
                        <Eye className="h-3.5 w-3.5" aria-hidden />
                        Как семья
                      </button>
                    </div>
                  </td>
                </tr>
              )
            })}
          </tbody>
        </table>
      </div>
      {creating ? <NewCaseModal onClose={() => setCreating(false)} onCreate={createCase} /> : null}
    </div>
  )
}

function NewCaseModal({
  onClose,
  onCreate,
}: {
  onClose: () => void
  onCreate: (input: { familyName: string; contactName: string; country: CountryCode; manager: string; relationKey: string }) => void
}) {
  const [familyName, setFamilyName] = useState('Demo Family')
  const [contactName, setContactName] = useState('Demo Contact')
  const [country, setCountry] = useState<CountryCode>('MDG')
  const [manager, setManager] = useState('Елена Воронова')

  return (
    <div className="fixed inset-0 z-30 flex items-end bg-navy/50 p-4 sm:items-center sm:justify-center">
      <div className="w-full max-w-lg rounded-2xl bg-card p-5">
        <h2 className="text-xl font-bold tracking-[-0.02em] text-navy">Новое дело</h2>
        <div className="mt-4 grid gap-3">
          <input value={familyName} onChange={(e) => setFamilyName(e.target.value)} className="min-h-12 rounded-2xl border border-line px-3" placeholder="Семья" />
          <input value={contactName} onChange={(e) => setContactName(e.target.value)} className="min-h-12 rounded-2xl border border-line px-3" placeholder="Контакт" />
          <select value={country} onChange={(e) => setCountry(e.target.value as CountryCode)} className="min-h-12 rounded-2xl border border-line px-3">
            {COUNTRIES.map((code) => (
              <option key={code} value={code}>
                {COUNTRY_RU[code]}
              </option>
            ))}
          </select>
          <input value={manager} onChange={(e) => setManager(e.target.value)} className="min-h-12 rounded-2xl border border-line px-3" />
        </div>
        <div className="mt-4 grid grid-cols-2 gap-2">
          <button type="button" onClick={onClose} className="min-h-12 rounded-2xl border border-line">
            Отмена
          </button>
          <button
            type="button"
            onClick={() => {
              onCreate({ familyName, contactName, country, manager, relationKey: 'relation.widow' })
              onClose()
            }}
            className="min-h-12 rounded-2xl bg-navy font-semibold text-white"
          >
            Создать
          </button>
        </div>
      </div>
    </div>
  )
}

function CaseManage({ caseId, onBack }: { caseId: string; onBack: () => void }) {
  const { state, startPreview } = useStore()
  const caseFile = state.cases.find((item) => item.id === caseId)
  const [tab, setTab] = useState<CaseTab>('tracker')
  if (!caseFile) return <p>Дело не найдено</p>

  return (
    <div className="space-y-4">
      <button type="button" onClick={onBack} className="min-h-12 rounded-2xl border border-navy px-4 font-semibold text-navy">
        ← К списку
      </button>
      <div>
        <p className="text-sm font-semibold text-info">{caseFile.trackNumber}</p>
        <h1 className="text-2xl font-bold tracking-[-0.02em] text-navy">
          {caseFile.familyName} · {COUNTRY_RU[caseFile.country]}
        </h1>
        <p className="text-graphite">
          Ведёт {caseFile.manager} · сейчас у {caseFile.waitingOn === 'family' ? 'семьи' : caseFile.waitingOn === 'authority' ? 'ведомства' : caseFile.waitingOn === 'closed' ? 'архива' : 'бюро'}
        </p>
        <button
          type="button"
          onClick={() => startPreview(caseFile.id)}
          className="mt-3 inline-flex h-10 w-full items-center justify-center gap-1.5 whitespace-nowrap rounded-xl bg-navy px-4 text-sm font-semibold text-white sm:w-auto"
        >
          <Eye className="h-4 w-4" aria-hidden />
          Как семья
        </button>
      </div>
      <div className="flex h-10 items-stretch rounded-xl bg-slate-200/60 p-1 md:grid md:h-auto md:grid-cols-4 md:gap-1">
        <NavBtn active={tab === 'tracker'} onClick={() => setTab('tracker')} label="Трекер" />
        <NavBtn active={tab === 'documents'} onClick={() => setTab('documents')} label="Документы" />
        <NavBtn active={tab === 'payments'} onClick={() => setTab('payments')} label="Выплаты" />
        <NavBtn active={tab === 'chat'} onClick={() => setTab('chat')} label="Связь" />
      </div>
      {tab === 'tracker' ? <TrackerAdmin caseFile={caseFile} /> : null}
      {tab === 'documents' ? <DocumentsAdmin caseFile={caseFile} /> : null}
      {tab === 'payments' ? <PaymentsAdmin caseFile={caseFile} /> : null}
      {tab === 'chat' ? <ChatAdmin caseFile={caseFile} /> : null}
    </div>
  )
}

function TrackerAdmin({ caseFile }: { caseFile: CaseFile }) {
  const { addExtraStep, setStepStatus, updateStep, deleteExtraStep, moveStep, today } = useStore()
  const [open, setOpen] = useState(false)
  const [afterStepId, setAfterStepId] = useState(caseFile.steps.find((step) => step.status === 'active')?.id ?? caseFile.steps[0]?.id ?? '')
  const [title, setTitle] = useState('Дополнительная проверка')
  const [description, setDescription] = useState('Нужна дополнительная сверка документов.')
  const [days, setDays] = useState(7)
  const [assignee, setAssignee] = useState(caseFile.manager)
  const [needsFamily, setNeedsFamily] = useState(false)

  useEffect(() => {
    if (!open) return
    const onKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setOpen(false)
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [open])

  return (
    <div className="space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <p className="text-lg font-semibold text-navy">Осталось {remainingDays(caseFile, today)} дн.</p>
        <button type="button" onClick={() => setOpen(true)} className="min-h-12 rounded-2xl bg-warn px-4 font-semibold text-white">
          + Добавить нестандартный шаг
        </button>
      </div>
      {caseFile.steps.map((step) => (
        <article key={step.id} className={`rounded-2xl border p-4 ${step.isExtra ? 'border-warn-line bg-warn-soft' : 'border-line bg-card'}`}>
          <div className="flex flex-wrap items-start justify-between gap-2">
            <div>
              <p className="text-lg font-semibold text-navy">{stepTitle(step, 'ru')}</p>
              {step.isExtra ? <p className="text-sm text-warn">Доп. этап · +{step.extraDays ?? step.plannedDays} дн.</p> : null}
            </div>
            <select
              value={step.status}
              onChange={(e) => setStepStatus(caseFile.id, step.id, e.target.value as StepStatus)}
              className="min-h-12 rounded-2xl border border-line bg-white px-3"
            >
              <option value="pending">Ожидает</option>
              <option value="active">В работе</option>
              <option value="done">Готово</option>
            </select>
          </div>
          <div className="mt-3 grid gap-2 md:grid-cols-2">
            <label className="text-sm">
              Срок, дн.
              <input
                type="number"
                min={0}
                value={step.plannedDays}
                onChange={(e) => updateStep(caseFile.id, step.id, { plannedDays: Number(e.target.value) })}
                className="mt-1 min-h-12 w-full rounded-2xl border border-line px-3"
              />
            </label>
            {step.isExtra ? (
              <label className="text-sm">
                Пояснение
                <input
                  value={step.extraReason ?? ''}
                  onChange={(e) => updateStep(caseFile.id, step.id, { extraReason: e.target.value, customDescription: e.target.value })}
                  className="mt-1 min-h-12 w-full rounded-2xl border border-line px-3"
                />
              </label>
            ) : null}
          </div>
          <div className="mt-3 flex flex-wrap gap-2">
            <button type="button" onClick={() => moveStep(caseFile.id, step.id, -1)} className="min-h-12 rounded-2xl border border-line px-3">
              Выше
            </button>
            <button type="button" onClick={() => moveStep(caseFile.id, step.id, 1)} className="min-h-12 rounded-2xl border border-line px-3">
              Ниже
            </button>
            {step.isExtra ? (
              <button type="button" onClick={() => deleteExtraStep(caseFile.id, step.id)} className="min-h-12 rounded-2xl bg-bad px-3 font-semibold text-white">
                Удалить допшаг
              </button>
            ) : null}
          </div>
        </article>
      ))}
      {open ? (
        <div className="fixed inset-0 z-30 flex items-end bg-navy/50 p-4 sm:items-center sm:justify-center">
          <div className="max-h-[90dvh] w-full max-w-lg overflow-y-auto rounded-2xl bg-card p-5">
            <h2 className="text-xl font-bold tracking-[-0.02em] text-navy">Нестандартный шаг</h2>
            <div className="mt-4 grid gap-3">
              <label className="text-sm">
                После какого шага
                <select value={afterStepId} onChange={(e) => setAfterStepId(e.target.value)} className="mt-1 min-h-12 w-full rounded-2xl border border-line px-3">
                  {caseFile.steps.map((step) => (
                    <option key={step.id} value={step.id}>
                      {stepTitle(step, 'ru')}
                    </option>
                  ))}
                </select>
              </label>
              <label className="text-sm">
                Название
                <input value={title} onChange={(e) => setTitle(e.target.value)} className="mt-1 min-h-12 w-full rounded-2xl border border-line px-3" />
              </label>
              <label className="text-sm">
                Пояснение для семьи
                <textarea value={description} onChange={(e) => setDescription(e.target.value)} className="mt-1 min-h-24 w-full rounded-2xl border border-line px-3 py-2" />
              </label>
              <label className="text-sm">
                Срок, дней
                <input type="number" min={1} value={days} onChange={(e) => setDays(Number(e.target.value))} className="mt-1 min-h-12 w-full rounded-2xl border border-line px-3" />
              </label>
              <label className="text-sm">
                Ответственный
                <input value={assignee} onChange={(e) => setAssignee(e.target.value)} className="mt-1 min-h-12 w-full rounded-2xl border border-line px-3" />
              </label>
              <label className="flex items-center gap-2">
                <input type="checkbox" checked={needsFamily} onChange={(e) => setNeedsFamily(e.target.checked)} />
                Нужно действие от семьи
              </label>
            </div>
            <div className="mt-4 grid grid-cols-2 gap-2">
              <button type="button" onClick={() => setOpen(false)} className="min-h-12 rounded-2xl border border-line">
                Отмена
              </button>
              <button
                type="button"
                onClick={() => {
                  addExtraStep(caseFile.id, {
                    afterStepId,
                    title,
                    description,
                    days,
                    assignee,
                    needsFamilyAction: needsFamily,
                  })
                  setOpen(false)
                }}
                className="min-h-12 rounded-2xl bg-navy font-semibold text-white"
              >
                Сохранить
              </button>
            </div>
          </div>
        </div>
      ) : null}
    </div>
  )
}

function DocumentsAdmin({ caseFile }: { caseFile: CaseFile }) {
  const { setDocumentStatus, addRequiredDocument } = useStore()
  const [newTitle, setNewTitle] = useState('')
  const [comments, setComments] = useState<Record<string, string>>({})

  return (
    <div className="space-y-3">
      {caseFile.documents.map((doc) => (
        <article key={doc.id} className="rounded-2xl border border-line bg-card p-4">
          <div className="flex flex-wrap items-start justify-between gap-2">
            <h3 className="text-lg font-semibold text-navy">{documentTitle(doc, 'ru')}</h3>
            <span className="rounded-full bg-paper px-3 py-1 text-sm">{DOC_STATUS_RU[doc.status]}</span>
          </div>
          {doc.file?.previewDataUrl ? <img src={doc.file.previewDataUrl} alt="" className="mt-3 max-h-48 rounded-2xl object-cover" /> : null}
          {doc.file ? <p className="mt-2 text-sm text-graphite">{doc.file.name}</p> : <p className="mt-2 text-sm text-graphite">Файл ещё не загружен</p>}
          {doc.comment ? <p className="mt-2 text-sm">{doc.comment.text}</p> : null}
          <textarea
            value={comments[doc.id] ?? ''}
            onChange={(e) => setComments((prev) => ({ ...prev, [doc.id]: e.target.value }))}
            placeholder="Комментарий для семьи"
            className="mt-3 min-h-20 w-full rounded-2xl border border-line px-3 py-2"
          />
          <div className="mt-3 grid grid-cols-2 gap-2">
            <button
              type="button"
              onClick={() => setDocumentStatus(caseFile.id, doc.id, 'accepted' as DocStatus, comments[doc.id] ?? '')}
              className="min-h-12 rounded-2xl bg-ok font-semibold text-white"
            >
              Принято
            </button>
            <button
              type="button"
              onClick={() => {
                const comment = (comments[doc.id] ?? '').trim()
                if (!comment) {
                  window.alert('Для статуса «Переснять» нужен комментарий')
                  return
                }
                setDocumentStatus(caseFile.id, doc.id, 'reshoot', comment)
              }}
              className="min-h-12 rounded-2xl bg-bad font-semibold text-white"
            >
              Переснять
            </button>
          </div>
        </article>
      ))}
      <div className="rounded-2xl border border-line bg-card p-4">
        <input value={newTitle} onChange={(e) => setNewTitle(e.target.value)} placeholder="Новый обязательный документ" className="min-h-12 w-full rounded-2xl border border-line px-3" />
        <button
          type="button"
          onClick={() => {
            if (!newTitle.trim()) return
            addRequiredDocument(caseFile.id, newTitle.trim())
            setNewTitle('')
          }}
          className="mt-3 min-h-12 w-full rounded-2xl bg-navy font-semibold text-white"
        >
          Добавить документ в список
        </button>
      </div>
    </div>
  )
}

function PaymentsAdmin({ caseFile }: { caseFile: CaseFile }) {
  const { state, recordTranche, setPaymentStatus, markTransfer, closeCase } = useStore()
  const [drafts, setDrafts] = useState<Record<string, { amount: string; expenses: string }>>({})

  return (
    <div className="space-y-4">
      {caseFile.payments.map((branch) => (
        <article key={branch.kind} className="rounded-2xl border border-line bg-card p-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h3 className="text-lg font-semibold text-navy">{PAY_RU[branch.kind]}</h3>
            <select
              value={branch.status}
              onChange={(e) => setPaymentStatus(caseFile.id, branch.kind, e.target.value as typeof branch.status)}
              className="min-h-12 rounded-2xl border border-line px-3"
            >
              <option value="not_filed">Не подано</option>
              <option value="filed">Подано</option>
              <option value="review">На рассмотрении</option>
              <option value="received">Поступило на счёт получателя</option>
              <option value="transferred">Переведено семье</option>
            </select>
          </div>
          <p className="mt-1 text-sm text-graphite">Ориентир: {formatRub(branch.expectedAmount, 'ru-RU')}</p>
          {branch.tranches.map((tranche) => {
            const key = `${branch.kind}-${tranche.index}`
            const draft = drafts[key] ?? { amount: String(tranche.amount || branch.expectedAmount), expenses: String(tranche.expenses || 0) }
            const split = splitAmount(Number(draft.amount) || 0, Number(draft.expenses) || 0, state.settings.commissionPercent)
            return (
              <div key={tranche.index} className="mt-3 rounded-2xl bg-paper p-3">
                <p className="font-semibold text-navy">{tranche.index}-я выплата</p>
                <div className="mt-2 grid gap-2 md:grid-cols-2">
                  <input
                    value={draft.amount}
                    onChange={(e) => setDrafts((prev) => ({ ...prev, [key]: { ...draft, amount: e.target.value } }))}
                    className="min-h-12 rounded-2xl border border-line px-3"
                    placeholder="Сумма"
                  />
                  <input
                    value={draft.expenses}
                    onChange={(e) => setDrafts((prev) => ({ ...prev, [key]: { ...draft, expenses: e.target.value } }))}
                    className="min-h-12 rounded-2xl border border-line px-3"
                    placeholder="Расходы"
                  />
                </div>
                <p className="mt-2 text-sm">
                  Комиссия {formatRub(split.commission, 'ru-RU')} · к семье {formatRub(split.toFamily, 'ru-RU')}
                </p>
                <p className="text-xs text-muted">Пример (процент задаётся в настройках)</p>
                <div className="mt-2 grid gap-2">
                  <button
                    type="button"
                    onClick={() =>
                      recordTranche(caseFile.id, {
                        kind: branch.kind as PaymentKind,
                        index: tranche.index,
                        amount: Number(draft.amount) || 0,
                        expenses: Number(draft.expenses) || 0,
                        received: true,
                      })
                    }
                    className="min-h-12 rounded-2xl bg-info px-3 font-semibold text-white"
                  >
                    Отметить поступление
                  </button>
                  <button
                    type="button"
                    onClick={() => markTransfer(caseFile.id, branch.kind, tranche.index, `DEMO-RCP-${branch.kind}-${tranche.index}`)}
                    className="min-h-12 rounded-2xl bg-ok px-3 font-semibold text-white"
                  >
                    Перевод выполнен
                  </button>
                </div>
                {tranche.receivedAt ? <p className="mt-2 text-sm text-info">Поступило на счёт получателя: {tranche.receivedAt}</p> : null}
                {tranche.receiptStub ? <p className="mt-2 text-sm text-ok">Квитанция: {tranche.receiptStub}</p> : null}
              </div>
            )
          })}
        </article>
      ))}
      {caseFile.status !== 'closed' ? (
        <button
          type="button"
          onClick={() => {
            if (window.confirm('Закрыть дело и сформировать архив?')) closeCase(caseFile.id)
          }}
          className="min-h-12 w-full rounded-2xl bg-navy font-semibold text-white"
        >
          Закрыть дело и сформировать архив
        </button>
      ) : (
        <div className="rounded-2xl border border-ok bg-ok-soft p-4">
          <p className="font-semibold text-ok">Архив сформирован</p>
          {caseFile.archive ? (
            <ul className="mt-2 space-y-1 text-sm">
              <li>Документы: {caseFile.archive.documentsAccepted}/{caseFile.archive.documentsTotal}</li>
              <li>Переведено: {formatRub(caseFile.archive.transferredTotal, 'ru-RU')}</li>
              <li>Комиссия: {formatRub(caseFile.archive.commissionTotal, 'ru-RU')}</li>
              <li>Семье: {formatRub(caseFile.archive.toFamilyTotal, 'ru-RU')}</li>
            </ul>
          ) : null}
        </div>
      )}
    </div>
  )
}

function ChatAdmin({ caseFile }: { caseFile: CaseFile }) {
  const { sendNotice } = useStore()
  const [text, setText] = useState('')
  const [channel, setChannel] = useState<NotifyChannel>('cabinet')

  return (
    <div className="space-y-4">
      <section className="rounded-2xl border border-line bg-card p-4">
        <h2 className="text-lg font-semibold text-navy">Уведомление клиенту</h2>
        <p className="mt-1 text-sm text-graphite">Демо-имитация WhatsApp / Telegram / Email. Сообщение сохраняется в ленте дела.</p>
        <div className="mt-3 grid grid-cols-2 gap-2 md:grid-cols-4">
          {(['whatsapp', 'telegram', 'email', 'cabinet'] as NotifyChannel[]).map((item) => (
            <button
              key={item}
              type="button"
              onClick={() => setChannel(item)}
              className={`min-h-12 rounded-2xl px-3 font-semibold ${channel === item ? 'bg-navy text-white' : 'bg-paper text-navy'}`}
            >
              {item}
            </button>
          ))}
        </div>
        <textarea value={text} onChange={(e) => setText(e.target.value)} className="mt-3 min-h-24 w-full rounded-2xl border border-line px-3 py-2" />
        <button
          type="button"
          onClick={() => {
            if (!text.trim()) return
            sendNotice(caseFile.id, text.trim(), channel)
            setText('')
          }}
          className="mt-3 min-h-12 w-full rounded-2xl bg-navy font-semibold text-white"
        >
          Отправить уведомление
        </button>
      </section>
      <section className="rounded-2xl border border-line bg-card p-4">
        <h2 className="text-lg font-semibold text-navy">Лента</h2>
        <div className="mt-3 space-y-2">
          {caseFile.messages.map((message) => (
            <article key={message.id} className="rounded-2xl bg-paper px-3 py-2">
              <p className="text-sm font-semibold text-navy">
                {message.author} · {message.channel ?? 'cabinet'}
              </p>
              <p>{message.text}</p>
              <p className="text-xs text-graphite">{formatDateTime(message.at, 'ru-RU')}</p>
            </article>
          ))}
        </div>
      </section>
      <section className="rounded-2xl border border-line bg-card p-4">
        <h2 className="text-lg font-semibold text-navy">Журнал действий</h2>
        <div className="mt-3 space-y-2">
          {caseFile.audit.map((event) => (
            <article key={event.id} className="rounded-2xl border border-line px-3 py-2">
              <p className="text-sm font-semibold text-navy">
                {event.actor} · {event.action}
              </p>
              <p className="text-sm">{event.detail}</p>
              <p className="text-xs text-graphite">{formatDateTime(event.at, 'ru-RU')}</p>
            </article>
          ))}
        </div>
      </section>
    </div>
  )
}

function SettingsScreen() {
  const { state, updateSettings, previewCountryLocale, resetLocaleChoice, localeManual } = useStore()
  const [percent, setPercent] = useState(state.settings.commissionPercent)
  const [steps, setSteps] = useState(state.settings.templateSteps)
  const [company, setCompany] = useState(state.settings.company)

  const save = (next: Settings) => updateSettings(next)

  return (
    <div className="space-y-5 pb-20">
      <h1 className="text-2xl font-bold tracking-[-0.02em] text-navy">Настройки</h1>
      <section className="rounded-2xl border border-line bg-card p-4">
        <h2 className="text-lg font-semibold text-navy">Реквизиты компании</h2>
        <p className="mt-1 text-sm text-graphite">Поля пустые, пока не выбрано юрлицо. После сохранения они появятся в подвале кабинета.</p>
        <div className="mt-3 grid gap-2">
          <input value={company.legalName} onChange={(e) => setCompany({ ...company, legalName: e.target.value })} placeholder="Реквизиты компании (задаются в настройках)" className="min-h-12 rounded-2xl border border-line px-3" />
          <input value={company.inn} onChange={(e) => setCompany({ ...company, inn: e.target.value })} placeholder="ИНН (задаётся в настройках)" className="min-h-12 rounded-2xl border border-line px-3" />
          <input value={company.phone} onChange={(e) => setCompany({ ...company, phone: e.target.value })} placeholder="Телефон / Telegram / WhatsApp (демо)" className="min-h-12 rounded-2xl border border-line px-3" />
          <input value={company.telegram} onChange={(e) => setCompany({ ...company, telegram: e.target.value })} placeholder="Telegram (демо)" className="min-h-12 rounded-2xl border border-line px-3" />
          <input value={company.whatsapp} onChange={(e) => setCompany({ ...company, whatsapp: e.target.value })} placeholder="WhatsApp (демо)" className="min-h-12 rounded-2xl border border-line px-3" />
        </div>
        <button
          type="button"
          onClick={() => save({ ...state.settings, commissionPercent: percent, templateSteps: steps, company })}
          className="mt-3 min-h-12 w-full rounded-2xl bg-navy font-semibold text-white"
        >
          Сохранить реквизиты
        </button>
      </section>
      <section className="rounded-2xl border border-line bg-card p-4">
        <h2 className="text-lg font-semibold text-navy">Автоопределение языка по стране</h2>
        <p className="mt-1 text-sm text-muted">
          Без внешних GeoIP-сервисов. Приоритет: ручной выбор → код страны с сервера или{' '}
          <code className="rounded bg-slate-100 px-1.5 py-0.5 font-mono text-[12px] text-[#163A6B]">?country=MG</code>
          {' '}→ часовой пояс и язык браузера → английский. На Timeweb Cloud код страны подставит локальная база на сервере в РФ.
        </p>
        <p className="mt-3 inline-flex items-center gap-1.5 rounded-full border border-emerald-200 bg-emerald-50 px-3 py-1 text-xs font-semibold text-emerald-800">
          Сейчас: {state.locale.toUpperCase()}
          {localeManual ? ' · выбран вручную' : ' · определён автоматически'}
        </p>
        <div className="mt-3 space-y-2.5">
          {COUNTRY_LANGUAGE_GROUPS.map((group) => (
            <div key={group.language} className="rounded-xl border border-slate-200/90 bg-soft/40 px-3 py-2.5">
              <div className="flex flex-wrap items-center gap-2">
                <span className="inline-flex h-7 min-w-9 items-center justify-center rounded-lg bg-navy px-2 text-xs font-bold text-white">
                  {group.language.toUpperCase()}
                </span>
                <p className="text-sm font-medium text-graphite">{group.note.replace(/\.$/, '')}</p>
              </div>
              {group.countries.length > 6 ? (
                <details className="mt-1.5">
                  <summary className="cursor-pointer text-[11px] font-semibold text-slate-500">
                    Страны ({group.countries.length})
                  </summary>
                  <p className="mt-1 text-[11px] leading-snug text-slate-500">{group.countries.join(', ')}</p>
                </details>
              ) : (
                <p className="mt-1 text-[11px] leading-snug text-slate-500">{group.countries.join(', ')}</p>
              )}
            </div>
          ))}
        </div>
        <div className="mt-3 grid gap-2 sm:grid-cols-2">
          {[
            ['MG', 'Мадагаскар → MG'],
            ['CM', 'Камерун → FR'],
            ['SN', 'Сенегал → FR'],
            ['RU', 'Россия → RU'],
            ['NP', 'Непал → EN'],
          ].map(([country, label]) => (
            <button
              key={country}
              type="button"
              onClick={() => {
                const url = new URL(window.location.href)
                url.searchParams.set('country', country)
                window.history.replaceState(null, '', url)
                previewCountryLocale(country)
              }}
              className="min-h-12 rounded-2xl bg-paper px-3 text-left font-semibold text-navy"
            >
              {label}
            </button>
          ))}
          <button
            type="button"
            onClick={() => {
              const url = new URL(window.location.href)
              url.searchParams.delete('country')
              window.history.replaceState(null, '', url)
              resetLocaleChoice()
            }}
            className="min-h-12 rounded-2xl bg-navy px-3 font-semibold text-white sm:col-span-2"
          >
            Сбросить ручной выбор и определить заново
          </button>
        </div>
      </section>
      <section className="rounded-2xl border border-line bg-card p-4">
        <h2 className="text-lg font-semibold text-navy">Процент комиссии</h2>
        <p className="mt-1 text-sm text-graphite">Пересчитывается во всех демо-делах сразу после сохранения.</p>
        <div className="mt-3 flex gap-2">
          <input type="number" min={0} max={100} value={percent} onChange={(e) => setPercent(Number(e.target.value))} className="min-h-12 flex-1 rounded-2xl border border-line px-3" />
          <button
            type="button"
            onClick={() => save({ ...state.settings, commissionPercent: percent, templateSteps: steps, company })}
            className="min-h-12 rounded-2xl bg-navy px-4 font-semibold text-white"
          >
            Сохранить
          </button>
        </div>
      </section>
      <section className="rounded-2xl border border-line bg-card p-4">
        <h2 className="text-lg font-semibold text-navy">Базовые этапы для новых дел</h2>
        <div className="mt-3 space-y-2">
          {steps.map((step, index) => (
            <div key={step.key} className="grid grid-cols-[1fr_6rem] gap-2">
              <div className="flex min-h-12 items-center rounded-2xl bg-paper px-3">{stepTitle({ id: step.key, templateKey: step.key, status: 'pending', plannedDays: step.plannedDays, isExtra: false }, 'ru')}</div>
              <input
                type="number"
                min={1}
                value={step.plannedDays}
                onChange={(e) => {
                  const next = steps.map((item, i) => (i === index ? { ...item, plannedDays: Number(e.target.value) } : item))
                  setSteps(next)
                }}
                className="min-h-12 rounded-2xl border border-line px-3"
              />
            </div>
          ))}
        </div>
        <button
          type="button"
          onClick={() => save({ ...state.settings, commissionPercent: percent, templateSteps: steps, company })}
          className="mt-3 min-h-12 w-full rounded-2xl bg-navy font-semibold text-white"
        >
          Сохранить шаблон
        </button>
      </section>
      <section className="rounded-2xl border border-line bg-card p-4">
        <h2 className="text-lg font-semibold text-navy">Роли доступа</h2>
        <div className="mt-3 overflow-x-auto">
          <table className="min-w-full text-left text-sm">
            <thead>
              <tr className="bg-paper">
                <th className="px-3 py-2">Роль</th>
                <th className="px-3 py-2">Дела</th>
                <th className="px-3 py-2">Документы</th>
                <th className="px-3 py-2">Выплаты</th>
                <th className="px-3 py-2">Настройки</th>
              </tr>
            </thead>
            <tbody>
              {[
                ['Админ', 'все', 'все', 'все', 'да'],
                ['Юрист', 'свои и назначенные', 'проверка', 'подготовка', 'нет'],
                ['Переводчик', 'назначенные', 'перевод', 'нет', 'нет'],
                ['Куратор в стране', 'свои семьи', 'помощь в загрузке', 'нет', 'нет'],
              ].map((row) => (
                <tr key={row[0]} className="border-t border-line">
                  {row.map((cell, index) => (
                    <td key={`${row[0]}-${index}`} className="px-3 py-2">
                      {cell}
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
      <section className="rounded-2xl border border-remain-line bg-remain p-4">
        <h2 className="text-lg font-semibold text-navy">Памятка для боевого запуска</h2>
        <p className="mt-2 text-base text-graphite">
          Для боевого запуска сервер и БД размещаются в РФ (152-ФЗ). Слой данных прототипа изолирован: сейчас состояние хранится в браузере, позже те же сущности переносятся в PostgreSQL и файловое хранилище S3 на Timeweb Cloud.
        </p>
        <p className="mt-2 text-sm text-graphite">Открыто: {formatDate(state.cases[0]?.openedAt ?? '2026-12-24', 'ru-RU')}</p>
      </section>
    </div>
  )
}
