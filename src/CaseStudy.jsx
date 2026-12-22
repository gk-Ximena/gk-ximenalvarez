import { useEffect, useRef } from 'react'
import { caseStudies } from './caseStudies.js'

export default function CaseStudy({ id, onClose }) {
  const c = caseStudies[id]
  const page = useRef(null)
  useEffect(() => {
    const before = document.activeElement
    page.current.focus({ preventScroll: true })
    const esc = (e) => e.key === 'Escape' && onClose()
    window.addEventListener('keydown', esc)
    return () => { window.removeEventListener('keydown', esc); before?.focus?.({ preventScroll: true }) }
  }, [id])
  const figures = (list, cls) => (
    <div className={cls}>
      {list.map(([img, text]) => (
        <figure key={img}>
          <img src={`/work/${c.dir || 'bb'}/${img}.webp`} alt={text} loading="lazy" />
          <figcaption className="mono dim">{text}</figcaption>
        </figure>
      ))}
    </div>
  )
  return (
    <div className="case" ref={page} tabIndex={-1} role="dialog" aria-modal="true" aria-labelledby="caseTitle">
      <div className="caseBar">
        <button className="mode mono" onClick={onClose}>← Back to portfolio</button>
      </div>
      <article>
        {c.logo && <img className="caseLogo" src={`/work/bb/${c.logo}.webp`} alt="Butterfly Bake by Adriana logo" width="96" height="96" />}
        <h1 id="caseTitle">{c.title}</h1>
        <p className="mono dim">{c.meta}</p>
        {c.site && <p className="plinks"><a className="mono primary" href={c.site} target="_blank" rel="noreferrer">{c.siteLabel || 'Visit the site ↗'}</a>{c.extra && <> <a className="mono" href={c.extra.url} target="_blank" rel="noreferrer">{c.extra.label}</a></>}</p>}
        {c.sections.map((s) => (
          <section key={s.h}>
            <h2>{s.h}</h2>
            {s.p?.map((t) => <p key={t}>{t}</p>)}
            {s.list && (
              <ul>{s.list.map((x) => (Array.isArray(x) ? <li key={x[0]}><b>{x[0]}.</b> {x[1]}</li> : <li key={x}>{x}</li>))}</ul>
            )}
            {s.shots && figures(s.shots, 'shots')}
            {s.wide && figures(s.wide, 'wide')}
            {s.after?.map((t) => <p key={t}>{t}</p>)}
            {s.scores && figures(s.scores, 'scores')}
            {s.note && <p className="mono dim">{s.note}</p>}
          </section>
        ))}
        <p className="plinks"><button className="mode mono" onClick={onClose}>← Back to portfolio</button></p>
      </article>
    </div>
  )
}
