export function WaveLogo({
  className = 'h-9 w-9',
  tone = 'light',
}: {
  className?: string
  tone?: 'light' | 'brand'
}) {
  // Both tones keep a white wave: light sits on the navy header, brand sits on a navy tile.
  const stroke = '#FFFFFF'
  return (
    <span
      className={`inline-flex shrink-0 items-center justify-center rounded-xl ${
        tone === 'light' ? 'bg-white/15' : 'bg-navy'
      } ${className}`}
    >
      <svg viewBox="0 0 32 32" className="h-[68%] w-[68%]" fill="none" aria-hidden="true">
        <path d="M4 20c5-7 9-7 14 0s8 6 10 2" stroke={stroke} strokeWidth="2.2" strokeLinecap="round" />
        <path d="M4 13c5-6 9-6 14 0s8 5 10 2" stroke={stroke} strokeWidth="1.6" strokeLinecap="round" opacity="0.85" />
      </svg>
    </span>
  )
}
