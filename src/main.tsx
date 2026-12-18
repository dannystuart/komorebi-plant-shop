import { createRoot } from 'react-dom/client'
import { Shop } from './engine/shop'
import { Painter, resources } from './engine/renderer'
import { makeScene } from './world/world'
import { Frame } from './interface/frame'
import { Sakura } from './interface/ink'
import './interface/style.css'

const root = createRoot(document.getElementById('root')!)
const args = new URLSearchParams(location.search)
const canvas = document.querySelector<HTMLCanvasElement>('#shop')!
const fail = (error: unknown) => {
  console.error(error)
  root.render(
    <div className="loading">
      <div className="panel">
        <h2>We couldn’t open the shop</h2>
        <p>Open this page in a recent version of Safari or Chrome with graphics acceleration on.</p>
        <button className="cta stretch" onClick={() => location.reload()}>
          Try again
        </button>
      </div>
    </div>,
  )
}
async function open() {
  if (import.meta.env.DEV && args.has('test')) {
    canvas.remove()
    await import('./studio')
    return
  }
  root.render(
    <div className="loading" role="status">
      <Sakura size={50} petals="#fff4d9" core="#d05b46" />
      <span>Opening the shop…</span>
    </div>,
  )
  const library = resources()
  await new Promise<void>((resolve) => requestAnimationFrame(() => requestAnimationFrame(() => resolve())))
  const scene = makeScene()
  const painter = new Painter(canvas, scene, await library)
  const game = new Shop(canvas, painter)
  game.onError = fail
  canvas.addEventListener('webglcontextlost', (e) => {
    e.preventDefault()
    game.running = false
    fail(Error('The graphics device stopped responding.'))
  })
  game.start()
  root.render(<Frame shop={game} />)
  if (import.meta.env.DEV || args.has('studio')) {
    Object.assign(window, { shop: game, ready: true, renderer: painter, cam: game.director.cam })
  }
  if (import.meta.hot) import.meta.hot.dispose(() => game.destroy())
}
open().catch(fail)
