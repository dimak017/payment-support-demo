import type {
  AppState,
  CaseDocument,
  CaseFile,
  CaseStep,
  FamilyAccount,
  FamilyProfile,
  PaymentBranch,
  PaymentKind,
  Settings,
  StepStatus,
} from '../types'
import { EMPTY_PROFILE, EMPTY_SESSION, STATE_VERSION } from '../types'

export const DEFAULT_TEMPLATE: Settings['templateSteps'] = [
  { key: 'application_accepted', plannedDays: 2 },
  { key: 'documents_collection', plannedDays: 14 },
  { key: 'power_of_attorney', plannedDays: 10 },
  { key: 'legalization_translation', plannedDays: 12 },
  { key: 'filing_authorities', plannedDays: 21 },
  { key: 'payment_processing', plannedDays: 30 },
  { key: 'transfer_family', plannedDays: 7 },
  { key: 'case_closed', plannedDays: 1 },
]

export const PAYMENT_AMOUNTS: Record<PaymentKind, number> = {
  decree98: 5_000_000,
  law306: 5_524_892.57,
  insurance52: 3_683_261.71,
  regional: 150_000,
}

const DOC_KEYS = ['doc.passport', 'doc.death', 'doc.kinship', 'doc.poa', 'doc.bank', 'doc.photo'] as const

function step(
  id: string,
  templateKey: string,
  status: StepStatus,
  plannedDays: number,
  startedAt?: string,
  completedAt?: string,
): CaseStep {
  return { id, templateKey, status, plannedDays, startedAt, completedAt, isExtra: false }
}

function extraStep(partial: Omit<CaseStep, 'isExtra'>): CaseStep {
  return { ...partial, isExtra: true }
}

function docs(
  prefix: string,
  statuses: Partial<Record<(typeof DOC_KEYS)[number], CaseDocument['status']>>,
  comments?: Partial<Record<(typeof DOC_KEYS)[number], CaseDocument['comment']>>,
): CaseDocument[] {
  return DOC_KEYS.map((templateKey) => ({
    id: `${prefix}-${templateKey}`,
    templateKey,
    required: true,
    status: statuses[templateKey] ?? 'missing',
    comment: comments?.[templateKey],
  }))
}

function payments(
  enabledRegional: boolean,
  patch: Partial<Record<PaymentKind, Partial<PaymentBranch>>>,
): PaymentBranch[] {
  const kinds: PaymentKind[] = ['decree98', 'law306', 'insurance52', 'regional']
  return kinds.map((kind) => {
    const base: PaymentBranch = {
      kind,
      expectedAmount: PAYMENT_AMOUNTS[kind],
      status: 'not_filed',
      optional: kind === 'regional',
      enabled: kind === 'regional' ? enabledRegional : true,
      tranches: [
        { index: 1, amount: 0, expenses: 0 },
        { index: 2, amount: 0, expenses: 0 },
        { index: 3, amount: 0, expenses: 0 },
      ],
    }
    return { ...base, ...patch[kind], tranches: patch[kind]?.tranches ?? base.tranches }
  })
}

function closedSteps(opened: string): CaseStep[] {
  const dates = [
    ['2025-11-06', '2025-11-06'],
    ['2025-11-07', '2025-11-22'],
    ['2025-11-23', '2025-12-08'],
    ['2025-12-09', '2025-12-24'],
    ['2025-12-25', '2026-01-20'],
    ['2026-01-21', '2026-03-18'],
    ['2026-03-19', '2026-03-28'],
    ['2026-03-29', '2026-03-30'],
  ]
  return DEFAULT_TEMPLATE.map((item, index) =>
    step(`npl-s${index + 1}`, item.key, 'done', item.plannedDays, dates[index][0], dates[index][1]),
  ).map((item, index) => (index === 0 ? { ...item, startedAt: opened } : item))
}

export function createSeedState(): AppState {
  const cases: CaseFile[] = [
    {
      id: 'case-mdg-014',
      trackNumber: 'MDG-2026-014',
      country: 'MDG',
      familyName: 'Rakoto',
      contactName: 'Voahangy Rakoto',
      relationKey: 'relation.widow',
      manager: 'Елена Воронова',
      curatorCountry: 'Hanta Demo',
      openedAt: '2026-11-02',
      status: 'open',
      waitingOn: 'bureau',
      steps: [
        step('mdg014-s1', 'application_accepted', 'done', 2, '2026-11-02', '2026-11-04'),
        step('mdg014-s2', 'documents_collection', 'done', 14, '2026-11-04', '2026-11-20'),
        step('mdg014-s3', 'power_of_attorney', 'done', 10, '2026-11-20', '2026-12-02'),
        step('mdg014-s4', 'legalization_translation', 'active', 12, '2026-12-03'),
        extraStep({
          id: 'mdg014-extra-1',
          customTitle: 'Повторная сверка написания ФИО',
          customDescription: 'Консульство попросило ещё раз сверить написание имени в паспорте и в извещении.',
          status: 'pending',
          plannedDays: 7,
          extraReason: 'В двух документах имя записано чуть по-разному. Нужна спокойная сверка, без новой поездки семьи.',
          extraReasonLang: 'ru',
          addedBy: 'Елена Воронова',
          addedAt: '2026-12-18T10:20:00.000Z',
          extraDays: 7,
          needsFamilyAction: false,
          assignee: 'Елена Воронова',
        }),
        step('mdg014-s5', 'filing_authorities', 'pending', 21),
        step('mdg014-s6', 'payment_processing', 'pending', 30),
        step('mdg014-s7', 'transfer_family', 'pending', 7),
        step('mdg014-s8', 'case_closed', 'pending', 1),
      ],
      documents: docs('mdg014', {
        'doc.passport': 'accepted',
        'doc.death': 'accepted',
        'doc.kinship': 'accepted',
        'doc.poa': 'accepted',
        'doc.bank': 'review',
        'doc.photo': 'accepted',
      }),
      payments: payments(false, {}),
      messages: [
        {
          id: 'mdg014-m1',
          from: 'curator',
          author: 'Елена Воронова',
          text: 'Документы приняты. Сейчас идёт перевод и легализация. От вас пока ничего не нужно.',
          lang: 'ru',
          at: '2026-12-04T09:10:00.000Z',
          channel: 'cabinet',
        },
        {
          id: 'mdg014-m2',
          from: 'system',
          author: 'Система',
          text: 'Добавлен дополнительный этап: повторная сверка написания ФИО, +7 дн.',
          lang: 'ru',
          at: '2026-12-18T10:20:00.000Z',
        },
      ],
      audit: [
        {
          id: 'mdg014-a1',
          at: '2026-11-02T08:00:00.000Z',
          actor: 'Елена Воронова',
          action: 'Создано дело',
          detail: 'MDG-2026-014, семья Rakoto, Мадагаскар',
        },
        {
          id: 'mdg014-a2',
          at: '2026-12-18T10:20:00.000Z',
          actor: 'Елена Воронова',
          action: 'Добавлен доп. этап',
          detail: 'Повторная сверка написания ФИО, +7 дн.',
        },
      ],
    },
    {
      id: 'case-cmr-008',
      trackNumber: 'CMR-2026-008',
      country: 'CMR',
      familyName: 'Mbarga',
      contactName: 'Clarisse Mbarga',
      relationKey: 'relation.widow',
      manager: 'Павел Орлов',
      curatorCountry: 'Jean Demo',
      openedAt: '2026-11-18',
      status: 'open',
      waitingOn: 'family',
      steps: [
        step('cmr008-s1', 'application_accepted', 'done', 2, '2026-11-18', '2026-11-19'),
        step('cmr008-s2', 'documents_collection', 'active', 14, '2026-11-19'),
        step('cmr008-s3', 'power_of_attorney', 'pending', 10),
        step('cmr008-s4', 'legalization_translation', 'pending', 12),
        step('cmr008-s5', 'filing_authorities', 'pending', 21),
        step('cmr008-s6', 'payment_processing', 'pending', 30),
        step('cmr008-s7', 'transfer_family', 'pending', 7),
        step('cmr008-s8', 'case_closed', 'pending', 1),
      ],
      documents: docs(
        'cmr008',
        {
          'doc.passport': 'reshoot',
          'doc.death': 'accepted',
          'doc.kinship': 'review',
          'doc.photo': 'accepted',
        },
        {
          'doc.passport': {
            text: 'Блик на номере паспорта, переснимите при дневном свете',
            lang: 'ru',
            author: 'Павел Орлов',
            at: '2026-12-16T14:05:00.000Z',
          },
        },
      ),
      payments: payments(false, {}),
      messages: [
        {
          id: 'cmr008-m1',
          from: 'curator',
          author: 'Павел Орлов',
          text: 'Паспорт получился с бликом. Пожалуйста, сфотографируйте страницу ещё раз днём, без вспышки.',
          lang: 'ru',
          at: '2026-12-16T14:06:00.000Z',
          channel: 'whatsapp',
        },
      ],
      audit: [
        {
          id: 'cmr008-a1',
          at: '2026-11-18T11:00:00.000Z',
          actor: 'Павел Орлов',
          action: 'Создано дело',
          detail: 'CMR-2026-008, семья Mbarga, Камерун',
        },
        {
          id: 'cmr008-a2',
          at: '2026-12-16T14:05:00.000Z',
          actor: 'Павел Орлов',
          action: 'Документ на пересъёмку',
          detail: 'Паспорт: блик на номере',
        },
      ],
    },
    {
      id: 'case-mdg-021',
      trackNumber: 'MDG-2026-021',
      country: 'MDG',
      familyName: 'Andrianina',
      contactName: 'Nirina Andrianina',
      relationKey: 'relation.widow',
      manager: 'Елена Воронова',
      curatorCountry: 'Hanta Demo',
      openedAt: '2026-09-10',
      status: 'open',
      waitingOn: 'authority',
      steps: [
        step('mdg021-s1', 'application_accepted', 'done', 2, '2026-09-10', '2026-09-11'),
        step('mdg021-s2', 'documents_collection', 'done', 14, '2026-09-11', '2026-09-24'),
        step('mdg021-s3', 'power_of_attorney', 'done', 10, '2026-09-24', '2026-10-06'),
        step('mdg021-s4', 'legalization_translation', 'done', 12, '2026-10-06', '2026-10-20'),
        step('mdg021-s5', 'filing_authorities', 'done', 21, '2026-10-20', '2026-11-12'),
        step('mdg021-s6', 'payment_processing', 'active', 30, '2026-11-12'),
        step('mdg021-s7', 'transfer_family', 'pending', 7),
        step('mdg021-s8', 'case_closed', 'pending', 1),
      ],
      documents: docs('mdg021', {
        'doc.passport': 'accepted',
        'doc.death': 'accepted',
        'doc.kinship': 'accepted',
        'doc.poa': 'accepted',
        'doc.bank': 'accepted',
        'doc.photo': 'accepted',
      }),
      payments: payments(true, {
        decree98: {
          status: 'transferred',
          filedAt: '2026-11-13',
          tranches: [
            {
              index: 1,
              amount: 5_000_000,
              receivedAt: '2026-12-02',
              transferredAt: '2026-12-08',
              receiptStub: 'DEMO-RCP-98-021',
              expenses: 48_000,
            },
            { index: 2, amount: 0, expenses: 0 },
            { index: 3, amount: 0, expenses: 0 },
          ],
        },
        law306: {
          status: 'review',
          filedAt: '2026-11-13',
        },
        insurance52: {
          status: 'filed',
          filedAt: '2026-11-14',
        },
        regional: {
          status: 'not_filed',
          enabled: true,
        },
      }),
      messages: [
        {
          id: 'mdg021-m1',
          from: 'curator',
          author: 'Елена Воронова',
          text: 'Первая выплата по указу № 98 уже переведена семье. Остальные ветки ещё на рассмотрении.',
          lang: 'ru',
          at: '2026-12-08T16:40:00.000Z',
          channel: 'cabinet',
        },
      ],
      audit: [
        {
          id: 'mdg021-a1',
          at: '2026-09-10T09:00:00.000Z',
          actor: 'Елена Воронова',
          action: 'Создано дело',
          detail: 'MDG-2026-021, семья Andrianina',
        },
        {
          id: 'mdg021-a2',
          at: '2026-12-08T16:40:00.000Z',
          actor: 'Елена Воронова',
          action: 'Перевод семье',
          detail: 'Указ № 98, квитанция DEMO-RCP-98-021',
        },
      ],
    },
    {
      id: 'case-npl-103',
      trackNumber: 'NPL-2025-103',
      country: 'NPL',
      familyName: 'Gurung',
      contactName: 'Maya Gurung',
      relationKey: 'relation.widow',
      manager: 'Мария Соколова',
      curatorCountry: 'Bikash Demo',
      openedAt: '2025-11-04',
      closedAt: '2026-03-30',
      status: 'closed',
      waitingOn: 'closed',
      steps: closedSteps('2025-11-04'),
      documents: docs('npl103', {
        'doc.passport': 'accepted',
        'doc.death': 'accepted',
        'doc.kinship': 'accepted',
        'doc.poa': 'accepted',
        'doc.bank': 'accepted',
        'doc.photo': 'accepted',
      }),
      payments: payments(true, {
        decree98: {
          status: 'transferred',
          filedAt: '2026-01-21',
          tranches: [
            {
              index: 1,
              amount: 5_000_000,
              receivedAt: '2026-02-20',
              transferredAt: '2026-02-26',
              receiptStub: 'DEMO-RCP-98-103',
              expenses: 42_000,
            },
            { index: 2, amount: 0, expenses: 0 },
            { index: 3, amount: 0, expenses: 0 },
          ],
        },
        law306: {
          status: 'transferred',
          filedAt: '2026-01-21',
          tranches: [
            {
              index: 1,
              amount: 5_524_892.57,
              receivedAt: '2026-03-04',
              transferredAt: '2026-03-10',
              receiptStub: 'DEMO-RCP-306-103',
              expenses: 36_500,
            },
            { index: 2, amount: 0, expenses: 0 },
            { index: 3, amount: 0, expenses: 0 },
          ],
        },
        insurance52: {
          status: 'transferred',
          filedAt: '2026-01-22',
          tranches: [
            {
              index: 1,
              amount: 3_683_261.71,
              receivedAt: '2026-03-12',
              transferredAt: '2026-03-18',
              receiptStub: 'DEMO-RCP-52-103',
              expenses: 29_000,
            },
            { index: 2, amount: 0, expenses: 0 },
            { index: 3, amount: 0, expenses: 0 },
          ],
        },
        regional: {
          status: 'transferred',
          filedAt: '2026-01-22',
          enabled: true,
          tranches: [
            {
              index: 1,
              amount: 150_000,
              receivedAt: '2026-03-14',
              transferredAt: '2026-03-20',
              receiptStub: 'DEMO-RCP-REG-103',
              expenses: 4_000,
            },
            { index: 2, amount: 0, expenses: 0 },
            { index: 3, amount: 0, expenses: 0 },
          ],
        },
      }),
      messages: [
        {
          id: 'npl103-m1',
          from: 'system',
          author: 'Система',
          text: 'Дело закрыто. Архив сформирован.',
          lang: 'ru',
          at: '2026-03-30T12:00:00.000Z',
        },
      ],
      audit: [
        {
          id: 'npl103-a1',
          at: '2026-03-30T12:00:00.000Z',
          actor: 'Мария Соколова',
          action: 'Дело закрыто',
          detail: 'Сформирован архив NPL-2025-103',
        },
      ],
      archive: {
        closedAt: '2026-03-30',
        closedBy: 'Мария Соколова',
        documentsAccepted: 6,
        documentsTotal: 6,
        transferredTotal: 14_358_154.28,
        commissionTotal: 1_435_815.43,
        expensesTotal: 111_500,
        toFamilyTotal: 12_810_838.85,
      },
    },
    {
      id: 'case-sen-003',
      trackNumber: 'SEN-2026-003',
      country: 'SEN',
      familyName: 'Diop',
      contactName: 'Awa Diop',
      relationKey: 'relation.parent',
      manager: 'Павел Орлов',
      curatorCountry: 'Fatou Demo',
      openedAt: '2026-12-12',
      status: 'open',
      waitingOn: 'family',
      steps: [
        step('sen003-s1', 'application_accepted', 'done', 2, '2026-12-12', '2026-12-13'),
        step('sen003-s2', 'documents_collection', 'active', 14, '2026-12-13'),
        step('sen003-s3', 'power_of_attorney', 'pending', 10),
        step('sen003-s4', 'legalization_translation', 'pending', 12),
        step('sen003-s5', 'filing_authorities', 'pending', 21),
        step('sen003-s6', 'payment_processing', 'pending', 30),
        step('sen003-s7', 'transfer_family', 'pending', 7),
        step('sen003-s8', 'case_closed', 'pending', 1),
      ],
      documents: docs('sen003', {
        'doc.passport': 'review',
        'doc.photo': 'accepted',
      }),
      payments: payments(false, {}),
      messages: [
        {
          id: 'sen003-m1',
          from: 'curator',
          author: 'Павел Орлов',
          text: 'Заявка принята. Пришлите, пожалуйста, свидетельство и документ о родстве.',
          lang: 'ru',
          at: '2026-12-13T10:00:00.000Z',
          channel: 'telegram',
        },
      ],
      audit: [
        {
          id: 'sen003-a1',
          at: '2026-12-12T15:30:00.000Z',
          actor: 'Павел Орлов',
          action: 'Создано дело',
          detail: 'SEN-2026-003, семья Diop, Сенегал',
        },
      ],
    },
  ]

  return {
    version: STATE_VERSION,
    cases,
    settings: {
      commissionPercent: 10,
      templateSteps: DEFAULT_TEMPLATE.map((item) => ({ ...item })),
      company: {
        legalName: '',
        inn: '',
        phone: '',
        telegram: '',
        whatsapp: '',
      },
    },
    selectedCaseId: '',
    locale: 'ru',
    role: 'family',
    accounts: cases.map((item) => seedAccount(item)),
    session: { ...EMPTY_SESSION },
  }
}

function seedAccount(item: CaseFile): FamilyAccount {
  const phones: Record<string, string> = {
    'case-mdg-014': '+261340000014',
    'case-cmr-008': '+237600000008',
    'case-mdg-021': '+261340000021',
    'case-npl-103': '+977980000103',
    'case-sen-003': '+221700000003',
  }
  const emails: Record<string, string> = {
    'case-mdg-014': 'rakoto.demo@example.test',
    'case-cmr-008': 'mbarga.demo@example.test',
    'case-mdg-021': 'andrianina.demo@example.test',
    'case-npl-103': 'gurung.demo@example.test',
    'case-sen-003': 'diop.demo@example.test',
  }
  const profile: FamilyProfile = {
    ...EMPTY_PROFILE,
    fullName: item.contactName,
    country: item.country,
    city: 'Demo City',
    nativeLanguage: item.country === 'MDG' ? 'MG' : 'FR',
    phone: phones[item.id] ?? '',
    whatsapp: phones[item.id] ?? '',
    email: emails[item.id] ?? '',
    relation: item.relationKey === 'relation.parent' ? 'mother' : 'spouse',
    passportNumber: `DEMO-${item.trackNumber}`,
    passportIssuedAt: '2020-01-15',
    passportIssuedBy: 'Demo authority',
    passportExpiresAt: '2030-01-15',
    birthDate: '1990-04-12',
    address: 'Demo address',
    deceasedName: `Demo ${item.familyName}`,
  }
  return {
    id: `acc-${item.id}`,
    phone: profile.phone,
    email: profile.email,
    caseId: item.id,
    profile,
  }
}

export function blankDocuments(prefix: string): CaseDocument[] {
  return docs(prefix, {})
}

export function blankPayments(): PaymentBranch[] {
  return payments(false, {})
}

export function stepsFromTemplate(template: Settings['templateSteps'], prefix: string, openedAt: string): CaseStep[] {
  return template.map((item, index) =>
    step(
      `${prefix}-s${index + 1}`,
      item.key,
      index === 0 ? 'done' : index === 1 ? 'active' : 'pending',
      item.plannedDays,
      index <= 1 ? openedAt : undefined,
      index === 0 ? openedAt : undefined,
    ),
  )
}
