import type { CaseDocument, CaseFile, CaseStep } from '../types'

export type FamilyActionKind = 'none' | 'reshoot' | 'upload' | 'notary' | 'extra'

export interface FamilyAction {
  kind: FamilyActionKind
  document?: CaseDocument
  step?: CaseStep
}

export function getFamilyAction(caseFile: CaseFile): FamilyAction {
  if (caseFile.status === 'closed') return { kind: 'none' }

  const reshoot = caseFile.documents.find((doc) => doc.status === 'reshoot')
  if (reshoot) return { kind: 'reshoot', document: reshoot }

  const missing = caseFile.documents.find((doc) => doc.required && doc.status === 'missing')
  if (missing) {
    if (missing.templateKey === 'doc.poa') return { kind: 'notary', document: missing }
    return { kind: 'upload', document: missing }
  }

  const extra = caseFile.steps.find((step) => step.isExtra && step.needsFamilyAction && step.status !== 'done')
  if (extra) return { kind: 'extra', step: extra }

  const active = caseFile.steps.find((step) => step.status === 'active')
  if (active?.needsFamilyAction) return { kind: 'extra', step: active }

  return { kind: 'none' }
}
