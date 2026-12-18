import { useEffect, useRef, type PointerEvent } from 'react'
import { clays, forms, motifs, fireflyGlaze } from '../world/wheel'
import { Button, type Props } from './frame'
import { Icon, Sakura } from './ink'
import './workshop.css'
function Shape({ i }: { i: number }) {
  return (
    <svg
      aria-hidden="true"
      width="30"
      height="27"
      viewBox="0 0 32 30"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.7"
      strokeLinejoin="round"
    >
      {i === 0 ? (
        <>
          <path d="M7.5 6.3C4 12.5 1.8 19.2 8.5 25.2Q15 27.4 23.5 25.2C30 19 28 12.5 24.5 6.3" />
          <ellipse cx="16" cy="6.3" rx="8.5" ry="2" />
        </>
      ) : i === 1 ? (
        <>
          <path d="M9.1 4.6C7.6 10 4.6 18.8 9 26.8Q16 29 23 26.8C27.4 18.8 24.4 10 22.9 4.6M12.7 6q-2.3 12 .2 21M16 6v21m3.3-21q2.3 12-.2 21" />
          <ellipse cx="16" cy="4.6" rx="6.9" ry="1.83" />
        </>
      ) : (
        <>
          <path d="M2.7 11.1Q4 21 10 24H22Q28 21 29.3 11.1" />
          <ellipse cx="16" cy="11" rx="13.3" ry="3.25" />
        </>
      )}
    </svg>
  )
}
function Pattern({ i }: { i: number }) {
  if (i === 0) return <Sakura size={22} petals="currentColor" core="#fff8dc" />
  return (
    <svg
      aria-hidden="true"
      width="24"
      height="22"
      viewBox="0 0 26 24"
      fill="none"
      strokeWidth="1.7"
      stroke="currentColor"
    >
      {i === 1 ? (
        <path d="M1 19a8 8 0 0 1 16 0M5 19a4 4 0 0 1 8 0M5 12a8 8 0 0 1 16 0M9 11a4 4 0 0 1 8 0M13 12a8 8 0 0 1 12 7M17 15a4 4 0 0 1 4 4" />
      ) : (
        <g fill="currentColor" stroke="none">
          {[0, 1, 2].map((r) =>
            [0, 1, 2].map((c) => (
              <circle cx={c * 8 + 4 + 1.8 * (r % 2)} cy={r * 7 + 5} r={1.89} key={r * 3 + c} />
            )),
          )}
        </g>
      )}
    </svg>
  )
}
export function Craft({ shop, s }: Props) {
  const unlocked = s.found.length === 3
  const palette = unlocked ? clays : clays.slice(0, fireflyGlaze)
  const d = s.draft,
    drag = useRef({ x: 0, start: 0 }),
    close = useRef<HTMLDivElement>(null)
  useEffect(() => {
    const prev = document.activeElement
    const dialog = close.current
    dialog?.focus({ preventScroll: true })
    return () => {
      if (prev instanceof HTMLElement && prev.isConnected) prev.focus({ preventScroll: true })
    }
  }, [])
  const turn = (e: PointerEvent<HTMLDivElement>) => {
    if (!e.currentTarget.hasPointerCapture(e.pointerId)) return
    const dx = e.clientX - drag.current.x
    drag.current.x = e.clientX
    shop.cast.turnWheel(dx * 0.0127)
  }
  return (
    <div
      className="craft"
      ref={close}
      tabIndex={-1}
      role="dialog"
      aria-modal="true"
      aria-label="Make a pot"
      onKeyDown={(e) => {
        if (e.key !== 'Tab') return
        const choices = e.currentTarget.querySelectorAll('button')
        if (!e.shiftKey && document.activeElement === choices[choices.length - 1]) {
          e.preventDefault()
          choices[0].focus()
        }
        if (
          e.shiftKey &&
          (document.activeElement === choices[0] || document.activeElement === e.currentTarget)
        ) {
          e.preventDefault()
          choices[choices.length - 1].focus()
        }
      }}
    >
      <div
        className="spin-wheel"
        aria-hidden="true"
        onPointerDown={(e) => {
          e.currentTarget.setPointerCapture(e.pointerId)
          drag.current = { x: e.clientX, start: e.clientX }
        }}
        onPointerMove={turn}
        onPointerUp={(e) => {
          if (Math.abs(e.clientX - drag.current.start) < 4) shop.cast.turnWheel((Math.PI * 2) / 3)
        }}
      />
      <div className="spin-text">
        <Icon name="drag" size={17} />
        Drag to turn
      </div>
      <article className="panel craft-panel">
        <div className="craft-title flex items-center justify-between">
          <h2>Make a pot</h2>
          <Button icon="close" label="Cancel changes" tap={() => shop.close()} />
        </div>
        <div className="design">
          <h3>Shape</h3>
          <div className="forms" role="group" aria-label="Shape">
            {forms.map((form, i) => (
              <button
                type="button"
                key={form}
                aria-pressed={d.shape === i}
                onClick={() => shop.editPot({ shape: i })}
              >
                <Shape i={i} />
                {form}
              </button>
            ))}
          </div>
          <h3>
            Glaze{' '}
            <span aria-live="polite">
              {d.finish === fireflyGlaze ? 'Firefly · Glows at night' : clays[d.finish].name}
            </span>
          </h3>
          <div className="finishes" role="group" aria-label="Glaze">
            {palette.map(({ name, color }, i) => (
              <button
                className={i === fireflyGlaze ? 'firefly' : ''}
                type="button"
                key={name}
                title={name}
                aria-label={name}
                aria-pressed={d.finish === i}
                onClick={() => shop.editPot({ finish: i })}
              >
                <span style={{ backgroundColor: color }}>
                  {d.finish === i && <Icon name="check" size={18} />}
                </span>
              </button>
            ))}
          </div>
          <h3>Pattern</h3>
          <div className="forms motifs" role="group" aria-label="Pattern">
            {motifs.map((m, i) => (
              <button
                type="button"
                key={m}
                aria-pressed={d.motif === i}
                onClick={() => shop.editPot({ motif: i })}
              >
                <Pattern i={i} />
                {m}
              </button>
            ))}
          </div>
        </div>
        <button className="cta stretch" type="button" onClick={() => shop.finishPot(true)}>
          <Icon name="heart" size={19} />
          Display beside Sumi
        </button>
        <button className="leave-wheel" type="button" onClick={() => shop.finishPot(false)}>
          Leave on the wheel
        </button>
      </article>
    </div>
  )
}
