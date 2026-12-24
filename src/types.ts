export type Locale = 'ru' | 'fr' | 'en' | 'mg'
export type Role = 'family' | 'admin'
export type CountryCode = 'MDG' | 'CMR' | 'NPL' | 'SEN'
export type StepStatus = 'pending' | 'active' | 'done'
export type DocStatus = 'missing' | 'review' | 'accepted' | 'reshoot'
export type PaymentStatus = 'not_filed' | 'filed' | 'review' | 'received' | 'transferred'
export type PaymentKind = 'decree98' | 'law306' | 'insurance52' | 'regional'
export type NotifyChannel = 'whatsapp' | 'telegram' | 'email' | 'cabinet'
export type StaffRole = 'admin' | 'lawyer' | 'translator' | 'curator'
export type FamilyRelation = 'spouse' | 'mother' | 'father' | 'child' | 'other'
export type AuthChannel = 'phone' | 'email'
export type AuthPurpose = 'register' | 'login'

export interface ManagerNote {
  text: string
  lang: Locale
  author: string
  at: string
}

export interface CaseStep {
  id: string
  templateKey?: string
  customTitle?: string
  customDescription?: string
  status: StepStatus
  plannedDays: number
  startedAt?: string
  completedAt?: string
  isExtra: boolean
  extraReason?: string
  extraReasonLang?: Locale
  addedBy?: string
  addedAt?: string
  extraDays?: number
  needsFamilyAction?: boolean
  assignee?: string
}

export interface StoredFile {
  name: string
  type: string
  size: number
  previewDataUrl?: string
  uploadedAt: string
}

export interface CaseDocument {
  id: string
  templateKey: string
  customTitle?: string
  required: boolean
  status: DocStatus
  comment?: ManagerNote
  file?: StoredFile
}

export interface PaymentTranche {
  index: 1 | 2 | 3
  amount: number
  receivedAt?: string
  transferredAt?: string
  receiptStub?: string
  expenses: number
}

export interface PaymentBranch {
  kind: PaymentKind
  expectedAmount: number
  status: PaymentStatus
  filedAt?: string
  optional?: boolean
  enabled: boolean
  tranches: PaymentTranche[]
}

export interface ChatMessage {
  id: string
  from: 'family' | 'curator' | 'system'
  author: string
  text: string
  lang: Locale
  at: string
  channel?: NotifyChannel
}

export interface AuditEvent {
  id: string
  at: string
  actor: string
  action: string
  detail: string
}

export interface CaseArchive {
  closedAt: string
  closedBy: string
  documentsAccepted: number
  documentsTotal: number
  transferredTotal: number
  commissionTotal: number
  expensesTotal: number
  toFamilyTotal: number
}

export interface CaseFile {
  id: string
  trackNumber: string
  country: CountryCode
  familyName: string
  contactName: string
  relationKey: string
  manager: string
  curatorCountry: string
  openedAt: string
  closedAt?: string
  status: 'open' | 'closed'
  waitingOn: 'family' | 'bureau' | 'authority' | 'closed'
  steps: CaseStep[]
  documents: CaseDocument[]
  payments: PaymentBranch[]
  messages: ChatMessage[]
  audit: AuditEvent[]
  archive?: CaseArchive
}

export interface TemplateStep {
  key: string
  plannedDays: number
}

export interface CompanyDetails {
  legalName: string
  inn: string
  phone: string
  telegram: string
  whatsapp: string
}

export interface Settings {
  commissionPercent: number
  templateSteps: TemplateStep[]
  company: CompanyDetails
}

export interface FamilyProfile {
  fullName: string
  country: CountryCode
  city: string
  nativeLanguage: string
  phone: string
  whatsapp: string
  telegram: string
  email: string
  relation: FamilyRelation
  passportNumber: string
  passportIssuedAt: string
  passportIssuedBy: string
  passportExpiresAt: string
  birthDate: string
  address: string
  passportDeferred: boolean
  deceasedName: string
  deceasedBirthDate: string
  deceasedCircumstances: string
  unitNumber: string
}

export interface FamilyAccount {
  id: string
  phone: string
  email: string
  caseId: string
  profile: FamilyProfile
}

export type PreviewKind = 'admin' | 'demo'

export interface SessionState {
  accountId: string | null
  previewCaseId: string | null
  previewKind: PreviewKind | null
  questionnaireStep: 1 | 2 | 3
}

export interface AppState {
  version: number
  cases: CaseFile[]
  settings: Settings
  selectedCaseId: string
  locale: Locale
  role: Role
  accounts: FamilyAccount[]
  session: SessionState
}

export const STATE_VERSION = 3
export const STORAGE_KEY = 'kontur-bureau-demo-v3'

export const EMPTY_PROFILE: FamilyProfile = {
  fullName: '',
  country: 'MDG',
  city: '',
  nativeLanguage: '',
  phone: '',
  whatsapp: '',
  telegram: '',
  email: '',
  relation: 'spouse',
  passportNumber: '',
  passportIssuedAt: '',
  passportIssuedBy: '',
  passportExpiresAt: '',
  birthDate: '',
  address: '',
  passportDeferred: false,
  deceasedName: '',
  deceasedBirthDate: '',
  deceasedCircumstances: '',
  unitNumber: '',
}

export const EMPTY_SESSION: SessionState = {
  accountId: null,
  previewCaseId: null,
  previewKind: null,
  questionnaireStep: 1,
}

export const EMPTY_COMPANY: CompanyDetails = {
  legalName: '',
  inn: '',
  phone: '',
  telegram: '',
  whatsapp: '',
}
