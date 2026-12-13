import { useLayoutEffect, useRef } from 'react'
import { Link } from 'react-router-dom'
import { ArrowRight, ArrowDown } from 'lucide-react'
import { gsap, prefersReducedMotion } from '@/lib/gsap'
import { SALON } from '@/data/mock'

const MONTAGE = ['/images/hero/cut-wet.jpg', '/images/hero/cut-razor.jpg', '/images/hero/flick.jpg', '/images/hero/cut-comb.jpg', '/images/hero/curls.jpg', '/images/hero/cut-trim.jpg']
const FINAL = '/images/hero/cut-beard.jpg'
// Schnittlinie (diagonal) – oberes/unteres Polygon
const TOP = 'polygon(0% 0%, 100% 0%, 100% 38%, 0% 64%)'
const BOTTOM = 'polygon(0% 64%, 100% 38%, 100% 100%, 0% 100%)'

function Chars({ text }) {
  return text.split('').map((c, i) => (
    <span key={i} data-char className="inline-block will-change-transform">
      {c === ' ' ? ' ' : c}
    </span>
  ))
}

/** Hero „Der Schnitt“ – Film-Montage, Klinge schneidet das Bild, beim Scrollen wird es zum Rahmen */
export default function HeroCut() {
  const root = useRef(null)

  useLayoutEffect(() => {
    const ctx = gsap.context(() => {
      const q = gsap.utils.selector(root)
      if (prefersReducedMotion()) {
        gsap.set(q('[data-montage]'), { autoAlpha: 0 })
        gsap.set(q('[data-final]'), { autoAlpha: 1 })
        return
      }
      const tl = gsap.timeline({ defaults: { ease: 'expo.out' } })
      // 1 – Montage: schnelle Bildfolge im kleinen Rahmen
      tl.set(q('[data-final]'), { clipPath: 'inset(22% 30% 22% 30%)' })
      tl.fromTo(q('[data-frame]'), { clipPath: 'inset(50% 50% 50% 50%)' }, { clipPath: 'inset(22% 30% 22% 30%)', duration: 0.7, ease: 'expo.inOut' })
      q('[data-shot]').forEach((el, i) => {
        tl.fromTo(el, { clipPath: 'inset(100% 0% 0% 0%)', scale: 1.25 }, { clipPath: 'inset(0% 0% 0% 0%)', scale: 1, duration: 0.42, ease: 'power3.out' }, 0.55 + i * 0.17)
        tl.call(() => (q('[data-count]')[0].textContent = String(i + 1).padStart(2, '0')), null, 0.55 + i * 0.17)
      })
      const end = 0.55 + MONTAGE.length * 0.17 + 0.15
      // 2 – letztes Bild öffnet sich zum Vollbild
      tl.set(q('[data-final]'), { autoAlpha: 1 }, end)
      tl.set(q('[data-montage]'), { autoAlpha: 0 }, end + 0.05)
      tl.fromTo(q('[data-final]'), { clipPath: 'inset(22% 30% 22% 30%)' }, { clipPath: 'inset(0% 0% 0% 0% round 0px)', duration: 1.3, ease: 'expo.inOut' }, end)
      tl.fromTo(q('[data-final-img]'), { scale: 1.5 }, { scale: 1.08, duration: 1.6, ease: 'expo.inOut' }, end)
      // 3 – die Klinge: Linie zieht durch, Bild springt entlang der Linie auseinander
      const cut = end + 1.15
      tl.fromTo(q('[data-blade]'), { scaleX: 0, autoAlpha: 1 }, { scaleX: 1, duration: 0.45, ease: 'power4.inOut' }, cut)
      tl.to(q('[data-half="top"]'), { x: -18, y: -10, duration: 0.25, ease: 'power3.out' }, cut + 0.3)
      tl.to(q('[data-half="bottom"]'), { x: 18, y: 10, duration: 0.25, ease: 'power3.out' }, cut + 0.3)
      tl.to(q('[data-blade]'), { autoAlpha: 0, duration: 0.6 }, cut + 0.5)
      tl.to(q('[data-half]'), { x: 0, y: 0, duration: 1.4, ease: 'elastic.out(1, 0.6)' }, cut + 0.6)
      // 4 – Typo
      tl.fromTo(q('[data-char]'), { yPercent: 110, rotate: 6 }, { yPercent: 0, rotate: 0, duration: 1.2, stagger: 0.025 }, cut + 0.25)
      tl.fromTo(q('[data-fade]'), { autoAlpha: 0, y: 16 }, { autoAlpha: 1, y: 0, duration: 1, stagger: 0.08 }, cut + 0.7)

      // Montage nur beim ersten Besuch pro Sitzung – danach direkt ab dem Vollbild
      try {
        if (sessionStorage.getItem('berger-intro')) tl.seek(end - 0.1)
        sessionStorage.setItem('berger-intro', '1')
      } catch {
        /* privates Fenster o. Ä. */
      }

      // Scroll: Bild wird zum gerahmten Foto, Schrift zieht schneller nach oben
      const st = { trigger: root.current, start: 'top top', end: 'bottom top', scrub: 0.5 }
      gsap.to(q('[data-final]'), { clipPath: 'inset(6% 5% 18% 5% round 20px)', ease: 'none', scrollTrigger: st })
      gsap.to(q('[data-final-img]'), { scale: 1.25, ease: 'none', scrollTrigger: st })
      gsap.to(q('[data-title]'), { yPercent: -60, ease: 'none', scrollTrigger: st })
    }, root)
    return () => ctx.revert()
  }, [])

  return (
    <section ref={root} className="relative h-[calc(100svh-3.5rem)] min-h-[600px] overflow-hidden bg-neutral-950 text-white">
      {/* Montage */}
      <div data-montage className="absolute inset-0">
        <div data-frame className="absolute inset-0">
          {MONTAGE.map((src) => (
            <img key={src} data-shot src={src} alt="" className="absolute inset-0 size-full object-cover" style={{ clipPath: 'inset(100% 0 0 0)' }} />
          ))}
        </div>
        <span data-count className="absolute top-1/2 left-[calc(30%-3.5rem)] -translate-y-1/2 font-mono text-xs text-white/60">
          01
        </span>
        <span className="absolute top-1/2 right-[calc(30%-5.5rem)] -translate-y-1/2 font-mono text-xs text-white/60">/ 0{MONTAGE.length}</span>
      </div>

      {/* Finales Bild in zwei Hälften (für den Schnitt) */}
      <div data-final className="invisible absolute inset-0">
        {['top', 'bottom'].map((h) => (
          <div key={h} data-half={h} className="absolute inset-0" style={{ clipPath: h === 'top' ? TOP : BOTTOM }}>
            <img data-final-img src={FINAL} alt="Barber schneidet einen Bart mit der Schere" className="size-full object-cover object-[50%_30%]" />
          </div>
        ))}
        <div className="absolute inset-0 bg-gradient-to-t from-black/75 via-black/10 to-black/30" />
      </div>
      {/* Klinge */}
      <div
        data-blade
        className="invisible pointer-events-none absolute top-[51%] -left-[5%] h-px w-[110%] origin-left bg-white shadow-[0_0_24px_4px_rgba(255,255,255,0.6)]"
        style={{ transform: 'rotate(-13.5deg)' }}
      />

      {/* Inhalt */}
      <div className="relative z-10 flex h-full flex-col justify-end">
        <div className="container-page pb-24 md:pb-14">
          <div data-title>
            <p data-fade className="mb-5 text-sm text-white/70">
              {SALON.name} · {SALON.district}, {SALON.city} · seit {SALON.founded}
            </p>
            <h1 className="text-[clamp(3.4rem,10.5vw,10.5rem)] leading-[0.88]">
              <span className="block overflow-hidden pb-[0.06em]">
                <Chars text="Schnitt für" />
              </span>
              <span className="block overflow-hidden pb-[0.06em]">
                <Chars text="Schnitt." />
              </span>
            </h1>
          </div>
          <div className="mt-8 flex flex-wrap items-end justify-between gap-6 border-t border-white/20 pt-6">
            <p data-fade className="max-w-md text-white/75">
              Familiensalon mit fünf Friseur:innen. Wir nehmen uns Zeit für Beratung und für Schnitte, die auch zu Hause funktionieren.
            </p>
            <div data-fade className="flex items-center gap-3">
              <Link to="/buchen" className="group inline-flex h-12 items-center gap-2 rounded-full bg-white px-6 text-sm font-medium text-neutral-900 transition-colors hover:bg-neutral-200">
                Termin buchen <ArrowRight className="size-4 transition-transform group-hover:translate-x-0.5" />
              </Link>
              <span className="hidden size-12 place-items-center rounded-full border border-white/30 sm:grid">
                <ArrowDown className="size-4 animate-bounce" />
              </span>
            </div>
          </div>
        </div>
      </div>
    </section>
  )
}
