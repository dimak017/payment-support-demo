import type { CaseDocument, CaseStep, Locale } from '../types'
import { t, type MessageKey } from '../i18n/messages'

export function stepTitle(step: CaseStep, locale: Locale): string {
  if (step.templateKey) return t(locale, `step.${step.templateKey}` as MessageKey)
  return step.customTitle ?? ''
}

export function stepDescription(step: CaseStep, locale: Locale): string {
  if (step.isExtra) return step.extraReason || step.customDescription || ''
  if (step.templateKey) return t(locale, `stepDesc.${step.templateKey}` as MessageKey)
  return step.customDescription ?? ''
}

export function documentTitle(doc: CaseDocument, locale: Locale): string {
  if (doc.customTitle) return doc.customTitle
  return t(locale, doc.templateKey as MessageKey)
}
