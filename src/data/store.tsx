import { createContext, useContext, useEffect, useMemo, useState, type ReactNode } from 'react'
import type { AppState, AuthChannel, AuthPurpose, CaseFile, FamilyAccount, FamilyProfile, Locale, Role } from '../types'
import {
  clearManualLocale,
  detectFromBrowser,
  detectLanguage,
  languageFromDial,
  readManualLocale,
  saveManualLocale,
} from '../i18n/detectLanguage'
import { caseRepository } from './repository'
import * as repo from './repository'

interface StoreValue {
  state: AppState
  today: string
  selectedCase: CaseFile | undefined
  familyCase: CaseFile | undefined
  familyAccount: FamilyAccount | undefined
  homeSurface: boolean
  homeTick: number
  setRole: (role: Role) => void
  goHome: () => void
  openCabinet: () => void
  setLocale: (locale: Locale) => void
  suggestLocaleFromDial: (dial: string) => void
  previewCountryLocale: (country: string) => void
  resetLocaleChoice: () => void
  localeManual: boolean
  selectCase: (caseId: string) => void
  resetDemo: () => void
  uploadDocument: (caseId: string, documentId: string, file: Parameters<typeof repo.uploadDocument>[3]) => void
  sendFamilyMessage: (caseId: string, text: string) => void
  addExtraStep: (caseId: string, input: repo.ExtraStepInput) => void
  updateStep: (caseId: string, stepId: string, patch: Parameters<typeof repo.updateStep>[3]) => void
  setStepStatus: (caseId: string, stepId: string, status: Parameters<typeof repo.setStepStatus>[3]) => void
  deleteExtraStep: (caseId: string, stepId: string) => void
  moveStep: (caseId: string, stepId: string, direction: -1 | 1) => void
  setDocumentStatus: (caseId: string, documentId: string, status: Parameters<typeof repo.setDocumentStatus>[3], comment: string) => void
  addRequiredDocument: (caseId: string, title: string) => void
  recordTranche: (caseId: string, input: repo.TrancheInput) => void
  setPaymentStatus: (caseId: string, kind: Parameters<typeof repo.setPaymentStatus>[2], status: Parameters<typeof repo.setPaymentStatus>[3]) => void
  markTransfer: (caseId: string, kind: Parameters<typeof repo.markTransfer>[2], index: 1 | 2 | 3, receiptStub: string) => void
  closeCase: (caseId: string) => void
  createCase: (input: repo.NewCaseInput) => void
  sendNotice: (caseId: string, text: string, channel: Parameters<typeof repo.sendNotice>[3]) => void
  updateSettings: (settings: AppState['settings']) => void
  authenticateFamily: (channel: AuthChannel, contact: string, purpose: AuthPurpose) => 'not-found' | 'exists' | null
  loginByTrack: (trackNumber: string) => boolean
  saveQuestionnaire: (profile: FamilyProfile, step: 1 | 2 | 3) => void
  completeQuestionnaire: (profile: FamilyProfile) => void
  updateFamilyProfile: (profile: FamilyProfile) => void
  logoutFamily: () => void
  startPreview: (caseId: string, kind?: 'admin' | 'demo') => void
  startDemoPreview: () => void
  stopPreview: () => void
  pendingAuthMode: 'register' | 'login' | null
  consumePendingAuthMode: () => 'register' | 'login' | null
  exitDemoToRegister: () => void
}

const StoreContext = createContext<StoreValue | null>(null)
const ACTOR = 'Елена Воронова'

export function StoreProvider({ children }: { children: ReactNode }) {
  const [state, setState] = useState<AppState>(() => withDetectedLocale(caseRepository.load()))
  const [localeManual, setLocaleManual] = useState(() => Boolean(readManualLocale()))
  const [today, setToday] = useState(() => new Date().toISOString().slice(0, 10))
  const [homeSurface, setHomeSurface] = useState(false)
  const [homeTick, setHomeTick] = useState(0)
  const [pendingAuthMode, setPendingAuthMode] = useState<'register' | 'login' | null>(null)

  useEffect(() => {
    caseRepository.save(state)
  }, [state])

  useEffect(() => {
    const timer = window.setInterval(() => {
      setToday(new Date().toISOString().slice(0, 10))
    }, 60_000)
    return () => window.clearInterval(timer)
  }, [])

  const value = useMemo<StoreValue>(() => {
    const commit = (updater: (prev: AppState) => AppState) => setState(updater)
    const familyAccount =
      state.accounts.find((item) => item.id === state.session.accountId) ??
      state.accounts.find((item) => item.caseId === state.session.previewCaseId)
    const familyCaseId = state.session.previewCaseId ?? familyAccount?.caseId
    const openCabinet = () => setHomeSurface(false)
    const goHome = () => {
      commit((prev) => {
        let next = repo.setRole(prev, 'family')
        if (next.session.previewCaseId) next = repo.stopPreview(next)
        return next
      })
      // Signed-in home is already the landing: only scroll. Auth screens always remount to welcome.
      const onSignedInHome =
        state.role === 'family' && homeSurface && Boolean(state.session.accountId) && !state.session.previewCaseId
      if (onSignedInHome) {
        window.scrollTo({ top: 0, behavior: 'smooth' })
        return
      }
      setHomeSurface(true)
      setHomeTick((tick) => tick + 1)
      window.scrollTo({ top: 0, behavior: 'smooth' })
    }
    return {
      state,
      today,
      selectedCase: state.cases.find((item) => item.id === state.selectedCaseId),
      familyCase: familyCaseId ? state.cases.find((item) => item.id === familyCaseId) : undefined,
      familyAccount,
      homeSurface,
      homeTick,
      setRole: (role) => {
        commit((prev) => repo.setRole(prev, role))
        if (role === 'family') openCabinet()
      },
      goHome,
      openCabinet,
      localeManual,
      setLocale: (locale) => {
        saveManualLocale(locale)
        setLocaleManual(true)
        commit((prev) => repo.setLocale(prev, locale))
      },
      suggestLocaleFromDial: (dial) => {
        if (readManualLocale()) return
        const languages = [...(navigator.languages ?? []), navigator.language].filter(Boolean)
        const locale = languageFromDial(dial, languages)
        if (locale) commit((prev) => repo.setLocale(prev, locale))
      },
      previewCountryLocale: (country) => {
        clearManualLocale()
        setLocaleManual(false)
        const languages = [...(navigator.languages ?? []), navigator.language].filter(Boolean)
        const detected = detectLanguage({ serverCountry: country, browserLanguages: languages })
        commit((prev) => repo.setLocale(prev, detected.locale))
      },
      resetLocaleChoice: () => {
        clearManualLocale()
        setLocaleManual(false)
        const detected = detectFromBrowser()
        commit((prev) => repo.setLocale(prev, detected.locale))
      },
      selectCase: (caseId) => commit((prev) => repo.selectCase(prev, caseId)),
      resetDemo: () => {
        setHomeSurface(false)
        setState(withDetectedLocale(caseRepository.reset()))
      },
      uploadDocument: (caseId, documentId, file) => commit((prev) => repo.uploadDocument(prev, caseId, documentId, file)),
      sendFamilyMessage: (caseId, text) => commit((prev) => repo.sendFamilyMessage(prev, caseId, text, prev.locale)),
      addExtraStep: (caseId, input) => commit((prev) => repo.addExtraStep(prev, caseId, input, ACTOR)),
      updateStep: (caseId, stepId, patch) => commit((prev) => repo.updateStep(prev, caseId, stepId, patch, ACTOR)),
      setStepStatus: (caseId, stepId, status) => commit((prev) => repo.setStepStatus(prev, caseId, stepId, status, ACTOR)),
      deleteExtraStep: (caseId, stepId) => commit((prev) => repo.deleteExtraStep(prev, caseId, stepId, ACTOR)),
      moveStep: (caseId, stepId, direction) => commit((prev) => repo.moveStep(prev, caseId, stepId, direction, ACTOR)),
      setDocumentStatus: (caseId, documentId, status, comment) =>
        commit((prev) => repo.setDocumentStatus(prev, caseId, documentId, status, comment, ACTOR)),
      addRequiredDocument: (caseId, title) => commit((prev) => repo.addRequiredDocument(prev, caseId, title, ACTOR)),
      recordTranche: (caseId, input) => commit((prev) => repo.recordTranche(prev, caseId, input, ACTOR)),
      setPaymentStatus: (caseId, kind, status) => commit((prev) => repo.setPaymentStatus(prev, caseId, kind, status, ACTOR)),
      markTransfer: (caseId, kind, index, receiptStub) =>
        commit((prev) => repo.markTransfer(prev, caseId, kind, index, receiptStub, ACTOR)),
      closeCase: (caseId) => commit((prev) => repo.closeCase(prev, caseId, ACTOR)),
      createCase: (input) => commit((prev) => repo.createCase(prev, input, ACTOR)),
      sendNotice: (caseId, text, channel) => commit((prev) => repo.sendNotice(prev, caseId, text, channel, ACTOR)),
      updateSettings: (settings) => commit((prev) => repo.updateSettings(prev, settings)),
      authenticateFamily: (channel, contact, purpose) => {
        const result = repo.authenticateFamily(state, channel, contact, purpose)
        setState(result.state)
        if (!result.error) setHomeSurface(false)
        return result.error ?? null
      },
      loginByTrack: (trackNumber) => {
        const result = repo.loginByTrack(state, trackNumber)
        setState(result.state)
        if (!result.error) setHomeSurface(false)
        return !result.error
      },
      saveQuestionnaire: (profile, step) => commit((prev) => repo.saveQuestionnaire(prev, profile, step)),
      completeQuestionnaire: (profile) =>
        commit((prev) => repo.completeQuestionnaire(repo.saveQuestionnaire(prev, profile, 3))),
      updateFamilyProfile: (profile) => commit((prev) => repo.updateFamilyProfile(prev, profile)),
      logoutFamily: () => {
        setHomeSurface(false)
        commit((prev) => repo.logoutFamily(prev))
      },
      startPreview: (caseId, kind = 'admin') => {
        setHomeSurface(false)
        commit((prev) => repo.startPreview(prev, caseId, kind))
      },
      startDemoPreview: () => {
        setPendingAuthMode(null)
        setHomeSurface(false)
        commit((prev) => repo.startPreview(prev, 'case-mdg-014', 'demo'))
      },
      stopPreview: () => {
        const kind = state.session.previewKind
        commit((prev) => repo.stopPreview(prev))
        if (kind === 'demo') {
          setHomeSurface(true)
          setHomeTick((tick) => tick + 1)
          window.scrollTo({ top: 0, behavior: 'smooth' })
        }
      },
      pendingAuthMode,
      consumePendingAuthMode: () => {
        const mode = pendingAuthMode
        if (mode) setPendingAuthMode(null)
        return mode
      },
      exitDemoToRegister: () => {
        commit((prev) => repo.stopPreview(prev))
        setPendingAuthMode('register')
        setHomeSurface(true)
        setHomeTick((tick) => tick + 1)
        window.scrollTo({ top: 0, behavior: 'smooth' })
      },
    }
  }, [state, today, localeManual, homeSurface, homeTick, pendingAuthMode])

  return <StoreContext.Provider value={value}>{children}</StoreContext.Provider>
}

function withDetectedLocale(state: AppState): AppState {
  return { ...state, locale: detectFromBrowser().locale }
}

export function useStore(): StoreValue {
  const value = useContext(StoreContext)
  if (!value) throw new Error('StoreProvider is missing')
  return value
}
