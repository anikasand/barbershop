import { useState } from 'react'
import { NavLink, Route, Routes, useNavigate, Link } from 'react-router-dom'
import { CalendarDays, Clock, List, LogOut, Menu, RotateCcw, ExternalLink } from 'lucide-react'
import { toast } from 'sonner'
import { isAdmin, loginAdmin, logoutAdmin } from '@/lib/admin'
import { useStore } from '@/lib/store'
import { getStylist } from '@/data/mock'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Sheet, SheetContent, SheetTitle } from '@/components/ui/sheet'
import Logo from '@/components/Logo'
import StylistAvatar from '@/components/StylistAvatar'
import CalendarView from './CalendarView'
import HoursView from './HoursView'
import ListView from './ListView'
import { cn } from '@/lib/utils'

export default function Admin() {
  const [authed, setAuthed] = useState(isAdmin)
  if (!authed)
    return (
      <AdminLogin
        onLogin={() => {
          loginAdmin()
          setAuthed(true)
        }}
      />
    )
  return <AdminShell onLogout={() => (logoutAdmin(), setAuthed(false))} />
}

function AdminLogin({ onLogin }) {
  return (
    <div className="grid min-h-screen place-items-center bg-muted/40 p-6">
      <div className="w-full max-w-sm rounded-xl border bg-card p-8 shadow-sm">
        <Logo />
        <h1 className="mt-8 text-2xl font-semibold tracking-tight">Anmelden</h1>
        <p className="mt-1 text-sm text-muted-foreground">Salon-Verwaltung. Im Prototyp ist kein Passwort nötig.</p>
        <form
          className="mt-6 space-y-4"
          onSubmit={(e) => {
            e.preventDefault()
            onLogin()
          }}
        >
          <div className="grid gap-2">
            <Label htmlFor="a-mail">E-Mail</Label>
            <Input id="a-mail" defaultValue="sabine@berger-friseure.de" readOnly />
          </div>
          <div className="grid gap-2">
            <Label htmlFor="a-pw">Passwort</Label>
            <Input id="a-pw" type="password" defaultValue="demo-passwort" readOnly />
          </div>
          <Button type="submit" className="w-full">
            Hier einloggen als Shop Owner
          </Button>
        </form>
        <Button variant="link" asChild className="mt-4 w-full text-muted-foreground">
          <Link to="/">Zurück zur Webseite</Link>
        </Button>
      </div>
    </div>
  )
}

const NAV = [
  ['/admin', 'Kalender', CalendarDays, true],
  ['/admin/termine', 'Alle Termine', List],
  ['/admin/arbeitszeiten', 'Arbeitszeiten', Clock],
]

function Sidebar({ onLogout, onNavigate }) {
  const { reset } = useStore()
  const navigate = useNavigate()
  const owner = getStylist('sabine')
  const item = 'flex items-center gap-2.5 rounded-md px-2.5 py-2 text-left text-sm whitespace-nowrap transition-colors'
  return (
    <div className="flex h-full flex-col gap-6 p-4">
      <div className="px-2.5 pt-1">
        <Logo to="/admin" />
      </div>
      <nav className="grid gap-0.5">
        {NAV.map(([to, label, Icon, end]) => (
          <NavLink
            key={to}
            to={to}
            end={end}
            onClick={onNavigate}
            className={({ isActive }) =>
              cn(item, isActive ? 'bg-background font-medium shadow-xs ring-1 ring-border' : 'text-muted-foreground hover:bg-background/60 hover:text-foreground')
            }
          >
            <Icon className="size-4" /> {label}
          </NavLink>
        ))}
      </nav>
      <div className="mt-auto grid gap-0.5 pb-16">
        <button
          className={cn(item, 'text-muted-foreground hover:bg-background/60 hover:text-foreground')}
          onClick={() => {
            if (confirm('Alle Demo-Daten auf den Ausgangszustand zurücksetzen?')) {
              reset()
              toast.success('Demo-Daten zurückgesetzt')
            }
          }}
        >
          <RotateCcw className="size-4" /> Demo-Daten zurücksetzen
        </button>
        <button className={cn(item, 'text-muted-foreground hover:bg-background/60 hover:text-foreground')} onClick={() => navigate('/')}>
          <ExternalLink className="size-4" /> Zur Webseite
        </button>
        <div className="mt-3 flex items-center gap-3 border-t px-2.5 pt-4">
          <StylistAvatar stylist={owner} />
          <div className="min-w-0 flex-1 text-sm leading-tight">
            <p className="truncate font-medium">{owner.name}</p>
            <p className="text-xs text-muted-foreground">Inhaberin</p>
          </div>
          <Button variant="ghost" size="icon" onClick={onLogout} aria-label="Abmelden">
            <LogOut />
          </Button>
        </div>
      </div>
    </div>
  )
}

function AdminShell({ onLogout }) {
  const [open, setOpen] = useState(false)
  return (
    <div className="min-h-screen lg:grid lg:grid-cols-[240px_minmax(0,1fr)]">
      <aside className="sticky top-0 hidden h-screen border-r bg-muted/50 lg:block">
        <Sidebar onLogout={onLogout} />
      </aside>
      <header className="sticky top-0 z-30 flex h-14 items-center justify-between border-b bg-background/90 px-4 backdrop-blur lg:hidden">
        <Logo to="/admin" />
        <Button variant="outline" size="icon" onClick={() => setOpen(true)} aria-label="Menü">
          <Menu />
        </Button>
      </header>
      <Sheet open={open} onOpenChange={setOpen}>
        <SheetContent side="left" className="w-72 bg-muted p-0">
          <SheetTitle className="sr-only">Menü</SheetTitle>
          <Sidebar onLogout={onLogout} onNavigate={() => setOpen(false)} />
        </SheetContent>
      </Sheet>
      <main className="min-w-0 px-4 py-6 pb-28 sm:px-6 lg:px-10 lg:py-8">
        <Routes>
          <Route index element={<CalendarView />} />
          <Route path="termine" element={<ListView />} />
          <Route path="arbeitszeiten" element={<HoursView />} />
        </Routes>
      </main>
    </div>
  )
}
