import { useLayoutEffect, useRef } from 'react'
import { Link } from 'react-router-dom'
import { ArrowRight, ArrowUpRight } from 'lucide-react'
import { gsap, prefersReducedMotion } from '@/lib/gsap'
import { SERVICES } from '@/data/mock'
import { fmtDuration } from '@/lib/date'
import { Button } from '@/components/ui/button'

const GROUPS = [...new Set(SERVICES.map((s) => s.category))].map((name) => {
  const items = SERVICES.filter((s) => s.category === name)
  return { name, items, from: Math.min(...items.map((s) => s.price)) }
})

/** Kompakte Preisliste: alle Kategorien auf einen Blick, jede Zeile führt direkt zur Buchung. */
export default function ServiceMenu() {
  const root = useRef(null)

  useLayoutEffect(() => {
    if (prefersReducedMotion()) return
    const ctx = gsap.context(() => {
      gsap.utils.toArray('[data-group]').forEach((group) => {
        const tl = gsap.timeline({ scrollTrigger: { trigger: group, start: 'top 88%' } })
        tl.from(group.querySelector('[data-rule]'), { scaleX: 0, transformOrigin: 'left', duration: 0.9, ease: 'expo.out' })
          .from(group.querySelector('[data-head]'), { opacity: 0, y: 8, duration: 0.5, ease: 'power3.out' }, 0.05)
          .from(group.querySelectorAll('[data-row]'), { opacity: 0, y: 10, duration: 0.5, stagger: 0.05, ease: 'power3.out' }, 0.15)
      })
    }, root)
    return () => ctx.revert()
  }, [])

  return (
    <div ref={root} className="grid gap-10 lg:grid-cols-[minmax(0,1fr)_minmax(0,2.6fr)] lg:gap-16">
      <div className="lg:sticky lg:top-24 lg:self-start">
        <h2 data-reveal className="text-3xl font-semibold tracking-tight md:text-4xl">
          Leistungen & Preise
        </h2>
        <p data-reveal className="mt-3 max-w-xs text-muted-foreground">
          Inklusive Beratung und Waschen. Endpreis je nach Haarlänge.
        </p>
        <Button data-reveal asChild className="mt-6 rounded-full">
          <Link to="/buchen">
            Termin buchen <ArrowRight />
          </Link>
        </Button>
      </div>

      <div className="gap-x-12 md:columns-2">
        {GROUPS.map((g) => (
          <section key={g.name} data-group aria-label={g.name} className="mb-10 break-inside-avoid">
            <div data-head className="flex items-baseline justify-between pb-2">
              <h3 className="text-sm font-semibold">{g.name}</h3>
              <span className="text-xs text-muted-foreground">ab {g.from} €</span>
            </div>
            <div data-rule className="h-px bg-foreground" />
            <ul>
              {g.items.map((s) => (
                <li key={s.id} data-row className="border-b">
                  <Link
                    to={`/buchen?leistung=${s.id}`}
                    className="group -mx-2 grid grid-cols-[1fr_auto] items-baseline gap-x-6 rounded-md px-2 py-3 transition-colors duration-300 hover:bg-foreground/[0.04] focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none"
                  >
                    <span className="min-w-0">
                      <span className="flex items-center gap-1.5 font-medium">
                        {s.name}
                        <ArrowUpRight className="size-3.5 -translate-x-1 opacity-0 transition-all duration-300 group-hover:translate-x-0 group-hover:opacity-100" />
                      </span>
                      <span className="block text-sm text-muted-foreground md:truncate">{s.desc}</span>
                    </span>
                    <span className="text-right">
                      <span className="block font-medium tabular-nums">
                        <span className="mr-1 text-xs font-normal text-muted-foreground">ab</span>
                        {s.price} €
                      </span>
                      <span className="block text-xs text-muted-foreground tabular-nums">{fmtDuration(s.duration)}</span>
                    </span>
                  </Link>
                </li>
              ))}
            </ul>
          </section>
        ))}
      </div>
    </div>
  )
}
