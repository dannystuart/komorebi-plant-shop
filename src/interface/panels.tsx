import { useEffect, useRef, type ReactNode } from 'react'
import { Icon, Sakura, Coin, type IconName } from './ink'
import { Button, TimePick, type Props } from './frame'
import { stopName, type Stop } from '../engine/camera'
import { pots } from '../world/pottery'
import { clays, forms, motifs } from '../world/wheel'
import { friends } from '../engine/journal'
import ame from '../../assets/ame.webp'
import mikan from '../../assets/mikan.webp'
import mochi from '../../assets/mochi.webp'
import fuji from '../../assets/fuji.webp'
const thumb = { ame, mikan, mochi, fuji }
function Focus({
  children,
  label,
  style = '',
  shop,
}: Pick<Props, 'shop'> & { children: ReactNode; label: string; style?: string }) {
  const ref = useRef<HTMLDivElement>(null)
  useEffect(() => {
    const initial = document.activeElement
    const focus = ref.current
    if (focus) focus.focus({ preventScroll: true })
    const trap = (e: KeyboardEvent) => {
      if (e.key !== 'Tab' || !focus) return
      const targets = Array.from(
        focus.querySelectorAll<HTMLElement>('button:not([disabled]), input, [href], summary'),
      )
      const a = targets[0],
        b = targets[targets.length - 1]
      if (!a || !b) return
      if (
        e.shiftKey &&
        (document.activeElement === a ||
          !focus.contains(document.activeElement) ||
          document.activeElement === focus)
      ) {
        b.focus()
        e.preventDefault()
      }
      if (!e.shiftKey && (document.activeElement === b || !focus.contains(document.activeElement))) {
        a.focus()
        e.preventDefault()
      }
    }
    document.addEventListener('keydown', trap)
    return () => {
      document.removeEventListener('keydown', trap)
      if (initial instanceof HTMLElement && initial.isConnected) initial.focus({ preventScroll: true })
    }
  }, [])
  return (
    <div
      className={'scrim ' + style}
      onPointerDown={(e) => {
        if (e.currentTarget === e.target) shop.close()
      }}
    >
      <div ref={ref} className="panel" role="dialog" aria-label={label} aria-modal="true" tabIndex={-1}>
        {children}
      </div>
    </div>
  )
}
const places: { key: Stop; icon: IconName }[] = [
  { key: 'entrance', icon: 'shop' },
  { key: 'pots', icon: 'bag' },
  { key: 'till', icon: 'bell' },
  { key: 'plants', icon: 'plant' },
  { key: 'window', icon: 'day' },
  { key: 'garden', icon: 'garden' },
  { key: 'studio', icon: 'pottery' },
  { key: 'balcony', icon: 'view' },
]
export function VisitChoice({ shop, s }: Props) {
  return (
    <Focus shop={shop} label="Visit a spot" style="location">
      <div className="panel-head flex items-center justify-between">
        <h2>Look around</h2>
        <Button icon="close" label="Close" tap={() => shop.close()} />
      </div>
      {places.map((p) => (
        <button
          type="button"
          className={'place ' + (s.stop === p.key ? 'chosen' : '')}
          key={p.key}
          onClick={() => shop.go(p.key)}
        >
          <Icon name={p.icon} size={20} />
          {stopName[p.key]}
          <span className="ml-auto">
            <Icon name={s.stop === p.key ? 'check' : 'east'} size={17} />
          </span>
        </button>
      ))}
      <button type="button" className="place outside" onClick={() => shop.changeRoom()}>
        <Icon name="left" size={20} />
        Step outside
      </button>
    </Focus>
  )
}
function Lighting({ shop, s }: Props) {
  const scenes: [string, number][] = [
    ['Sunrise', 6.11667],
    ['Noon', 12],
    ['Sunset', 18.15],
    ['Night', 21.3],
  ]
  return (
    <>
      <div className="skies grid grid-cols-4 gap-2.5">
        {scenes.map(([name, h], idx) => (
          <button
            className={'preset ' + (Math.abs(s.hour - h) < 0.095 ? 'selected' : '')}
            type="button"
            key={name}
            onClick={() => shop.setHour(h)}
          >
            <span className={'sky mood' + idx}>
              <i />
              <em />
            </span>
            {name}
          </button>
        ))}
      </div>
      <TimePick shop={shop} s={s} wide />
      <div className="rule" />
      <button
        type="button"
        className="switch"
        aria-pressed={!s.mutedLight}
        onClick={() => shop.touch({ thing: shop.cast.get('globe'), point: shop.cam.position, distance: 0 }, 0)}
      >
        <Icon name="lamp" size={22} />
        Bright lamps
        <span className="toggle ml-auto" />
      </button>
      <button
        type="button"
        className="switch"
        aria-pressed={s.bounce}
        onClick={() => shop.compareLight()}
        aria-label="Bounced light"
      >
        <Icon name="bounce" size={21} />
        Bounced light<kbd className="shortcut">L</kbd>
        <span className="toggle ml-auto" />
      </button>
      <button
        className="show-comparison"
        aria-label="Compare lighting"
        onClick={() => shop.show('compare')}
        type="button"
      >
        <Icon name="compare" size={19} />
        Compare lighting<kbd className="shortcut">C</kbd>
        <span className="ml-auto">
          <Icon name="east" size={16} />
        </span>
      </button>
      <div className="expose flex items-center">
        <label htmlFor="brightness">Brightness</label>
        <div className="track">
          <input
            id="brightness"
            type="range"
            min="-100"
            max="100"
            step="5"
            value={s.brightness}
            aria-valuetext={s.brightness === 0 ? 'Normal' : String(s.brightness)}
            onChange={(e) => shop.set({ brightness: e.target.valueAsNumber })}
          />
        </div>
        <button
          type="button"
          aria-label="Reset brightness"
          title="Reset brightness"
          onClick={() => shop.set({ brightness: 0 })}
        >
          {s.brightness === 0 ? (
            <Icon name="reset" size={17} />
          ) : s.brightness > 0 ? (
            '+' + s.brightness
          ) : (
            s.brightness
          )}
        </button>
      </div>
      <button type="button" className="switch" aria-pressed={s.playing} onClick={() => shop.playDay()}>
        <Icon name="day" size={22} />
        Play a full day in 3 minutes
        <span className="toggle ml-auto" />
      </button>
      <button type="button" className="cta stretch" onClick={() => shop.close()}>
        Return to the view
        <Icon name="right" size={17} />
      </button>
    </>
  )
}
function Bag({ shop, s }: Props) {
  return (
    <>
      <p className="note">Tap new plants to earn flower coins. A favourite pot can sit outside beside Sumi.</p>
      <div className="flex items-center justify-between bag-title">
        <h3>Pottery</h3>
        <b>{s.owned.length} / 4</b>
      </div>
      <div className="inventory grid grid-cols-2 gap-3">
        {pots.map((item) => (
          <button
            type="button"
            key={item.key}
            onClick={() => shop.openPot(item.key)}
            aria-label={'View ' + item.name}
          >
            <img alt="" src={thumb[item.key]} width="84" height="84" />
            <span>
              <strong>{item.name}</strong>
              {s.owned.includes(item.key) ? (
                <small className="text-jade">
                  <Icon name="check" size={15} />
                  {s.displayed === item.key ? 'Outside' : 'Yours'}
                </small>
              ) : (
                <small>
                  <Coin size={17} />
                  {item.cost}
                </small>
              )}
            </span>
          </button>
        ))}
      </div>
      <button type="button" className="cta stretch" onClick={() => shop.go('pots')}>
        <Icon name="shop" size={20} />
        Visit pottery table
        <Icon name="right" size={18} />
      </button>
      <div className="rule" />
      <div className="flex items-center justify-between bag-title">
        <h3>My workshop</h3>
      </div>
      <div className="bag-workshop">
        <div className="miniature" style={{ background: s.made ? clays[s.made.finish].color : '#dc9b71' }}>
          <Icon name="pottery" size={31} />
        </div>
        <div>
          {s.made ? (
            <>
              <strong>
                {clays[s.made.finish].name} · {forms[s.made.shape]}
              </strong>
              <small>
                {motifs[s.made.motif]} pattern · {s.displayed === 'clay' ? 'Outside' : 'On the wheel'}
              </small>
            </>
          ) : (
            <>
              <strong>Make a pot</strong>
              <small>Free at the upstairs wheel</small>
            </>
          )}
        </div>
        <button type="button" className="go-make" onClick={() => shop.openCraft()}>
          {s.made ? 'Edit' : 'Make'}
          <Icon name="right" size={16} />
        </button>
      </div>
      {s.made && (
        <button type="button" className="personal" onClick={() => shop.displayClay()}>
          {s.displayed === 'clay' ? 'Return to wheel' : 'Display beside Sumi'}
        </button>
      )}
      <div className="rule" />
      <div className="flex items-center justify-between bag-title">
        <h3>Hidden friends</h3>
        <b>{s.found.length} / 3</b>
      </div>
      <div className="discoveries">
        {friends.map((friend) => {
          const found = s.found.includes(friend.key)
          return found ? (
            <div key={friend.key} className="discovered">
              <span className="stamp">
                <Sakura size={24} core="#fff3cb" petals="#bd5036" />
              </span>
              <strong>{friend.label}</strong>
              <span>{friend.description}</span>
            </div>
          ) : (
            <details key={friend.key}>
              <summary>
                <span className="clue">
                  <Icon name="lock" size={16} />
                </span>
                <strong>Friend {friends.indexOf(friend) + 1}</strong>
                <span>Show clue</span>
                <Icon name="down" size={15} />
              </summary>
              <p>{friend.clue}</p>
            </details>
          )
        })}
      </div>
      <p className="note compact">
        {s.found.length === 3
          ? 'Your new Firefly glaze glows at night. Try it at the upstairs wheel.'
          : 'Find all three friends to unlock a secret glaze in the workshop.'}
      </p>
      {!s.portable && <p className="note">Your browser can keep this collection until you close the page.</p>}
    </>
  )
}
function Guide({ shop, s }: Props) {
  const touch = matchMedia('(pointer:coarse)').matches
  const lines: [IconName, string, string][] = [
    [
      'drag',
      'Look around',
      touch
        ? 'Drag to look. Pinch to zoom and slide two fingers to move the view.'
        : 'Drag to turn. Scroll to zoom. Hold Shift and drag to move the view.',
    ],
    ['plant', 'Make a plant happy', 'Tap a new plant for flower coins. Double-tap a detail to look closer.'],
    [
      'shop',
      'Walk inside',
      touch
        ? 'Tap the doorway. Drag to look, then use the round pad to walk.'
        : 'Tap the doorway. Use W A S D or click the floor to walk. The arrow keys turn your head.',
    ],
    [
      'bag',
      'Collect pottery',
      'Spend flower coins on the four window pots. Check your bag for clues to three hidden friends.',
    ],
    [
      'pottery',
      'Make your own pot',
      'Tap the wooden sign to visit the workshop. Choose a shape, glaze and pattern at the wheel.',
    ],
    [
      'garden',
      'Visit the back garden',
      'Tap the door behind the counter to open it. Tap the step to walk through, or choose Back garden in the view menu.',
    ],
    ['day', 'Follow the sun', 'Drag the time slider or tap the clock for sunrise, sunset and night.'],
  ]
  return (
    <>
      {lines.map(([icon, title, note]) => (
        <div className="line flex" key={title}>
          <span className="glyph">
            <Icon name={icon} size={22} />
          </span>
          <div>
            <strong>{title}</strong>
            <p>{note}</p>
          </div>
        </div>
      ))}
      {!touch && (
        <details className="shortcuts">
          <summary>
            Keyboard shortcuts
            <Icon name="down" size={16} />
          </summary>
          {(
            [
              ['Enter', 'Enter or leave'],
              ['1 – 4', 'Visit shop spots'],
              ['5 / 6', 'Workshop or balcony'],
              ['7 / 8', 'Back garden or window'],
              ['Q / E', 'Crouch or stand'],
              ['[ / ]', 'Change view'],
              ['+ / –', 'Zoom'],
              ['R', 'Reset the view'],
              ['T', 'Play or pause time'],
              ['M', 'Toggle sound'],
              ['P', 'Take a photo'],
              ['B', 'Open your bag'],
              ['Esc', 'Close a panel'],
            ] as [string, string][]
          ).map(([key, action]) => (
            <div key={key}>
              <span>{action}</span>
              <kbd>{key}</kbd>
            </div>
          ))}
        </details>
      )}
      <div className="rule" />
      <h3>Light and shade</h3>
      <p className="note compact">
        Outside, use the palette beside the camera to change the background. Your photos keep the colour you
        choose. Open the clock to set the time and brightness. Choose Compare lighting to slide between direct
        light and light reflected by the room. You can also press C to compare or L to switch reflected light on
        and off.
      </p>
      {shop.renderer.info.hdr && (
        <>
          <h3>Photos</h3>
          <p className="note compact">
            Save photo gives you the finished picture. Choose HDR to keep extra detail in bright areas for
            editing in apps like Photoshop.
          </p>
        </>
      )}
      <h3>Picture quality</h3>
      <div className="choices flex">
        {(['light', 'auto', 'full'] as const).map((key, i) => (
          <button type="button" key={key} aria-pressed={s.quality === key} onClick={() => shop.quality(key)}>
            {['Smooth', 'Auto', 'Sharp'][i]}
          </button>
        ))}
      </div>
      <p className="note compact">
        Auto keeps movement smooth. Saved photos use the same high resolution in every mode.
      </p>
    </>
  )
}
export function Panels({ shop, s }: Props) {
  const label = s.panel === 'help' ? 'How to play' : s.panel === 'bag' ? 'My bag' : 'Time of day'
  return (
    <Focus shop={shop} label={label} style={s.panel === 'lighting' ? 'light-panel' : ''}>
      <div className="panel-head flex items-center gap-3">
        <h2>{label}</h2>
        {s.panel === 'bag' && (
          <span className="amount">
            <Coin />
            {s.coins}
          </span>
        )}
        <Button icon="close" label="Close" tap={() => shop.close()} className="ml-auto" />
      </div>
      <div className="panel-content">
        {s.panel === 'help' ? (
          <Guide shop={shop} s={s} />
        ) : s.panel === 'bag' ? (
          <Bag shop={shop} s={s} />
        ) : (
          <Lighting shop={shop} s={s} />
        )}
      </div>
    </Focus>
  )
}
export function Product({ shop, s }: Props) {
  const p = pots.find((it) => it.key === s.item)!
  const owned = s.owned.includes(p.key),
    favourite = s.displayed === p.key,
    short = p.cost > s.coins
  return (
    <>
      <div className="showcase-top flex justify-between">
        <button className="plate leave" type="button" onClick={() => shop.closePot()}>
          <Icon name="left" size={19} />
          Back
        </button>
        <div className="purse plate flex items-center">
          <Coin size={24} />
          {s.coins}
        </div>
      </div>
      <div className="turn-tip flex items-center gap-2">
        <Icon name="drag" size={18} />
        Drag to turn
      </div>
      <article className="product panel" aria-label="Pottery">
        <div className="flex items-center justify-between product-tools">
          <span className="tag flex items-center gap-2">
            <Sakura size={17} petals="#c35942" core="#fff4d1" />
            Pottery collection
          </span>
          <div className="flex gap-2">
            <Button label="Previous pot" icon="west" size={16} tap={() => shop.changePot(-1)} />
            <Button label="Next pot" icon="east" size={16} tap={() => shop.changePot(1)} />
          </div>
        </div>
        <div className="product-text" key={p.key} aria-live="polite">
          <div className="product-line flex items-baseline gap-3">
            <h2>{p.name}</h2>
            <span>{p.title}</span>
          </div>
          <p>{p.note}</p>
          <small className="flex items-center gap-2">
            <Icon name="plant" size={17} />
            {p.plant}
          </small>
        </div>
        {owned ? (
          <div className="purchased">
            <button type="button" className="cta stretch" onClick={() => shop.display()}>
              <Icon name={favourite ? 'bag' : 'heart'} size={19} />
              {favourite ? 'Put in bag' : 'Display beside Sumi'}
            </button>
            <button
              type="button"
              className="text-link"
              onClick={() => (favourite ? shop.revealFavourite() : shop.show('bag'))}
            >
              {favourite ? 'See it outside' : 'View my bag'}
              <Icon name="right" size={16} />
            </button>
          </div>
        ) : (
          <>
            <button type="button" disabled={short} className="cta stretch" onClick={() => shop.buy()}>
              Buy {p.name}
              <span className="purchase flex items-center gap-1.5">
                <Coin size={21} />
                {p.cost}
              </span>
            </button>
            {short ? (
              <button className="text-link" type="button" onClick={() => shop.go('plants')}>
                Earn {p.cost - s.coins} more with plants
                <Icon name="right" size={16} />
              </button>
            ) : (
              <small className="pot-note">Use your flower coins</small>
            )}
          </>
        )}
      </article>
    </>
  )
}
