import { lazy, Suspense, useLayoutEffect, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import Lenis from 'lenis'
import { ArrowRight, Clock, MapPin, Phone, Mail, AtSign } from 'lucide-react'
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
import { cn } from '@/lib/utils'

const HeroScissors = lazy(() => import('@/components/HeroScissors'))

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
      gsap
        .timeline({ defaults: { ease: 'expo.out' } })
        .from('[data-hero=line]', { yPercent: 105, duration: 1.2, stagger: 0.08 }, 0.1)
        .from('[data-hero=fade]', { y: 16, opacity: 0, duration: 0.9, stagger: 0.06 }, 0.4)
        .from('[data-hero=stage]', { clipPath: 'inset(8% 8% 8% 8% round 16px)', opacity: 0, duration: 1.4 }, 0.1)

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
    <div ref={root} className="min-h-screen">
      <SiteHeader onAnchor={onAnchor} />

      {/* HERO */}
      <section className="container-page grid items-center gap-10 py-10 md:py-14 lg:min-h-[calc(100svh-3.5rem)] lg:grid-cols-[minmax(0,1fr)_minmax(0,1.05fr)] lg:gap-16">
        <div className="max-w-xl">
          <p data-hero="fade" className="mb-6 flex items-center gap-2 text-sm text-muted-foreground">
            <span className={cn('size-2 rounded-full', status.open ? 'bg-emerald-500' : 'bg-neutral-300')} />
            {status.label} · {SALON.district}, {SALON.city}
          </p>
          <h1 className="text-[2.6rem] leading-[1.04] font-semibold tracking-[-0.035em] text-balance sm:text-[3.5rem] xl:text-[3.75rem]">
            <span className="block overflow-hidden pb-1">
              <span data-hero="line" className="block">
                Gute Haarschnitte
              </span>
            </span>
            <span className="block overflow-hidden pb-1">
              <span data-hero="line" className="block">
                brauchen Zeit.
              </span>
            </span>
            <span className="block overflow-hidden pb-1">
              <span data-hero="line" className="block text-muted-foreground">
                Wir nehmen sie uns.
              </span>
            </span>
          </h1>
          <p data-hero="fade" className="mt-6 text-lg leading-relaxed text-pretty text-muted-foreground">
            Berger Friseure ist ein Familiensalon mit fünf Friseur:innen. Sabine hat ihn {SALON.founded} eröffnet, heute
            arbeiten ihre Kinder Lena und Tim mit.
          </p>
          <div data-hero="fade" className="mt-8 flex flex-wrap gap-3">
            <Button size="lg" asChild>
              <Link to="/buchen">
                Termin buchen <ArrowRight />
              </Link>
            </Button>
            <Button size="lg" variant="outline" asChild>
              <a href="#leistungen" onClick={onAnchor('#leistungen')}>
                Leistungen & Preise
              </a>
            </Button>
          </div>
          <dl data-hero="fade" className="mt-12 grid grid-cols-3 gap-4 border-t pt-6 text-sm">
            <div>
              <dt className="text-muted-foreground">Seit</dt>
              <dd className="mt-1 font-medium">{SALON.founded}</dd>
            </div>
            <div>
              <dt className="text-muted-foreground">Team</dt>
              <dd className="mt-1 font-medium">{STYLISTS.length} Friseur:innen</dd>
            </div>
            <div>
              <dt className="text-muted-foreground">Adresse</dt>
              <dd className="mt-1 font-medium">{SALON.street}</dd>
            </div>
          </dl>
        </div>

        <div data-hero="stage" className="relative aspect-[4/5] overflow-hidden rounded-2xl border bg-[#efece7] sm:aspect-[5/5] lg:aspect-auto lg:h-[min(680px,calc(100svh-8rem))]">
          <Suspense fallback={null}>
            <HeroScissors />
          </Suspense>
          <div className="pointer-events-none absolute right-4 bottom-4 left-4 flex items-end justify-between gap-4 text-xs text-neutral-600">
            <span>Schnitt · Farbe · Barber</span>
            <span>Lindenstraße 24, Köln</span>
          </div>
        </div>
      </section>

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
      <section id="kontakt" className="border-t py-20 md:py-28">
        <div className="container-page grid gap-10 lg:grid-cols-[minmax(0,1.2fr)_minmax(0,1fr)]">
          <div data-reveal className="overflow-hidden rounded-xl border">
            <iframe
              title="Karte"
              className="h-[380px] w-full grayscale-[0.4] lg:h-full"
              loading="lazy"
              src={`https://www.openstreetmap.org/export/embed.html?bbox=${SALON.lng - 0.008}%2C${SALON.lat - 0.004}%2C${SALON.lng + 0.008}%2C${SALON.lat + 0.004}&layer=mapnik&marker=${SALON.lat}%2C${SALON.lng}`}
            />
          </div>
          <div>
            <h2 data-reveal className="text-3xl font-semibold tracking-tight md:text-4xl">
              Besuch uns
            </h2>
            <ul data-reveal className="mt-6 space-y-3 text-sm">
              <li className="flex gap-3">
                <MapPin className="mt-0.5 size-4 text-muted-foreground" />
                <span>
                  {SALON.street}, {SALON.zip} {SALON.city}
                  <br />
                  <span className="text-muted-foreground">{SALON.transit}</span>
                </span>
              </li>
              <li className="flex gap-3">
                <Phone className="mt-0.5 size-4 text-muted-foreground" />
                <a href={`tel:${SALON.phone.replace(/\s/g, '')}`} className="hover:underline">
                  {SALON.phone}
                </a>
              </li>
              <li className="flex gap-3">
                <Mail className="mt-0.5 size-4 text-muted-foreground" />
                {SALON.email}
              </li>
              <li className="flex gap-3">
                <AtSign className="mt-0.5 size-4 text-muted-foreground" />
                {SALON.instagram}
              </li>
            </ul>
            <Separator className="my-8" />
            <h3 data-reveal className="mb-3 flex items-center gap-2 text-sm font-medium">
              <Clock className="size-4 text-muted-foreground" /> Öffnungszeiten
            </h3>
            <dl data-reveal className="text-sm">
              {WEEK_ORDER.map((wd) => (
                <div key={wd} className={cn('flex justify-between py-1.5', new Date().getDay() === wd && 'font-medium')}>
                  <dt>{WEEKDAYS_LONG[wd]}</dt>
                  <dd className={cn('tabular-nums', !opening[wd] && 'text-muted-foreground')}>
                    {opening[wd] ? `${fmtTime(opening[wd].start)} – ${fmtTime(opening[wd].end)}` : 'geschlossen'}
                  </dd>
                </div>
              ))}
            </dl>
            <p className="mt-3 text-xs text-muted-foreground">Montags nur Barber-Termine bei Tim.</p>
            <div data-reveal className="mt-8 flex flex-wrap gap-2">
              <Button asChild>
                <Link to="/buchen">Termin buchen</Link>
              </Button>
              <Button variant="outline" asChild>
                <Link to="/termin">Termin verschieben oder absagen</Link>
              </Button>
            </div>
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
