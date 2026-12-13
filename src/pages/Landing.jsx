import { useLayoutEffect, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import Lenis from 'lenis'
import { ArrowRight, ArrowUpRight, Navigation, Phone } from 'lucide-react'
import { gsap, ScrollTrigger, prefersReducedMotion } from '@/lib/gsap'
import { SALON, STYLISTS, SERVICES } from '@/data/mock'
import { useStore } from '@/lib/store'
import { salonOpening } from '@/lib/slots'
import { fmtTime, fmtDuration, nowMinutes, WEEK_ORDER, WEEKDAYS_LONG } from '@/lib/date'
import { Button } from '@/components/ui/button'
import { Separator } from '@/components/ui/separator'
import { Tabs, TabsList, TabsTrigger } from '@/components/ui/tabs'
import SiteHeader from '@/components/SiteHeader'
import TeamSlider from '@/components/TeamSlider'
import CustomerGallery from '@/components/CustomerGallery'
import Logo from '@/components/Logo'
import SalonMap from '@/components/SalonMap'
import HeroCut from '@/components/HeroCut'
import { cn } from '@/lib/utils'


const YEARS = new Date().getFullYear() - SALON.founded
const CATEGORIES = ['Alle', ...new Set(SERVICES.map((s) => s.category))]

function useOpenNow(opening) {
  const wd = new Date().getDay()
  const today = opening[wd]
  const now = nowMinutes()
  if (!today) return { open: false, label: 'Heute geschlossen' }
  if (now < today.start) return { open: false, label: `Öffnet heute um ${fmtTime(today.start)}` }
  if (now >= today.end) return { open: false, label: 'Heute geschlossen' }
  return { open: true, label: `Geöffnet bis ${fmtTime(today.end)}` }
}

export default function Landing() {
  const root = useRef(null)
  const lenisRef = useRef(null)
  const { state } = useStore()
  const opening = salonOpening(state.hours)
  const status = useOpenNow(opening)
  const [cat, setCat] = useState('Alle')
  const services = cat === 'Alle' ? SERVICES : SERVICES.filter((s) => s.category === cat)

  useLayoutEffect(() => {
    const reduced = prefersReducedMotion()
    let lenis
    const raf = (t) => lenis?.raf(t * 1000)
    if (!reduced) {
      lenis = new Lenis({ lerp: 0.12 })
      lenisRef.current = lenis
      lenis.on('scroll', ScrollTrigger.update)
      gsap.ticker.add(raf)
      gsap.ticker.lagSmoothing(0)
      // Anker aus anderen Seiten (/#team)
      if (window.location.hash) setTimeout(() => lenis.scrollTo(window.location.hash, { offset: -64, immediate: true }), 50)
    }

    const ctx = gsap.context(() => {
      if (reduced) return
      gsap.utils.toArray('[data-reveal]').forEach((el) =>
        gsap.from(el, { y: 28, opacity: 0, duration: 1, ease: 'power3.out', scrollTrigger: { trigger: el, start: 'top 88%' } }),
      )
      gsap.utils.toArray('[data-photo]').forEach((el) => {
        gsap.from(el, {
          clipPath: 'inset(12% 0% 12% 0%)',
          duration: 1.4,
          ease: 'expo.out',
          scrollTrigger: { trigger: el, start: 'top 85%' },
        })
        gsap.fromTo(
          el.querySelector('img'),
          { yPercent: -6, scale: 1.12 },
          { yPercent: 6, scale: 1.12, ease: 'none', scrollTrigger: { trigger: el, start: 'top bottom', end: 'bottom top', scrub: true } },
        )
      })
      gsap.from('[data-service]', {
        y: 14,
        opacity: 0,
        duration: 0.7,
        stagger: 0.04,
        ease: 'power3.out',
        scrollTrigger: { trigger: '#leistungen', start: 'top 70%' },
      })
    }, root)

    return () => {
      ctx.revert()
      if (lenis) {
        gsap.ticker.remove(raf)
        lenis.destroy()
        lenisRef.current = null
      }
    }
  }, [])

  const onAnchor = (hash) => (e) => {
    e.preventDefault()
    if (lenisRef.current) lenisRef.current.scrollTo(hash, { offset: -64 })
    else document.querySelector(hash)?.scrollIntoView({ behavior: 'smooth' })
  }

  return (
    <div ref={root} data-display className="min-h-screen">
      <SiteHeader onAnchor={onAnchor} />

      {/* HERO */}
      <HeroCut />

      {/* SALON */}
      <section id="salon" className="border-t bg-muted/40 py-20 md:py-28">
        <div className="container-page grid gap-12 lg:grid-cols-2 lg:gap-16">
          <div>
            <h2 data-reveal className="text-3xl font-semibold tracking-tight md:text-4xl">
              Seit {YEARS} Jahren in der Lindenstraße.
            </h2>
            <p data-reveal className="mt-5 max-w-lg text-lg leading-relaxed text-muted-foreground">
              Angefangen mit zwei Stühlen, heute sechs Plätze und ein eigener Barber-Bereich. Geblieben ist der Anspruch: genug
              Zeit für Beratung, ehrliche Preise und Schnitte, die auch zu Hause funktionieren.
            </p>
            <dl data-reveal className="mt-10 divide-y border-y text-sm">
              {[
                ['Gegründet', `${SALON.founded} von Sabine Berger`],
                ['Familie', 'Sabine, Lena und Tim Berger'],
                ['Plätze', '6 Stühle, 1 Barber-Stuhl, 2 Waschplätze'],
                ['Produkte', 'Vegane Pflege, Nachfüllstation'],
                ['Bezahlung', 'Karte, Bar, Apple Pay & Google Pay'],
              ].map(([k, v]) => (
                <div key={k} className="grid grid-cols-[140px_1fr] gap-4 py-3">
                  <dt className="text-muted-foreground">{k}</dt>
                  <dd>{v}</dd>
                </div>
              ))}
            </dl>
          </div>
          <div className="grid grid-cols-5 gap-3">
            <figure data-photo className="col-span-3 row-span-2 overflow-hidden rounded-xl">
              <img src="/images/salon/interior.jpg" alt="Innenraum des Salons" className="size-full object-cover" loading="lazy" />
            </figure>
            <figure data-photo className="col-span-2 aspect-[4/5] overflow-hidden rounded-xl">
              <img src="/images/salon/chair.jpg" alt="Barber-Stuhl" className="size-full object-cover" loading="lazy" />
            </figure>
            <figure data-photo className="col-span-2 aspect-[4/5] overflow-hidden rounded-xl">
              <img src="/images/salon/bright.jpg" alt="Arbeitsplätze im Salon" className="size-full object-cover" loading="lazy" />
            </figure>
          </div>
        </div>
      </section>

      {/* TEAM */}
      <section id="team" className="border-t py-20 md:py-28">
        <div className="container-page">
          <div className="mb-10 max-w-2xl">
            <h2 data-reveal className="text-3xl font-semibold tracking-tight md:text-4xl">
              Das Team
            </h2>
            <p data-reveal className="mt-4 text-lg text-muted-foreground">
              Drei aus der Familie, zwei, die längst dazugehören. Klick dich durch und such dir aus, bei wem du sitzen möchtest.
            </p>
          </div>
          <TeamSlider />
        </div>
      </section>

      {/* GALERIE */}
      <section id="galerie" className="overflow-x-clip border-t bg-neutral-950 py-20 text-neutral-50 md:py-28 [&_.text-muted-foreground]:text-neutral-400">
        <div className="container-page">
          <CustomerGallery />
        </div>
      </section>

      {/* LEISTUNGEN */}
      <section id="leistungen" className="border-t bg-muted/40 py-20 md:py-28">
        <div className="container-page">
          <div className="mb-8 flex flex-wrap items-end justify-between gap-6">
            <div className="max-w-xl">
              <h2 data-reveal className="text-3xl font-semibold tracking-tight md:text-4xl">
                Leistungen & Preise
              </h2>
              <p data-reveal className="mt-4 text-lg text-muted-foreground">
                Alle Preise inklusive Beratung und Waschen. Endpreis je nach Haarlänge.
              </p>
            </div>
            <Tabs value={cat} onValueChange={setCat}>
              <TabsList>
                {CATEGORIES.map((c) => (
                  <TabsTrigger key={c} value={c}>
                    {c}
                  </TabsTrigger>
                ))}
              </TabsList>
            </Tabs>
          </div>
          <div className="overflow-hidden rounded-xl border bg-card">
            {services.map((s, i) => (
              <div
                key={s.id}
                data-service
                className={cn('grid grid-cols-[1fr_auto] items-center gap-x-6 gap-y-1 px-5 py-4 sm:grid-cols-[1fr_120px_90px_auto]', i > 0 && 'border-t')}
              >
                <div className="min-w-0">
                  <p className="font-medium">{s.name}</p>
                  <p className="text-sm text-muted-foreground">{s.desc}</p>
                </div>
                <span className="hidden text-sm text-muted-foreground sm:block">{fmtDuration(s.duration)}</span>
                <span className="text-right font-medium tabular-nums sm:text-left">ab {s.price} €</span>
                <Button variant="ghost" size="sm" asChild className="col-span-2 justify-self-start sm:col-span-1 sm:justify-self-end">
                  <Link to={`/buchen?leistung=${s.id}`}>
                    Buchen <ArrowRight />
                  </Link>
                </Button>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* KONTAKT */}
      <section id="kontakt" className="bg-[#efe9e1] py-20 text-neutral-950 md:py-28">
        <div className="container-page">
          <div className="flex flex-wrap items-end justify-between gap-6">
            <h2 data-reveal className="text-[clamp(3rem,8vw,7.5rem)] leading-[0.9]">
              Komm vorbei.
            </h2>
            <p data-reveal className="flex items-center gap-2 rounded-full border border-neutral-900/15 bg-white/60 px-4 py-2 text-sm">
              <span className="relative flex size-2">
                {status.open && <span className="absolute inset-0 animate-ping rounded-full bg-emerald-500/60" />}
                <span className={cn('relative size-2 rounded-full', status.open ? 'bg-emerald-500' : 'bg-neutral-400')} />
              </span>
              {status.label}
            </p>
          </div>

          <div className="mt-12 grid gap-10 lg:mt-16 lg:grid-cols-12 lg:gap-12">
            <div className="flex flex-col lg:col-span-5">
              <div data-reveal>
                <p className="text-sm text-neutral-600">Adresse</p>
                <address className="mt-2 text-3xl leading-tight font-medium tracking-tight not-italic md:text-4xl">
                  {SALON.street}
                  <br />
                  {SALON.zip} {SALON.city}
                </address>
                <p className="mt-3 text-neutral-600">
                  {SALON.district} · {SALON.transit}
                </p>
                <div className="mt-6 flex flex-wrap gap-2">
                  <Button asChild size="lg" className="rounded-full">
                    <a href={`https://www.google.com/maps/dir/?api=1&destination=${encodeURIComponent(`${SALON.street}, ${SALON.zip} ${SALON.city}`)}`} target="_blank" rel="noreferrer">
                      <Navigation /> Route planen
                    </a>
                  </Button>
                  <Button asChild size="lg" variant="outline" className="rounded-full border-neutral-900/20 bg-transparent">
                    <a href={`tel:${SALON.phone.replace(/\s/g, '')}`}>
                      <Phone /> Anrufen
                    </a>
                  </Button>
                </div>
              </div>

              <ul data-reveal className="mt-10 border-t border-neutral-900/15 lg:mt-auto">
                {[
                  ['Telefon', SALON.phone, `tel:${SALON.phone.replace(/\s/g, '')}`],
                  ['E-Mail', SALON.email, `mailto:${SALON.email}`],
                  ['Instagram', SALON.instagram, `https://instagram.com/${SALON.instagram.replace('@', '')}`],
                ].map(([label, value, href]) => (
                  <li key={label} className="border-b border-neutral-900/15">
                    <a href={href} className="group flex items-center justify-between gap-4 py-4">
                      <span className="text-sm text-neutral-600">{label}</span>
                      <span className="flex items-center gap-2 text-right">
                        {value}
                        <ArrowUpRight className="size-4 text-neutral-400 transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5 group-hover:text-neutral-950" />
                      </span>
                    </a>
                  </li>
                ))}
              </ul>
            </div>

            <div data-reveal className="lg:col-span-7">
              <SalonMap className="h-[420px] rounded-3xl md:h-[540px]" />
            </div>
          </div>

          {/* Öffnungszeiten als Wochenleiste */}
          <div data-reveal className="mt-12 lg:mt-16">
            <div className="mb-4 flex items-baseline justify-between gap-4">
              <h3 className="font-display text-2xl md:text-3xl">Öffnungszeiten</h3>
              <p className="text-sm text-neutral-600">Montags nur Barber-Termine bei Tim</p>
            </div>
            <ol className="grid grid-cols-2 gap-2 sm:grid-cols-4 lg:grid-cols-7">
              {WEEK_ORDER.map((wd) => {
                const today = new Date().getDay() === wd
                const o = opening[wd]
                return (
                  <li
                    key={wd}
                    className={cn(
                      'flex flex-col justify-between gap-6 rounded-2xl p-4',
                      today ? 'bg-neutral-950 text-white' : o ? 'bg-white/70' : 'border border-dashed border-neutral-900/20 text-neutral-500',
                    )}
                  >
                    <span className="flex items-center justify-between text-sm">
                      {WEEKDAYS_LONG[wd]}
                      {today && <span className="text-xs text-white/60">Heute</span>}
                    </span>
                    <span className="text-lg font-medium tracking-tight tabular-nums">{o ? `${fmtTime(o.start)}–${fmtTime(o.end)}` : 'zu'}</span>
                  </li>
                )
              })}
            </ol>
          </div>
        </div>
      </section>

      <footer className="border-t">
        <div className="container-page flex flex-wrap items-center justify-between gap-4 py-8 pb-24 text-sm text-muted-foreground">
          <Logo />
          <div className="flex gap-6">
            <span>Impressum</span>
            <span>Datenschutz</span>
            <span>Fotos: Unsplash</span>
          </div>
          <span>© {new Date().getFullYear()} {SALON.fullName}</span>
        </div>
      </footer>
    </div>
  )
}
