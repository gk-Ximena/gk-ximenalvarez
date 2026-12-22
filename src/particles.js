import { quipuLayout, morayLayout, caminoLayout, streetBox, CALLE_AR, rng } from './layout.js'
import { scrollToS } from './timeline.js'

const YO_AR = 1260 / 960
const CASA_AR = 1000 / 800
const NS = 10 // 0 loader · 1 retrato · 2 casa lejos · 3 casa · 4 quipu · 5 andenes · 6 calle (Perú) · 7 Langara · 8 camino (próximo paso) · 9 yo
const BASE = [[238,234,226],[238,234,226],[238,234,226],[234,224,206],[196,150,110],[158,172,122],[190,200,196],[150,192,226],[240,194,123],[238,234,226]]
const ACCC = [[238,234,226],[238,234,226],[238,234,226],[234,224,206],[242,175,111],[240,194,123],[255,255,255],[240,194,123],[255,255,255],[240,194,123]]
const PAL = [[164,75,57],[240,194,123],[246,235,217],[117,119,80],[242,175,111]]
const CHAKANA = [
  [40,0],[60,0],[60,20],[70,20],[70,30],[80,30],[80,40],[100,40],
  [100,60],[80,60],[80,70],[70,70],[70,80],[60,80],[60,100],
  [40,100],[40,80],[30,80],[30,70],[20,70],[20,60],[0,60],
  [0,40],[20,40],[20,30],[30,30],[30,20],[40,20],
]

const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v))
const ease = (t) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2)

function sampleChakana() {
  const S = 220
  const c = document.createElement('canvas')
  c.width = c.height = S
  const g = c.getContext('2d')
  g.strokeStyle = '#fff'
  g.fillStyle = '#fff'
  g.lineJoin = 'round'
  const path = (k) => {
    g.beginPath()
    CHAKANA.forEach(([x, y], i) => {
      const px = S / 2 + ((x - 50) * k * (S - 20)) / 100
      const py = S / 2 + ((y - 50) * k * (S - 20)) / 100
      i ? g.lineTo(px, py) : g.moveTo(px, py)
    })
    g.closePath()
    g.stroke()
  }
  g.lineWidth = 2.4
  path(1)
  g.lineWidth = 1.6
  path(0.72)
  g.beginPath(); g.arc(S / 2, S / 2, 20, 0, Math.PI * 2); g.lineWidth = 2; g.stroke()
  g.beginPath(); g.arc(S / 2, S / 2, 4, 0, Math.PI * 2); g.fill()
  const d = g.getImageData(0, 0, S, S).data
  const pts = []
  for (let y = 0; y < S; y++) for (let x = 0; x < S; x++) if (d[(y * S + x) * 4 + 3] > 120) pts.push([x / S, y / S])
  return pts
}

function loadInk(src, thr = 0.42) {
  return new Promise((resolve, reject) => {
    const img = new Image()
    img.onload = () => {
      const W = img.naturalWidth, H = img.naturalHeight
      const c = document.createElement('canvas')
      c.width = W; c.height = H
      const g = c.getContext('2d', { willReadFrequently: true })
      g.drawImage(img, 0, 0)
      const d = g.getImageData(0, 0, W, H).data
      const pts = []
      for (let y = 0; y < H; y++)
        for (let x = 0; x < W; x++) {
          const v = 1 - d[(y * W + x) * 4] / 255
          if (v > thr) pts.push([x / W, y / H, v, d[(y * W + x) * 4 + 1] / 255])
        }
      resolve(pts)
    }
    img.onerror = reject
    img.src = src
  })
}

export function createEngine(canvas, { imgSrc, yoSrc, casaSrc, caminoSrc, calleSrc, logoSrc, nSkills = 10, nProjects = 7, onProgress, onIntro, onUnlock, onStage, reduced }) {
  const ctx = canvas.getContext('2d')
  const mobile = window.innerWidth < 700
  const N0 = mobile ? 3800 : 7000       // partículas de base (todas las escenas)
  const NX = mobile ? 9500 : 19000      // partículas extra: solo para el retrato (escena 1)
  const N = N0 + NX
  let w = 0, h = 0, dpr = 1
  const X = new Float32Array(N), Y = new Float32Array(N)
  const OX = new Float32Array(N), OY = new Float32Array(N)
  const VX = new Float32Array(N), VY = new Float32Array(N)
  const SX = new Float32Array(N), SY = new Float32Array(N)
  const ANG = new Float32Array(N), DEL = new Float32Array(N), SZ = new Float32Array(N)
  const BKT = new Uint8Array(N), ACC = new Uint8Array(N)
  const T = Array.from({ length: NS }, () => [new Float32Array(N), new Float32Array(N)])
  const ACCS = Array.from({ length: NS }, () => new Uint8Array(N))
  const PCOL = new Uint8Array(N), PCOLQ = new Uint8Array(N)
  const DA = Array.from({ length: 5 }, () => new Float32Array(N).fill(0.4))
  let door = null, vpM = null
  const TH = new Float32Array(N), XR = new Float32Array(N)
  for (let i = 0; i < N; i++) XR[i] = Math.random()
  let parx = 0, pary = 0
  const RF = new Float32Array(N), AJ = new Float32Array(N)
  for (let i = 0; i < N; i++) { RF[i] = 0.45 + Math.random() * 1.1; AJ[i] = (Math.random() - 0.5) * 1.1 }
  for (let i = 0; i < N; i++) TH[i] = Math.random()
  const SI = new Float32Array(N), CI = new Float32Array(N), SJ = new Float32Array(N), CJ = new Float32Array(N)
  for (let i = 0; i < N; i++) { SI[i] = Math.sin(i); CI[i] = Math.cos(i); SJ[i] = Math.sin(i * 1.3); CJ[i] = Math.cos(i * 1.3) }
  const LST = Array.from({ length: 9 }, () => new Int32Array(N)), LN = new Int32Array(9)
  let qual = 1, ema = 0.016, qAcc = 0
  const R = rng(1234)
  for (let i = 0; i < N; i++) {
    ANG[i] = R() * Math.PI * 2
    DEL[i] = R()
    SZ[i] = R()
    BKT[i] = R() < 0.25 ? 0 : R() < 0.5 ? 1 : 2
  }
  const pick = new Float32Array(N)
  for (let i = 0; i < N; i++) pick[i] = R()

  let chak = null, inkYo = null, inkCasa = null, inkCalle = null
  let imgReady = false, logoReady = false, logoAR = 0
  let raf = 0, last = 0, t0 = 0, dead = false
  let phase = 'load' // load → hold → intro → scroll
  let phaseT = 0
  let sSm = 0
  let f = 0
  let ptr = { x: -9999, y: -9999, on: false }
  let scrollP = 0
  let lastReportedS = -1, lastG = -1
  let gS = 0, gF = 1, ga = 1 // gS: avance por la puerta (0..1) · gF: cuánto se juntan los puntos · ga: opacidad
  const GATE = 0.11

  function build() {
    if (!chak) return
    const cx = w / 2, cy = h / 2
    // 0 · logo (tumi) — o chakana si no carga
    if (logoAR) {
      const hh = Math.min(h * (mobile ? 0.66 : 0.8), (w * 0.8) / logoAR)
      const ww = hh * logoAR
      for (let i = 0; i < N0; i++) {
        const p = chak[Math.floor(pick[i] * chak.length)]
        T[0][0][i] = cx + (p[0] - 0.5) * ww + (R() - 0.5) * 1.2
        T[0][1][i] = cy + (p[1] - 0.5) * hh + (R() - 0.5) * 1.2
      }
    } else {
      const size = Math.min(w, h) * (mobile ? 0.42 : 0.34)
      for (let i = 0; i < N0; i++) {
        const p = chak[Math.floor(pick[i] * chak.length)]
        T[0][0][i] = cx + (p[0] - 0.5) * size * 1.1 + (R() - 0.5) * 1.2
        T[0][1][i] = cy + (p[1] - 0.5) * size * 1.1 + (R() - 0.5) * 1.2
      }
    }
    // 1 · retrato mío
    if (inkYo) {
      const ww = mobile ? w * 1.12 : Math.min(w * 0.9, h * 0.8 * YO_AR)
      const hh = ww / YO_AR
      // más puntos en la cara (ojos, lentes) para que se defina mejor
      const fy = inkYo.filter((q) => q[0] > 0.2 && q[0] < 0.74 && q[1] > 0.02 && q[1] < 0.66)
      for (let i = 0; i < N; i++) {
        const p = R() < 0.55 && fy.length ? fy[Math.floor(R() * fy.length)] : inkYo[Math.floor(R() * inkYo.length)]
        DA[1][i] = p[3]
        T[1][0][i] = cx + (p[0] - 0.5) * ww + (R() - 0.5) * 0.8
        T[1][1][i] = cy + h * (mobile ? -0.1 : -0.03) + (p[1] - 0.5) * hh + (R() - 0.5) * 0.8
      }
    }
    // 3 · casa de piedra inca con el quipucamayoc
    {
      // wide screens: the house sits a bit higher so the caption below it stays clear
      const wide = w >= 1000
      // phone and split screen: a smaller house, higher up, so the caption never covers it
      const split = !mobile && !wide && window.matchMedia?.('(pointer: fine)').matches
      const hh = Math.min(h * (mobile ? 0.39 : split ? 0.46 : wide ? 0.64 : 0.78), (w * 0.94) / CASA_AR)
      const ww = hh * CASA_AR
      const oy = mobile ? h * 0.36 : split ? h * 0.38 : cy - h * (wide ? 0.11 : 0.03)
      door = { x: cx, y: oy + (0.72 - 0.5) * hh }
      if (inkCasa) {
        const pp = inkCasa.filter((q) => q[0] > 0.4 && q[0] < 0.6 && q[1] > 0.58 && q[1] < 0.9)
        for (let i = 0; i < N; i++) {
          const p = R() < 0.4 && pp.length ? pp[Math.floor(R() * pp.length)] : inkCasa[Math.floor(R() * inkCasa.length)]
          DA[3][i] = p[3]
          T[3][0][i] = cx + (p[0] - 0.5) * ww + (R() - 0.5) * 0.7
          T[3][1][i] = oy + (p[1] - 0.5) * hh + (R() - 0.5) * 0.7
          // 2 · la misma casa, muy lejos: escalada hacia la puerta (punto de fuga)
          T[2][0][i] = door.x + (T[3][0][i] - door.x) * 0.1
          T[2][1][i] = door.y + (T[3][1][i] - door.y) * 0.1
          DA[2][i] = p[3]
        }
      }
    }
    buildQuipu()
    buildMoray()
    buildStreet()
    buildLangara()
    buildFireworks()
    buildDust()
    for (const s of [0, 7, 8]) for (let i = N0; i < N; i++) { const j = i % N0; T[s][0][i] = T[s][0][j]; T[s][1][i] = T[s][1][j]; ACCS[s][i] = ACCS[s][j] }
  }

  function buildQuipu() {
    const L = quipuLayout(w, h, typeof nSkills === 'function' ? nSkills(w) : nSkills)
    const q = T[4]
    ACCS[4].fill(0)
    const pickCol = () => { const r = R(); return r < 0.3 ? 3 : r < 0.52 ? 1 : r < 0.74 ? 0 : r < 0.94 ? 4 : 2 }
    let k = 0
    // cordón principal: dos hebras trenzadas, combado, con extremos de flecos
    const mainCount = Math.floor(N * 0.07)
    for (; k < mainCount; k++) {
      const u = R(), sd = R() < 0.5 ? -1 : 1
      q[0][k] = L.top.x0 + (L.top.x1 - L.top.x0) * u
      q[1][k] = L.top.y + Math.sin(u * Math.PI) * 10 + sd * Math.sin(u * 150) * 2.4 + (R() - 0.5) * 1.2
      PCOLQ[k] = 1
    }
    const tassel = Math.floor(N * 0.012)
    for (let e = 0; e < 2; e++) {
      const x0 = e ? L.top.x1 : L.top.x0
      for (let j = 0; j < tassel && k < N; j++, k++) {
        const t = R()
        q[0][k] = x0 + (e ? 1 : -1) * (2 + t * 16) + (R() - 0.5) * 7 * t
        q[1][k] = L.top.y + 4 + t * 30 + (R() - 0.5) * 3
        PCOLQ[k] = 1
      }
    }
    const allCords = [...L.cords.map((c) => ({ ...c, skill: true })), ...L.deco.map((c) => ({ ...c, skill: false }))]
    allCords.forEach((c) => { c.col = pickCol() })
    const knotsAll = []
    allCords.forEach((c) => c.knots.forEach((kn) => knotsAll.push({ x: c.x, y: kn.y, skill: !!kn.skill, col: c.col })))
    const knotBudget = Math.floor(N * 0.3)
    const wSum = knotsAll.reduce((a, b) => a + (b.skill ? 3 : 1), 0)
    for (const kn of knotsAll) {
      const cnt = Math.floor((knotBudget * (kn.skill ? 3 : 1)) / wSum)
      const rad = kn.skill ? 8 : 3.6
      for (let j = 0; j < cnt && k < N; j++, k++) {
        const a = R() * Math.PI * 2, rr = Math.sqrt(R()) * rad
        q[0][k] = kn.x + Math.cos(a) * rr * 0.85
        q[1][k] = kn.y + Math.sin(a) * rr * 1.1
        PCOLQ[k] = kn.col
        if (kn.skill) ACCS[4][k] = 1
      }
    }
    // cordones colgantes retorcidos (dos hebras entrelazadas)
    const wts = allCords.map((c) => c.len * (c.skill ? 1 : 0.55))
    const tot = wts.reduce((a, b) => a + b, 0)
    for (; k < N; k++) {
      let u = R() * tot, ci = 0
      for (; ci < allCords.length - 1; ci++) { if (u < wts[ci]) break; u -= wts[ci] }
      const c = allCords[ci]
      const y = c.y0 + R() * c.len
      const sd = R() < 0.5 ? 0 : Math.PI
      q[0][k] = c.x + Math.sin(y * 0.42 + sd) * (c.skill ? 2 : 1.4) + (R() - 0.5) * 1.1
      q[1][k] = y
      PCOLQ[k] = c.col
    }
  }

  function buildMoray() {
    const M = morayLayout(w, h, nProjects)
    vpM = { x: M.cx, y: M.cy }
    const q = T[5]
    ACCS[5].fill(0)
    let k = 0
    // una papa (tubérculo irregular con puntos) por proyecto
    for (const p of M.potatoes) {
      const rot = p.seed
      for (let j = 0; j < 200 && k < N0; j++, k++) {
        const f = R() * Math.PI * 2
        const rr = p.s * (1 + 0.16 * Math.sin(3 * f + p.seed) + 0.1 * Math.sin(5 * f + p.seed * 2))
        const u = R() < 0.35 ? 1 : Math.sqrt(R())
        const lx = Math.cos(f) * rr * u * 1.3, ly = Math.sin(f) * rr * u * 0.85
        q[0][k] = p.x + lx * Math.cos(rot) - ly * Math.sin(rot)
        q[1][k] = p.y + lx * Math.sin(rot) + ly * Math.cos(rot)
        ACCS[5][k] = 1
      }
    }
    const tot = M.rings.reduce((a, r) => a + r.rx, 0)
    for (; k < N; k++) {
      let u = R() * tot, ri = 0
      for (; ri < M.rings.length - 1; ri++) { if (u < M.rings[ri].rx) break; u -= M.rings[ri].rx }
      const r = M.rings[ri]
      const inn = ri > 0 ? M.rings[ri - 1] : { rx: r.rx * 0.7, cy: r.cy + r.rx * 0.05 }
      const kd = R()
      let x, y
      if (kd < 0.22) { const a = R() * Math.PI * 2; x = r.cx + Math.cos(a) * r.rx; y = r.cy + Math.sin(a) * r.ry }
      else if (kd < 0.46) { const a = R() * Math.PI; x = r.cx + Math.cos(a) * r.rx; y = r.cy + Math.sin(a) * r.ry + r.wall }
      else if (kd < 0.68) { const a = R() * Math.PI; x = r.cx + Math.cos(a) * r.rx; y = r.cy + Math.sin(a) * r.ry + R() * r.wall }
      else {
        const f = 0.5
        const rxf = r.rx + (inn.rx - r.rx) * f, cyf = r.cy + (inn.cy - r.cy) * f
        const a = R() * Math.PI * 2
        x = r.cx + Math.cos(a) * rxf; y = cyf + Math.sin(a) * rxf * 0.48
      }
      q[0][k] = x + (R() - 0.5) * 1.2; q[1][k] = y + (R() - 0.5) * 1.2
    }
  }

  const NB = 6
  const FWB = new Uint8Array(N0), FWX = new Float32Array(N0), FWY = new Float32Array(N0), FWD = new Float32Array(N0)
  function buildFireworks() {
    // fuegos artificiales: cada partícula pertenece a una explosión; el destino es la explosión completa
    ACCS[8].fill(0)
    const q = T[8]
    const C = mobile
      ? [[.25,.2],[.74,.16],[.5,.34],[.2,.46],[.78,.44],[.5,.12]]
      : [[.5,.22],[.72,.14],[.86,.34],[.62,.46],[.42,.4],[.78,.58]]
    const Rr = Math.min(w, h) * (mobile ? 0.17 : 0.2)
    for (let i = 0; i < N0; i++) {
      const b = i % NB
      const cx = C[b][0] * w, cy = C[b][1] * h
      const ang = R() * Math.PI * 2
      const shell = R() < 0.72
      const r = Rr * (shell ? 0.86 + R() * 0.16 : 0.15 + R() * 0.7) * (0.8 + (b % 3) * 0.12)
      FWB[i] = b; FWX[i] = cx; FWY[i] = cy; FWD[i] = r
      q[0][i] = cx + Math.cos(ang) * r
      q[1][i] = cy + Math.sin(ang) * r
    }
  }

  function buildStreet() {
    ACCS[6].fill(0)
    if (!inkCalle) { for (let i = 0; i < N; i++) { T[6][0][i] = w / 2; T[6][1][i] = h / 2 } return }
    const B = streetBox(w, h)
    for (let i = 0; i < N; i++) {
      const p = inkCalle[Math.floor(pick[i] * inkCalle.length)]
      T[6][0][i] = B.x0 + p[0] * B.ww + (R() - 0.5) * 0.7
      T[6][1][i] = B.y0 + p[1] * B.hh + (R() - 0.5) * 0.7
    }
  }

  function buildLangara() {
    // wordmark de Langara College hecho de puntos (texto sobre un canvas aparte)
    ACCS[7].fill(0)
    const S = 1200, Hh = 520
    const c = document.createElement('canvas'); c.width = S; c.height = Hh
    const g = c.getContext('2d', { willReadFrequently: true })
    g.fillStyle = '#fff'; g.textAlign = 'center'; g.textBaseline = 'middle'
    g.font = '800 270px "Trebuchet MS", "Segoe UI", Arial, sans-serif'
    g.fillText('Langara', S / 2, 200)
    g.font = '600 112px "Trebuchet MS", "Segoe UI", Arial, sans-serif'
    if ('letterSpacing' in g) g.letterSpacing = '26px'
    g.fillText('COLLEGE', S / 2 + 10, 400)
    g.fillRect(S / 2 - 330, 468, 660, 8)
    const d = g.getImageData(0, 0, S, Hh).data
    const pts = []
    for (let y = 0; y < Hh; y += 2) for (let x = 0; x < S; x += 2) if (d[(y * S + x) * 4 + 3] > 120) pts.push([x / S, y / Hh])
    const ww = mobile ? w * 0.7 : Math.min(w * 0.46, h * 0.95), hh = ww * Hh / S
    for (let i = 0; i < N0; i++) {
      const p = pts[Math.floor(pick[i] * pts.length)]
      T[7][0][i] = (mobile ? w * 0.6 : w * 0.68) + (p[0] - 0.5) * ww + (R() - 0.5) * 1.1
      T[7][1][i] = h * (mobile ? 0.32 : 0.42) + (p[1] - 0.5) * hh + (R() - 0.5) * 1.1
    }
  }

  function buildDust() {
    // final: el mismo retrato del inicio, a la izquierda; el texto va a la derecha
    const q = T[9]
    if (!inkYo) { for (let i = 0; i < N; i++) { q[0][i] = R() * w; q[1][i] = R() * h } return }
    // tablet held upright or split screen: portrait on top, text below (measured, so they never touch)
    const fine = window.matchMedia?.('(pointer: fine)').matches
    const stacked = mobile || h > w || (w < 1000 && fine)
    const wide = !stacked && w >= 900, left = 150, right = w * 0.52 - 30
    let ww = mobile ? w * 1.12 : wide ? Math.min(right - left, h * 0.9 * YO_AR) : Math.min(w * 0.52, h * 0.95 * YO_AR)
    let cx = mobile ? w / 2 : wide ? (left + right) / 2 : w * 0.31, cy = mobile ? h * 0.3 : h * 0.52
    if (stacked) {
      const text = document.querySelector('.meText')?.getBoundingClientRect().top || h * 0.6
      const top = mobile ? 96 : 80, bottom = text - (mobile ? 20 : 36)
      ww = Math.min(w * (mobile ? 0.9 : 0.8), Math.max(150, bottom - top) * YO_AR)
      cx = w / 2
      cy = bottom - ww / YO_AR / 2
    }
    const hh = ww / YO_AR
    const fy = inkYo.filter((q2) => q2[0] > 0.2 && q2[0] < 0.74 && q2[1] > 0.02 && q2[1] < 0.66)
    for (let i = 0; i < N; i++) {
      const p = R() < 0.55 && fy.length ? fy[Math.floor(R() * fy.length)] : inkYo[Math.floor(R() * inkYo.length)]
      q[0][i] = cx + (p[0] - 0.5) * ww + (R() - 0.5) * 0.8
      q[1][i] = cy + (p[1] - 0.5) * hh + (R() - 0.5) * 0.8
    }
  }

  function resize() {
    dpr = Math.min(window.devicePixelRatio || 1, 2)
    w = window.innerWidth; h = window.innerHeight
    canvas.width = Math.floor(w * dpr); canvas.height = Math.floor(h * dpr)
    canvas.style.width = w + 'px'; canvas.style.height = h + 'px'
        // extras: en las demás escenas repiten posiciones de las partículas base
    for (const s of [0, 5, 6, 7, 8]) for (let i = N0; i < N; i++) { const j = i % N0; T[s][0][i] = T[s][0][j]; T[s][1][i] = T[s][1][j]; ACCS[s][i] = ACCS[s][j] }
    for (let i = N0; i < N; i++) PCOL[i] = i % 5
    for (let i = 0; i < N; i++) { SX[i] = R() * w; SY[i] = R() * h }
    build()
    
  }

  function pos(i, s, out) {
    // posición base de la partícula i en la etapa continua s (0..2)
    let a = Math.min(Math.floor(s), NS - 2), t = s - a
    if (s >= NS - 1) { a = NS - 2; t = 1 }
    const ax0 = T[a][0][i], ay0 = T[a][1][i]
    let ax = ax0, ay = ay0
    if (a === 0 && f < 1) {
      const fe = ease(clamp((f - DEL[i] * 0.45) / 0.55))
      ax = SX[i] + (ax0 - SX[i]) * fe
      ay = SY[i] + (ay0 - SY[i]) * fe
    }
    const bx = T[a + 1][0][i], by = T[a + 1][1][i]
    const ti = a === 2 ? clamp((t - DEL[i] * 0.12) / 0.88) : clamp((t - DEL[i] * 0.35) / 0.65)
    const e = ease(ti)
    const sb = Math.sin(Math.PI * ti)
    const mx = ax + (bx - ax) * e, my = ay + (by - ay) * e
    if (a === 1) {
      // viaje atrás en el tiempo: los puntos giran en espiral alrededor del centro
      const th = sb * (1.7 + SZ[i] * 1.2), c = Math.cos(th), sn = Math.sin(th)
      const dx = mx - w / 2, dy = my - h / 2
      out[0] = w / 2 + dx * c - dy * sn + Math.cos(ANG[i]) * sb * 18
      out[1] = h / 2 + dx * sn + dy * c + Math.sin(ANG[i]) * sb * 18
    } else if (a === 4 && vpM) {
      // del quipu a una nube, luego las terrazas pequeñas a lo lejos (4.69) y por fin se acercan
      const k = mobile ? 0.3 : 0.24
      const fx = w / 2 + (bx - vpM.x) * k, fy = h * 0.6 + (by - vpM.y) * k
      if (t < 0.7) {
        const u = ease(clamp((t - DEL[i] * 0.12) / 0.56)), bb = Math.sin(Math.PI * u) * Math.min(w, h) * (0.1 + 0.25 * SZ[i])
        const an = ANG[i] + performance.now() * 0.00025 // la nube se mueve despacio
        out[0] = ax + (fx - ax) * u + Math.cos(an) * bb
        out[1] = ay + (fy - ay) * u + Math.sin(an) * bb * 0.7
      } else {
        const u = ease(clamp((t - 0.71 - DEL[i] * 0.05) / 0.24))
        out[0] = fx + (bx - fx) * u; out[1] = fy + (by - fy) * u
      }
    } else if (a === 2) {
      // la casa se acerca desde el punto de fuga: sin dispersión
      out[0] = mx; out[1] = my
    } else {
      const burst = sb * Math.min(w, h) * (0.12 + 0.34 * SZ[i])
      out[0] = mx + Math.cos(ANG[i]) * burst
      out[1] = my + Math.sin(ANG[i]) * burst
    }
  }

  const tmp = [0, 0]
  function frame(now) {
    if (dead) return
    raf = requestAnimationFrame(frame)
    const rawDt = (now - last) / 1000 || 0.016
    const dt = Math.min(0.05, rawDt)
    // calidad adaptativa: si el equipo va lento, se muestran menos puntos extra (sin tocar los esenciales)
    ema += (Math.min(rawDt, 0.2) - ema) * 0.06; qAcc += dt
    if (qAcc > 1) { qAcc = 0; if (ema > 0.075 && qual > 0.5) qual -= 0.1; else if (ema < 0.04 && qual < 1) qual = Math.min(1, qual + 0.1) } // solo en equipos muy lentos
    last = now
    const time = (now - t0) / 1000

    // ── fases ──
    phaseT += dt
    let sTarget = sSm
    if (phase === 'load') {
      const fr = clamp((phaseT - 0.15) / 2.2)
      f = Math.min(fr, imgReady && logoReady ? 1 : 0.9)
      onProgress && onProgress(Math.round(f * 100))
      if (f >= 1) { phase = 'hold'; phaseT = 0 }
      sSm = 0
    } else if (phase === 'hold') {
      f = 1
      if (phaseT > 0.7) { phase = 'intro'; phaseT = 0; onIntro && onIntro() }
    } else if (phase === 'intro') {
      const ti = clamp(phaseT / 1.4)
      sSm = 0; gF = 1 - ease(ti); ga = 1 - ti
      if (ti >= 1) { sSm = 1; gF = 0; ga = 0; gS = 0; phase = 'gate'; phaseT = 0 }
    } else if (phase === 'gate') {
      // la animación de la ventana ocurre sola (sin scroll)
      const gt = clamp((phaseT - 0.35) / 1.7)
      gS = gt < 0.5 ? 2 * gt * gt : 1 - Math.pow(-2 * gt + 2, 2) / 2
      gF = clamp((gS - 0.5) / 0.5); ga = clamp(gF * 1.8)
      sSm = 1
      if (gt >= 1) { gS = 1; gF = 1; ga = 1; phase = 'scroll'; onUnlock && onUnlock() }
    } else {
      gS = 1; gF = 1; ga = 1
      sTarget = scrollToS(scrollP)
      sSm += (sTarget - sSm) * (1 - Math.exp(-dt * 4.2))
    }
    if (Math.abs(sSm - lastReportedS) > 0.004 || Math.abs(gS - lastG) > 0.004) { lastReportedS = sSm; lastG = gS; onStage && onStage(sSm, phase, gS) }

    // ── dibujo ──
    ctx.setTransform(1, 0, 0, 1, 0, 0)
    ctx.clearRect(0, 0, canvas.width, canvas.height)
    ctx.scale(dpr, dpr)

    const si = Math.min(Math.floor(sSm), NS - 2), st = sSm - si
    const mix = (A, B) => A.map((v, i) => Math.round(v + (B[i] - v) * st))
    const bc = mix(BASE[si], BASE[si + 1]), ac = mix(ACCC[si], ACCC[si + 1])
    const base = `rgb(${bc})`, accent = `rgb(${ac})`
    const accScene = Math.round(sSm)
    const wk = clamp((sSm - 7.7) * 3) * clamp((8.35 - sSm) * 3)
    const accentK = clamp((sSm - 3.5) * 2)
    const cw = 0
    // color gradual: casi blanco al inicio, más tono de logo conforme avanzan las escenas
    const qk = clamp(1.8 - Math.abs(sSm - 4) * 3.2) // quipu: cordones de color
    const tf = Math.max(cw, qk * 0.92, wk, (0.03 + clamp((sSm - 1) / 7.3) * 0.5) * (1 - clamp((sSm - 8.5) / 0.4)))

    const pw = sSm < 0.9 ? 0 : clamp((3.4 - sSm) * 2.5)
    const da = Math.min(Math.floor(sSm), 3), dt2 = clamp(sSm - da), DA0 = DA[da], DA1 = DA[da + 1]
    const exW = Math.max(clamp((sSm - 0.6) * 4) * clamp((6.55 - sSm) * 4), clamp((sSm - 8.4) * 4))
    const tx = ptr.on ? (ptr.x / w - 0.5) * 2 : Math.sin(time * 0.45) * 0.55
    const ty = ptr.on ? (ptr.y / h - 0.5) * 1.2 : Math.cos(time * 0.33) * 0.25
    parx += (tx - parx) * 0.05; pary += (ty - pary) * 0.05
    const R2 = (mobile ? 70 : 110) ** 2
    const fz = (Math.sin(time * 0.6) * 0.5 + 0.5)
    const exQ = exW * qual
    const ba = time * 0.9, bb = time * 0.8, sba = Math.sin(ba), cba = Math.cos(ba), sbb = Math.sin(bb), cbb = Math.cos(bb)
    for (let i = 0; i < N; i++) {
      if (i >= N0 && XR[i] > exQ) continue
      pos(i, sSm, tmp)
      if (wk > 0 && i < N0) {
        // cada explosión se abre desde su centro, se detiene, cae un poco y vuelve a empezar
        const ph = (time * 0.38 + FWB[i] / NB) % 1
        const kk = 1 - Math.pow(1 - clamp(ph / 0.55), 3)
        const k2 = 1 + (kk - 1) * wk
        tmp[0] = FWX[i] + (tmp[0] - FWX[i]) * k2
        tmp[1] = FWY[i] + (tmp[1] - FWY[i]) * k2 + (ph > 0.55 ? (ph - 0.55) * (ph - 0.55) * 90 * wk : 0)
      }
      if (gF < 1) {
        const fe = ease(clamp((gF - DEL[i] * 0.45) / 0.55))
        tmp[0] = SX[i] + (tmp[0] - SX[i]) * fe
        tmp[1] = SY[i] + (tmp[1] - SY[i]) * fe
      }
      // respiración sutil
      const dv = pw > 0 ? DA0[i] + (DA1[i] - DA0[i]) * dt2 : 0.4
      const bx = tmp[0] + (sba * CI[i] + cba * SI[i]) * 0.35 * (1 + fz) + parx * (dv - 0.4) * 36 * pw
      const by = tmp[1] + (cbb * CJ[i] - sbb * SJ[i]) * 0.35 * (1 + fz) + pary * (dv - 0.4) * 20 * pw
      // repulsión del cursor / dedo sobre el offset (muelle)
      const cxp = bx + OX[i], cyp = by + OY[i]
      if (ptr.on) {
        const dx = cxp - ptr.x, dy = cyp - ptr.y, d2 = dx * dx + dy * dy
        if (d2 < R2 && d2 > 0.01) {
          const d = Math.sqrt(d2), k = (1 - d / Math.sqrt(R2)) * 2.6 * RF[i], an = AJ[i]
          const ca = Math.cos(an), sa = Math.sin(an), ux = dx / d, uy = dy / d
          VX[i] += (ux * ca - uy * sa) * k; VY[i] += (ux * sa + uy * ca) * k
        }
      }
      VX[i] += -OX[i] * 0.05; VY[i] += -OY[i] * 0.05
      VX[i] *= 0.87; VY[i] *= 0.87
      OX[i] += VX[i]; OY[i] += VY[i]
      X[i] = bx + OX[i]; Y[i] = by + OY[i]
    }

    const sz = 1.15
    const alphas = [0.5, 0.75, 1]
    const accArr = ACCS[Math.min(NS - 1, Math.max(4, accScene))]
    const accOn = accentK > 0.01 && accScene >= 4 && accScene <= 5
    const useQ = qk > 0.5
    LN.fill(0)
    const dustK = 0, thin = 1 - 0.72 * dustK, gaD = ga * (1 - 0.4 * dustK)
    for (let i = 0; i < N; i++) {
      if (i >= N0 && XR[i] > exQ) continue
      if (dustK > 0 && XR[i] > thin) continue
      const isAcc = accOn && accArr[i] === 1
      if (TH[i] < tf) { const c = 3 + (useQ ? PCOLQ[i] : PCOL[i]); LST[c][LN[c]++] = i }
      else if (!isAcc) { const c = BKT[i]; LST[c][LN[c]++] = i }
      if (isAcc) LST[8][LN[8]++] = i
    }
    const dgl = (c, color, alpha, plus, mul) => {
      const n = LN[c]; if (!n) return
      ctx.globalAlpha = alpha; ctx.fillStyle = color
      const L = LST[c]
      for (let j = 0; j < n; j++) {
        const i = L[j]
        const s2 = i >= N0 ? 0.95 + SZ[i] * 0.6 : sz + plus + SZ[i] * mul
        ctx.fillRect(X[i] - s2 / 2, Y[i] - s2 / 2, s2, s2)
      }
    }
    for (let b = 0; b < 3; b++) dgl(b, base, alphas[b] * gaD, 0, 0.9)
    if (tf > 0.01) for (let c = 0; c < 5; c++) dgl(3 + c, `rgb(${PAL[c]})`, (0.55 + 0.4 * cw) * gaD, 0.6, 0.9)
    if (accOn) dgl(8, accent, (0.5 + 0.5 * accentK) * (1 - cw) * ga, 0, 1.1)
    const strk = door && sSm > 2 && sSm < 3 ? [door, Math.sin(Math.PI * clamp(sSm - 2))] : vpM && sSm > 4.72 && sSm < 5 ? [vpM, Math.sin(Math.PI * clamp((sSm - 4.72) / 0.28))] : null
    if (strk) {
      const dr = strk[0], sbk = strk[1]
      if (sbk > 0.08) {
        const r = 1 - 0.3 * sbk
        ctx.globalAlpha = 0.34 * sbk * ga
        ctx.strokeStyle = base
        ctx.lineWidth = 0.9
        ctx.beginPath()
        for (let i = 0; i < N; i += 2) {
          if (i >= N0 && XR[i] > exQ) continue
          ctx.moveTo(X[i], Y[i])
          ctx.lineTo(dr.x + (X[i] - dr.x) * r, dr.y + (Y[i] - dr.y) * r)
        }
        ctx.stroke()
      }
    }
    ctx.globalAlpha = 1
  }

  async function init() {
    chak = sampleChakana()
    resize()
    let pend = 2
    const done = () => { if (--pend <= 0) imgReady = true; build() }
    loadInk(yoSrc).then((pts) => { inkYo = pts; done() }).catch(done)
    loadInk(casaSrc).then((pts) => { inkCasa = pts; done() }).catch(done)
    if (calleSrc) loadInk(calleSrc).then((pts) => { inkCalle = pts; build() }).catch(() => {})
    if (logoSrc) {
      loadInk(logoSrc, 0.5)
        .then((pts) => { chak = pts; logoAR = 520 / 800; logoReady = true; build() })
        .catch(() => { logoReady = true })
    } else logoReady = true
    t0 = performance.now(); last = t0
    if (reduced) { phase = 'scroll'; sSm = 1; f = 1; gS = 1; gF = 1; ga = 1; onUnlock && onUnlock(); onIntro && onIntro() }
    raf = requestAnimationFrame(frame)
  }
  init()

  const onMove = (e) => { ptr.x = e.clientX; ptr.y = e.clientY; ptr.on = true }
  const onLeave = () => { ptr.on = false }
  window.addEventListener('pointermove', onMove, { passive: true })
  window.addEventListener('pointerdown', onMove, { passive: true })
  window.addEventListener('pointerup', (e) => { if (e.pointerType === 'touch') onLeave() }, { passive: true })
  document.addEventListener('pointerleave', onLeave)
  window.addEventListener('resize', resize)

  return {
    setScroll: (p) => { scrollP = p },
    pointerLeave: onLeave,
    destroy() {
      dead = true
      cancelAnimationFrame(raf)
      window.removeEventListener('pointermove', onMove)
      window.removeEventListener('pointerdown', onMove)
      document.removeEventListener('pointerleave', onLeave)
      window.removeEventListener('resize', resize)
    },
  }
}
