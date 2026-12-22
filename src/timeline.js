// Mapa scroll ⇄ etapa. Etapas: 1 retrato · 2 ñusta · 3 casa · 4 quipu · 5 andenes · 6 camino · 7 yo
// Cada tramo (1→2, 2→3, …) tiene un peso: los primeros duran más para que se lea el texto.
export const WEIGHTS = [2.1, 1.9, 1.3, 1.9, 1, 1, 1.15, 1.15]
const TOTAL = WEIGHTS.reduce((a, b) => a + b, 0)
const CUM = WEIGHTS.reduce((acc, w, i) => { acc.push((acc[i] || 0) + w); return acc }, [0])
export const SCROLL_VH = 1500

const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v))
const sm = (t) => t * t * (3 - 2 * t)
const mix = (t) => 0.55 * t + 0.45 * sm(t) // casi lineal: el texto del medio dura más

export function scrollToS(p) {
  const u = clamp(p) * TOTAL
  let seg = 0
  while (seg < WEIGHTS.length - 1 && u >= CUM[seg + 1]) seg++
  const local = (u - CUM[seg]) / WEIGHTS[seg]
  return 1 + seg + mix(clamp((local - 0.08) / 0.84))
}

// posición de scroll (0..1) que deja la etapa entera s centrada en su pausa
export function sToScroll(s) {
  if (s <= 1) return 0
  if (s >= 9) return 1
  const seg = s - 2 // tramo que termina en s
  return (CUM[seg] + WEIGHTS[seg] * 0.96) / TOTAL
}
