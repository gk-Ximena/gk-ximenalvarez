// Utilidades compartidas entre el motor de partículas y la UI (etiquetas del quipu).

export function rng(seed) {
  let a = seed >>> 0
  return () => {
    a |= 0; a = (a + 0x6d2b79f5) | 0
    let t = Math.imul(a ^ (a >>> 15), 1 | a)
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

// Posiciones del quipu (en px de pantalla) para un viewport w×h con n habilidades.
export function quipuLayout(w, h, n) {
  const r = rng(77)
  const mobile = w < 700
  // split screen (narrow window with a mouse): no side menu there, so the cords can spread out
  const split = !mobile && w < 1000 && typeof window !== 'undefined' && window.matchMedia?.('(pointer: fine)').matches
  const padX = mobile ? w * 0.09 : w * (split ? 0.075 : 0.14)
  const top = { x0: padX, x1: w - padX, y: h * 0.17 }
  const span = top.x1 - top.x0
  const cords = []
  for (let i = 0; i < n; i++) {
    const x = top.x0 + (span * (i + 0.5)) / n
    const y0 = top.y + Math.sin((x / w) * Math.PI) * 10
    // phone and split screen: shorter cords, so they end above the caption
    const len = mobile ? h * ((h < 690 ? 0.24 : 0.27) + r() * 0.12) : split ? h * (0.28 + r() * 0.16) : h * (0.36 + r() * 0.26)
    const skillY = y0 + len * ((mobile ? 0.14 : 0.3) + ((mobile ? 0.84 : 0.55) * ((i * (mobile || split ? 4 : 5)) % 7)) / 6) // escalonado: etiquetas vecinas no se pisan
    const knots = [{ y: skillY, skill: true, idx: i }]
    const extra = 1 + Math.floor(r() * 2)
    for (let k = 0; k < extra; k++) {
      knots.push({ y: y0 + len * (0.12 + r() * 0.8), skill: false })
    }
    cords.push({ x, y0, len, knots })
  }
  // cordones finos decorativos (no llevan etiqueta), como en un quipu real
  const r2 = rng(91)
  const deco = []
  const nd = mobile ? 14 : 30
  for (let i = 0; i < nd; i++) {
    const x = top.x0 + span * ((i + 0.25 + r2() * 0.5) / nd)
    const y0 = top.y + Math.sin((x / w) * Math.PI) * 10
    const len = h * (0.14 + r2() * 0.3)
    const knots = []
    const kn = 2 + Math.floor(r2() * 4)
    for (let k = 0; k < kn; k++) knots.push({ y: y0 + len * (0.15 + r2() * 0.8) })
    deco.push({ x, y0, len, knots })
  }
  return { top, cords, deco, mobile }
}


// ── Camino (Qhapaq Ñan) ──
const bez = (p, t) => {
  const u = 1 - t
  return [
    u * u * u * p[0][0] + 3 * u * u * t * p[1][0] + 3 * u * t * t * p[2][0] + t * t * t * p[3][0],
    u * u * u * p[0][1] + 3 * u * u * t * p[1][1] + 3 * u * t * t * p[2][1] + t * t * t * p[3][1],
  ]
}
export function caminoLayout(w, h, n = 4) {
  const mobile = w < 700
  const P = mobile
    ? [[w * 0.1, h * 0.88], [w * 0.62, h * 0.9], [w * 0.05, h * 0.58], [w * 0.5, h * 0.36]]
    : [[w * 0.08, h * 0.88], [w * 0.4, h * 0.96], [w * 0.1, h * 0.5], [w * 0.36, h * 0.3]]
  const hh = mobile ? Math.min(h * 0.62, w * 1.05) : Math.min(h * 0.8, w * 0.5)
  const ww = hh * (489 / 503)
  const sketch = { cx: mobile ? w * 0.5 : w * 0.6, cy: mobile ? h * 0.42 : h * 0.5, ww, hh }
  const stops = []
  for (let i = 0; i < n; i++) {
    const t = [0.07, 0.36, 0.66, 0.95][i] ?? i / (n - 1)
    const [x, y] = bez(P, t)
    stops.push({ i, t, x, y })
  }
  return { P, at: (t) => bez(P, t), stops, sketch, mobile }
}

// ── Terrazas circulares (estilo Moray) con una papa por proyecto ──
export function morayLayout(w, h, np, nr = 3) {
  const mobile = w < 1000 // ventana estrecha o partida: anfiteatro arriba, panel abajo
  // desktop: the info card sits on the left (170px + its width); the terraces take the room to its right
  const panelRight = 170 + Math.min(330, w * 0.3)
  const phone = w < 700
  const R = mobile ? Math.min(w * 0.44, h * (phone ? 0.23 : 0.28)) : Math.min(w * 0.3, h * 0.5, (w - panelRight - 70) / 2)
  const cx = mobile ? w / 2 : Math.max(w * 0.62, panelRight + R + 40)
  const cy = mobile ? h * (phone ? 0.27 : 0.3) : h * 0.55
  const rings = []
  for (let i = 0; i < nr; i++) {
    const rx = R * (0.3 + (0.7 * (i + 1)) / nr)
    const ry = rx * 0.48
    const ycen = cy + (R - rx) * 0.32
    rings.push({ i, rx, ry, cx, cy: ycen, wall: 6 + 12 * (rx / R) })
  }
  // reparto de papas: las más antiguas en el anillo interior, alternando lados para que las etiquetas no choquen
  const slots = [[0.3], [0.72], [0.2], [0.55], [0.12], [0.46], [0.82]]
  const ringOf = [0, 0, 1, 1, 2, 2, 2]
  const angOf = [1.25, 0.2, 0.85, 1.7, 1.1, 0.45, 1.9]
  void slots
  const potatoes = []
  for (let i = 0; i < np; i++) {
    const r = rings[Math.min(nr - 1, ringOf[i % 7])]
    const a = Math.PI * angOf[i % 7]
    const rxm = r.rx * 0.9
    potatoes.push({
      i,
      x: r.cx + Math.cos(a) * rxm,
      y: r.cy + Math.sin(a) * rxm * 0.48 + (Math.sin(a) > 0 ? r.wall * 0.4 : 0),
      s: (mobile ? 7 : 11) + (mobile ? 4 : 7) * (r.rx / R),
      seed: i * 1.7 + 0.3,
    })
  }
  return { rings, potatoes, cx, cy, R, mobile }
}

// ── Calle con el letrero (escena del camino): caja de la foto de puntos en pantalla ──
export const CALLE_AR = 1000 / 1333
export function streetBox(w, h) {
  const mobile = w < 700
  const ww = mobile ? w * 1.75 : Math.min(w * 0.62, h * 1.4 * CALLE_AR)
  const hh = ww / CALLE_AR
  // desktop: el poste queda en x≈42%; la foto se agranda y se recorta arriba/abajo (el letrero queda a ~24% de la altura)
  const x0 = mobile ? w * 0.22 - ww * 0.522 : w * 0.42 - ww * 0.522
  const y0 = Math.min(0, h * (mobile ? 0.19 : 0.24) - hh * 0.235)
  const py = y0 + hh * 0.235
  return { x0, y0, ww, hh, mobile, pole: { x: x0 + ww * 0.522, top: mobile ? py + 28 : Math.max(y0 + hh * 0.1, 0), bottom: Math.min(y0 + hh, mobile ? h * 0.8 : h) }, plate: { x: x0 + ww * 0.522, y: py, w: mobile ? 150 : Math.min(ww * 0.34, 300), h: mobile ? 56 : Math.min(hh * 0.07, 84) } }
}
