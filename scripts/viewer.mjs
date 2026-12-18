// A portable inspection print with a movable divider. Both halves of the
// orbit share one video clock, including while paused or replaying.
function bind({ pairs, clip, w, h }) {
  const meta = {
    cherry: [
      'Cherry blossom',
      'Look for the little notch in each petal. The lower sprays of pink flowers leave room to see the twisting branches.',
    ],
    deck: [
      'On the balcony',
      'An orange parasol shades a small red maple. The sliding door opens onto a clear stretch of decking.',
    ],
    outside: [
      'Around the back',
      'The garden has a red maple and a pine bonsai. Above them, cedar shutters frame the workshop window.',
    ],
    blinds: [
      'Cedar blinds',
      'The angled slats let light fall between them. Three tiny pots sit along the new window ledge.',
    ],
    till: [
      'At the till',
      'Look behind the till for a little pine. You can also see its silhouette from the garden.',
    ],
    orbit: [
      'A full turn',
      'Play the turn and watch the roof as Sumi comes to the front. The new view stays level. Try the palette beside the camera in the shop.',
    ],
  }
  const el = (id) => document.getElementById(id)
  const stage = el('stage'),
    canvas = el('wind'),
    ctx = canvas.getContext('2d')
  const player = el('reel'),
    toggle = el('play'),
    slider = el('split')
  let current = 0,
    tick = 0
  function draw() {
    if (canvas.hidden || player.readyState < 2) return
    const x = Math.round((w * slider.valueAsNumber) / 100)
    if (x) ctx.drawImage(player, 0, 0, x, h, 0, 0, x, h)
    if (x !== w) ctx.drawImage(player, x + w, 0, w - x, h, x, 0, w - x, h)
  }
  function loop() {
    draw()
    if (!player.paused && !player.ended) tick = requestAnimationFrame(loop)
  }
  function place(percent) {
    const n = Math.round(Math.max(0, Math.min(100, percent)))
    slider.value = String(n)
    slider.setAttribute('aria-valuetext', n + '% before, ' + (100 - n) + '% now')
    stage.style.setProperty('--at', n + '%')
    el('then').hidden = n < 18
    el('after').hidden = n > 82
    el('pin').hidden = n === 100 || n === 0
    const choice = n === 100 ? 'oldView' : n === 0 ? 'newView' : 'both'
    for (const b of document.querySelectorAll('.choices button'))
      b.setAttribute('aria-pressed', String(b.id === choice))
    draw()
  }
  slider.oninput = () => place(slider.valueAsNumber)
  const move = (e) => {
    const rect = stage.getBoundingClientRect()
    place((100 * (e.clientX - rect.left)) / rect.width)
  }
  stage.onpointerdown = (e) => {
    if (e.button !== 0) return
    stage.setPointerCapture(e.pointerId)
    slider.focus({ preventScroll: true })
    move(e)
  }
  stage.onpointermove = (e) => {
    if (stage.hasPointerCapture(e.pointerId)) move(e)
  }
  el('oldView').onclick = () => place(100)
  el('both').onclick = () => place(50)
  el('newView').onclick = () => place(0)
  const buttons = pairs.map((item, i) => {
    const btn = document.createElement('button')
    const thumb = new Image()
    thumb.alt = ''
    thumb.src = item.mini
    const word = document.createElement('span')
    word.textContent = meta[item.key][0]
    btn.append(thumb, word)
    btn.onclick = () => show(i)
    el('menu').append(btn)
    return btn
  })
  function pause() {
    player.pause()
    cancelAnimationFrame(tick)
    toggle.textContent = 'Play motion'
  }
  function show(i) {
    pause()
    canvas.hidden = true
    current = (i + pairs.length) % pairs.length
    const item = pairs[current]
    const [name, copy] = meta[item.key]
    el('old').src = item.old
    el('fresh').src = item.fresh
    slider.setAttribute('aria-label', 'Compare ' + name.toLowerCase())
    buttons.forEach((b, j) => b.setAttribute('aria-pressed', String(current === j)))
    el('caption').textContent = copy
    el('title').textContent = name
    toggle.hidden = item.key !== 'orbit'
    if (!toggle.hidden && player.src) player.currentTime = 0
    place(50)
  }
  toggle.onclick = async () => {
    if (!player.paused) {
      pause()
      return
    }
    if (!player.src) player.src = clip
    try {
      await player.play()
      if (toggle.hidden) {
        pause()
        return
      }
      toggle.textContent = 'Pause motion'
      canvas.hidden = false
      cancelAnimationFrame(tick)
      loop()
    } catch {
      canvas.hidden = true
      toggle.textContent = 'Motion unavailable'
    }
  }
  player.onended = pause
  document.onvisibilitychange = () => {
    if (document.hidden) pause()
  }
  el('next').onclick = () => show(current + 1)
  el('prev').onclick = () => show(current - 1)
  document.addEventListener('keydown', (e) => {
    if (e.target === slider || e.metaKey || e.ctrlKey || e.altKey) return
    if (e.key === 'ArrowRight') show(current + 1)
    if (e.key === 'ArrowLeft') show(current - 1)
  })
  show(0)
}

export function makeViewer({ pairs, clip, font, w, h }) {
  return `<!doctype html><html lang="en"><head>
<meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">
<title>Komorebi · Before and after</title>
<style>
@font-face{font-family:Nunito;src:url(data:font/woff2;base64,${font}) format('woff2');font-weight:200 1000;font-display:swap}
:root{--ink:#224b3d;--leaf:#205842;--paper:#fff8e9;--soft:#f1e8d6;--mix:#f0ad78;--line:#dedcc8;color:var(--ink);background:var(--paper);font-family:Nunito,system-ui,sans-serif;font-weight:700}
*{box-sizing:border-box}body{margin:0}button{border:0;cursor:pointer;color:inherit;background:transparent;font:inherit;line-height:1.2;padding:0;touch-action:manipulation}
button:focus-visible,#stage:has(:focus-visible){outline:3px solid #d67541;outline-offset:3px}
button:hover{background:var(--soft)}button[aria-pressed=true]{color:var(--paper);background:var(--leaf)}
[hidden]{display:none!important}
main{width:min(1400px,93vw,calc((100dvh - 195px)*1.6 + 332px));min-width:min(850px,93vw);margin:0 auto;padding:clamp(15px,3.5vh,43px) 0 25px}
header,.brand,.row,.controls,.choices,.arrows{display:flex;align-items:center}header,.controls,.row{justify-content:space-between;gap:12px}
.brand{gap:12px;font-size:25px;font-weight:930;letter-spacing:-.7px}
.brand svg{width:36px;height:36px}
.brand span{font-size:16px;letter-spacing:0;padding-left:17px;margin-left:5px;border-inline-start:1px solid #dfcfb4;font-weight:730}
.arrows{gap:8px}.arrows button{border:1px solid #d2d4bd;background:#fffcf2;display:grid;place-items:center;width:40px;height:40px;border-radius:50%}
.arrows button:hover{color:#fef8e9;background:var(--ink)}
.arrows svg,#pin svg{width:21px;height:21px;stroke:currentColor;stroke-linecap:round;stroke-linejoin:round;fill:none;stroke-width:2}
.layout{display:grid;grid-template-columns:minmax(0,1fr) clamp(232px,21.8vw,287px);align-items:start;gap:clamp(24px,3vw,46px);margin-top:clamp(16px,2.7vh,38px)}
#stage{position:relative;isolation:isolate;background:#dddbc2;aspect-ratio:16/10;overflow:hidden;cursor:ew-resize;border-radius:20px;user-select:none;-webkit-user-select:none;touch-action:none;box-shadow:0 6px 18px #533c1214}
#stage>*{pointer-events:none;position:absolute}#stage img,#wind,#split{display:block;top:0;left:0;width:100%;height:100%;margin:0}
#old{clip-path:inset(0 calc(100% - var(--at)) 0 0)}
#pin{height:100%;width:2px;background:#fffcf0;top:0;left:var(--at);transform:translateX(-50%);box-shadow:0 0 6px #30180182}
#pin div{display:grid;place-items:center;position:absolute;top:50%;transform:translate(-50%,-50%);left:50%;border-radius:50%;width:44px;height:44px;background:var(--paper);box-shadow:0 2px 8px #37140959}
#then,#after{top:15px;font-size:14px;border-radius:99px;padding:6px 14px;box-shadow:0 2px 8px #30200826;font-weight:860}
#then{left:16px;background:var(--paper)}#after{right:16px;color:var(--paper);background:var(--leaf)}
#split{opacity:0}#reel{position:absolute;width:1px;height:1px;opacity:0}
.controls{padding-top:16px;flex-wrap:wrap}.choices{border-radius:99px;background:#f1e8d6;padding:4px;gap:2px}
.choices button,#play{min-height:37px;padding:6px 19px;font-size:15px;border-radius:99px;font-weight:820}
#play{background:#ffcd9c}#play:hover{background:#fcbd86}#play::before{content:"";display:inline-block;width:7px;height:7px;border-radius:50%;background:var(--ink);margin-right:8px;vertical-align:2px}
.instruction{font-size:14px;color:#536b5c;font-weight:680}
nav{display:grid;gap:6px}nav button{display:flex;padding:7px;gap:14px;align-items:center;border-radius:14px;min-height:45px;font-size:clamp(14px,1.22vw,18px);font-weight:840;text-align:left}
nav img{display:block;flex:none;width:clamp(56px,5.55vw,80px);border-radius:9px;aspect-ratio:1.6;object-fit:cover}
.info{margin-top:20px;padding-top:21px;border-top:1px solid var(--line)}h1{margin:0;letter-spacing:-.65px;font-size:clamp(22px,1.89vw,28px);line-height:1.2;font-weight:920}
p{margin:7px 0 0;color:#4c6759;font-weight:645;font-size:clamp(15px,1.21vw,18px);line-height:1.45}
@media(max-width:914px){
main{width:min(94%,704px);min-width:0;padding-top:16px}.layout{display:block}
.controls{padding-top:11px}aside{display:flex;flex-direction:column-reverse;gap:16px}.info{margin-top:16px;padding:16px 0 0}
nav{grid-template-columns:repeat(3,minmax(0,1fr))}nav button{display:grid;text-align:center;font-size:14px;gap:7px;align-content:start}nav img{width:100%;max-height:91px}
}
@media(max-width:610px){
.brand{font-size:19px;gap:6px}.brand span{padding-left:8px;font-size:13px;margin-left:1px}.brand svg{width:23px}
.arrows{gap:5px}.arrows button{width:32px;height:32px}header{gap:4px}.layout{margin-top:10px}
#stage{border-radius:13px}#pin div{width:32px;height:32px}#then,#after{font-size:12px;padding:4px 9px;top:8px}#then{left:8px}#after{right:8px}
.controls{gap:5px}.choices button,#play{font-size:13px;min-height:35px;padding:5px 11px}.instruction{font-size:13px}.choices{padding:3px}nav button{font-size:12px;padding:5px 5px 9px;border-radius:11px}
.info{margin-top:12px;padding-top:12px}p{font-size:15px}h1{font-size:20px}
}
@media(max-width:410px){.instruction{font-size:12px;max-width:90px;text-align:right}.choices button,#play{padding-inline:9px}#play::before{display:none}}
@media(max-width:355px){.arrows button{width:29px;height:29px}.brand{font-size:17px}.brand span{font-size:12px}.choices button,#play{padding-inline:7px}}
</style></head>
<body><main><header><div class="brand">
<svg viewBox="0 0 40 40" aria-hidden="true">
<defs><path id="petal" d="M20 20C9 13 12 2 17 1L20 4 23 1C28 2 31 13 20 20" fill="#e77455"/></defs>
<use href="#petal"/><use href="#petal" transform="rotate(72 20 20)"/><use href="#petal" transform="rotate(144 20 20)"/><use href="#petal" transform="rotate(216 20 20)"/><use href="#petal" transform="rotate(288 20 20)"/><circle cx="20" cy="20" r="4.7" fill="#ffd67c"/></svg>
Komorebi <span>Before &amp; after</span></div>
<div class="arrows"><button id="prev" aria-label="Previous view"><svg viewBox="0 0 24 24"><path d="m14 6-6 6 6 6"/></svg></button><button id="next" aria-label="Next view"><svg viewBox="0 0 24 24"><path d="m10 6 6 6-6 6"/></svg></button></div></header>
<div class="layout"><section><div id="stage" style="--at:50%">
<img alt="" id="fresh"><img alt="" id="old"><canvas id="wind" width="${w}" height="${h}" hidden></canvas>
<div id="pin"><div><svg viewBox="0 0 24 24"><path d="m8 7-5 5 5 5m8-10 5 5-5 5"/></svg></div></div>
<span id="then">Before</span><span id="after">Now</span>
<input id="split" type="range" min="0" max="100" value="50" aria-label="Compare views"></div>
<div class="controls"><div class="choices"><button id="oldView">Before</button><button id="both">Split</button><button id="newView">Now</button></div>
<button id="play" hidden>Play motion</button><span class="instruction">Drag across the picture</span></div>
</section><aside><nav id="menu" aria-label="Choose a detail"></nav>
<div class="info" aria-live="polite"><h1 id="title"></h1><p id="caption"></p></div></aside></div>
<video id="reel" playsinline muted preload="none" aria-hidden="true"></video></main>
<script>(${bind.toString()})(${JSON.stringify({ pairs, clip, w, h })})</script></body></html>`
}
