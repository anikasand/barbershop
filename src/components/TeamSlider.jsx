import { useCallback, useLayoutEffect, useRef, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { ArrowLeft, ArrowRight } from 'lucide-react'
import { gsap } from '@/lib/gsap'
import { STYLISTS, SERVICES } from '@/data/mock'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import StylistAvatar from './StylistAvatar'
import { cn } from '@/lib/utils'

export default function TeamSlider() {
  const navigate = useNavigate()
  const [idx, setIdx] = useState(0)
  const [prev, setPrev] = useState(null)
  const dir = useRef(1)
  const root = useRef(null)
  const swipe = useRef(null)
  const s = STYLISTS[idx]
  const services = SERVICES.filter((x) => x.stylists.includes(s.id))

  const go = useCallback(
    (next, d) => {
      const n = (next + STYLISTS.length) % STYLISTS.length
      if (n === idx) return
      dir.current = d ?? (n > idx ? 1 : -1)
      setPrev(idx)
      setIdx(n)
    },
    [idx],
  )

  useLayoutEffect(() => {
    if (prev === null) return
    const d = dir.current
    const ctx = gsap.context(() => {
      const tl = gsap.timeline({ defaults: { ease: 'expo.out' } })
      tl.fromTo(
        '[data-anim=photo-in]',
        { clipPath: d > 0 ? 'inset(0% 0% 0% 100%)' : 'inset(0% 100% 0% 0%)' },
        { clipPath: 'inset(0% 0% 0% 0%)', duration: 1.1 },
      )
        .fromTo('[data-anim=photo-in] img', { scale: 1.18, xPercent: d * 6 }, { scale: 1, xPercent: 0, duration: 1.4 }, 0)
        .to('[data-anim=photo-out] img', { xPercent: -d * 12, duration: 1.1 }, 0)
        .fromTo('[data-anim=text]', { y: 18, opacity: 0 }, { y: 0, opacity: 1, duration: 0.8, stagger: 0.045 }, 0.15)
        .fromTo('[data-anim=work]', { y: 24, opacity: 0 }, { y: 0, opacity: 1, duration: 0.9, stagger: 0.07 }, 0.3)
    }, root)
    return () => ctx.revert()
  }, [idx, prev])

  const onKey = (e) => {
    if (e.key === 'ArrowRight') go(idx + 1, 1)
    if (e.key === 'ArrowLeft') go(idx - 1, -1)
  }

  return (
    <div ref={root} onKeyDown={onKey}>
      {/* Personen-Auswahl */}
      <div className="mb-8 flex flex-wrap items-center justify-between gap-4">
        <div className="flex flex-wrap gap-2" role="tablist" aria-label="Team">
          {STYLISTS.map((p, i) => (
            <button
              key={p.id}
              role="tab"
              aria-selected={i === idx}
              onClick={() => go(i)}
              className={cn(
                'flex items-center gap-2 rounded-full border py-1 pr-3.5 pl-1 text-sm transition-colors',
                i === idx ? 'border-foreground bg-foreground text-background' : 'bg-background hover:bg-muted',
              )}
            >
              <StylistAvatar stylist={p} className="size-7" />
              {p.short}
            </button>
          ))}
        </div>
        <div className="flex items-center gap-3">
          <span className="text-sm text-muted-foreground tabular-nums">
            {idx + 1} / {STYLISTS.length}
          </span>
          <Button variant="outline" size="icon" onClick={() => go(idx - 1, -1)} aria-label="Vorherige Person">
            <ArrowLeft />
          </Button>
          <Button variant="outline" size="icon" onClick={() => go(idx + 1, 1)} aria-label="Nächste Person">
            <ArrowRight />
          </Button>
        </div>
      </div>

      <div className="grid gap-8 lg:grid-cols-[minmax(0,5fr)_minmax(0,6fr)] lg:gap-14">
        {/* Porträt */}
        <div
          className="relative aspect-[4/5] touch-pan-y overflow-hidden rounded-xl bg-muted select-none"
          onPointerDown={(e) => (swipe.current = e.clientX)}
          onPointerUp={(e) => {
            if (swipe.current == null) return
            const dx = e.clientX - swipe.current
            swipe.current = null
            if (Math.abs(dx) > 50) go(idx + (dx < 0 ? 1 : -1), dx < 0 ? 1 : -1)
          }}
        >
          {prev !== null && (
            <div data-anim="photo-out" className="absolute inset-0" key={`out-${prev}`}>
              <img src={STYLISTS[prev].photo} alt="" className="size-full object-cover" draggable="false" />
            </div>
          )}
          <div data-anim="photo-in" className="absolute inset-0" key={`in-${idx}`}>
            <img src={s.photo} alt={`Porträt von ${s.name}`} className="size-full object-cover" draggable="false" />
          </div>
          <div className="absolute bottom-3 left-3 rounded-md bg-background/90 px-2.5 py-1 text-xs font-medium backdrop-blur">
            Im Salon seit {s.since}
          </div>
        </div>

        {/* Profil */}
        <div className="flex min-w-0 flex-col" key={`text-${idx}`}>
          <p data-anim="text" className="text-sm text-muted-foreground">
            {s.role}
          </p>
          <h3 data-anim="text" className="mt-1 text-4xl font-semibold tracking-tight md:text-5xl">
            {s.name}
          </h3>
          <dl data-anim="text" className="mt-6 grid grid-cols-3 gap-4 border-y py-4 text-sm">
            <div>
              <dt className="text-muted-foreground">Erfahrung</dt>
              <dd className="mt-0.5 font-medium">{s.experience} Jahre</dd>
            </div>
            <div>
              <dt className="text-muted-foreground">Bei uns seit</dt>
              <dd className="mt-0.5 font-medium">{s.since}</dd>
            </div>
            <div>
              <dt className="text-muted-foreground">Leistungen</dt>
              <dd className="mt-0.5 font-medium">{services.length}</dd>
            </div>
          </dl>
          <p data-anim="text" className="mt-6 max-w-prose leading-relaxed text-pretty text-muted-foreground">
            {s.bio}
          </p>
          <div data-anim="text" className="mt-5 flex flex-wrap gap-1.5">
            {s.specialties.map((t) => (
              <Badge key={t} variant="secondary" className="font-normal">
                {t}
              </Badge>
            ))}
          </div>
          <blockquote data-anim="text" className="mt-6 border-l-2 pl-4 text-foreground/80">
            „{s.quote}“
          </blockquote>

          <div className="mt-8">
            <p data-anim="text" className="mb-3 text-sm font-medium">
              Arbeiten von {s.short}
            </p>
            <div className="grid grid-cols-3 gap-2">
              {s.work.map((src, i) => (
                <div key={src} data-anim="work" className="aspect-[4/5] overflow-hidden rounded-lg bg-muted">
                  <img
                    src={src}
                    alt={`Arbeit ${i + 1} von ${s.short}`}
                    loading="lazy"
                    className="size-full object-cover transition-transform duration-700 hover:scale-105"
                  />
                </div>
              ))}
            </div>
          </div>

          <div data-anim="text" className="mt-8 flex flex-wrap gap-2">
            <Button size="lg" onClick={() => navigate(`/buchen?friseur=${s.id}`)}>
              Termin bei {s.short} buchen
            </Button>
            <Button size="lg" variant="ghost" onClick={() => go(idx + 1, 1)}>
              Weiter zu {STYLISTS[(idx + 1) % STYLISTS.length].short}
              <ArrowRight />
            </Button>
          </div>
        </div>
      </div>

      {/* Vorladen */}
      <div className="hidden">
        {STYLISTS.map((p) => (
          <img key={p.id} src={p.photo} alt="" />
        ))}
      </div>
    </div>
  )
}
