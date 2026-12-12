import { Link, useLocation } from 'react-router-dom'
import { Button } from '@/components/ui/button'
import Logo from './Logo'

const LINKS = [
  ['Salon', '#salon'],
  ['Team', '#team'],
  ['Galerie', '#galerie'],
  ['Leistungen', '#leistungen'],
  ['Kontakt', '#kontakt'],
]

export default function SiteHeader({ onAnchor }) {
  const { pathname } = useLocation()
  const home = pathname === '/'
  return (
    <header className="sticky top-0 z-40 border-b bg-background/85 backdrop-blur supports-[backdrop-filter]:bg-background/70">
      <div className="container-page flex h-14 items-center justify-between gap-6">
        <Logo />
        <nav className="hidden items-center gap-6 text-sm text-muted-foreground md:flex">
          {LINKS.map(([label, hash]) =>
            home ? (
              <a key={hash} href={hash} onClick={onAnchor?.(hash)} className="transition-colors hover:text-foreground">
                {label}
              </a>
            ) : (
              <Link key={hash} to={`/${hash}`} className="transition-colors hover:text-foreground">
                {label}
              </Link>
            ),
          )}
        </nav>
        <div className="flex items-center gap-2">
          <Button variant="ghost" size="sm" asChild className="hidden sm:inline-flex">
            <Link to="/termin">Termin verwalten</Link>
          </Button>
          <Button size="sm" asChild>
            <Link to="/buchen">Termin buchen</Link>
          </Button>
        </div>
      </div>
    </header>
  )
}
