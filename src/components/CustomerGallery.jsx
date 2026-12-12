import { useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import { ArrowLeft, ArrowRight, ArrowUpRight } from 'lucide-react'
import { gsap, prefersReducedMotion } from '@/lib/gsap'
import { GALLERY, getStylist } from '@/data/mock'
import { Button } from '@/components/ui/button'
import { Dialog, DialogContent, DialogDescription, DialogTitle } from '@/components/ui/dialog'
import StylistAvatar from './StylistAvatar'
import { cn } from '@/lib/utils'

// Bilder auf drei Spalten verteilen (Desktop)
const COLUMNS = [0, 1, 2].map((c) => GALLERY.map((g, i) => ({ ...g, i })).filter((g) => g.i % 3 === c))
// Mittlere Spalte läuft gegenläufig und schneller
const SPEEDS = [-8, 14, -12]

function Card({ item, onOpen, className }) {
  const st = getStylist(item.stylist)
  return (
    <button
      type="button"
      data-card
      onClick={() => onOpen(item.i)}
      className={cn('group relative block w-full overflow-hidden rounded-xl bg-muted text-left', className)}
      aria-label={`${item.title} ansehen`}
    >
      <img
        src={item.src}
        alt={`${item.title} – ${item.detail}`}
        loading="lazy"
        draggable="false"
        className="aspect-[4/5] w-full object-cover transition-transform duration-[1.2s] ease-[cubic-bezier(.2,.8,.2,1)] group-hover:scale-[1.06]"
      />
      <div className="pointer-events-none absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/70 via-black/25 to-transparent p-4 pt-16 text-white">
        <div className="translate-y-2 opacity-90 transition-all duration-500 group-hover:translate-y-0 group-hover:opacity-100">
          <p className="font-medium">{item.title}</p>
          <div className="mt-1 grid grid-rows-[0fr] transition-[grid-template-rows] duration-500 group-hover:grid-rows-[1fr]">
            <div className="overflow-hidden">
              <p className="flex items-center gap-2 pt-1 text-sm text-white/80">
                <StylistAvatar stylist={st} className="size-5" /> {item.detail} · {st.short}
              </p>
            </div>
          </div>
        </div>
      </div>
      <span className="absolute top-3 right-3 grid size-8 scale-75 place-items-center rounded-full bg-white/90 text-neutral-900 opacity-0 transition-all duration-500 group-hover:scale-100 group-hover:opacity-100">
        <ArrowUpRight className="size-4" />
      </span>
    </button>
  )
}

export default function CustomerGallery() {
  const root = useRef(null)
  const [open, setOpen] = useState(null)

  useLayoutEffect(() => {
    if (prefersReducedMotion()) return
    const ctx = gsap.context(() => {
      const mm = gsap.matchMedia()
      mm.add('(min-width: 768px)', () => {
        // Parallax: Spalten laufen unterschiedlich schnell
        gsap.utils.toArray('[data-col]').forEach((col, i) => {
          gsap.fromTo(
            col,
            { yPercent: -SPEEDS[i] / 2 },
            {
              yPercent: SPEEDS[i] / 2,
              ease: 'none',
              scrollTrigger: { trigger: '[data-gallery-grid]', start: 'top bottom', end: 'bottom top', scrub: 0.6 },
            },
          )
        })
      })
      // Aufdecken beim ersten Sichtkontakt
      gsap.utils.toArray('[data-card]').forEach((card, i) => {
        gsap.fromTo(
          card,
          { clipPath: 'inset(100% 0% 0% 0% round 12px)' },
          {
            clipPath: 'inset(0% 0% 0% 0% round 12px)',
            duration: 1.3,
            ease: 'expo.out',
            delay: (i % 3) * 0.08,
            scrollTrigger: { trigger: card, start: 'top 92%' },
          },
        )
        gsap.fromTo(
          card.querySelector('img'),
          { scale: 1.35 },
          { scale: 1, duration: 1.6, ease: 'expo.out', delay: (i % 3) * 0.08, scrollTrigger: { trigger: card, start: 'top 92%' }, clearProps: 'transform' },
        )
      })
    }, root)
    return () => ctx.revert()
  }, [])

  return (
    <div ref={root} className="grid gap-10 lg:grid-cols-[minmax(0,1fr)_minmax(0,2fr)] lg:gap-16">
      <div className="lg:sticky lg:top-24 lg:self-start">
        <h2 data-reveal className="text-3xl font-semibold tracking-tight md:text-4xl">
          Frisch geschnitten
        </h2>
        <p data-reveal className="mt-4 max-w-md text-lg text-muted-foreground">
          Ein paar Beispiele aus unserem Barber-Bereich. Fade, Crop oder Slick Back: Zeig uns einfach ein Foto, und wir besprechen, was zu deinem Haar passt.
        </p>
        <div data-reveal className="mt-8 flex flex-wrap gap-2">
          <Button asChild className="bg-white text-neutral-900 hover:bg-neutral-200">
            <Link to="/buchen?leistung=herren">Herrenschnitt buchen</Link>
          </Button>
          <Button variant="outline" onClick={() => setOpen(0)} className="border-white/20 bg-transparent text-white hover:bg-white/10 hover:text-white">
            Galerie öffnen
          </Button>
        </div>
        <p data-reveal className="mt-6 text-sm text-muted-foreground">{GALLERY.length} Schnitte · Klick auf ein Bild für die Großansicht</p>
      </div>

      {/* Desktop: drei Parallax-Spalten */}
      <div data-gallery-grid className="hidden grid-cols-3 gap-4 py-10 md:grid">
        {COLUMNS.map((col, c) => (
          <div key={c} data-col className={cn('flex flex-col gap-4 will-change-transform', c === 1 && 'mt-16')}>
            {col.map((item) => (
              <Card key={item.src} item={item} onOpen={setOpen} />
            ))}
          </div>
        ))}
      </div>

      {/* Mobile: Karussell */}
      <div className="-mx-5 flex snap-x snap-mandatory gap-3 overflow-x-auto px-5 pb-2 [scrollbar-width:none] md:hidden">
        {GALLERY.map((g, i) => (
          <Card key={g.src} item={{ ...g, i }} onOpen={setOpen} className="w-[72vw] shrink-0 snap-center" />
        ))}
      </div>

      <Lightbox index={open} onIndex={setOpen} />
    </div>
  )
}

function Lightbox({ index, onIndex }) {
  const imgRef = useRef(null)
  const textRef = useRef(null)
  const dir = useRef(1)
  const swipe = useRef(null)
  const item = index != null ? GALLERY[index] : null
  const st = item && getStylist(item.stylist)

  const go = useCallback(
    (d) => {
      dir.current = d
      onIndex((i) => (i + d + GALLERY.length) % GALLERY.length)
    },
    [onIndex],
  )

  useEffect(() => {
    if (index == null) return
    const onKey = (e) => {
      if (e.key === 'ArrowRight') go(1)
      if (e.key === 'ArrowLeft') go(-1)
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [index, go])

  useLayoutEffect(() => {
    if (index == null || !imgRef.current) return
    const d = dir.current
    gsap.fromTo(
      imgRef.current,
      { clipPath: d > 0 ? 'inset(0% 0% 0% 100%)' : 'inset(0% 100% 0% 0%)', scale: 1.08 },
      { clipPath: 'inset(0% 0% 0% 0%)', scale: 1, duration: 0.9, ease: 'expo.out' },
    )
    gsap.fromTo(textRef.current?.children ?? [], { y: 12, opacity: 0 }, { y: 0, opacity: 1, duration: 0.6, stagger: 0.05, ease: 'power3.out', delay: 0.1 })
  }, [index])

  return (
    <Dialog open={index != null} onOpenChange={(o) => !o && onIndex(null)}>
      <DialogContent className="gap-0 overflow-hidden p-0 sm:max-w-3xl">
        {item && (
          <div className="grid md:grid-cols-[minmax(0,1.1fr)_minmax(0,1fr)]">
            <div
              className="relative aspect-[4/5] touch-pan-y overflow-hidden bg-muted select-none"
              onPointerDown={(e) => (swipe.current = e.clientX)}
              onPointerUp={(e) => {
                if (swipe.current == null) return
                const dx = e.clientX - swipe.current
                swipe.current = null
                if (Math.abs(dx) > 50) go(dx < 0 ? 1 : -1)
              }}
            >
              <img ref={imgRef} key={item.src} src={item.src} alt={`${item.title} – ${item.detail}`} className="size-full object-cover" draggable="false" />
            </div>
            <div className="flex flex-col p-6 md:p-8">
              <div ref={textRef} key={`t-${index}`}>
                <p className="text-sm text-muted-foreground tabular-nums">
                  {index + 1} / {GALLERY.length}
                </p>
                <DialogTitle className="mt-2 text-3xl font-semibold tracking-tight">{item.title}</DialogTitle>
                <DialogDescription className="mt-2 text-base">{item.detail}</DialogDescription>
                <div className="mt-6 flex items-center gap-3 border-y py-4">
                  <StylistAvatar stylist={st} className="size-10" />
                  <div className="text-sm">
                    <p className="font-medium">Geschnitten von {st.name}</p>
                    <p className="text-muted-foreground">{st.role}</p>
                  </div>
                </div>
              </div>
              <div className="mt-6 flex flex-wrap gap-2">
                <Button asChild>
                  <Link to={`/buchen?leistung=${item.service}&friseur=${item.stylist}`}>Diesen Schnitt bei {st.short} buchen</Link>
                </Button>
              </div>
              <div className="mt-auto flex items-center justify-between gap-3 pt-8">
                <div className="flex gap-1.5">
                  {GALLERY.map((g, i) => (
                    <button
                      key={g.src}
                      onClick={() => {
                        dir.current = i > index ? 1 : -1
                        onIndex(i)
                      }}
                      aria-label={`Bild ${i + 1}`}
                      className={cn('h-1.5 rounded-full transition-all', i === index ? 'w-6 bg-foreground' : 'w-1.5 bg-border hover:bg-muted-foreground')}
                    />
                  ))}
                </div>
                <div className="flex gap-2">
                  <Button variant="outline" size="icon" onClick={() => go(-1)} aria-label="Vorheriges Bild">
                    <ArrowLeft />
                  </Button>
                  <Button variant="outline" size="icon" onClick={() => go(1)} aria-label="Nächstes Bild">
                    <ArrowRight />
                  </Button>
                </div>
              </div>
            </div>
          </div>
        )}
      </DialogContent>
    </Dialog>
  )
}
