import { papers } from './sky'
import { pots } from '../world/pottery'
import { firstPot, validDesign, type Design } from '../world/wheel'
import type { Stop } from './camera'

export type Panel = 'help' | 'bag' | 'views' | 'lighting' | 'item' | 'photo' | 'craft' | 'compare' | null
export type PotKey = (typeof pots)[number]['key']
export type Message = {
  label: string
  icon: 'flower' | 'coin' | 'heart' | 'lamp' | 'bell' | 'sun' | 'bag' | 'cam'
  id: number
}
export interface RecordBook {
  coins: number
  owned: PotKey[]
  displayed: PotKey | 'clay' | null
  made: Design | null
  earned: string[]
  found: string[]
}
export type State = RecordBook & {
  draft: Design
  panel: Panel
  item: PotKey | null
  inside: boolean
  stop: Stop
  busy: boolean
  toast: Message | null
  paper: string
  hour: number
  playing: boolean
  sound: boolean
  portable: boolean
  fullscreen: boolean
  quality: 'auto' | 'full' | 'light'
  narrow: boolean
  mutedLight: boolean
  bounce: boolean
  split: number
  brightness: number
  ready: boolean
}
const paperKey = 'jp.komorebi.paper.1'
function savedPaper() {
  try {
    const v = localStorage.getItem(paperKey)
    if (v && /^#[0-9a-f]{6}$/i.test(v)) return v
  } catch {
    /* Private browsing can disable storage. */
  }
  return papers[0].low
}
const key = 'jp.komorebi.keepsakes.1'
function clean(): RecordBook {
  return { coins: 25, owned: [], made: null, displayed: null, earned: [], found: [] }
}
const isPot = (a: string) => pots.some((p) => p.key === a)
const strings = (a: unknown) =>
  Array.isArray(a) ? ([...new Set(a.filter((v) => typeof v === 'string'))] as string[]) : []
function saved() {
  let portable = true,
    book = clean()
  try {
    const data = JSON.parse(localStorage.getItem(key) || 'null')
    if (data) {
      if (Number.isSafeInteger(data.coins)) book.coins = Math.max(0, data.coins)
      book.earned = strings(data.earned)
      book.found = strings(data.found)
      book.owned = strings(data.owned).filter(isPot) as PotKey[]
      if (validDesign(data.made)) book.made = data.made
      book.displayed =
        book.owned.includes(data.displayed) || (book.made && data.displayed === 'clay') ? data.displayed : null
    }
  } catch {
    portable = false
    book = clean()
  }
  return { portable, ...book }
}
export class Journal {
  state: State = {
    ...saved(),
    draft: firstPot,
    panel: null,
    item: null,
    inside: false,
    stop: 'entrance',
    busy: false,
    toast: null,
    paper: savedPaper(),
    hour: 15.75,
    playing: false,
    sound: false,
    fullscreen: false,
    quality: 'auto',
    narrow: window.innerWidth < 740,
    mutedLight: false,
    bounce: true,
    brightness: 0,
    split: 0.5,
    ready: false,
  }
  private listeners = new Set<() => void>()
  private token = 0
  private timer = 0
  get = () => this.state
  subscribe = (fn: () => void) => {
    this.listeners.add(fn)
    return () => {
      this.listeners.delete(fn)
    }
  }
  set(value: Partial<State>) {
    this.state = { ...this.state, ...value }
    this.listeners.forEach((f) => f())
  }
  choosePaper(paper: string) {
    this.set({ paper })
    try {
      localStorage.setItem(paperKey, paper)
    } catch {
      /* Still change the live view. */
    }
  }
  remember(patch: Partial<RecordBook>) {
    this.set(patch)
    const { coins, owned, displayed, made, earned, found } = this.state
    try {
      localStorage.setItem(key, JSON.stringify({ coins, owned, displayed, made, earned, found }))
    } catch {
      this.set({ portable: false })
    }
  }
  reward(k: string, count: number, friend = false) {
    const { earned, found, coins } = this.state
    if (earned.includes(k)) return 0
    this.remember({ coins: coins + count, earned: [...earned, k], found: friend ? [...found, k] : found })
    return count
  }
  message(label: string, icon: Message['icon'] = 'flower', ms = 2340) {
    this.set({ toast: { label, icon, id: ++this.token } })
    clearTimeout(this.timer)
    this.timer = window.setTimeout(() => this.set({ toast: null }), ms)
  }
  clear() {
    clearTimeout(this.timer)
    this.set({ toast: null })
  }
}
export const friends = [
  {
    key: 'snail',
    label: 'Tsuyu',
    description: 'Travelling snail',
    clue: 'Look for a little spiral under the cherry tree.',
  },
  {
    key: 'tori',
    label: 'Chibi',
    description: 'Sleepy sparrow',
    clue: 'Something is nesting behind the rooftop fan.',
  },
  { key: 'kinoko', label: 'Kinoko', description: 'Shy mushroom', clue: 'Who lives by the back doorstep?' },
] as const
export function clockString(h: number) {
  const minutes = Math.round(h * 60) % 1440
  const hr = Math.floor(minutes / 60)
  return { clock: (hr % 12 || 12) + ':' + String(minutes % 60).padStart(2, '0'), suffix: hr < 12 ? 'AM' : 'PM' }
}
