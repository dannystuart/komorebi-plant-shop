import { papers } from '../engine/sky'
import { useRef, useSyncExternalStore, type ReactNode, type PointerEvent as ReactPointer } from 'react'
import { Icon, Coin, Sakura, Logo, type IconName } from './ink'
import { Craft } from './workshop'
import { Panels, Product, VisitChoice } from './panels'
import { clockString, type State } from '../engine/journal'
import { stopName } from '../engine/camera'
import type { Shop } from '../engine/shop'
export type Props = { shop: Shop; s: State }
interface ButtonProps {
  icon: IconName
  label: string
  tap: () => void
  active?: boolean
  className?: string
  size?: number
  children?: ReactNode
  pressed?: boolean
}
export function Button({
  icon,
  label,
  tap,
  active = false,
  className = '',
  size = 22,
  children,
  pressed,
}: ButtonProps) {
  return (
    <button
      type="button"
      className={'circle tool ' + (active ? 'lit ' : '') + className}
      aria-label={label}
      aria-pressed={pressed}
      onClick={tap}
      data-tooltip={label}
    >
      <Icon name={icon} size={size} />
      {children}
    </button>
  )
}
export function TimePick({ shop, s, wide = false }: Props & { wide?: boolean }) {
  const { clock, suffix } = clockString(s.hour)
  const night = s.hour < 6 || s.hour > 18.566
  const value = Math.round(s.hour * 60)
  return (
    <div className={'time flex items-center ' + (wide ? 'wide' : 'plate')}>
      <button
        type="button"
        className="clock tool"
        onClick={() => shop.show('lighting')}
        aria-label={wide ? 'Close time settings' : 'Set time of day'}
        data-tooltip="Time of day"
      >
        <span className={night ? 'evening' : 'sunny'}>
          <Icon name={night ? 'moon' : 'day'} size={24} />
        </span>
        <span className="clock-face">
          {clock}
          <small>{suffix}</small>
        </span>
      </button>
      <div className="track">
        <input
          type="range"
          min="0"
          max="1439"
          step="1"
          value={value}
          aria-label="Time of day"
          aria-valuetext={clock + ' ' + suffix}
          onChange={(e) => shop.setHour(e.target.valueAsNumber / 60)}
        />
      </div>
      <Button
        label={s.playing ? 'Pause time' : 'Play day cycle'}
        icon={s.playing ? 'pause' : 'play'}
        size={15}
        tap={() => shop.playDay()}
        className="play"
        pressed={s.playing}
      />
    </div>
  )
}
function Navigation({ shop, s }: Props) {
  const top = s.inside ? 'Next spot' : 'Turn right'
  const back = s.inside ? 'Previous spot' : 'Turn left'
  return (
    <div className="navigation flex items-center justify-center">
      <Button label={back} icon="west" size={19} tap={() => shop.cycleView(-1)} />
      {!s.inside ? (
        <button type="button" className="cta main-action" onClick={() => shop.changeRoom()}>
          <Icon name="shop" size={21} />
          Enter shop
          <Icon name="right" size={17} />
        </button>
      ) : (
        <button
          type="button"
          className="cta main-action"
          onClick={() => shop.show('views')}
          aria-label="Choose a spot in the shop"
          aria-expanded={s.panel === 'views'}
        >
          <Icon name="view" size={21} />
          {stopName[s.stop]}
          <Icon name="down" size={15} />
        </button>
      )}
      <Button label={top} icon="east" size={19} tap={() => shop.cycleView(1)} />
    </div>
  )
}
function Thumbstick({ shop }: { shop: Shop }) {
  const handle = useRef<HTMLSpanElement>(null)
  const move = (e: ReactPointer<HTMLButtonElement>) => {
    if (!e.currentTarget.hasPointerCapture(e.pointerId)) return
    const rect = e.currentTarget.getBoundingClientRect()
    const x = e.clientX - rect.x - rect.width * 0.5,
      y = e.clientY - rect.y - rect.height * 0.5
    const len = Math.max(Math.hypot(x, y), 26)
    const s = shop.director.joystick
    s.x = x / len
    s.y = -y / len
    if (handle.current) handle.current.style.transform = 'translate(' + s.x * 22 + 'px,' + -s.y * 22 + 'px)'
  }
  const reset = () => {
    shop.director.joystick.x = shop.director.joystick.y = 0
    if (handle.current) handle.current.style.transform = ''
  }
  return (
    <button
      type="button"
      className="joystick"
      aria-label="Walk"
      onPointerDown={(e) => {
        e.currentTarget.setPointerCapture(e.pointerId)
        move(e)
      }}
      onPointerMove={move}
      onPointerUp={reset}
      onPointerCancel={reset}
      onLostPointerCapture={reset}
    >
      <span ref={handle} />
    </button>
  )
}
function Palette({ shop, s }: Props) {
  const chosen = papers.find((p) => p.low === s.paper)
  return (
    <>
      <button
        type="button"
        className="circle tool colour-wheel"
        popoverTarget="papers"
        aria-label="Background colour"
        data-tooltip="Background colour"
      >
        <svg width="24" height="24" viewBox="0 0 24 24" aria-hidden="true">
          <path
            d="M12 2.5c-5.45 0-9.8 4.35-9.8 9.5 0 5.46 4.18 9.5 9.38 9.5 1.72 0 2.29-1.07 1.67-2.36-1.18-2.39.14-4.1 2.72-3.8 4.3.5 5.88-1.25 5.88-4.04 0-4.91-4.75-8.8-9.85-8.8Z"
            fill="none"
            stroke="currentColor"
            strokeWidth="1.85"
          />
          <circle cx="7.1" cy="13.45" r="1.74" fill="#de674b" />
          <circle cx="8.82" cy="8.19" r="1.74" fill="#eaa338" />
          <circle cx="14.36" cy="7.13" r="1.74" fill="#729b72" />
          <circle cx="17.56" cy="11.23" r="1.55" fill="#658da6" />
        </svg>
      </button>
      {!s.panel && !s.busy && (
        <div id="papers" popover="auto" role="group" aria-label="Background colours">
          <div className="flex items-center justify-between">
            <span>Background</span>
            <span>{chosen?.name || s.paper}</span>
          </div>
          <div className="swatches">
            {papers.map(({ name, low, high }) => (
              <button
                type="button"
                title={name}
                aria-label={name}
                aria-pressed={s.paper === low}
                key={name}
                onClick={() => shop.choosePaper(low)}
              >
                <span style={{ background: 'linear-gradient(' + high + ',' + low + ')' }}>
                  {s.paper === low && <Icon name="check" size={16} />}
                </span>
              </button>
            ))}
            <label className="mix-colour" title="Pick your own colour">
              <span style={{ background: chosen ? undefined : s.paper }}>
                <Icon name="plus" size={16} />
              </span>
              <input
                type="color"
                aria-label="Custom background colour"
                value={s.paper}
                onChange={(e) => shop.choosePaper(e.target.value)}
              />
            </label>
          </div>
        </div>
      )}
    </>
  )
}
function JournalBar({ shop, s }: Props) {
  return (
    <div className="tools flex items-center">
      <button
        type="button"
        className="purse plate tool inline-flex items-center"
        data-tooltip="Flower coins"
        onClick={() => shop.show('bag')}
        aria-label={s.coins + ' flower coins. Open bag'}
      >
        <Coin size={23} />
        {s.coins}
      </button>
      <Button
        label={s.sound ? 'Mute sounds' : 'Turn sound on'}
        icon={s.sound ? 'sound' : 'quiet'}
        pressed={s.sound}
        tap={() => shop.toggleSound()}
      />
      {!s.inside && <Palette shop={shop} s={s} />}
      <Button label="Photo mode" icon="cam" tap={() => shop.show('photo')} />
      <Button label="My bag" icon="bag" tap={() => shop.show('bag')}>
        {s.owned.length > 0 && <span className="badge absolute">{s.owned.length}</span>}
      </Button>
      <Button label="How to play" icon="help" tap={() => shop.show('help')} />
    </div>
  )
}
function Toast({ s }: { s: State }) {
  const t = s.toast
  return (
    <div className="feedback" role="status" aria-live="polite" aria-atomic="true">
      {t && (
        <div key={t.id} className="toast flex items-center gap-2.5">
          {t.icon === 'flower' ? (
            <Sakura size={20} petals="#dd684f" core="#fff1d2" />
          ) : t.icon === 'coin' ? (
            <Coin />
          ) : (
            <Icon name={t.icon === 'sun' ? 'day' : t.icon} size={19} />
          )}
          <span>{t.label}</span>
        </div>
      )}
    </div>
  )
}
function Comparison({ shop, s }: Props) {
  const split = (next: number) => shop.set({ split: Math.min(0.975, Math.max(0.025, next)) })
  const moves: Record<string, number> = {
    ArrowLeft: s.split - 0.025,
    ArrowRight: s.split + 0.025,
    Home: 0,
    End: 1,
  }
  return (
    <>
      <div className="compare-tags flex justify-between" aria-hidden>
        <span style={{ opacity: s.split * innerWidth > Math.min(203, innerWidth * 0.45) ? 1 : 0 }}>
          <Icon name="day" size={19} />
          Direct light
        </span>
        <span style={{ opacity: (1 - s.split) * innerWidth > Math.min(225, innerWidth * 0.47) ? 1 : 0 }}>
          <Icon name="bounce" size={19} />
          With bounced light
        </span>
      </div>
      <div
        className="divider"
        role="slider"
        aria-label="Compare direct and bounced light"
        tabIndex={0}
        aria-valuemin={0}
        aria-valuemax={100}
        aria-valuenow={Math.round(s.split * 100)}
        style={{ left: s.split * 100 + '%' }}
        onPointerDown={(e) => {
          e.currentTarget.setPointerCapture(e.pointerId)
          split(e.clientX / innerWidth)
        }}
        onPointerMove={(e) => {
          if (e.currentTarget.hasPointerCapture(e.pointerId)) split(e.clientX / innerWidth)
        }}
        onDoubleClick={() => split(0.5)}
        onKeyDown={(e) => {
          if (e.code in moves) {
            e.preventDefault()
            split(moves[e.code])
          }
        }}
      >
        <span>
          <Icon name="west" size={16} />
          <Icon name="east" size={16} />
        </span>
      </div>
      <div className="compare-controls flex items-center">
        <TimePick shop={shop} s={s} />
        <button className="cta" type="button" onClick={() => shop.close()}>
          <Icon name="check" size={19} />
          Done
        </button>
      </div>
    </>
  )
}
function ShotMode({ shop }: Props) {
  return (
    <div className="photo flex items-center rounded-full">
      <Button icon="close" label="Back to the shop" tap={() => shop.close()} />
      <button type="button" className="cta" onClick={() => shop.photograph()}>
        <Icon name="cam" />
        Save photo
      </button>
      {shop.renderer.info.hdr && (
        <button
          type="button"
          aria-label="Save HDR photo"
          className="plate negative tool"
          data-tooltip="Save in HDR (.exr)"
          onClick={() => shop.photograph(true)}
        >
          HDR
        </button>
      )}
      <Button icon="reset" label="Reset view" tap={() => shop.director.reset()} />
    </div>
  )
}
export function Frame({ shop }: { shop: Shop }) {
  const s = useSyncExternalStore(shop.subscribe, shop.get)
  const stage = s.panel === 'item',
    shot = s.panel === 'photo'
  const dialog = !!s.panel && !shot
  return (
    <div
      className={
        'viewport ' +
        (s.inside ? 'in-shop ' : '') +
        (s.hour < 6.23 ||
        s.hour > 18.69 ||
        parseInt(s.paper.slice(1, 3), 16) * 0.3 +
          parseInt(s.paper.slice(3, 5), 16) * 0.59 +
          parseInt(s.paper.slice(5), 16) * 0.11 <
          139
          ? 'night '
          : '') +
        (stage ? 'buying ' : '') +
        (shot ? 'taking-photo ' : '')
      }
    >
      <div
        className={'hud ' + (s.busy || dialog || shot ? 'away' : '')}
        inert={s.busy || dialog || shot}
        aria-hidden={s.busy || dialog || shot}
      >
        <div className="top-bar flex items-center justify-between">
          {s.inside ? (
            <button type="button" className="leave plate" onClick={() => shop.changeRoom()}>
              <Icon name="left" size={18} />
              Step outside
            </button>
          ) : (
            <Logo />
          )}
          <JournalBar shop={shop} s={s} />
        </div>
        {s.inside && <Thumbstick shop={shop} />}
        <div className="bottom-bar flex items-center justify-between">
          <TimePick shop={shop} s={s} />
          <Navigation shop={shop} s={s} />
          <div className="zoom flex items-center gap-3.5">
            <div className="zoom-tools flex items-center plate">
              <Button label="Zoom out" icon="minus" tap={() => shop.director.zoom(1.34)} />
              <Button label="Reset view" icon="reset" size={19} tap={() => shop.director.reset()} />
              <Button label="Zoom in" icon="plus" tap={() => shop.director.zoom(1 / 1.34)} />
            </div>
            {document.fullscreenEnabled && (
              <Button
                label={s.fullscreen ? 'Exit full screen' : 'Full screen'}
                icon={s.fullscreen ? 'shrink' : 'frame'}
                size={20}
                tap={() => void shop.fullscreen()}
              />
            )}
          </div>
        </div>
      </div>
      {shot && <ShotMode shop={shop} s={s} />}
      {s.panel === 'compare' && <Comparison shop={shop} s={s} />}
      {s.panel === 'views' && <VisitChoice shop={shop} s={s} />}
      {s.panel === 'craft' && <Craft shop={shop} s={s} />}
      {stage && <Product shop={shop} s={s} />}
      {(s.panel === 'bag' || s.panel === 'lighting' || s.panel === 'help') && <Panels shop={shop} s={s} />}
      <Toast s={s} />
      <span id="tip" hidden />
    </div>
  )
}
