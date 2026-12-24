import { useEffect, useMemo, useState } from 'react'
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts'
import { useStore } from '../data/store'
import { formatDate, formatDateTime } from '../lib/dates'
import { formatRub, splitAmount } from '../lib/money'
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
      <aside className="border-b border-line bg-card px-4 py-3 lg:w-56 lg:border-b-0 lg:border-r">
        <div className="grid grid-cols-3 gap-2 lg:grid-cols-1">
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
      className={`min-h-12 rounded-2xl px-3 text-base font-semibold ${active ? 'bg-navy text-white' : 'bg-paper text-navy'}`}
    >
      {label}
    </button>
  )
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
    return [...counts.entries()].map(([name, value]) => ({ name, value }))
  }, [open])

  const byCountry = COUNTRIES.map((code) => ({
    name: COUNTRY_RU[code],
    value: state.cases.filter((item) => item.country === code).length,
  }))

  return (
    <div className="space-y-5">
      <h1 className="font-serif text-3xl text-navy">Дашборд</h1>
      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
        <Kpi label="Дел в работе" value={String(open.length)} />
        <Kpi label="Ждут документы от семьи" value={String(waitingDocs.length)} />
        <Kpi label="С допшагами / задержкой" value={String(delayed.length)} />
        <Kpi label="Получено по делам (демо)" value={formatRub(received, 'ru-RU')} />
        <Kpi label="Расчётная комиссия (демо)" value={formatRub(commission, 'ru-RU')} />
        <Kpi label="Средний срок закрытия" value={`${avgClose} дн.`} />
      </div>
      <div className="grid gap-4 lg:grid-cols-2">
        <section className="rounded-3xl border border-line bg-card p-4">
          <h2 className="text-lg font-semibold text-navy">Воронка по этапам</h2>
          <div className="mt-3 h-64">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={funnel}>
                <CartesianGrid strokeDasharray="3 3" stroke="#D8E1EC" />
                <XAxis dataKey="name" hide />
                <YAxis allowDecimals={false} />
                <Tooltip />
                <Bar dataKey="value" fill="#163A6B" radius={[8, 8, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
          <ul className="mt-2 space-y-1 text-sm text-graphite">
            {funnel.map((item) => (
              <li key={item.name}>
                {item.name}: {item.value}
              </li>
            ))}
          </ul>
        </section>
        <section className="rounded-3xl border border-line bg-card p-4">
          <h2 className="text-lg font-semibold text-navy">Разбивка по странам</h2>
          <div className="mt-3 h-64">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie data={byCountry} dataKey="value" nameKey="name" outerRadius={90} label>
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
      <section className="rounded-3xl border border-line bg-card p-4">
        <h2 className="text-lg font-semibold text-navy">Ближайшие дела</h2>
        <div className="mt-3 grid gap-2">
          {open.slice(0, 4).map((item) => (
            <button
              key={item.id}
              type="button"
              onClick={() => onOpen(item.id)}
              className="flex min-h-12 items-center justify-between rounded-2xl bg-paper px-3 text-left"
            >
              <span className="font-semibold text-navy">
                {item.trackNumber} · {item.familyName}
              </span>
              <span className="text-sm text-graphite">{remainingDays(item, today)} дн.</span>
            </button>
          ))}
        </div>
      </section>
    </div>
  )
}

function Kpi({ label, value }: { label: string; value: string }) {
  return (
    <article className="rounded-3xl border border-line bg-card p-4">
      <p className="text-sm text-graphite">{label}</p>
      <p className="mt-2 font-serif text-2xl text-navy">{value}</p>
    </article>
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

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="font-serif text-3xl text-navy">Все дела</h1>
        <button type="button" onClick={() => setCreating(true)} className="min-h-12 rounded-2xl bg-navy px-4 font-semibold text-white">
          + Новое дело
        </button>
      </div>
      <div className="grid gap-2 md:grid-cols-2 xl:grid-cols-4">
        <input value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Трек-номер или семья" className="min-h-12 rounded-2xl border border-line bg-card px-3" />
        <select value={country} onChange={(e) => setCountry(e.target.value)} className="min-h-12 rounded-2xl border border-line bg-card px-3">
          <option value="">Все страны</option>
          {COUNTRIES.map((code) => (
            <option key={code} value={code}>
              {COUNTRY_RU[code]}
            </option>
          ))}
        </select>
        <select value={manager} onChange={(e) => setManager(e.target.value)} className="min-h-12 rounded-2xl border border-line bg-card px-3">
          <option value="">Все менеджеры</option>
          {managers.map((item) => (
            <option key={item}>{item}</option>
          ))}
        </select>
        <select value={stage} onChange={(e) => setStage(e.target.value)} className="min-h-12 rounded-2xl border border-line bg-card px-3">
          <option value="">Все этапы</option>
          {stages.map((key) => (
            <option key={key} value={key}>
              {stepTitle({ id: key, templateKey: key, status: 'pending', plannedDays: 0, isExtra: false }, 'ru')}
            </option>
          ))}
        </select>
      </div>
      <div className="flex flex-wrap gap-3 text-sm">
        <label className="flex items-center gap-2">
          <input type="checkbox" checked={extraOnly} onChange={(e) => setExtraOnly(e.target.checked)} /> С допшагами
        </label>
        <label className="flex items-center gap-2">
          <input type="checkbox" checked={overdueOnly} onChange={(e) => setOverdueOnly(e.target.checked)} /> Просрочено
        </label>
        <label className="flex items-center gap-2">
          <input type="checkbox" checked={closedOnly} onChange={(e) => setClosedOnly(e.target.checked)} /> Закрытые
        </label>
      </div>
      <div className="overflow-x-auto rounded-3xl border border-line bg-card">
        <table className="min-w-full text-left text-sm">
          <thead className="bg-paper text-graphite">
            <tr>
              <th className="px-3 py-3">Дело</th>
              <th className="px-3 py-3">Страна</th>
              <th className="px-3 py-3">Ведёт</th>
              <th className="px-3 py-3">Сейчас у</th>
              <th className="px-3 py-3">Этап</th>
              <th className="px-3 py-3">Осталось</th>
              <th className="px-3 py-3">Кабинет</th>
            </tr>
          </thead>
          <tbody>
            {filtered.map((item) => {
              const active = item.steps.find((step) => step.status === 'active')
              return (
                <tr key={item.id} className="border-t border-line">
                  <td className="px-3 py-3">
                    <button type="button" onClick={() => onOpen(item.id)} className="font-semibold text-info">
                      {item.trackNumber}
                    </button>
                    <div>{item.familyName}</div>
                  </td>
                  <td className="px-3 py-3">{COUNTRY_RU[item.country]}</td>
                  <td className="px-3 py-3">{item.manager}</td>
                  <td className="px-3 py-3">
                    {item.waitingOn === 'family' ? 'Семья' : item.waitingOn === 'authority' ? 'Ведомство' : item.waitingOn === 'closed' ? 'Архив' : 'Бюро'}
                  </td>
                  <td className="px-3 py-3">{active ? stepTitle(active, 'ru') : item.status === 'closed' ? 'Закрыто' : '—'}</td>
                  <td className="px-3 py-3">{remainingDays(item, today)} дн.</td>
                  <td className="px-3 py-3">
                    <button
                      type="button"
                      onClick={() => startPreview(item.id)}
                      className="min-h-12 rounded-2xl bg-navy px-3 text-sm font-semibold text-white"
                    >
                      Открыть кабинет глазами семьи
                    </button>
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
      <div className="w-full max-w-lg rounded-3xl bg-card p-5">
        <h2 className="font-serif text-2xl text-navy">Новое дело</h2>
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
        <h1 className="font-serif text-3xl text-navy">
          {caseFile.familyName} · {COUNTRY_RU[caseFile.country]}
        </h1>
        <p className="text-graphite">
          Ведёт {caseFile.manager} · сейчас у {caseFile.waitingOn === 'family' ? 'семьи' : caseFile.waitingOn === 'authority' ? 'ведомства' : caseFile.waitingOn === 'closed' ? 'архива' : 'бюро'}
        </p>
        <button
          type="button"
          onClick={() => startPreview(caseFile.id)}
          className="mt-3 min-h-12 w-full rounded-2xl bg-navy px-4 font-semibold text-white sm:w-auto"
        >
          Открыть кабинет глазами семьи
        </button>
      </div>
      <div className="grid grid-cols-2 gap-2 md:grid-cols-4">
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
        <article key={step.id} className={`rounded-3xl border p-4 ${step.isExtra ? 'border-warn-line bg-warn-soft' : 'border-line bg-card'}`}>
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
          <div className="max-h-[90dvh] w-full max-w-lg overflow-y-auto rounded-3xl bg-card p-5">
            <h2 className="font-serif text-2xl text-navy">Нестандартный шаг</h2>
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
        <article key={doc.id} className="rounded-3xl border border-line bg-card p-4">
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
      <div className="rounded-3xl border border-line bg-card p-4">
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
        <article key={branch.kind} className="rounded-3xl border border-line bg-card p-4">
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
        <div className="rounded-3xl border border-ok bg-ok-soft p-4">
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
      <section className="rounded-3xl border border-line bg-card p-4">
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
      <section className="rounded-3xl border border-line bg-card p-4">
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
      <section className="rounded-3xl border border-line bg-card p-4">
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
    <div className="space-y-5">
      <h1 className="font-serif text-3xl text-navy">Настройки</h1>
      <section className="rounded-3xl border border-line bg-card p-4">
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
      <section className="rounded-3xl border border-line bg-card p-4">
        <h2 className="text-lg font-semibold text-navy">Автоопределение языка по стране</h2>
        <p className="mt-1 text-sm text-muted">
          Без внешних GeoIP-сервисов. Приоритет: ручной выбор → код страны с сервера или `?country=MG` → часовой пояс и язык браузера → английский.
          На Timeweb Cloud код страны подставит локальная база на сервере в РФ.
        </p>
        <p className="mt-2 text-sm text-graphite">
          Сейчас: {state.locale.toUpperCase()}
          {localeManual ? ' · выбран вручную' : ' · определён автоматически'}
        </p>
        <div className="mt-3 overflow-x-auto">
          <table className="min-w-full text-left text-sm">
            <thead>
              <tr className="bg-paper">
                <th className="px-3 py-2">Язык</th>
                <th className="px-3 py-2">Страны</th>
              </tr>
            </thead>
            <tbody>
              {COUNTRY_LANGUAGE_GROUPS.map((group) => (
                <tr key={group.language} className="border-t border-line">
                  <td className="px-3 py-2 font-semibold text-navy">{group.language.toUpperCase()}</td>
                  <td className="px-3 py-2">
                    {group.countries.join(', ')}
                    <span className="mt-1 block text-muted">{group.note}</span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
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
      <section className="rounded-3xl border border-line bg-card p-4">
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
      <section className="rounded-3xl border border-line bg-card p-4">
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
      <section className="rounded-3xl border border-line bg-card p-4">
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
      <section className="rounded-3xl border border-remain-line bg-remain p-4">
        <h2 className="text-lg font-semibold text-navy">Памятка для боевого запуска</h2>
        <p className="mt-2 text-base text-graphite">
          Для боевого запуска сервер и БД размещаются в РФ (152-ФЗ). Слой данных прототипа изолирован: сейчас состояние хранится в браузере, позже те же сущности переносятся в PostgreSQL и файловое хранилище S3 на Timeweb Cloud.
        </p>
        <p className="mt-2 text-sm text-graphite">Открыто: {formatDate(state.cases[0]?.openedAt ?? '2026-12-24', 'ru-RU')}</p>
      </section>
    </div>
  )
}
