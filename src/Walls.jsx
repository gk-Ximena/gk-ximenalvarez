import { useEffect, useRef } from 'react'

// Muros de piedra a los lados (la "ventana"), dibujados con puntos como las partículas.
// Textura procedural: piedras poligonales (Worley) + ruido, iluminadas, y luego "punteadas".
function hash(ix, iy, seed) {
  let h = (ix * 374761393 + iy * 668265263 + seed * 2246822519) | 0
  h = (h ^ (h >>> 13)) * 1274126177 | 0
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296
}
function vnoise(x, y, seed) {
  const x0 = Math.floor(x), y0 = Math.floor(y), fx = x - x0, fy = y - y0
  const sx = fx * fx * (3 - 2 * fx), sy = fy * fy * (3 - 2 * fy)
  const a = hash(x0, y0, seed), b = hash(x0 + 1, y0, seed), c = hash(x0, y0 + 1, seed), d = hash(x0 + 1, y0 + 1, seed)
  return a + (b - a) * sx + (c - a) * sy + (a - b - c + d) * sx * sy
}
const fbm = (x, y, seed) => vnoise(x, y, seed) * 0.55 + vnoise(x * 2.1, y * 2.1, seed + 3) * 0.3 + vnoise(x * 4.3, y * 4.3, seed + 7) * 0.15

function worley(x, y, cs, seed) {
  const cx = Math.floor(x / cs), cy = Math.floor(y / cs)
  let d1 = 1e9, d2 = 1e9, id = 0
  for (let j = -1; j <= 1; j++) for (let i = -1; i <= 1; i++) {
    const gx = cx + i, gy = cy + j
    const px = (gx + 0.15 + hash(gx, gy, seed) * 0.7) * cs, py = (gy + 0.15 + hash(gx, gy, seed + 11) * 0.7) * cs
    const d = Math.hypot(px - x, py - y)
    if (d < d1) { d2 = d1; d1 = d; id = hash(gx, gy, seed + 29) } else if (d < d2) d2 = d
  }
  return [d1, d2, id]
}

// borde irregular de la abertura (x de la arista para cada y), en [0,1] del ancho del muro
function edgeFn(seed, lo, hi) {
  // sillería natural: piedras de tamaño parecido pero irregulares (no pulidas):
  // alturas y salientes similares con variación pequeña, esquinas desiguales y contorno ondulado
  const rows = []
  let y = -40 - hash(1, 1, seed) * 70
  const base = lo + (hi - lo) * 0.62
  for (let k = 0; y < 4000; k++) {
    const h = 88 + hash(k, 3, seed) * 38
    rows.push({
      y0: y, h,
      ext: base + (hi - lo) * (hash(k, 5, seed) - 0.5) * 0.3,
      len: 150 + hash(k, 8, seed) * 70,
      rt: 9 + hash(k, 21, seed) * 20, rb: 9 + hash(k, 22, seed) * 20,
      lean: (hash(k, 23, seed) - 0.5) * 16, ph: hash(k, 24, seed) * 40
    })
    y += h * (0.94 + hash(k, 26, seed) * 0.1)
  }
  const rowAt = (yy) => { for (const r of rows) if (yy >= r.y0 && yy < r.y0 + r.h) return r; return rows[0] }
  const f = (yy) => {
    const r = rowAt(yy)
    const t = (yy - r.y0) / r.h
    let e = r.ext + r.lean * (t - 0.5) + (vnoise(yy / 14 + r.ph, seed, seed + 2) - 0.5) * 7
    const dt = yy - r.y0, db = r.y0 + r.h - yy
    if (dt < r.rt) e -= r.rt - Math.sqrt(Math.max(0, r.rt * r.rt - (r.rt - dt) * (r.rt - dt)))
    if (db < r.rb) e -= r.rb - Math.sqrt(Math.max(0, r.rb * r.rb - (r.rb - db) * (r.rb - db)))
    return e
  }
  const joint = (yy, dEdge) => {
    const r = rowAt(yy)
    const w = (vnoise(dEdge / 30 + r.ph, r.y0, seed + 4) - 0.5) * 7
    const dd = Math.min(Math.abs(yy - r.y0 - w), Math.abs(yy - (r.y0 + r.h) - w))
    return dd < 2.6 && dEdge < r.len
  }
  return { f, joint, rows }
}

function paint(canvas, wCss, hCss, seed, side) {
  const dpr = Math.min(window.devicePixelRatio || 1, 1.5)
  canvas.width = Math.floor(wCss * dpr); canvas.height = Math.floor(hCss * dpr)
  canvas.style.width = wCss + 'px'; canvas.style.height = hCss + 'px'
  const ctx = canvas.getContext('2d')
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0)
  ctx.clearRect(0, 0, wCss, hCss)
  const mobile = window.innerWidth < 700
  const cs = mobile ? 84 : 132
  const E = edgeFn(seed, wCss * 0.55, wCss * 0.98)
  const edge = E.f
  // mapa de alturas a media resolución
  const st = 2, gw = Math.ceil(wCss / st) + 2, gh = Math.ceil(hCss / st) + 2
  const hgt = new Float32Array(gw * gh), tone = new Float32Array(gw * gh)
  for (let j = 0; j < gh; j++) for (let i = 0; i < gw; i++) {
    const x = i * st, y = j * st
    const [d1, d2, id] = worley(x + fbm(x / 40, y / 40, seed) * 26, y + fbm(y / 40, x / 40, seed + 5) * 26, cs, seed)
    const e = d2 - d1
    const dome = Math.min(1, e / (cs * 0.22))
    const rough = fbm(x / 9, y / 9, seed + 13)
    hgt[j * gw + i] = Math.pow(dome, 0.7) * (0.8 + id * 0.25) + rough * 0.22
    tone[j * gw + i] = 0.3 + id * 0.55 + (rough - 0.5) * 0.35 - (e < 4.5 ? 0.6 : 0)
  }
  const rnd = (() => { let a = seed * 7919 + 13; return () => { a = (a * 1664525 + 1013904223) | 0; return ((a >>> 0) / 4294967296) } })()
  const area = wCss * hCss
  const count = Math.floor(area * (mobile ? 0.07 : 0.08))
  for (let n = 0; n < count; n++) {
    const x = rnd() * wCss, y = rnd() * hCss
    const ex = edge(y)
    const inside = side === 'left' ? x < ex : x > wCss - ex
    if (!inside) continue
    if (E.joint(y, side === 'left' ? ex - x : x - (wCss - ex))) continue
    const dEdge = side === 'left' ? ex - x : x - (wCss - ex)
    const i = Math.min(gw - 2, Math.floor(x / st)), j = Math.min(gh - 2, Math.floor(y / st))
    const gx = hgt[j * gw + i + 1] - hgt[j * gw + i - (i > 0 ? 1 : 0)]
    const gy = hgt[(j + 1) * gw + i] - hgt[(j - (j > 0 ? 1 : 0)) * gw + i]
    // luz desde arriba y desde la abertura (lado interior)
    const lx = side === 'left' ? 0.9 : -0.9
    let sh = tone[j * gw + i] * 0.6 + (gx * lx * -1 + gy * -1) * 7 + hgt[j * gw + i] * 0.4 - 0.05
    // sombra suave hacia el borde (profundidad del muro) y borde con luz
    sh *= 0.62 + 0.38 * Math.min(1, dEdge / 70)
    if (dEdge < 5) sh += 0.35
    sh = Math.max(0, Math.min(1, sh))
    if (rnd() > Math.pow(sh, 1.7)) continue
    const r = 0.6 + rnd() * 0.7 + sh * 0.55
    ctx.globalAlpha = 0.35 + sh * 0.6
    ctx.fillStyle = sh > 0.75 ? '#f0ece4' : '#d3cfc7'
    ctx.fillRect(x, y, r, r)
  }
  // línea de borde (puntos más densos) para definir la silueta
  ctx.globalAlpha = 0.9; ctx.fillStyle = '#f0ece4'
  for (let y = 0; y < hCss; y += 1.4) {
    const ex = edge(y) + (rnd() - 0.5) * 3
    const x = side === 'left' ? ex : wCss - ex
    ctx.fillRect(x, y, 1.3, 1.3)
    if (rnd() < 0.5) ctx.fillRect(x + (side === 'left' ? -3 : 3) * rnd(), y, 1, 1)
  }
  // tramos horizontales entre piedras (tapa de cada última piedra)
  for (let k = 0; k < E.rows.length - 1; k++) {
    const yb = E.rows[k].y0 + E.rows[k].h
    if (yb < 0 || yb > hCss) continue
    const xa = edge(yb - 0.5), xb = edge(yb + 0.5)
    for (let t = 0; t <= 1; t += 0.04) {
      const ex = Math.min(xa, xb) + Math.abs(xa - xb) * t
      const x = side === 'left' ? ex : wCss - ex
      ctx.fillRect(x, yb + (rnd() - 0.5) * 1.5, 1.2, 1.2)
    }
  }
  ctx.globalAlpha = 1
}

function WallCanvas({ seed, side, widthVw, min, max }) {
  const ref = useRef(null)
  useEffect(() => {
    const draw = () => {
      const w = Math.max(min, Math.min(max, window.innerWidth * widthVw))
      paint(ref.current, w, window.innerHeight, seed, side)
    }
    draw()
    let t
    const onR = () => { clearTimeout(t); t = setTimeout(draw, 200) }
    window.addEventListener('resize', onR)
    return () => { clearTimeout(t); window.removeEventListener('resize', onR) }
  }, [seed, side, widthVw, min, max])
  return <canvas ref={ref} className="rockc" />
}

export default function Walls({ on }) {
  return (
    <div className={'walls' + (on ? ' on' : '')} aria-hidden="true">
      <div className="wl"><WallCanvas seed={4} side="left" widthVw={0.36} min={130} max={680} /></div>
      <div className="wr"><WallCanvas seed={9} side="right" widthVw={0.46} min={170} max={860} /></div>
    </div>
  )
}
