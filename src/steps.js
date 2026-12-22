// Quick scroll, flick or arrow key = one step. A slow scroll or finger drag moves the
// animation with you; when you stop, it glides on to the step you were heading to.
import { scrollToS } from './timeline.js'

// 1 Hello · 1.5 My story · 2 Further back · 3 Quipucamayoc · 3.5 Look closer · 4 Quipu · 4.35 Skills grow
// 4.69 Terraces far away
// 5 Terraces · 5.5 Road · 6 Peru · 7 Langara · 8 Next step · 8.5 Behind the code · 9 Me
export const STOPS = [1, 1.5, 2, 3, 3.5, 4, 4.35, 4.69, 5, 5.5, 6, 7, 8, 8.5, 9]

// scroll position (0..1) where the animation is exactly at stage s
function toP(s) {
  if (s <= 1) return 0
  if (s >= 9) return 1
  let lo = 0, hi = 1
  for (let i = 0; i < 40; i++) {
    const m = (lo + hi) / 2
    if (scrollToS(m) < s - 1e-4) lo = m
    else hi = m
  }
  return hi
}

const max = () => document.body.scrollHeight - window.innerHeight
const currentS = () => scrollToS(max() > 0 ? window.scrollY / max() : 0)
const locked = () => document.documentElement.classList.contains('locked')
const reading = () => document.documentElement.classList.contains('reading') // a case study is open on top

const FAST = 50       // a wheel event this big (mouse notch, quick swipe) jumps a whole step
const SETTLE = 900    // ms of rest before a half-finished slow scroll completes itself
const FLICK = 0.35    // finger speed (px per ms) that counts as a flick

// a screen can take a swipe for itself (the phone drawings) before the story moves on
export const gate = { fn: null }

// Phones work differently: one swipe, short or long, is exactly one step (nothing follows the finger)
const isPhone = () => Math.min(window.innerWidth, window.innerHeight) < 501 || window.innerWidth < 701
const SWIPE = 24      // px a finger must travel to count as a swipe
const REST = 550      // ms after a phone step starts during which another swipe is ignored

const below = (s) => [...STOPS].reverse().find((x) => x < s - 0.02) ?? 1
const above = (s) => STOPS.find((x) => x > s + 0.02) ?? 9
const clamp = (v, a, b) => Math.min(b, Math.max(a, v))

export function createStepper() {
  let raf = 0, busy = false, lastWheel = 0, idle = 0, settle = 0, target = 1
  let wheel = null // the current wheel gesture
  let stepped = 0  // when the last phone step began
  let drag = null  // the current finger drag

  const show = (s) => window.scrollTo(0, toP(s) * max())

  function stop() {
    cancelAnimationFrame(raf)
    clearTimeout(settle)
    busy = false
  }

  function goTo(s, pace = 1) {
    stop()
    const from = currentS(), t0 = performance.now()
    const ms = Math.min(2200, 700 + Math.abs(s - from) * 800) * pace
    busy = true
    target = s
    const tick = (now) => {
      const t = clamp((now - t0) / ms, 0, 1)
      const e = t < 0.5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2
      show(t < 1 ? from + (s - from) * e : s)
      if (t < 1) raf = requestAnimationFrame(tick)
      else busy = false
    }
    raf = requestAnimationFrame(tick)
  }

  function step(dir) {
    if (busy || locked()) return
    if (gate.fn?.(dir, target)) return
    const s = currentS()
    goTo(dir > 0 ? above(s) : below(s))
  }

  const onWheel = (e) => {
    if (reading()) return
    if (e.ctrlKey) return // pinch zoom
    e.preventDefault()
    if (locked()) return
    const d = e.deltaY * (e.deltaMode === 1 ? 40 : 1)
    if (!d) return
    const fresh = e.timeStamp - lastWheel > 220
    lastWheel = e.timeStamp
    if (fresh || !wheel) wheel = { done: false }
    // a trackpad keeps sending events after you let go: ignore the rest of a finished gesture
    if (wheel.done || busy) { wheel.done = true; return }
    const dir = Math.sign(d)
    if (Math.abs(d) >= FAST) { wheel.done = true; step(dir); return }
    // slow scroll: move the animation by the same amount
    clearTimeout(settle)
    if (wheel.s == null) {
      wheel.s = currentS()
      wheel.lo = below(wheel.s)
      wheel.hi = above(wheel.s)
    }
    wheel.s = clamp(wheel.s + (d * (wheel.hi - wheel.lo)) / (window.innerHeight * 0.9), wheel.lo, wheel.hi)
    target = wheel.s
    show(wheel.s)
    const end = dir > 0 ? wheel.hi : wheel.lo
    if (wheel.s === end) { wheel.done = true; target = end }
    else settle = setTimeout(() => goTo(end), SETTLE)
  }

  const onKey = (e) => {
    if (reading()) return
    if (e.target.closest?.('button, a, input, textarea')) if (e.key === ' ') return
    const dir = e.key === 'ArrowDown' || e.key === 'PageDown' || (e.key === ' ' && !e.shiftKey) ? 1
      : e.key === 'ArrowUp' || e.key === 'PageUp' || (e.key === ' ' && e.shiftKey) ? -1 : 0
    if (dir) { e.preventDefault(); step(dir) }
    else if (e.key === 'Home' || e.key === 'End') { e.preventDefault(); if (!locked()) goTo(e.key === 'Home' ? 1 : 9) }
  }
  const onTouchStart = (e) => {
    if (reading()) return
    drag = null
    if (e.touches.length !== 1 || locked()) return
    const py = e.touches[0].clientY
    if (isPhone()) { drag = { phone: true, y0: py, y: py, moved: false }; return }
    stop() // a finger on the screen takes over from any glide
    const y = e.touches[0].clientY, s = currentS()
    drag = { y0: y, y, t: e.timeStamp, v: 0, s0: s, s, lo: below(s), hi: above(s), moved: false }
  }
  const onTouchMove = (e) => {
    if (reading()) return // let the case study page scroll with the finger
    if (e.touches.length !== 1) return
    e.preventDefault()
    if (!drag) return
    const y = e.touches[0].clientY, dy = drag.y0 - y
    if (drag.phone) { drag.y = y; return }
    if (!drag.moved && Math.abs(dy) < 8) return
    drag.moved = true
    drag.v = (drag.y - y) / Math.max(1, e.timeStamp - drag.t)
    drag.y = y
    drag.t = e.timeStamp
    const span = dy > 0 ? drag.hi - drag.s0 : drag.s0 - drag.lo
    drag.s = clamp(drag.s0 + (dy / (window.innerHeight * 0.6)) * span, drag.lo, drag.hi)
    show(drag.s)
  }
  const onTouchEnd = (e) => {
    const g = drag
    drag = null
    if (!g) return
    if (g.phone) {
      const dy = g.y0 - (e.changedTouches?.[0]?.clientY ?? g.y)
      if (Math.abs(dy) < SWIPE || e.timeStamp - stepped < REST) return
      stepped = e.timeStamp
      // always counted from the step you are on (or gliding to), so one swipe can never skip a scene
      const dir = Math.sign(dy)
      if (gate.fn?.(dir, target)) return
      goTo(dir > 0 ? above(target) : below(target), 1.2)
      return
    }
    if (!g.moved) { // a tap: finish any glide that the finger interrupted
      if (Math.abs(g.s0 - target) > 0.02) goTo(target)
      return
    }
    const dy = g.y0 - g.y
    const flick = e.timeStamp - g.t < 90 && Math.abs(g.v) > FLICK
    const dir = flick ? Math.sign(g.v) : Math.sign(dy)
    const end = dir > 0 ? g.hi : g.lo
    const done = Math.abs(end - g.s0) < 0.001 ? 1 : Math.abs(g.s - g.s0) / Math.abs(end - g.s0)
    goTo(flick || done > 0.25 ? end : dir > 0 ? g.lo : g.hi)
  }
  // dragging the scrollbar: settle on the closest stop
  const onScroll = () => {
    clearTimeout(idle)
    idle = setTimeout(() => {
      if (busy || drag || (wheel && !wheel.done) || locked()) return
      const s = currentS()
      const near = STOPS.reduce((a, b) => (Math.abs(b - s) < Math.abs(a - s) ? b : a))
      if (Math.abs(near - s) > 0.05) goTo(near)
    }, 400)
  }
  // keep the same step when the window changes size
  const onResize = () => { if (!busy && !locked()) window.scrollTo(0, toP(target) * max()) }

  window.addEventListener('wheel', onWheel, { passive: false })
  window.addEventListener('keydown', onKey)
  window.addEventListener('touchstart', onTouchStart, { passive: true })
  window.addEventListener('touchmove', onTouchMove, { passive: false })
  window.addEventListener('touchend', onTouchEnd, { passive: true })
  window.addEventListener('touchcancel', onTouchEnd, { passive: true })
  window.addEventListener('scroll', onScroll, { passive: true })
  window.addEventListener('resize', onResize)

  return {
    goTo,
    destroy() {
      stop()
      clearTimeout(idle)
      window.removeEventListener('wheel', onWheel)
      window.removeEventListener('keydown', onKey)
      window.removeEventListener('touchstart', onTouchStart)
      window.removeEventListener('touchmove', onTouchMove)
      window.removeEventListener('touchend', onTouchEnd)
      window.removeEventListener('touchcancel', onTouchEnd)
      window.removeEventListener('scroll', onScroll)
      window.removeEventListener('resize', onResize)
    },
  }
}
