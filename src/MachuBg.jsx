import { useEffect, useRef } from 'react'
import { rng, fbm } from './noise.js'

// Paisaje de Machu Picchu dibujado a "lápiz" (rayado + puntos), irregular y sin simetría.
// Se pinta dos veces con la misma geometría: en grises muy oscuros (boceto) y en color.
// El color aparece con el scroll (--s en CSS). Todo es original; la foto solo fue referencia.
const VW = 1600, VH = 900
const SC = 1.2

const hex = (h) => [parseInt(h.slice(1, 3), 16), parseInt(h.slice(3, 5), 16), parseInt(h.slice(5, 7), 16)]
const rgba = (h, a) => { const c = hex(h); return `rgba(${c[0]},${c[1]},${c[2]},${a})` }

function displace(pts, rough, depth, rnd) {
  let p = pts
  for (let d = 0; d < depth; d++) {
    const out = [p[0]]
    for (let i = 0; i < p.length - 1; i++) {
      const [x0, y0] = p[i], [x1, y1] = p[i + 1]
      const len = Math.hypot(x1 - x0, y1 - y0) || 1
      const nx = -(y1 - y0) / len, ny = (x1 - x0) / len
      const off = (rnd() - 0.5) * len * rough
      out.push([(x0 + x1) / 2 + nx * off, (y0 + y1) / 2 + ny * off], [x1, y1])
    }
    p = out
  }
  return p
}
function pathOf(pts, bottom) {
  const p = new Path2D()
  p.moveTo(pts[0][0], pts[0][1])
  for (let i = 1; i < pts.length; i++) p.lineTo(pts[i][0], pts[i][1])
  if (bottom != null) { p.lineTo(pts[pts.length - 1][0], bottom); p.lineTo(pts[0][0], bottom) }
  p.closePath()
  return p
}
const bboxOf = (pts, bottom) => {
  let x0 = 1e9, y0 = 1e9, x1 = -1e9, y1 = -1e9
  for (const [x, y] of pts) { x0 = Math.min(x0, x); y0 = Math.min(y0, y); x1 = Math.max(x1, x); y1 = Math.max(y1, y) }
  return [x0, y0, x1, bottom != null ? bottom : y1]
}

function buildLayers(rnd) {
  const L = []
  const seed = 5
  // —— montañas ——
  const far = displace([[-60, 440], [200, 385], [450, 425], [720, 368], [1000, 338], [1300, 372], [1660, 340]], 0.5, 5, rnd)
  L.push({ pts: far, bottom: 900, g: { fill: '#2d343a', light: '#9aa2a8', dark: '#000000' }, c: { fill: '#6f8f9a', light: '#a9c2c9', dark: '#43616b' }, hatchN: 1800, hm: 2.6, len: [6, 18], ang: () => 1.1, shade: (x, y) => 0.45 + fbm(x / 80, y / 40, seed) * 0.4, edge: 0 })

  const range = displace([[-60, 405], [60, 352], [180, 302], [300, 287], [420, 322], [500, 385], [565, 445], [625, 368], [700, 305], [800, 272], [900, 250], [1000, 226], [1090, 246], [1180, 217], [1290, 234], [1400, 207], [1500, 252], [1660, 312]], 0.55, 5, rnd)
  L.push({ pts: range, bottom: 900, g: { fill: '#252c31', light: '#a0a8ae', dark: '#000000' }, c: { fill: '#4a7078', light: '#8fb5b8', dark: '#244045' }, hatchN: 4200, hm: 2.6, len: [10, 30], ang: (x, y) => (x < 700 ? 1.15 : 1.9) + (fbm(x / 120, y / 90, seed + 1) - 0.5) * 0.8, shade: (x, y) => 0.5 + (fbm(x / 60, y / 50, seed + 2) - 0.5) * 0.9 + (700 - x) / 4000, edge: 0 })

  const hu = displace([[420, 690], [452, 560], [498, 450], [556, 362], [612, 300], [668, 250], [714, 222], [747, 204], [772, 224], [806, 266], [852, 304], [912, 352], [990, 405], [1100, 456], [1222, 503], [1360, 560], [1480, 622], [1660, 700]], 0.34, 5, rnd)
  L.push({ pts: hu, bottom: 900, g: { grad: ['#1b2024', '#08090a'], light: '#98a0a6', dark: '#000000' }, c: { grad: ['#5f8650', '#1e382b'], light: '#a3d07e', dark: '#0e2218' }, hatchN: 9000, len: [14, 46],
    ang: (x, y) => (x < 748 + (y - 205) * 0.13 ? 1.5 + (fbm(x / 50, y / 80, seed + 3) - 0.5) * 0.6 : 1.2 + (fbm(x / 40, y / 60, seed + 4) - 0.5) * 0.7),
    shade: (x, y) => { const edge = 748 + (y - 205) * 0.13; const n = fbm(x / 26, y / 40, seed + 5); return x < edge ? 0.55 + n * 0.4 : 0.1 + n * 0.28 }, edge: 0 })

  const hill = displace([[-60, 780], [80, 650], [200, 548], [320, 478], [405, 505], [468, 575], [520, 690], [570, 800]], 0.45, 5, rnd)
  L.push({ pts: hill, bottom: 900, g: { fill: '#090b0c', light: '#5a6166', dark: '#000000' }, c: { fill: '#587f43', light: '#98c46a', dark: '#2a4a24' }, hatchN: 3000, len: [8, 26], ang: (x, y) => 1.0 + (fbm(x / 70, y / 60, seed + 6) - 0.5) * 0.9, shade: (x, y) => 0.4 + fbm(x / 45, y / 45, seed + 7) * 0.5 + (300 - x) / 2000, edge: 0, key: 'hill' })
  return L
}

function paintHatch(ctx, mode, L, rnd) {
  const pal = L[mode]
  const [x0, y0, x1, y1] = L.bbox
  const n = L.hatchN
  for (let i = 0; i < n; i++) {
    const x = x0 + rnd() * (x1 - x0), y = y0 + rnd() * (y1 - y0)
    const s = Math.max(0, Math.min(1, L.shade(x, y)))
    const a = L.ang(x, y) + (rnd() - 0.5) * 0.45
    const hm = L.hm || 1
    const len = L.len[0] + rnd() * (L.len[1] - L.len[0])
    ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x + Math.cos(a) * len, y + Math.sin(a) * len)
    if (s > 0.5) { ctx.strokeStyle = rgba(pal.light, (0.03 + (s - 0.45) * 0.28) * hm); ctx.lineWidth = 0.6 + rnd() * 0.4 }
    else { ctx.strokeStyle = rgba(pal.dark, 0.08 + (0.55 - s) * 0.5); ctx.lineWidth = 0.8 + rnd() * 0.7 }
    ctx.stroke()
  }
  // puntos (grafito)
  for (let i = 0; i < n * 0.8; i++) {
    const x = x0 + rnd() * (x1 - x0), y = y0 + rnd() * (y1 - y0)
    const s = L.shade(x, y)
    ctx.fillStyle = s > 0.5 ? rgba(pal.light, 0.12 + (s - 0.5) * 0.5) : rgba(pal.dark, 0.22)
    ctx.fillRect(x, y, 1.1, 1.1)
  }
}

function paintLayer(ctx, mode, L, rnd) {
  const pal = L[mode]
  ctx.save()
  ctx.clip(L.path)
  if (pal.grad) {
    const g = ctx.createLinearGradient(L.bbox[0], 0, L.bbox[2], 0)
    g.addColorStop(0.1, pal.grad[0]); g.addColorStop(0.72, pal.grad[1])
    ctx.fillStyle = g
  } else ctx.fillStyle = pal.fill
  ctx.fillRect(L.bbox[0] - 2, L.bbox[1] - 2, L.bbox[2] - L.bbox[0] + 4, L.bbox[3] - L.bbox[1] + 4)
  if (L.hatchN) paintHatch(ctx, mode, L, rnd)
  ctx.restore()
  // contorno a lápiz irregular en la cresta
  if (L.pts && L.edge) {
    ctx.save()
    ctx.strokeStyle = rgba(pal.light || '#ffffff', L.edge)
    ctx.lineWidth = 1.3; ctx.lineJoin = 'round'
    for (let k = 0; k < 2; k++) {
      ctx.beginPath()
      L.pts.forEach(([x, y], i) => { const px = x + (rnd() - 0.5) * 1.6, py = y + (rnd() - 0.5) * 1.6; i ? ctx.lineTo(px, py) : ctx.moveTo(px, py) })
      ctx.stroke()
    }
    ctx.restore()
  }
}

// andenes: franjas onduladas e irregulares dentro de una ladera
function terraces(ctx, mode, clipPath, x0, x1, yTop, yBot, rows, seed, rnd, flip) {
  const gray = mode === 'g'
  const top = gray ? '#13171a' : '#a4c864', alt = gray ? '#0f1214' : '#8fb857', riser = gray ? '#060708' : '#4d7b3f', light = gray ? '#6a7176' : '#d5ea9a'
  ctx.save(); ctx.clip(clipPath)
  const step = (yBot - yTop) / rows
  const curve = (k) => { const pts = []; for (let x = x0; x <= x1; x += 14) pts.push([x, yTop + k * step + (fbm(x / 90, k, seed) - 0.5) * 9 + (flip ? (x - x0) * 0.04 : -(x - x0) * 0.03)]); return pts }
  for (let k = 0; k < rows; k++) {
    const a = curve(k), b = curve(k + 1)
    ctx.beginPath(); a.forEach(([x, y], i) => (i ? ctx.lineTo(x, y) : ctx.moveTo(x, y))); for (let i = b.length - 1; i >= 0; i--) ctx.lineTo(b[i][0], b[i][1]); ctx.closePath()
    ctx.fillStyle = k % 2 ? alt : top; ctx.fill()
    // hierba / textura horizontal
    for (let i = 0; i < 260; i++) {
      const j = Math.floor(rnd() * a.length), t = rnd() * 0.8
      const x = a[j][0] + rnd() * 10, y = a[j][1] + (b[j][1] - a[j][1]) * t
      ctx.strokeStyle = rgba(light, gray ? 0.025 + rnd() * 0.05 : 0.1 + rnd() * 0.18); ctx.lineWidth = 0.8
      ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x + 4 + rnd() * 12, y + (rnd() - 0.5) * 1.5); ctx.stroke()
    }
    // muro de contención (contrahuella) irregular
    ctx.beginPath(); a.forEach(([x, y], i) => (i ? ctx.lineTo(x, y) : ctx.moveTo(x, y))); for (let i = a.length - 1; i >= 0; i--) ctx.lineTo(a[i][0], a[i][1] + step * 0.38 + (fbm(a[i][0] / 40, k, seed + 9) - 0.5) * 3); ctx.closePath()
    ctx.fillStyle = riser; ctx.fill()
    for (let i = 0; i < 70; i++) { // piedras del muro
      const j = Math.floor(rnd() * a.length)
      ctx.fillStyle = rgba(gray ? '#8a9196' : '#e4d6b4', gray ? 0.02 + rnd() * 0.04 : 0.12 + rnd() * 0.16)
      ctx.fillRect(a[j][0] + rnd() * 8, a[j][1] + rnd() * step * 0.34, 3 + rnd() * 7, 1.5 + rnd() * 2)
    }
  }
  ctx.restore()
}

// ruinas: muros irregulares (sin techo casi todos), ordenados por profundidad
function ruins(ctx, mode, list, rnd) {
  const gray = mode === 'g'
  const front = gray ? '#1b2024' : '#cdbd9c', side = gray ? '#0c0e10' : '#8f8064', topc = gray ? '#2b3135' : '#e0d3b4'
  const door = gray ? '#020303' : '#3b2f24', lite = gray ? '#a3aaaf' : '#f1e7cb', dk = gray ? '#000' : '#4b3f30'
  list.sort((a, b) => a.y - b.y)
  for (const r of list) {
    const { x, y, w, h, d } = r
    const j = () => (rnd() - 0.5) * 3
    // cara frontal con borde superior roto
    const topEdge = []
    const steps = 4 + Math.floor(rnd() * 3)
    for (let i = 0; i <= steps; i++) topEdge.push([x + (w * i) / steps + j(), y - h + (rnd() - 0.5) * h * 0.22])
    ctx.beginPath(); ctx.moveTo(x + j(), y + j()); topEdge.forEach(([px, py]) => ctx.lineTo(px, py)); ctx.lineTo(x + w + j(), y + j()); ctx.closePath()
    ctx.fillStyle = front; ctx.fill()
    // lateral oscuro
    ctx.beginPath(); ctx.moveTo(x + w, y); ctx.lineTo(x + w + d, y - d * 0.45); ctx.lineTo(x + w + d, y - h * 0.9 - d * 0.45); ctx.lineTo(topEdge[topEdge.length - 1][0], topEdge[topEdge.length - 1][1]); ctx.closePath()
    ctx.fillStyle = side; ctx.fill()
    // corona del muro
    ctx.beginPath(); ctx.moveTo(topEdge[0][0], topEdge[0][1]); topEdge.forEach(([px, py]) => ctx.lineTo(px, py)); ctx.lineTo(x + w + d, y - h * 0.9 - d * 0.45); ctx.lineTo(x + d, y - h * 0.9 - d * 0.45); ctx.closePath()
    ctx.fillStyle = topc; ctx.globalAlpha = 0.9; ctx.fill(); ctx.globalAlpha = 1
    // sillería inca: piedras irregulares por hiladas, con juntas oscuras
    const rows = 3 + Math.floor(h / 11)
    const rh = h / rows
    ctx.save(); ctx.beginPath(); ctx.moveTo(x, y); topEdge.forEach(([px, py]) => ctx.lineTo(px, py)); ctx.lineTo(x + w, y); ctx.closePath(); ctx.clip()
    for (let i = 0; i < rows; i++) {
      const yy = y - rh * (i + 1)
      let xx = x - rnd() * 8
      while (xx < x + w) {
        const sw = 7 + rnd() * 16
        ctx.fillStyle = rgba(rnd() < 0.5 ? lite : dk, gray ? 0.02 + rnd() * 0.05 : 0.1)
        ctx.fillRect(xx + 0.5, yy + 0.5, sw - 1, rh - 1)
        ctx.strokeStyle = rgba(dk, 0.55); ctx.lineWidth = 0.8
        ctx.strokeRect(xx, yy + (rnd() - 0.5), sw, rh)
        xx += sw
      }
    }
    ctx.restore()
    // vano (puerta o ventana trapezoidal inca)
    if (r.door) {
      const dw = w * (0.18 + rnd() * 0.1), dx = x + w * (0.25 + rnd() * 0.45), dh = h * (0.5 + rnd() * 0.25)
      ctx.beginPath(); ctx.moveTo(dx, y); ctx.lineTo(dx + dw * 0.12, y - dh); ctx.lineTo(dx + dw * 0.88, y - dh); ctx.lineTo(dx + dw, y); ctx.closePath(); ctx.fillStyle = door; ctx.fill()
    }
    if (r.roof) { // techo de paja oscuro (pocas casas)
      ctx.beginPath(); ctx.moveTo(x - 3, y - h + 2); ctx.lineTo(x + w / 2 + d * 0.3, y - h - w * 0.32); ctx.lineTo(x + w + d + 3, y - h - d * 0.45 + 2); ctx.lineTo(x + w + 3, y - h + 2); ctx.closePath()
      ctx.fillStyle = gray ? '#0a0c0d' : '#6b5638'; ctx.fill()
      for (let i = 0; i < 40; i++) { ctx.strokeStyle = rgba(gray ? '#7d858a' : '#b79c6c', 0.18); ctx.lineWidth = 0.7; const tx = x + rnd() * w, ty = y - h - rnd() * w * 0.28; ctx.beginPath(); ctx.moveTo(tx, ty); ctx.lineTo(tx + 3, ty + 9); ctx.stroke() }
    }
    // contorno a lápiz
    ctx.strokeStyle = rgba(gray ? '#cfd3d6' : '#3b3023', 0.07); ctx.lineWidth = 0.9
    ctx.beginPath(); ctx.moveTo(x, y); topEdge.forEach(([px, py]) => ctx.lineTo(px, py)); ctx.lineTo(x + w, y); ctx.stroke()
  }
}

function sky(ctx, mode, rnd) {
  const gray = mode === 'g'
  const g = ctx.createLinearGradient(0, 0, 0, 560)
  if (gray) { g.addColorStop(0, '#0a0c0e'); g.addColorStop(0.7, '#171b1e'); g.addColorStop(1, '#1f2428') } else { g.addColorStop(0, '#3f6e9c'); g.addColorStop(1, '#cdd9e2') }
  ctx.fillStyle = g; ctx.fillRect(0, 0, VW, VH)
  // nubes: manchas suaves + punteado
  for (let c = 0; c < 9; c++) {
    const cx = rnd() * VW, cy = 40 + rnd() * 230, w = 180 + rnd() * 280, h = 26 + rnd() * 40
    for (let k = 0; k < 14; k++) {
      const px = cx + (rnd() - 0.5) * w, py = cy + (rnd() - 0.5) * h
      const r = 30 + rnd() * 50
      const rg = ctx.createRadialGradient(px, py, 0, px, py, r)
      rg.addColorStop(0, gray ? 'rgba(160,168,176,.11)' : 'rgba(255,255,255,.35)'); rg.addColorStop(1, 'rgba(0,0,0,0)')
      ctx.fillStyle = rg; ctx.fillRect(px - r, py - r, r * 2, r * 2)
    }
    if (gray) for (let k = 0; k < 160; k++) { ctx.fillStyle = `rgba(170,178,185,${0.05 + rnd() * 0.1})`; ctx.fillRect(cx + (rnd() - 0.5) * w, cy + (rnd() - 0.5) * h, 1, 1) }
  }
}

function render(canvas, mode) {
  const rnd = rng(mode === 'g' ? 1234 : 1234) // misma geometría en ambos modos
  const ctx = canvas.getContext('2d')
  canvas.width = Math.floor(VW * SC); canvas.height = Math.floor(VH * SC)
  ctx.scale(SC, SC)
  sky(ctx, mode, rng(3))
  // geometría idéntica para gris y color (el generador se reinicia con la misma semilla)
  const geo = rng(42)
  const layers = buildLayers(geo)
  layers.forEach((l) => { l.path = pathOf(l.pts, l.bottom); l.bbox = bboxOf(l.pts, l.bottom) })
  const paint = rng(mode === 'g' ? 9 : 9)
  paintLayer(ctx, mode, layers[0], paint) // lejana
  paintLayer(ctx, mode, layers[1], paint) // cordillera
  paintLayer(ctx, mode, layers[2], paint) // Huayna Picchu
  paintLayer(ctx, mode, layers[3], paint) // loma izquierda
  // andenes izquierda (dentro de la loma) y derecha (ladera bajo el Huayna)
  terraces(ctx, mode, layers[3].path, -60, 560, 600, 900, 8, 11, rng(5), false)
  const slopeR = pathOf([[1000, 760], [1180, 668], [1400, 628], [1660, 640]], 900)
  paintLayerSolid(ctx, mode, slopeR)
  terraces(ctx, mode, slopeR, 960, 1660, 650, 900, 7, 21, rng(6), true)
  // plaza (pasto claro, borde irregular)
  const lp = []
  for (let a = 0; a < Math.PI * 2; a += 0.35) lp.push([560 + Math.cos(a) * (210 + fbm(a * 2, 1, 4) * 60), 742 + Math.sin(a) * (66 + fbm(a * 2, 5, 4) * 26)])
  ctx.save(); ctx.beginPath(); lp.forEach(([x, y], i) => (i ? ctx.lineTo(x, y) : ctx.moveTo(x, y))); ctx.closePath()
  ctx.fillStyle = mode === 'g' ? '#0f1214' : '#8fbd55'; ctx.fill(); ctx.clip()
  const pr = rng(14); for (let i = 0; i < 1300; i++) { ctx.strokeStyle = mode === 'g' ? `rgba(160,168,174,${0.015 + pr() * 0.04})` : `rgba(210,240,150,${0.1 + pr() * 0.2})`; ctx.lineWidth = 0.7; const x = 340 + pr() * 440, y = 660 + pr() * 170; ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x + 5 + pr() * 9, y + (pr() - 0.5) * 2); ctx.stroke() }
  ctx.restore()
  // ciudadela: irregular, agrupada, no simétrica
  const rr = rng(77), list = []
  const put = (x0, x1, y0, y1, n) => { for (let i = 0; i < n; i++) { const y = y0 + rr() * (y1 - y0); const sc = 0.55 + (y - 640) / 240; list.push({ x: x0 + rr() * (x1 - x0), y, w: (40 + rr() * 60) * sc, h: (18 + rr() * 34) * sc, d: (10 + rr() * 12) * sc, door: rr() < 0.65, roof: rr() < 0.1 }) } }
  put(380, 700, 676, 700, 6); put(60, 340, 765, 850, 9); put(770, 1180, 775, 870, 11); put(1020, 1320, 722, 760, 4); put(330, 520, 700, 730, 3)
  ruins(ctx, mode, list, rng(88))
  // primer plano oscuro con rocas
  const fg = displace([[-60, 868], [260, 860], [600, 878], [980, 862], [1300, 874], [1660, 864]], 0.3, 4, rng(31))
  ctx.save(); ctx.beginPath(); fg.forEach(([x, y], i) => (i ? ctx.lineTo(x, y) : ctx.moveTo(x, y))); ctx.lineTo(VW + 60, VH + 40); ctx.lineTo(-60, VH + 40); ctx.closePath()
  ctx.fillStyle = mode === 'g' ? '#050607' : '#2f4b29'; ctx.fill(); ctx.restore()
}

function paintLayerSolid(ctx, mode, path) {
  ctx.save(); ctx.fillStyle = mode === 'g' ? '#0b0d0f' : '#5d8a46'; ctx.fill(path); ctx.restore()
}

export default function MachuBg({ on }) {
  const g = useRef(null)
  useEffect(() => { render(g.current, 'g') }, [])
  return (
    <div className={'mb' + (on ? ' on' : '')} aria-hidden="true">
      <div className="mbi">
        <canvas ref={g} className="cg" />
      </div>
    </div>
  )
}
