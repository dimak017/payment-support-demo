import type {
  AppState,
  AuthChannel,
  AuthPurpose,
  CaseDocument,
  CaseFile,
  CaseStep,
  CountryCode,
  DocStatus,
  FamilyAccount,
  FamilyProfile,
  Locale,
  NotifyChannel,
  PaymentBranch,
  PaymentKind,
  Role,
  Settings,
  StepStatus,
  StoredFile,
} from '../types'
import { EMPTY_PROFILE, EMPTY_SESSION, STATE_VERSION, STORAGE_KEY } from '../types'
import { nowStamp, todayIso, uid } from '../lib/dates'
import { splitAmount } from '../lib/money'
import { blankDocuments, blankPayments, createSeedState, stepsFromTemplate } from './seed'

export interface CaseRepository {
  load(): AppState
  save(state: AppState): void
  reset(): AppState
}

export class LocalStorageCaseRepository implements CaseRepository {
  load(): AppState {
    try {
      const raw = localStorage.getItem(STORAGE_KEY)
      if (!raw) return createSeedState()
      const parsed = JSON.parse(raw) as AppState
      if (parsed.version !== STATE_VERSION || !Array.isArray(parsed.cases)) return createSeedState()
      return {
        ...parsed,
        accounts: parsed.accounts ?? [],
        session: {
          accountId: parsed.session?.accountId ?? null,
          previewCaseId: parsed.session?.previewCaseId ?? null,
          previewKind: parsed.session?.previewKind ?? (parsed.session?.previewCaseId ? 'admin' : null),
          questionnaireStep: parsed.session?.questionnaireStep ?? 1,
        },
        settings: {
          ...parsed.settings,
          company: parsed.settings.company ?? { legalName: '', inn: '', phone: '', telegram: '', whatsapp: '' },
        },
      }
    } catch {
      return createSeedState()
    }
  }

  save(state: AppState): void {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(state))
  }

  reset(): AppState {
    const seed = createSeedState()
    this.save(seed)
    return seed
  }
}

export const caseRepository: CaseRepository = new LocalStorageCaseRepository()

function touchCase(state: AppState, caseId: string, updater: (item: CaseFile) => CaseFile): AppState {
  return {
    ...state,
    cases: state.cases.map((item) => (item.id === caseId ? updater(item) : item)),
  }
}

function audit(item: CaseFile, actor: string, action: string, detail: string): CaseFile {
  return {
    ...item,
    audit: [{ id: uid('aud'), at: nowStamp(), actor, action, detail }, ...item.audit],
  }
}

function refreshWaiting(item: CaseFile): CaseFile {
  if (item.status === 'closed') return { ...item, waitingOn: 'closed' }
  const needsFamily =
    item.documents.some((doc) => doc.status === 'reshoot' || (doc.required && doc.status === 'missing')) ||
    item.steps.some((step) => step.needsFamilyAction && step.status !== 'done')
  if (needsFamily) return { ...item, waitingOn: 'family' }
  const active = item.steps.find((step) => step.status === 'active')
  if (active?.templateKey === 'payment_processing' || active?.templateKey === 'filing_authorities') {
    return { ...item, waitingOn: 'authority' }
  }
  return { ...item, waitingOn: 'bureau' }
}

export function setRole(state: AppState, role: Role): AppState {
  return {
    ...state,
    role,
    session: { ...state.session, previewCaseId: null, previewKind: null },
  }
}

export function setLocale(state: AppState, locale: Locale): AppState {
  return { ...state, locale }
}

export function selectCase(state: AppState, caseId: string): AppState {
  return { ...state, selectedCaseId: caseId }
}

export function uploadDocument(state: AppState, caseId: string, documentId: string, file: StoredFile): AppState {
  return touchCase(state, caseId, (item) =>
    refreshWaiting(
      audit(
        {
          ...item,
          documents: item.documents.map((doc) =>
            doc.id === documentId ? { ...doc, status: 'review', file, comment: undefined } : doc,
          ),
        },
        item.contactName,
        'Загружен документ',
        file.name,
      ),
    ),
  )
}

export function sendFamilyMessage(state: AppState, caseId: string, text: string, locale: Locale): AppState {
  return touchCase(state, caseId, (item) =>
    audit(
      {
        ...item,
        messages: [
          ...item.messages,
          {
            id: uid('msg'),
            from: 'family',
            author: item.contactName,
            text,
            lang: locale,
            at: nowStamp(),
            channel: 'cabinet',
          },
        ],
      },
      item.contactName,
      'Сообщение семьи',
      text,
    ),
  )
}

export interface ExtraStepInput {
  afterStepId: string
  title: string
  description: string
  days: number
  assignee: string
  needsFamilyAction: boolean
}

export function addExtraStep(state: AppState, caseId: string, input: ExtraStepInput, actor: string): AppState {
  return touchCase(state, caseId, (item) => {
    const index = item.steps.findIndex((step) => step.id === input.afterStepId)
    const insertAt = index >= 0 ? index + 1 : item.steps.length
    const extra: CaseStep = {
      id: uid('extra'),
      customTitle: input.title,
      customDescription: input.description,
      status: 'pending',
      plannedDays: input.days,
      isExtra: true,
      extraReason: input.description,
      extraReasonLang: 'ru',
      addedBy: actor,
      addedAt: nowStamp(),
      extraDays: input.days,
      needsFamilyAction: input.needsFamilyAction,
      assignee: input.assignee,
    }
    const steps = [...item.steps]
    steps.splice(insertAt, 0, extra)
    return refreshWaiting(
      audit(
        {
          ...item,
          steps,
          messages: [
            ...item.messages,
            {
              id: uid('msg'),
              from: 'system',
              author: 'Система',
              text: `Добавлен дополнительный этап: ${input.title}, +${input.days} дн.`,
              lang: 'ru',
              at: nowStamp(),
            },
          ],
        },
        actor,
        'Добавлен доп. этап',
        `${input.title}, +${input.days} дн.`,
      ),
    )
  })
}

export function updateStep(
  state: AppState,
  caseId: string,
  stepId: string,
  patch: Partial<Pick<CaseStep, 'customTitle' | 'customDescription' | 'plannedDays' | 'extraReason' | 'assignee' | 'needsFamilyAction'>>,
  actor: string,
): AppState {
  return touchCase(state, caseId, (item) =>
    audit(
      {
        ...item,
        steps: item.steps.map((step) => {
          if (step.id !== stepId) return step
          const next = { ...step, ...patch }
          if (patch.plannedDays != null && step.isExtra) next.extraDays = patch.plannedDays
          return next
        }),
      },
      actor,
      'Изменён этап',
      stepId,
    ),
  )
}

export function setStepStatus(state: AppState, caseId: string, stepId: string, status: StepStatus, actor: string): AppState {
  return touchCase(state, caseId, (item) => {
    const today = todayIso()
    const steps = item.steps.map((step) => {
      if (step.id !== stepId) {
        if (status === 'active' && step.status === 'active') {
          return { ...step, status: 'pending' as const, startedAt: undefined }
        }
        return step
      }
      if (status === 'done') {
        return { ...step, status, startedAt: step.startedAt ?? today, completedAt: today }
      }
      if (status === 'active') {
        return { ...step, status, startedAt: step.startedAt ?? today, completedAt: undefined }
      }
      return { ...step, status, completedAt: undefined }
    })
    return refreshWaiting(audit({ ...item, steps }, actor, 'Статус этапа', `${stepId} → ${status}`))
  })
}

export function deleteExtraStep(state: AppState, caseId: string, stepId: string, actor: string): AppState {
  return touchCase(state, caseId, (item) =>
    refreshWaiting(
      audit(
        { ...item, steps: item.steps.filter((step) => !(step.id === stepId && step.isExtra)) },
        actor,
        'Удалён доп. этап',
        stepId,
      ),
    ),
  )
}

export function moveStep(state: AppState, caseId: string, stepId: string, direction: -1 | 1, actor: string): AppState {
  return touchCase(state, caseId, (item) => {
    const index = item.steps.findIndex((step) => step.id === stepId)
    const nextIndex = index + direction
    if (index < 0 || nextIndex < 0 || nextIndex >= item.steps.length) return item
    const steps = [...item.steps]
    const [moved] = steps.splice(index, 1)
    steps.splice(nextIndex, 0, moved)
    return audit({ ...item, steps }, actor, 'Изменён порядок этапов', stepId)
  })
}

export function setDocumentStatus(
  state: AppState,
  caseId: string,
  documentId: string,
  status: DocStatus,
  comment: string,
  actor: string,
): AppState {
  return touchCase(state, caseId, (item) =>
    refreshWaiting(
      audit(
        {
          ...item,
          documents: item.documents.map((doc) =>
            doc.id === documentId
              ? {
                  ...doc,
                  status,
                  comment:
                    status === 'reshoot' || comment
                      ? { text: comment, lang: 'ru', author: actor, at: nowStamp() }
                      : doc.comment,
                }
              : doc,
          ),
        },
        actor,
        status === 'reshoot' ? 'Документ на пересъёмку' : 'Статус документа',
        `${documentId}: ${status}`,
      ),
    ),
  )
}

export function addRequiredDocument(state: AppState, caseId: string, title: string, actor: string): AppState {
  return touchCase(state, caseId, (item) => {
    const doc: CaseDocument = {
      id: uid('doc'),
      templateKey: 'doc.custom',
      customTitle: title,
      required: true,
      status: 'missing',
    }
    return refreshWaiting(audit({ ...item, documents: [...item.documents, doc] }, actor, 'Добавлен документ', title))
  })
}

export interface TrancheInput {
  kind: PaymentKind
  index: 1 | 2 | 3
  amount: number
  expenses: number
  received: boolean
}

export function recordTranche(state: AppState, caseId: string, input: TrancheInput, actor: string): AppState {
  return touchCase(state, caseId, (item) => {
    const today = todayIso()
    const payments = item.payments.map((branch) => {
      if (branch.kind !== input.kind) return branch
      const tranches = branch.tranches.map((tranche) =>
        tranche.index === input.index
          ? {
              ...tranche,
              amount: input.amount,
              expenses: input.expenses,
              receivedAt: input.received ? tranche.receivedAt ?? today : tranche.receivedAt,
            }
          : tranche,
      )
      const received = tranches.some((tranche) => tranche.receivedAt && tranche.amount > 0)
      const status: PaymentBranch['status'] = received ? 'received' : branch.status === 'not_filed' ? 'filed' : branch.status
      return {
        ...branch,
        enabled: true,
        filedAt: branch.filedAt ?? today,
        status,
        tranches,
      }
    })
    return audit({ ...item, payments }, actor, 'Выплата', `${input.kind} #${input.index}`)
  })
}

export function setPaymentStatus(
  state: AppState,
  caseId: string,
  kind: PaymentKind,
  status: CaseFile['payments'][number]['status'],
  actor: string,
): AppState {
  return touchCase(state, caseId, (item) =>
    audit(
      {
        ...item,
        payments: item.payments.map((branch) =>
          branch.kind === kind
            ? { ...branch, status, filedAt: status === 'not_filed' ? branch.filedAt : branch.filedAt ?? todayIso() }
            : branch,
        ),
      },
      actor,
      'Статус выплаты',
      `${kind} → ${status}`,
    ),
  )
}

export function markTransfer(
  state: AppState,
  caseId: string,
  kind: PaymentKind,
  index: 1 | 2 | 3,
  receiptStub: string,
  actor: string,
): AppState {
  return touchCase(state, caseId, (item) => {
    const today = todayIso()
    const payments = item.payments.map((branch) => {
      if (branch.kind !== kind) return branch
      const tranches = branch.tranches.map((tranche) =>
        tranche.index === index ? { ...tranche, transferredAt: today, receiptStub } : tranche,
      )
      const allPaid = tranches.filter((tranche) => tranche.amount > 0).every((tranche) => tranche.transferredAt)
      const status: PaymentBranch['status'] = allPaid ? 'transferred' : 'received'
      return { ...branch, tranches, status }
    })
    return audit({ ...item, payments }, actor, 'Перевод семье', `${kind} #${index}, ${receiptStub}`)
  })
}

export function closeCase(state: AppState, caseId: string, actor: string): AppState {
  return touchCase(state, caseId, (item) => {
    const today = todayIso()
    const transferredTotal = item.payments.reduce(
      (sum, branch) => sum + branch.tranches.reduce((inner, tranche) => inner + (tranche.transferredAt ? tranche.amount : 0), 0),
      0,
    )
    const expensesTotal = item.payments.reduce(
      (sum, branch) => sum + branch.tranches.reduce((inner, tranche) => inner + tranche.expenses, 0),
      0,
    )
    const commissionTotal = item.payments.reduce(
      (sum, branch) =>
        sum +
        branch.tranches.reduce((inner, tranche) => inner + splitAmount(tranche.amount, 0, state.settings.commissionPercent).commission, 0),
      0,
    )
    return refreshWaiting(
      audit(
        {
          ...item,
          status: 'closed',
          closedAt: today,
          steps: item.steps.map((step) => ({
            ...step,
            status: 'done',
            startedAt: step.startedAt ?? today,
            completedAt: step.completedAt ?? today,
          })),
          archive: {
            closedAt: today,
            closedBy: actor,
            documentsAccepted: item.documents.filter((doc) => doc.status === 'accepted').length,
            documentsTotal: item.documents.length,
            transferredTotal,
            commissionTotal,
            expensesTotal,
            toFamilyTotal: transferredTotal - commissionTotal - expensesTotal,
          },
          messages: [
            ...item.messages,
            {
              id: uid('msg'),
              from: 'system',
              author: 'Система',
              text: 'Дело закрыто. Архив сформирован.',
              lang: 'ru',
              at: nowStamp(),
            },
          ],
        },
        actor,
        'Дело закрыто',
        item.trackNumber,
      ),
    )
  })
}

export interface NewCaseInput {
  familyName: string
  contactName: string
  country: CountryCode
  manager: string
  relationKey: string
}

export function createCase(state: AppState, input: NewCaseInput, actor: string, withAccount = true): AppState {
  const year = new Date().getFullYear()
  const nextNumber =
    state.cases
      .filter((item) => item.country === input.country)
      .reduce((max, item) => Math.max(max, Number(item.trackNumber.split('-')[2]) || 0), 0) + 1
  const seq = String(nextNumber).padStart(3, '0')
  const trackNumber = `${input.country}-${year}-${seq}`
  const id = uid('case')
  const openedAt = todayIso()
  const created: CaseFile = {
    id,
    trackNumber,
    country: input.country,
    familyName: input.familyName,
    contactName: input.contactName,
    relationKey: input.relationKey,
    manager: input.manager,
    curatorCountry: 'Demo curator',
    openedAt,
    status: 'open',
    waitingOn: 'family',
    steps: stepsFromTemplate(state.settings.templateSteps, id, openedAt),
    documents: blankDocuments(id),
    payments: blankPayments(),
    messages: [
      {
        id: uid('msg'),
        from: 'system',
        author: 'Система',
        text: 'Заявка принята. Можно загружать документы.',
        lang: 'ru',
        at: nowStamp(),
      },
    ],
    audit: [{ id: uid('aud'), at: nowStamp(), actor, action: 'Создано дело', detail: trackNumber }],
  }
  if (!withAccount) {
    return { ...state, cases: [created, ...state.cases], selectedCaseId: id }
  }
  const account: FamilyAccount = {
    id: uid('acc'),
    phone: '',
    email: '',
    caseId: id,
    profile: {
      ...EMPTY_PROFILE,
      fullName: input.contactName,
      country: input.country,
    },
  }
  return { ...state, cases: [created, ...state.cases], accounts: [...state.accounts, account], selectedCaseId: id }
}

export function sendNotice(
  state: AppState,
  caseId: string,
  text: string,
  channel: NotifyChannel,
  actor: string,
): AppState {
  return touchCase(state, caseId, (item) =>
    audit(
      {
        ...item,
        messages: [
          ...item.messages,
          {
            id: uid('msg'),
            from: 'curator',
            author: actor,
            text,
            lang: 'ru',
            at: nowStamp(),
            channel,
          },
        ],
      },
      actor,
      'Уведомление клиенту',
      `${channel}: ${text}`,
    ),
  )
}

export function updateSettings(state: AppState, settings: Settings): AppState {
  return { ...state, settings }
}

function normalizeContact(channel: AuthChannel, contact: string): string {
  const trimmed = contact.trim()
  if (channel === 'email') return trimmed.toLowerCase()
  return trimmed.replace(/[^\d+]/g, '')
}

function relationKey(relation: FamilyProfile['relation']): string {
  if (relation === 'mother' || relation === 'father') return 'relation.parent'
  if (relation === 'child') return 'relation.child'
  return 'relation.widow'
}

export function authenticateFamily(
  state: AppState,
  channel: AuthChannel,
  contact: string,
  purpose: AuthPurpose,
): { state: AppState; error?: 'not-found' | 'exists' } {
  const normalized = normalizeContact(channel, contact)
  const match = state.accounts.find((account) =>
    channel === 'email' ? account.email === normalized : account.phone === normalized,
  )

  if (purpose === 'login') {
    if (!match || !match.caseId) return { state, error: 'not-found' }
    return {
      state: {
        ...state,
        selectedCaseId: match.caseId,
        session: { accountId: match.id, previewCaseId: null, previewKind: null, questionnaireStep: 1 },
      },
    }
  }

  if (match) return { state, error: 'exists' }

  const account: FamilyAccount = {
    id: uid('acc'),
    phone: channel === 'phone' ? normalized : '',
    email: channel === 'email' ? normalized : '',
    caseId: '',
    profile: {
      ...EMPTY_PROFILE,
      phone: channel === 'phone' ? normalized : '',
      email: channel === 'email' ? normalized : '',
    },
  }
  return {
    state: {
      ...state,
      accounts: [...state.accounts, account],
      session: { accountId: account.id, previewCaseId: null, previewKind: null, questionnaireStep: 1 },
    },
  }
}

export function loginByTrack(state: AppState, trackNumber: string): { state: AppState; error?: 'not-found' } {
  const found = state.cases.find((item) => item.trackNumber.toLowerCase() === trackNumber.trim().toLowerCase())
  if (!found) return { state, error: 'not-found' }
  const account = state.accounts.find((item) => item.caseId === found.id)
  if (!account) return { state, error: 'not-found' }
  return {
    state: {
      ...state,
      selectedCaseId: found.id,
      session: {
        accountId: account.id,
        previewCaseId: null,
        previewKind: null,
        questionnaireStep: 1,
      },
    },
  }
}

export function saveQuestionnaire(state: AppState, profile: FamilyProfile, step: 1 | 2 | 3): AppState {
  const accountId = state.session.accountId
  if (!accountId) return state
  return {
    ...state,
    accounts: state.accounts.map((account) =>
      account.id === accountId
        ? {
            ...account,
            phone: profile.phone || account.phone,
            email: profile.email || account.email,
            profile,
          }
        : account,
    ),
    session: { ...state.session, questionnaireStep: step },
  }
}

export function completeQuestionnaire(state: AppState): AppState {
  const account = state.accounts.find((item) => item.id === state.session.accountId)
  if (!account || account.caseId) return state
  const profile = account.profile
  const familyName = profile.fullName.trim().split(/\s+/).slice(-1)[0] || profile.fullName || 'Demo'
  const createdState = createCase(
    state,
    {
      familyName,
      contactName: profile.fullName || 'Demo applicant',
      country: profile.country,
      manager: 'Елена Воронова',
      relationKey: relationKey(profile.relation),
    },
    profile.fullName || 'Семья',
    false,
  )
  const caseId = createdState.selectedCaseId
  return {
    ...createdState,
    accounts: createdState.accounts.map((item) => (item.id === account.id ? { ...item, caseId, profile } : item)),
    session: {
      ...createdState.session,
      accountId: account.id,
      previewCaseId: null,
      previewKind: null,
      questionnaireStep: 1,
    },
  }
}

export function updateFamilyProfile(state: AppState, profile: FamilyProfile): AppState {
  const caseId = state.session.previewCaseId
    ?? state.accounts.find((item) => item.id === state.session.accountId)?.caseId
  const accountId =
    state.session.accountId ?? state.accounts.find((item) => item.caseId === state.session.previewCaseId)?.id
  if (!accountId) return state
  const next = {
    ...state,
    accounts: state.accounts.map((account) =>
      account.id === accountId
        ? { ...account, phone: profile.phone || account.phone, email: profile.email || account.email, profile }
        : account,
    ),
  }
  if (!caseId) return next
  return touchCase(next, caseId, (item) =>
    audit(
      {
        ...item,
        contactName: profile.fullName || item.contactName,
        familyName: profile.fullName.trim().split(/\s+/).slice(-1)[0] || item.familyName,
        relationKey: relationKey(profile.relation),
      },
      profile.fullName || item.contactName,
      'Обновлён профиль семьи',
      item.trackNumber,
    ),
  )
}

export function logoutFamily(state: AppState): AppState {
  return {
    ...state,
    selectedCaseId: '',
    session: { ...EMPTY_SESSION },
  }
}

export function startPreview(state: AppState, caseId: string, kind: 'admin' | 'demo' = 'admin'): AppState {
  return {
    ...state,
    role: 'family',
    selectedCaseId: caseId,
    session: { ...state.session, previewCaseId: caseId, previewKind: kind },
  }
}

export function stopPreview(state: AppState): AppState {
  const kind = state.session.previewKind
  return {
    ...state,
    role: kind === 'demo' ? 'family' : 'admin',
    session: { ...state.session, previewCaseId: null, previewKind: null },
  }
}
