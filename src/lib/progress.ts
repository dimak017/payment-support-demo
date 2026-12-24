import type { CaseFile, CaseStep } from '../types'
import { addDays, daysBetween, todayIso } from './dates'

export function currentStep(caseFile: CaseFile): CaseStep | undefined {
  return caseFile.steps.find((step) => step.status === 'active') ?? caseFile.steps.find((step) => step.status === 'pending')
}

export function stepElapsedDays(step: CaseStep, today = todayIso()): number {
  if (!step.startedAt) return 0
  const end = step.completedAt ?? today
  return daysBetween(step.startedAt, end)
}

export function remainingDays(caseFile: CaseFile, today = todayIso()): number {
  if (caseFile.status === 'closed') return 0
  return caseFile.steps.reduce((sum, step) => {
    if (step.status === 'done') return sum
    if (step.status === 'active' && step.startedAt) {
      const elapsed = daysBetween(step.startedAt, today)
      return sum + Math.max(0, step.plannedDays - elapsed)
    }
    return sum + step.plannedDays
  }, 0)
}

export function elapsedDays(caseFile: CaseFile, today = todayIso()): number {
  return daysBetween(caseFile.openedAt, caseFile.closedAt ?? today)
}

export function estimatedCloseDate(caseFile: CaseFile, today = todayIso()): string {
  if (caseFile.status === 'closed' && caseFile.closedAt) return caseFile.closedAt
  return addDays(today, remainingDays(caseFile, today))
}

export function isOverdue(caseFile: CaseFile, today = todayIso()): boolean {
  if (caseFile.status === 'closed') return false
  const step = currentStep(caseFile)
  if (!step || step.status !== 'active' || !step.startedAt) return false
  return daysBetween(step.startedAt, today) > step.plannedDays
}

export function hasExtraSteps(caseFile: CaseFile): boolean {
  return caseFile.steps.some((step) => step.isExtra)
}

export function forecastOffset(caseFile: CaseFile, stepId: string, today = todayIso()): number {
  let offset = 0
  for (const step of caseFile.steps) {
    if (step.id === stepId) {
      if (step.status === 'active' && step.startedAt) {
        return offset + Math.max(0, step.plannedDays - daysBetween(step.startedAt, today))
      }
      return offset + step.plannedDays
    }
    if (step.status === 'done') continue
    if (step.status === 'active' && step.startedAt) {
      offset += Math.max(0, step.plannedDays - daysBetween(step.startedAt, today))
    } else {
      offset += step.plannedDays
    }
  }
  return offset
}
