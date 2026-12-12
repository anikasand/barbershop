# Berger Friseure – Klick-Prototyp

Moderner Prototyp für einen Friseursalon (Familienbetrieb): Landingpage, Online-Terminbuchung, Termine verschieben/stornieren und eine Owner-/Admin-Sicht.
**Kein Backend:** Alle Daten sind gemockt und liegen im `localStorage` des Browsers.

## Features

**Kundensicht**
- Landingpage mit Three.js-Hero (prozedural modellierte Schere schneidet eine Haarsträhne), GSAP + Lenis Smooth Scroll
- Team-Slider mit echten Fotos, Profil und Arbeitsbeispielen pro Person (Pfeile, Tabs, Tastatur, Swipe)
- Salon, Leistungen mit Filter, Karte (OpenStreetMap), Öffnungszeiten aus den echten Arbeitszeiten
- Termin buchen in 4 Schritten: Leistung → Friseur:in (oder „egal“) → freie Zeiten → Name, E-Mail, Telefon
- Verfügbarkeit für das ganze Team oder eine bestimmte Person, inkl. Arbeitszeiten, Pausen und bestehenden Terminen
- Bestätigung mit Buchungscode und `.ics`-Kalenderdatei
- `/termin`: Termin per E-Mail + Code finden, verschieben oder absagen (Button „Demo-Termin laden“)

**Shop-Owner-Sicht** (`/admin`, Button „Hier einloggen als Shop Owner“ unten auf jeder Seite)
- Tageskalender aller Mitarbeitenden mit Kennzahlen (Termine, Umsatz, Auslastung)
- Termine per Drag & Drop verschieben (Zeit und Person), mit Konfliktprüfung und Undo
- Termin-Details mit Verschieben, Stornieren und Wiederherstellen sowie Verlauf
- Arbeitszeiten und Pausen pro Person und Wochentag. Wirkt sofort auf die Online-Buchung und warnt bei Konflikten
- Liste aller Termine mit Suche und Filtern
- „Demo-Daten zurücksetzen“

> Tipp für die Demo: Kundensicht und Admin in zwei Tabs öffnen. Eine Buchung erscheint sofort im Kalender.

## Stack

Vite · React · Tailwind CSS v4 · [shadcn/ui](https://ui.shadcn.com) (Radix) · lucide-react · sonner · react-day-picker · GSAP · Lenis · Three.js

## Lokal starten

```bash
npm install
npm run dev
```

## Deployment auf Cloudflare

**Cloudflare Pages (empfohlen)**
1. Repo auf GitHub/GitLab pushen
2. Cloudflare Dashboard → *Workers & Pages* → *Create* → *Pages* → *Connect to Git*
3. Framework preset: **Vite** · Build command: `npm run build` · Output directory: `dist`

Da kein `404.html` existiert, liefert Pages automatisch `index.html` für alle Routen (SPA). `/admin` und `/buchen` funktionieren also direkt.

**Alternativ als Worker mit Static Assets:** `npx wrangler deploy` (Konfiguration in `wrangler.jsonc`)

## Inhalte anpassen

Salonname, Adresse, Team, Leistungen, Preise und Standard-Arbeitszeiten liegen in `src/data/mock.js`.
Die Demo-Termine werden relativ zum aktuellen Datum erzeugt (`src/lib/seed.js`) und nach ein paar Tagen automatisch neu generiert.

## Bilder

Alle Fotos stammen von [Unsplash](https://unsplash.com/license) (frei nutzbar, auch kommerziell). Sie liegen lokal unter `public/images/` und sind Platzhalter für echte Fotos des Salons:

- Team (unsplash.com/photos/…): Sabine IxacjtwPdGM · Lena WXmHwPcFamo · Tim taZSJ6xmt48 · Amara A5xiXjyxmAU · Marcus -ucnC7PMDqE
- Arbeiten & Salon: WCPg9ROZbM0, W6cwaL7PMSw, MmDO1-ezCE4, FkAZqQJTbXM, MMz03PyCOZg, V2HDOQTJh3o, xO8OpsasyZA, PDDvMlScofU, fE42nRlBcG8, UnSFmJCCrW0, g0cSOCHaHiY, Md_DhaFsnCQ, tgPrIYnW3g4, X03HwElKqfM, wJoB8D3hnzc, jsuWg7IXx1k, LGXN4OSQSa4, 1_DAlXy0wng

## Struktur

```
src/
  data/mock.js          Inhalte, Team, Leistungen, Arbeitszeiten
  lib/store.jsx         Mock-„Backend“ (localStorage, Tab-Sync)
  lib/slots.js          Verfügbarkeitslogik
  lib/seed.js           Demo-Termine
  components/ui/        shadcn/ui-Komponenten
  components/           HeroScissors (Three.js), TeamSlider, SlotChooser, RescheduleDialog …
  pages/                Landing, Booking, Manage
  pages/admin/          Kalender, Arbeitszeiten, Terminliste
```
