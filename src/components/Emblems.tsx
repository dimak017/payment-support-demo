const GOLD = '#D4AF5A'
const GOLD_DEEP = '#C9A24B'
const GOLD_SOFT = '#E6C97A'

export function LaurelShieldEmblem({
  className = 'h-11 w-11',
  title,
}: {
  className?: string
  title?: string
}) {
  return (
    <svg
      viewBox="0 0 96 96"
      className={className}
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      role={title ? 'img' : 'presentation'}
      aria-hidden={title ? undefined : true}
      aria-label={title}
    >
      {title ? <title>{title}</title> : null}
      {/* Left laurel */}
      <g stroke={GOLD_DEEP} strokeWidth="1.6" strokeLinecap="round" fill={GOLD} fillOpacity="0.88">
        <path d="M30 78c-10-12-14-26-12-40 8 6 14 16 16 28-6-2-10-8-12-16 4 10 8 18 8 28z" />
        <path d="M22 44c3.2-1.2 6.2.4 7.8 2.8-2.8.4-5.4 1.6-7.8 3.4v-6.2z" />
        <path d="M20 52c3.4-1 6.6.6 8.2 3-3 .2-5.8 1.2-8.2 3v-6z" />
        <path d="M20 60c3.2-.8 6.2.8 7.6 3-2.8.2-5.4 1-7.6 2.6V60z" />
        <path d="M22 36c3-1.4 6-.2 7.8 2.2-2.6.6-5.2 1.8-7.8 3.6V36z" />
        <path d="M26 28c2.6-1.6 5.4-.6 7 1.6-2.4.8-4.8 2-7 3.6V28z" />
      </g>
      {/* Right laurel */}
      <g stroke={GOLD_DEEP} strokeWidth="1.6" strokeLinecap="round" fill={GOLD} fillOpacity="0.88">
        <path d="M66 78c10-12 14-26 12-40-8 6-14 16-16 28 6-2 10-8 12-16-4 10-8 18-8 28z" />
        <path d="M74 44c-3.2-1.2-6.2.4-7.8 2.8 2.8.4 5.4 1.6 7.8 3.4V44z" />
        <path d="M76 52c-3.4-1-6.6.6-8.2 3 3 .2 5.8 1.2 8.2 3v-6z" />
        <path d="M76 60c-3.2-.8-6.2.8-7.6 3 2.8.2 5.4 1 7.6 2.6V60z" />
        <path d="M74 36c-3-1.4-6-.2-7.8 2.2 2.6.6 5.2 1.8 7.8 3.6V36z" />
        <path d="M70 28c-2.6-1.6-5.4-.6-7 1.6 2.4.8 4.8 2 7 3.6V28z" />
      </g>
      {/* Shield */}
      <path
        d="M48 14c10 4 18 5 24 6v22c0 14-10 24-24 34-14-10-24-20-24-34V20c6-1 14-2 24-6z"
        fill={GOLD}
        stroke={GOLD_DEEP}
        strokeWidth="2"
      />
      <path
        d="M48 20c8 3.2 14.5 4 19.5 4.8V41c0 11-8 19.2-19.5 27.2C36.5 60.2 28.5 52 28.5 41V24.8C33.5 24 40 23.2 48 20z"
        fill={GOLD_SOFT}
        fillOpacity="0.35"
      />
      {/* 8-point star */}
      <path
        d="M48 30l2.2 6.2 6.6.2-5.2 4 1.8 6.4L48 43.2 42.6 46.8l1.8-6.4-5.2-4 6.6-.2L48 30z"
        fill={GOLD_DEEP}
      />
      <path d="M48 34.5v11.5M42.2 40.2h11.6" stroke={GOLD_DEEP} strokeWidth="1.2" strokeLinecap="round" />
      {/* Bifurcated sprout / arch */}
      <path
        d="M48 46c0 4-2.5 7-2.5 10.5M48 46c0 4 2.5 7 2.5 10.5"
        stroke={GOLD_DEEP}
        strokeWidth="1.8"
        strokeLinecap="round"
      />
      <path
        d="M45.5 56.5c-2.5 1.5-4.5 1.2-6 .2M50.5 56.5c2.5 1.5 4.5 1.2 6 .2"
        stroke={GOLD_DEEP}
        strokeWidth="1.6"
        strokeLinecap="round"
      />
    </svg>
  )
}

export function ScalesSealEmblem({
  className = 'h-14 w-14',
  title,
}: {
  className?: string
  title?: string
}) {
  const notches = Array.from({ length: 24 }, (_, i) => {
    const a = (i / 24) * Math.PI * 2 - Math.PI / 2
    const x1 = 48 + Math.cos(a) * 42
    const y1 = 48 + Math.sin(a) * 42
    const x2 = 48 + Math.cos(a) * 37.5
    const y2 = 48 + Math.sin(a) * 37.5
    return { x1, y1, x2, y2 }
  })

  return (
    <svg
      viewBox="0 0 96 96"
      className={className}
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      role={title ? 'img' : 'presentation'}
      aria-hidden={title ? undefined : true}
      aria-label={title}
    >
      {title ? <title>{title}</title> : null}
      <circle cx="48" cy="48" r="45" fill={GOLD} stroke={GOLD_DEEP} strokeWidth="2.2" />
      <circle cx="48" cy="48" r="39.5" stroke={GOLD_DEEP} strokeWidth="1.4" fill="none" />
      <circle cx="48" cy="48" r="34" stroke={GOLD_DEEP} strokeWidth="1" fill={GOLD_SOFT} fillOpacity="0.28" />
      {notches.map((n, i) => (
        <line
          key={i}
          x1={n.x1}
          y1={n.y1}
          x2={n.x2}
          y2={n.y2}
          stroke={GOLD_DEEP}
          strokeWidth={i % 2 === 0 ? 1.8 : 1.2}
          strokeLinecap="square"
        />
      ))}
      {/* Scales */}
      <g stroke={GOLD_DEEP} strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
        <line x1="48" y1="26" x2="48" y2="66" />
        <line x1="34" y1="34" x2="62" y2="34" />
        <circle cx="48" cy="34" r="2.2" fill={GOLD_DEEP} />
        <path d="M34 34l-8 14h16L34 34z" fill={GOLD} fillOpacity="0.55" />
        <path d="M62 34l-8 14h16L62 34z" fill={GOLD} fillOpacity="0.55" />
        <path d="M26 48h16M54 48h16" strokeWidth="1.4" />
        <path d="M40 66h16" strokeWidth="2.2" />
        <path d="M36 70h24" strokeWidth="1.6" />
      </g>
    </svg>
  )
}

export const DEMO_CASE_ID = 'case-mdg-014'
