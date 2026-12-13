import { useLayoutEffect, useRef } from 'react'
import { gsap, prefersReducedMotion } from '@/lib/gsap'
import { SALON } from '@/data/mock'
import { cn } from '@/lib/utils'

const YEARS = new Date().getFullYear() - SALON.founded

const TILES = [
  { src: '/images/salon/chair.jpg', alt: 'Barber-Stuhl', caption: 'Der Barber-Platz', speed: -6, className: 'md:col-span-4 aspect-[3/4]' },
  { src: '/images/salon/bright.jpg', alt: 'Arbeitsplätze im Salon', caption: 'Viel Tageslicht', speed: 6, className: 'md:col-span-5 aspect-[3/4] md:aspect-[4/5] md:mt-24' },
  { src: '/images/salon/tools.jpg', alt: 'Werkzeug am Platz', caption: 'Handwerk', speed: -10, className: 'col-span-2 md:col-span-3 aspect-[16/10] md:aspect-[3/4] md:mt-10' },
]

function Tile({ src, alt, caption, className, speed }) {
  return (
    <figure data-tile data-speed={speed} className={cn('group relative overflow-hidden rounded-2xl bg-muted', className)}>
      <img
        src={src}
        alt={alt}
        loading="lazy"
        className="absolute inset-0 size-full scale-110 object-cover transition-transform duration-[1.4s] ease-[cubic-bezier(.2,.8,.2,1)] group-hover:scale-[1.18]"
      />
      <figcaption className="absolute inset-x-3 bottom-3 flex translate-y-1 items-center gap-2 rounded-full bg-white/85 px-3 py-1.5 text-sm text-neutral-900 opacity-0 backdrop-blur transition-all duration-500 group-hover:translate-y-0 group-hover:opacity-100 max-md:translate-y-0 max-md:opacity-100 w-fit">
        {caption}
      </figcaption>
    </figure>
  )
}

export default function SalonShowcase() {
  const root = useRef(null)

  useLayoutEffect(() => {
    if (prefersReducedMotion()) return
    const ctx = gsap.context(() => {
      // Großes Bild öffnet sich beim Scrollen von schmal auf volle Breite
      gsap.fromTo(
        '[data-expand]',
        { clipPath: 'inset(6% 9% 6% 9% round 28px)' },
        {
          clipPath: 'inset(0% 0% 0% 0% round 20px)',
          ease: 'none',
          scrollTrigger: { trigger: '[data-expand]', start: 'top 95%', end: 'top 30%', scrub: 0.5 },
        },
      )
      gsap.fromTo(
        '[data-expand] img',
        { scale: 1.25 },
        { scale: 1, ease: 'none', scrollTrigger: { trigger: '[data-expand]', start: 'top bottom', end: 'bottom top', scrub: 0.5 } },
      )
      gsap.from('[data-expand-caption] > *', {
        y: 20,
        opacity: 0,
        stagger: 0.1,
        duration: 0.9,
        ease: 'power3.out',
        scrollTrigger: { trigger: '[data-expand]', start: 'top 45%' },
      })

      // Kacheln: Aufdecken + leicht versetzter Parallax
      gsap.utils.toArray('[data-tile]').forEach((el, i) => {
        gsap.fromTo(
          el,
          { clipPath: 'inset(100% 0% 0% 0% round 16px)' },
          {
            clipPath: 'inset(0% 0% 0% 0% round 16px)',
            duration: 1.3,
            delay: i * 0.12,
            ease: 'expo.out',
            scrollTrigger: { trigger: '[data-tiles]', start: 'top 80%' },
          },
        )
      })
    }, root)
    const mm = gsap.matchMedia()
    mm.add('(min-width: 768px)', () => {
      root.current.querySelectorAll('[data-tile]').forEach((el) =>
        gsap.to(el, {
          yPercent: Number(el.dataset.speed),
          ease: 'none',
          scrollTrigger: { trigger: el.parentElement, start: 'top bottom', end: 'bottom top', scrub: 0.6 },
        }),
      )
    })
    return () => {
      mm.revert()
      ctx.revert()
    }
  }, [])

  return (
    <div ref={root}>
      <div className="grid gap-6 md:grid-cols-2 md:items-end md:gap-12">
        <h2 data-reveal className="text-3xl font-semibold tracking-tight md:text-5xl">
          Seit {YEARS} Jahren in der Lindenstraße.
        </h2>
        <p data-reveal className="max-w-lg text-lg leading-relaxed text-muted-foreground md:justify-self-end">
          Angefangen mit zwei Stühlen, heute sechs Plätze und ein eigener Barber-Bereich. Geblieben ist der Anspruch: genug Zeit für
          Beratung, ehrliche Preise und Schnitte, die auch zu Hause funktionieren.
        </p>
      </div>

      <figure data-expand className="relative mt-12 aspect-[4/5] overflow-hidden rounded-[20px] bg-muted sm:aspect-[16/10] md:mt-16 lg:aspect-[21/9]">
        <img src="/images/salon/interior.jpg" alt="Innenraum des Salons" className="absolute inset-0 size-full object-cover" loading="lazy" />
        <div className="absolute inset-0 bg-gradient-to-t from-black/55 via-black/0 to-black/0" />
        <figcaption data-expand-caption className="absolute inset-x-0 bottom-0 flex flex-wrap items-end justify-between gap-4 p-5 text-white md:p-8">
          <p className="max-w-sm text-xl leading-snug font-medium md:text-2xl">Ein Salon im Belgischen Viertel, in dem man gern sitzen bleibt.</p>
          <span className="rounded-full bg-white/15 px-3 py-1.5 text-sm backdrop-blur">
            {SALON.street}, {SALON.city}
          </span>
        </figcaption>
      </figure>

      <div data-tiles className="mt-3 grid grid-cols-2 gap-3 md:mt-10 md:grid-cols-12 md:gap-4">
        {TILES.map((t) => (
          <Tile key={t.src} {...t} />
        ))}
      </div>
    </div>
  )
}
