import type { ReactNode } from 'react'
const glyphs = {
  garden: (
    <>
      <path d="M12 20v-9m-4-2 4 4 4-4M4 21h16" />
      <path d="M8.4 15.5a5.4 5.4 0 0 1-2-10.4 6.3 6.3 0 0 1 11.2 0 5.4 5.4 0 0 1-2 10.4" />
    </>
  ),
  compare: (
    <>
      <rect x="2.6" y="4.3" width="18.8" height="15.4" rx="3.5" />
      <path d="M12 2.4v19.2M8 10l-2 2 2 2m8-4 2 2-2 2" />
    </>
  ),
  pottery: (
    <>
      <path d="M5.7 6.1q4-1.9 12.6 0l1.6 5.1c1.5 4.9-.8 9-4.7 9h-6.4c-3.9 0-6.2-4.1-4.7-9Z" />
      <path d="M5.8 6q5.5 2 12.4 0M3.9 12.5q2.1-2.4 4.1 0t4 0 4 0 4 0" />
    </>
  ),
  bounce: (
    <>
      <path d="m3 4 8.7 12L20 7m-6-.1 6.3-.3.1 6.1M3.5 19.8h17" />
    </>
  ),
  sound: (
    <>
      <path d="M3.5 9H7l5-4.3v14.6L7 15H3.5Z" />
      <path d="M15.6 9a4.1 4.1 0 0 1 0 6m2.8-9a8.4 8.4 0 0 1 0 12" />
    </>
  ),
  quiet: (
    <>
      <path d="M3.5 9H7l5-4.3v14.6L7 15H3.5Z" />
      <path d="m16.3 9.7 4.4 4.5m0-4.5-4.4 4.5" />
    </>
  ),
  bag: (
    <>
      <path d="M5.32 7.5h13.36c.9 0 1.5.65 1.6 1.55l.92 9.2c.1 1.46-.88 2.42-2.45 2.42H5.25c-1.57 0-2.55-.96-2.45-2.42l.92-9.2c.1-.9.7-1.55 1.6-1.55Z" />
      <path d="M8.3 9V6.63a3.7 3.7 0 0 1 7.4 0V9" />
      <path d="M9.8 14q2.2 2.5 4.4 0" strokeWidth="1.55" />
    </>
  ),
  cam: (
    <>
      <path d="M8 6.8 9.48 4h5.04L16 6.8h3.7A2.3 2.3 0 0 1 22 9.1v8.25a2.3 2.3 0 0 1-2.3 2.3H4.3a2.3 2.3 0 0 1-2.3-2.3V9.1a2.3 2.3 0 0 1 2.3-2.3Z" />
      <circle cx="12" cy="13" r="3.75" />
      <circle cx="18.76" cy="9.84" r=".79" stroke="none" fill="currentColor" />
    </>
  ),
  help: (
    <>
      <circle cx="12" cy="12" r="9.3" />
      <path d="M9.3 9.12A2.8 2.8 0 1 1 14.86 9c0 2.7-2.86 2.24-2.86 4.44" />
      <circle cx="12" cy="16.62" r="1.05" fill="currentColor" stroke="none" />
    </>
  ),
  minus: <path d="M5.25 12h13.5" />,
  plus: <path d="M4.75 12h14.5M12 4.75v14.5" />,
  frame: (
    <path d="M3.7 9V4.6a.9.9 0 0 1 .9-.9H9M15 3.7h4.4a.9.9 0 0 1 .9.9V9m0 6v4.4a.9.9 0 0 1-.9.9H15m-6 0H4.6a.9.9 0 0 1-.9-.9V15" />
  ),
  shrink: (
    <path d="M3.7 8.9H8a.9.9 0 0 0 .9-.9V3.7m6.2 0V8a.9.9 0 0 0 .9.9h4.3m0 6.2H16a.9.9 0 0 0-.9.9v4.3m-6.2 0V16a.9.9 0 0 0-.9-.9H3.7" />
  ),
  reset: (
    <>
      <path d="M3.4 10.27A8.8 8.8 0 1 1 5.2 17.7" />
      <path d="M3.5 4.46v5.88h5.89" />
    </>
  ),
  west: <path d="m14.7 5.4-6.5 6.6 6.5 6.6" />,
  east: <path d="m9.3 5.4 6.5 6.6-6.5 6.6" />,
  left: <path d="m9.94 5.8-6.25 6.23L9.94 18.3M4 12h16.3" />,
  right: <path d="M14.06 5.8 20.3 12l-6.24 6.3M20 12H3.7" />,
  exit: (
    <>
      <path d="M11 3.66H5.83c-1.41 0-2.08.84-2.08 2.16v12.36c0 1.32.67 2.16 2.08 2.16H11M9.2 12h11.18M16.4 7.82 20.7 12l-4.3 4.2" />
    </>
  ),
  close: <path d="M5.9 5.9 18.1 18.1m0-12.2L5.9 18.1" />,
  day: (
    <>
      <circle cx="12" cy="12" r="4.23" fill="currentColor" />
      {Array.from({ length: 8 }, (_, i) => (
        <path key={i} transform={'rotate(' + i * 45 + ' 12 12)'} d="M12 2.22v2.06" />
      ))}
    </>
  ),
  moon: (
    <>
      <path d="M19.6 15.7A8.5 8.5 0 0 1 8.3 4.39 8.6 8.6 0 1 0 19.6 15.7Z" fill="#efbe56" stroke="#ae8032" />
      <path
        d="M16.62 3.07v4.5m-2.25-2.25h4.5M20.6 9.47v1.97m-.97-.98h1.94"
        stroke="#ae8032"
        strokeWidth="1.62"
      />
    </>
  ),
  play: (
    <path
      d="M6.5 5.16c0-1.45 1.1-2 2.25-1.31l11 6.78q2.03 1.37 0 2.74l-11 6.78c-1.15.69-2.25.14-2.25-1.31Z"
      fill="currentColor"
      stroke="none"
    />
  ),
  pause: <path d="M8 5.27v13.46M16 5.27v13.46" strokeWidth="4.45" />,
  shop: (
    <>
      <path d="M4.5 11v9.5h15V11M9.09 20V14h5.82v6" />
      <path d="m2.1 8.4 2.21-5.03h15.38L21.9 8.4c0 3.42-4.95 3.97-4.95.03 0 3.94-4.95 3.34-4.95 0 0 3.34-4.95 3.94-4.95 0 0 3.94-4.95 3.39-4.95-.03Z" />
      <path d="m7.05 8.43 1-4.9M12 8.43v-4.9m4.95 4.9-1-4.9" strokeWidth="1.37" />
    </>
  ),
  plant: (
    <>
      <path d="M11.68 14C10.83 6.1 7.22 4.21 2.13 4.73c-.6 5.76 2.52 8.82 9.55 9.27ZM12 13c-.78-6.23 2.3-10.28 9.46-10.38.14 6.39-2.26 9.45-9.46 10.38Z" />
      <path d="M5.5 14h13l-2.16 7H7.66Z" />
    </>
  ),
  bell: (
    <>
      <path d="M5.23 10a6.77 6.77 0 0 1 13.54 0c0 4 2.41 4.5 2.41 6A1.4 1.4 0 0 1 19.6 17.4H4.4A1.4 1.4 0 0 1 2.82 16c0-1.5 2.41-2 2.41-6Z" />
      <path d="M10.5 20.26a1.69 1.69 0 0 0 3 0" />
    </>
  ),
  lamp: (
    <>
      <rect width="14" height="15" x="5" y="4.5" rx="6" />
      <path d="M10 2h4m-4 20h4M6 9h12M6 12h12M6 15h12" strokeWidth="1.52" />
    </>
  ),
  heart: (
    <path
      fill="#ed806e"
      stroke="#bd523d"
      d="M12 20Q1.38 13.44 2.68 7.81A5.25 5.25 0 0 1 12 6.1a5.25 5.25 0 0 1 9.32 1.71Q22.62 13.44 12 20Z"
    />
  ),
  check: <path d="m4.4 11.9 5.3 5.24 10-10.38" strokeWidth="2.61" />,
  download: (
    <>
      <path d="M12 2.4v12m-5.2-5L12 14.6l5.2-5.2M4 15v4.08A1.77 1.77 0 0 0 5.77 21h12.46A1.77 1.77 0 0 0 20 19.08V15" />
    </>
  ),
  view: (
    <>
      <path d="M2 11.9s3.44-7.17 10-7.17 10 7.17 10 7.17-3.44 7.37-10 7.37-10-7.37-10-7.37Z" />
      <circle cx="12" cy="12" r="3.26" />
    </>
  ),
  drag: (
    <>
      <path d="M7.52 12.76V6.57a1.63 1.63 0 0 1 3.26 0v4.21-7.06a1.58 1.58 0 0 1 3.16 0v7.06-5.54a1.56 1.56 0 0 1 3.12 0v6.28-3.55a1.58 1.58 0 0 1 3.16 0v6.05c0 4.92-2.04 7.11-6.08 7.11h-2.19c-2.29 0-3.44-1.01-4.77-2.79l-3.86-5.22c-1.36-2.23.71-3.92 2.33-2.3Z" />
    </>
  ),
  lock: (
    <>
      <rect x="5.3" y="10" width="13.4" height="10.66" rx="2.47" />
      <path d="M8 10V7.1a4 4 0 0 1 8 0V10m-4 4.76v1.7" />
    </>
  ),
  down: <path d="m6.1 9.07 5.9 5.86 5.9-5.86" />,
} satisfies Record<string, ReactNode>
export type IconName = keyof typeof glyphs
export function Icon({ name, size = 22 }: { name: IconName; size?: number }) {
  return (
    <svg
      aria-hidden="true"
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={1.86}
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      {glyphs[name]}
    </svg>
  )
}
export function Sakura({
  size = 22,
  petals = 'currentColor',
  core = '#df6749',
}: {
  size?: number
  petals?: string
  core?: string
}) {
  return (
    <svg aria-hidden="true" width={size} height={size} viewBox="0 0 48 48">
      {[0, 72, 144, 216, 288].map((a) => (
        <g key={a} transform={'rotate(' + a + ' 24 24)'}>
          <path fill={petals} d="M24 25C16 22 12 9 20.6 2.4L24 5.3l3.4-2.9C36 9 32 22 24 25Z" />
          <path stroke={core} strokeLinecap="round" strokeWidth="1.36" d="M24 24 22 16" />
          <circle fill={core} cx="22" cy="16" r="1.71" />
        </g>
      ))}
      <circle cx="24" cy="24" r="2.9" fill={core} />
    </svg>
  )
}
export function Coin({ size = 22 }: { size?: number }) {
  return (
    <span
      className="coin inline-flex items-center justify-center shrink-0"
      style={{ width: size, height: size }}
    >
      <Sakura size={size * 0.819} petals="#d48324" core="#fff2ae" />
    </span>
  )
}
export function Logo() {
  return (
    <div className="mark flex items-center gap-3" aria-label="Komorebi plant shop">
      <span className="seal inline-grid">
        <Sakura size={39} petals="#fff7dc" core="#c74d37" />
      </span>
      <div className="type">
        <h1>Komorebi</h1>
        <span lang="ja">木漏れ日 植物店</span>
      </div>
    </div>
  )
}
