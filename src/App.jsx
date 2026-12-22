import { useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react'
import { createEngine } from './particles.js'
import { quipuLayout, morayLayout, streetBox } from './layout.js'
import { profile, skills, activeSkills, alsoKnow, projects, journey, taglines, interludes, roadSteps } from './data.js'
import { SCROLL_VH } from './timeline.js'
import { createStepper, gate } from './steps.js'
import MachuBg from './MachuBg.jsx'
import Walls from './Walls.jsx'
import CaseStudy from './CaseStudy.jsx'
import { caseStudies } from './caseStudies.js'

const studyFromHash = () => {
  const id = window.location.hash.replace('#case/', '')
  return window.location.hash.startsWith('#case/') && caseStudies[id] ? id : null
}

const reducedMotion =
  typeof window !== 'undefined' && window.matchMedia?.('(prefers-reduced-motion: reduce)').matches

function useClock(tz) {
  const [t, setT] = useState('')
  useEffect(() => {
    const f = () => {
      try {
        setT(new Intl.DateTimeFormat('en-US', { hour: 'numeric', minute: '2-digit', timeZone: tz }).format(new Date()))
      } catch { setT('') }
    }
    f()
    const id = setInterval(f, 15000)
    return () => clearInterval(id)
  }, [tz])
  return t
}

function useViewport() {
  const [v, setV] = useState({ w: window.innerWidth, h: window.innerHeight })
  useLayoutEffect(() => {
    const f = () => setV({ w: window.innerWidth, h: window.innerHeight })
    window.addEventListener('resize', f)
    return () => window.removeEventListener('resize', f)
  }, [])
  return v
}

const SCENES = [
  { n: '01', name: 'Hello', s: 1 },
  { n: '02', name: 'Quipu', s: 4 },
  { n: '03', name: 'Terraces', s: 5 },
  { n: '04', name: 'Road', s: 6 },
  { n: '05', name: 'Me', s: 9 },
]

function Hud({ scene, simple, onToggleSimple, onGo, show }) {
  const clock = useClock(profile.timezone)
  const links = profile.links.filter((l) => l.url)
  return (
    <div className={'hud' + (show ? ' show' : '') + ' sc' + scene}>
      <div className="corner tl">
        <img className="mark" src="/logo-color.png" alt="" width="34" height="32" />
        <div>
          <div className="name">{profile.name}</div>
          <div className="mono dim">{profile.role}</div>
          {links.length > 0 && (
            <div className="mono dim links">
              {links.map((l, i) => (
                <span key={l.label}>
                  {i > 0 && ' · '}
                  <a href={l.url} target="_blank" rel="noreferrer">{l.label}</a>
                </span>
              ))}
            </div>
          )}
        </div>
      </div>
      <div className="corner tr mono">
        <div>{profile.location}</div>
        <div className="dim">{profile.origin}{clock && ` · ${clock}`}</div>
      </div>

      {!simple && (
        <nav className="side mono" aria-label="Scenes">
          {SCENES.map((s, i) => (
            <button
              key={s.n}
              className={'dot' + (scene === i ? ' on' : '')}
              onClick={() => onGo(s.s)}
              aria-label={s.name}
            >
              <span className="n">{s.n}</span>
              <span className="lbl">{s.name}</span>
            </button>
          ))}
        </nav>
      )}

      <div className="corner bl">
        <button className="mode mono" onClick={onToggleSimple}>
          <span className="sw" aria-hidden="true" />
          <span className="full">{simple ? 'View experience' : 'View simple version'}</span>
          <span className="short">{simple ? 'Full' : 'Simple'}</span>
        </button>
      </div>
      {!simple && (
        <div className="corner br mono">
          <span>{SCENES[scene].n} / 05</span> <span className="dim">{SCENES[scene].name}</span>
        </div>
      )}
    </div>
  )
}

function Labels({ vp, active }) {
  const list = useMemo(() => activeSkills(vp.w), [vp])
  const L = useMemo(() => quipuLayout(vp.w, vp.h, list.length), [vp, list])
  const [open, setOpen] = useState(null)
  useEffect(() => { if (!active) setOpen(null) }, [active])
  useEffect(() => { document.documentElement.classList.toggle('noteOpen', open != null); return () => document.documentElement.classList.remove('noteOpen') }, [open])
  return (
    <div className={'labels' + (active ? ' on' : '')}>
      {open != null && list[open] && (
        <div className="noteCard"><b>{list[open].name}</b><i>{list[open].note}</i></div>
      )}
      {L.cords.map((c) => {
        const kn = c.knots.find((k) => k.skill)
        const sk = list[kn.idx]
        const flip = c.x > vp.w * 0.72
        const isOpen = open === kn.idx
        return (
          <button
            key={kn.idx}
            className={'knot' + (flip ? ' flip' : '') + (isOpen ? ' open' : '') + (vp.w < 900 && kn.idx % 2 ? ' below' : '')}
            style={{ left: c.x, top: kn.y }}
            onPointerEnter={(e) => e.pointerType === 'mouse' && setOpen(kn.idx)}
            onPointerLeave={(e) => e.pointerType === 'mouse' && setOpen(null)}
            onPointerUp={(e) => { if (e.pointerType !== 'mouse') setOpen((o) => (o === kn.idx ? null : kn.idx)) }}
            onFocus={() => setOpen(kn.idx)}
            onBlur={() => setOpen(null)}
            onClick={(e) => { if (e.detail === 0) setOpen((o) => (o === kn.idx ? null : kn.idx)) }}
            aria-label={`${sk.name}: ${sk.note}`}
            tabIndex={active ? 0 : -1}
          >
            <span className="tag">{sk.name}</span>
            <span className="tip">
              <b>{sk.name}</b>
              <i>{sk.note}</i>
            </span>
          </button>
        )
      })}
      <div className="mono dim legend">Hover or tap a knot to read more</div>
    </div>
  )
}

function Terraces({ vp, active }) {
  const A = useMemo(() => morayLayout(vp.w, vp.h, projects.length), [vp])
  const [sel, setSel] = useState(projects.length - 1)
  const p = projects[sel]
  const card = useRef(null)
  // tablet and split screen: centre the card in its space (whatever its length) and never let it reach the footer
  useLayoutEffect(() => {
    const el = card.current
    if (!el) return
    const place = () => {
      el.style.top = el.style.bottom = el.style.maxHeight = ''
      const touch = window.matchMedia?.('(pointer: coarse)').matches
      if (vp.w >= 1000 && !touch) return
      const box = el.getBoundingClientRect()
      let floor = vp.h - 16
      document.querySelectorAll('.hud .tl, .hud .bl, .hud .br, .hud .mode, .legend.nm').forEach((o) => {
        const r = o.getBoundingClientRect()
        if (r.width && r.top > vp.h / 2 && r.left < box.right && r.right > box.left) floor = Math.min(floor, r.top - 14)
      })
      const under = vp.w < 1000 // terraces on top, card below them (otherwise side by side)
      let ceil = under ? A.cy + A.R * 0.66 : 84
      // phone: start right under the lowest potato name
      if (vp.w < 701) ceil = Math.max(...[...document.querySelectorAll('.potato .tag')].map((t) => t.getBoundingClientRect().bottom)) + 8
      const mid = under ? (ceil + floor) / 2 : A.cy + A.R * 0.12
      el.style.maxHeight = floor - 84 + 'px'
      const hh = el.offsetHeight
      el.style.top = Math.min(Math.max(mid - hh / 2, ceil), floor - hh) + 'px'
      el.style.bottom = 'auto'
    }
    place()
    const ro = new ResizeObserver(place)
    ro.observe(el)
    document.fonts?.ready.then(place)
    return () => ro.disconnect()
  }, [sel, vp, A, active])
  return (
    <div className={'labels' + (active ? ' on' : '')}>
      {A.potatoes.map((t, i) => (
        <button
          key={i}
          className={'knot potato' + (sel === i ? ' sel' : '') + (vp.w < 900 && i % 2 ? ' below' : '')}
          style={{ left: t.x, top: t.y }}
          onMouseEnter={() => setSel(i)}
          onClick={() => setSel(i)}
          onFocus={() => setSel(i)}
          aria-label={p.name}
          tabIndex={active ? 0 : -1}
        >
          <span className="tag">{projects[i].name}</span>
        </button>
      ))}
      <article className="panel" key={sel} ref={card}>
        <div className="mono dim">{String(sel + 1).padStart(2, '0')} / {String(projects.length).padStart(2, '0')} · {p.when}</div>
        <img src={p.img} alt="" loading="lazy" />
        <h2>{p.name}</h2>
        <div className="mono tagp">{p.tag}</div>
        <p>{p.blurb}</p>
        <div className="mono dim">{p.role}</div>
        <div className="chips">{p.stack.map((x) => <span key={x} className="mono">{x}</span>)}</div>
        {(p.study || p.links?.some((l) => l.url)) && (
          <div className="plinks">
            {p.study && <a className="mono primary" href={'#case/' + p.study} tabIndex={active ? 0 : -1}>Read case study →</a>}
            {(p.links || []).filter((l) => l.url).map((l) => (
              <a key={l.label} className={'mono' + (l.primary ? ' primary' : '')} href={l.url} target="_blank" rel="noreferrer">{l.label} ↗</a>
            ))}
          </div>
        )}
        {profile.caseStudiesUrl && <a className="mono" href={profile.caseStudiesUrl} target="_blank" rel="noreferrer">Read the case studies ›</a>}
      </article>
      <div className="mono dim legend nm">Pick a potato to see its project: oldest in the middle, newest on the outside</div>
    </div>
  )
}

// los dibujos que se muestran (nombres de /public/art)
const HELIX = [7, 2, 4, 3, 11]

function Road({ vp, active, step }) {
  const B = useMemo(() => streetBox(vp.w, vp.h), [vp])
  const m = vp.w < 700
  const touch = window.matchMedia?.('(pointer: coarse)').matches
  const tall = !m && (vp.h > vp.w || (vp.w < 1000 && !touch)) // tablet upright or split screen: keep the drawings above the card
  // on a sideways tablet, keep the circle of drawings clear of the card on the right
  const free = vp.w * 0.95 - Math.min(380, vp.w * 0.32) - B.pole.x - 80
  const hr = m ? vp.w * 0.27 : Math.min(vp.w * 0.26, 380, touch && !tall ? free : Infinity)
  const iw = m ? 62 : 120
  const split = tall && !touch
  const span = vp.h * (m ? 0.46 : split ? (vp.h < 660 ? 0.16 : 0.24) : tall ? 0.3 : 0.4)
  const insta = profile.links.find((l) => l.label === 'Instagram' && l.url)
  const oy = m ? vp.h * 0.42 : vp.h * (split ? (vp.h < 660 ? 0.31 : 0.36) : tall ? 0.42 : 0.55)
  const st = roadSteps[step] || roadSteps[0]
  const frontText = step === 2 ? roadSteps[2] : roadSteps[0]
  // phone: one drawing at a time, and each swipe shows the next one before the story moves on
  const [art, setArt] = useState(0)
  const artRef = useRef(0)
  artRef.current = art
  useEffect(() => {
    if (!m) return
    gate.fn = (dir, at) => {
      if (Math.abs(at - 6) > 0.05) {
        // arriving from the road starts at the first drawing, coming back from Langara at the last
        if (at < 6 && dir > 0) setArt(0)
        if (at > 6 && at < 7.5 && dir < 0) setArt(HELIX.length - 1)
        return false
      }
      const next = artRef.current + dir
      if (next < 0 || next >= HELIX.length) return false
      artRef.current = next
      setArt(next)
      return true
    }
    return () => { gate.fn = null }
  }, [m])
  return (
    <div className={'labels road' + (active ? ' on' : '')} data-step={step}>
      <div className={'helixBox' + (step === 0 ? ' on' : '')} style={{ left: m ? vp.w * 0.64 : B.pole.x, top: oy }}>
        {!m && (
          <div id="helix" className="helix">
            <div className="helixSpin">
              {HELIX.map((n, i) => {
                const th = (i / HELIX.length) * 360
                const y = (i / (HELIX.length - 1) - 0.5) * span
                return (
                  <img key={n} src={`/art/a${n}.webp`} alt="" loading="lazy" style={{ width: iw, transform: `translate(-50%, -50%) rotateY(${th}deg) translateZ(${hr}px) translateY(${y}px)` }} />
                )
              })}
            </div>
          </div>
        )}
        <div className="pole" style={{ left: m ? B.pole.x - (vp.w * 0.64) - 2.5 : undefined, top: B.pole.top - oy, height: B.pole.bottom - B.pole.top }} />
        <div className="signWrap" style={{ left: m ? B.pole.x - vp.w * 0.64 : undefined, top: B.plate.y - oy - B.plate.h / 2 }}>
          <div id="plate" className="plate" style={{ width: B.plate.w, height: B.plate.h, ...(m ? { marginLeft: -B.plate.w / 2, transformOrigin: '50% 50%' } : null) }}>
            <div className="face front"><b>{frontText.sign}</b><small>{frontText.sub}</small></div>
            <div className="face back"><b>{roadSteps[1].sign}</b><small>{roadSteps[1].sub}</small></div>
          </div>
        </div>
      </div>
      {m && (
        <button type="button" className={'rgal' + (step === 0 ? ' on' : '')} onClick={() => setArt((art + 1) % HELIX.length)} aria-label={`Drawing ${art + 1} of ${HELIX.length}, tap for the next one`}>
          <span className="frame">
            {HELIX.map((n, i) => <img key={n} src={`/art/a${n}.webp`} alt="" className={i === art ? 'on' : ''} />)}
          </span>
          <span className="mono dim">{art + 1} / {HELIX.length} · swipe</span>
        </button>
      )}
      <div className="roadCard" key={step}>
        <span className="mono dim">{st.sub}</span>
        <h3>{st.title}</h3>
        <p>{st.text}</p>
        {step === 0 && insta && <a className="roadBtn" href={insta.url} target="_blank" rel="noreferrer">More drawings on Instagram ↗</a>}
        {step === 2 && (
          <div className="roadBtns">
            <a className="roadBtn primary" href={'mailto:' + profile.email}>Hire me ↗</a>
            {profile.links.filter((l) => l.url && l.label !== 'Instagram').slice(0, 2).map((l) => <a key={l.label} className="roadBtn" href={l.url} target="_blank" rel="noreferrer">{l.label} ↗</a>)}
          </div>
        )}
      </div>
    </div>
  )
}

function Me({ active }) {
  const [copied, setCopied] = useState(false)
  const copy = async () => {
    try { await navigator.clipboard.writeText(profile.email); setCopied(true); setTimeout(() => setCopied(false), 1800) } catch { window.location.href = 'mailto:' + profile.email }
  }
  const links = profile.links.filter((l) => l.url)
  return (
    <div className={'me' + (active ? ' on' : '')}>
      <div className="meText">
        <h2>I love when my designs become a working product. That's why I design interfaces and build them myself.</h2>
        <div className="cta">
          <button className="btn" onClick={copy}>{copied ? 'Copied ✓' : profile.email}</button>
          {links.map((l) => <a key={l.label} className="mono" href={l.url} target="_blank" rel="noreferrer">{l.label}</a>)}
        </div>
      </div>
    </div>
  )
}

function Simple() {
  return (
    <main className="simple">
      <h1>{profile.name}</h1>
      <p className="mono dim">{profile.role} · {profile.location} · {profile.origin}</p>
      {profile.about.map((t, i) => <p key={i} className="lead">{t}</p>)}
      <h2 className="mono">Skills</h2>
      <ul>
        {skills.map((s) => <li key={s.name}><b>{s.name}</b></li>)}
        {alsoKnow.map((s) => <li key={s}><span className="dim">{s}</span></li>)}
      </ul>
      <h2 className="mono">Projects</h2>
      <ul>
        {[...projects].reverse().map((p) => (
          <li key={p.name}><b>{p.name}</b> <span className="dim">— {p.tag} · {p.when}</span><br /><span className="dim sm">{p.blurb}</span>
            {(p.study || p.links?.some((l) => l.url)) && (
              <div className="plinks">
                {p.study && <a className="mono primary" href={'#case/' + p.study}>Read case study →</a>}
                {(p.links || []).filter((l) => l.url).map((l) => (
                  <a key={l.label} className={'mono' + (l.primary ? ' primary' : '')} href={l.url} target="_blank" rel="noreferrer" aria-label={`${p.name}: ${l.label}`}>{l.label} ↗</a>
                ))}
              </div>
            )}
          </li>
        ))}
      </ul>
      <h2 className="mono">Journey</h2>
      <ul>{journey.map((j) => <li key={j.name}><b>{j.name}</b> <span className="dim">— {j.note}</span></li>)}</ul>
      <h2 className="mono">Contact</h2>
      <p className="lead">{profile.looking}</p>
      <p><a href={'mailto:' + profile.email}>{profile.email}</a>{profile.links.filter((l) => l.url).map((l) => <span key={l.label}> · <a href={l.url} target="_blank" rel="noreferrer">{l.label}</a></span>)}</p>
    </main>
  )
}

export default function App() {
  const canvasRef = useRef(null)
  const engineRef = useRef(null)
  const [simple, setSimple] = useState(reducedMotion)
  const [pct, setPct] = useState(0)
  const [intro, setIntro] = useState(false)
  const [unlocked, setUnlocked] = useState(false)
  const [hudOn, setHudOn] = useState(false)
  const [ov, setOv] = useState(-1)
  const [rstep, setRstep] = useState(0)
  const rstepRef = useRef(0)
  const ovRef = useRef(-1)
  const hudRef = useRef(false)
  const [scene, setScene] = useState(0)
  const vp = useViewport()
  const sceneRef = useRef(0)
  const stepperRef = useRef(null)
  const [study, setStudy] = useState(studyFromHash)
  const openedHere = useRef(false)
  useEffect(() => {
    const f = () => { const id = studyFromHash(); openedHere.current = !!id; setStudy(id) }
    window.addEventListener('hashchange', f)
    return () => window.removeEventListener('hashchange', f)
  }, [])
  // while a case study is open, the story underneath ignores scrolling and keys
  useLayoutEffect(() => {
    document.documentElement.classList.toggle('reading', !!study)
  }, [study])
  const closeStudy = () => {
    if (openedHere.current) window.history.back()
    else { window.history.replaceState(null, '', window.location.pathname + window.location.search); setStudy(null) }
  }

  useEffect(() => {
    if (simple) return
    const canvas = canvasRef.current
    const root = document.documentElement
    let lastS = -1, cache = null
    const gEls = () => (cache && cache.length && cache[0].isConnected ? cache : (cache = [...document.querySelectorAll('.walls, .mb')]))
    const eng = createEngine(canvas, {
      yoSrc: '/yo.png',
      casaSrc: '/casa.png',
      caminoSrc: '/camino.jpg',
      calleSrc: '/calle.png',
      logoSrc: '/tumi.jpg',
      nSkills: (ww) => activeSkills(ww).length,
      nProjects: projects.length,
      reduced: false,
      onProgress: setPct,
      onIntro: () => setIntro(true),
      onUnlock: () => setUnlocked(true),
      onStage: (s, ph, g = 0) => {
        if (Math.abs(s - lastS) > 0.004) {
          lastS = s; root.style.setProperty('--s', s.toFixed(3))
          // dim the dots while a message sits on top of them, so it stays readable
          const dim = Math.max(0, ...interludes.filter((m) => !m.top).map((m) => (m.dim ?? 0.68) * Math.min(1, Math.max(0, ((m.w ?? 0.3) - Math.abs(s - m.k)) * 6))))
          canvas.style.opacity = (1 - dim).toFixed(2)
        }
        // --g solo en los elementos que lo usan (evita recalcular estilos de todo el documento = lag)
        const gv = g.toFixed(3)
        for (const el of gEls()) el.style.setProperty('--g', gv)
        if (!hudRef.current && g > 0.38) { hudRef.current = true; setHudOn(true) }
        const o = s < 3.55 ? 0 : s < 3.75 ? -1 : s < 4.3 ? 1 : s < 4.9 ? -1 : s < 5.3 ? 2 : s < 5.7 ? -1 : s < 8.3 ? 3 : s < 8.7 ? -1 : 4
        if (o !== ovRef.current) { ovRef.current = o; setOv(o) }
        const next = s < 3.5 ? 0 : s < 4.5 ? 1 : s < 5.5 ? 2 : s < 8.5 ? 3 : 4
        // letrero: gira media vuelta entre pasos; la cara cambia cuando queda de canto
        if (s > 5.4 && s < 8.8) {
          const ez = (t) => (t < 0.5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2)
          const cl = (v) => Math.min(1, Math.max(0, v))
          const th = s < 7 ? 180 * ez(cl((s - 6.25) / 0.5)) : 180 + 180 * ez(cl((s - 7.25) / 0.5))
          const pl = document.getElementById('plate')
          if (pl) {
            pl.style.transform = `rotateY(${th.toFixed(1)}deg)`
          }
          const rl = document.getElementById('rlist')
          if (rl) {
            const t = Math.min(1, Math.max(0, (s - 6) / 0.55)), ih = window.innerHeight
            rl.style.transform = `translateY(${(ih * 0.55 + (ih * 0.2 - rl.offsetHeight - ih * 0.55) * t).toFixed(1)}px)`
          }
          const hx = document.getElementById('helix')
          if (hx) hx.style.transform = `rotateY(${((s - 6) * 220).toFixed(1)}deg)`
          const rs = s < 6.5 ? 0 : s < 7.5 ? 1 : 2
          if (rs !== rstepRef.current) { rstepRef.current = rs; setRstep(rs) }
        }
        if (next !== sceneRef.current) { sceneRef.current = next; setScene(next) }
      },
    })
    engineRef.current = eng
    const stepper = createStepper()
    stepperRef.current = stepper
    const onScroll = () => {
      const max = document.body.scrollHeight - window.innerHeight
      eng.setScroll(max > 0 ? window.scrollY / max : 0)
    }
    window.addEventListener('scroll', onScroll, { passive: true })
    onScroll()
    return () => { window.removeEventListener('scroll', onScroll); stepper.destroy(); eng.destroy(); engineRef.current = null }
  }, [simple])

  // bloquear scroll mientras carga / se arma la intro
  useEffect(() => {
    const lock = !simple && !unlocked
    document.documentElement.classList.toggle('locked', lock)
    window.scrollTo(0, 0)
    return () => document.documentElement.classList.remove('locked')
  }, [unlocked, simple])

  const toggleSimple = () => { setUnlocked(false); setIntro(false); setHudOn(false); hudRef.current = false; setScene(0); sceneRef.current = 0; setSimple((v) => !v) }

  return (
    <>
      {study && <CaseStudy id={study} onClose={closeStudy} />}
      <div inert={study ? '' : undefined}>
      {simple ? (
        <>
          <Hud scene={0} simple show onToggleSimple={toggleSimple} />
          <Simple />
        </>
      ) : (
        <>
          <MachuBg on={intro} />
          <Walls on={intro} />
          <canvas ref={canvasRef} className="stage" aria-label="Particles forming a portrait, a ñusta, an Inca house and a quipu" />
          <div className={'loader mono' + (intro ? ' gone' : '')} aria-hidden={intro}>
            <span>{String(pct).padStart(3, '0')}</span>
          </div>
          <Hud scene={scene} simple={false} show={hudOn} onToggleSimple={toggleSimple} onGo={(s) => stepperRef.current?.goTo(s)} />
          <Labels vp={vp} active={ov === 1} />
          <Terraces vp={vp} active={ov === 2} />
          <Road vp={vp} active={ov === 3} step={rstep} />
          <Me active={ov === 4} />
          {taglines.map((t, n) => (
            <div key={n} className={'tagline ' + (n === 0 ? 't0' : 'tk') + (hudOn ? ' show' : '')} style={{ '--k': t.k }}>
              <h3>{t.title}</h3>
              <p>{t.text}</p>
            </div>
          ))}
          {interludes.map((m) => (
            <div key={m.k} className={'interlude' + (hudOn ? ' show' : '')} style={{ '--k': m.k, ...(m.w ? { '--w': m.w, '--f': 9 } : null), ...(m.top ? { top: '24%' } : null) }} aria-hidden="true">
              <h3>{m.title}</h3>
              <p className="mono">{m.text}</p>
            </div>
          ))}
          <div className={'hint mono' + (unlocked && scene === 0 ? ' show' : '')}>
            <span>Scroll to explore</span>
            <i className="arrow" />
          </div>
          <div className="scroller" style={{ height: SCROLL_VH + "vh" }} aria-hidden="true" />
        </>
      )}
      </div>
    </>
  )
}
