import { useLayoutEffect, useRef } from 'react'
import { Link } from 'react-router-dom'
import Lenis from 'lenis'
import { ArrowRight, ArrowUpRight, Navigation, Phone } from 'lucide-react'
import { gsap, ScrollTrigger, prefersReducedMotion } from '@/lib/gsap'
import { SALON } from '@/data/mock'
import { useStore } from '@/lib/store'
import { salonOpening } from '@/lib/slots'
import { fmtTime, nowMinutes } from '@/lib/date'
import { Button } from '@/components/ui/button'
import SiteHeader from '@/components/SiteHeader'
import TeamSlider from '@/components/TeamSlider'
import CustomerGallery from '@/components/CustomerGallery'
import Logo from '@/components/Logo'
import SalonMap from '@/components/SalonMap'
import HeroCut from '@/components/HeroCut'
import SalonShowcase from '@/components/SalonShowcase'
import ServiceMenu from '@/components/ServiceMenu'
import OpeningHours from '@/components/OpeningHours'



const CONTACTS = [
  ['Telefon', SALON.phone, `tel:${SALON.phone.replace(/\s/g, '')}`],
  ['E-Mail', SALON.email, `mailto:${SALON.email}`],
  ['Instagram', SALON.instagram, `https://instagram.com/${SALON.instagram.replace('@', '')}`],
]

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
      <section id="salon" className="overflow-x-clip border-t bg-muted/40 py-20 md:py-28">
        <div className="container-page">
          <SalonShowcase />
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
          <ServiceMenu />
        </div>
      </section>

      {/* KONTAKT */}
      <section id="kontakt" className="border-t py-20 md:py-28">
        <div className="container-page">
          <h2 data-reveal className="text-[clamp(3rem,8vw,7.5rem)] leading-[0.9]">
            Komm vorbei.
          </h2>

          <div className="mt-12 grid gap-10 lg:mt-16 lg:grid-cols-12 lg:gap-12">
            <div className="flex flex-col lg:col-span-5">
              <div data-reveal>
                <p className="text-sm text-muted-foreground">Adresse</p>
                <address className="mt-2 text-3xl leading-tight font-medium tracking-tight not-italic md:text-4xl">
                  {SALON.street}
                  <br />
                  {SALON.zip} {SALON.city}
                </address>
                <p className="mt-3 text-muted-foreground">
                  {SALON.district} · {SALON.transit}
                </p>
                <div className="mt-6 flex flex-wrap gap-2">
                  <Button asChild size="lg" className="rounded-full">
                    <a href={`https://www.google.com/maps/dir/?api=1&destination=${encodeURIComponent(`${SALON.street}, ${SALON.zip} ${SALON.city}`)}`} target="_blank" rel="noreferrer">
                      <Navigation /> Route planen
                    </a>
                  </Button>
                  <Button asChild size="lg" variant="outline" className="rounded-full">
                    <a href={`tel:${SALON.phone.replace(/\s/g, '')}`}>
                      <Phone /> Anrufen
                    </a>
                  </Button>
                </div>
              </div>

              {/* Kontakt links, Öffnungszeiten rechts daneben */}
              <div data-reveal className="mt-10 grid gap-8 border-t pt-6 sm:grid-cols-2 lg:mt-auto">
                <ul className="space-y-4">
                  {CONTACTS.map(([label, value, href]) => (
                    <li key={label}>
                      <p className="text-sm text-muted-foreground">{label}</p>
                      <a href={href} className="group mt-0.5 inline-flex items-center gap-1 text-sm font-medium">
                        <span className="bg-[linear-gradient(currentColor,currentColor)] bg-[length:0%_1px] bg-left-bottom bg-no-repeat pb-px transition-[background-size] duration-300 group-hover:bg-[length:100%_1px]">
                          {value}
                        </span>
                        <ArrowUpRight className="size-3.5 text-muted-foreground transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5 group-hover:text-foreground" />
                      </a>
                    </li>
                  ))}
                </ul>
                <OpeningHours hours={state.hours} status={status} />
              </div>
            </div>

            <div data-reveal className="lg:col-span-7">
              <SalonMap className="h-[420px] rounded-3xl md:h-[540px]" />
            </div>
          </div>
        </div>
      </section>

      <footer className="bg-neutral-950 text-neutral-400 [&_.text-muted-foreground]:text-neutral-500">
        <div className="container-page pt-16 pb-24">
          <div className="grid gap-10 md:grid-cols-12">
            <div className="md:col-span-5">
              <Logo className="text-white" />
              <p className="mt-3 max-w-xs text-sm">Friseur & Barber im Belgischen Viertel, seit {SALON.founded}.</p>
              <Button asChild variant="secondary" className="mt-6 rounded-full bg-white text-neutral-950 hover:bg-neutral-200">
                <Link to="/buchen">
                  Termin buchen <ArrowRight />
                </Link>
              </Button>
            </div>
            <div className="text-sm md:col-span-3">
              <p className="text-white">Besuch</p>
              <p className="mt-3 leading-relaxed">
                {SALON.street}
                <br />
                {SALON.zip} {SALON.city}
              </p>
            </div>
            <div className="text-sm md:col-span-4">
              <p className="text-white">Kontakt</p>
              <ul className="mt-3 space-y-1.5">
                {CONTACTS.map(([label, value, href]) => (
                  <li key={label}>
                    <a href={href} className="transition-colors hover:text-white">
                      {value}
                    </a>
                  </li>
                ))}
              </ul>
            </div>
          </div>
          <div className="mt-14 flex flex-wrap items-center justify-between gap-4 border-t border-white/10 pt-6 text-xs">
            <span>© {new Date().getFullYear()} {SALON.fullName}</span>
            <div className="flex gap-6">
              <span>Impressum</span>
              <span>Datenschutz</span>
              <span>Fotos: Unsplash</span>
            </div>
          </div>
        </div>
      </footer>
    </div>
  )
}
