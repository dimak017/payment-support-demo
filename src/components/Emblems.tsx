import { LAUREL_SHIELD_SRC, SCALES_SEAL_SRC } from '../assets/emblems'

export function LaurelShieldEmblem({ className }: { className?: string }) {
  return (
    <img
      src={LAUREL_SHIELD_SRC}
      alt=""
      aria-hidden="true"
      draggable={false}
      className={`object-contain select-none ${className ?? ''}`}
    />
  )
}

export function ScalesSealEmblem({ className }: { className?: string }) {
  return (
    <img
      src={SCALES_SEAL_SRC}
      alt=""
      aria-hidden="true"
      draggable={false}
      className={`object-contain select-none ${className ?? ''}`}
    />
  )
}

export const DEMO_CASE_ID = 'case-mdg-014'
