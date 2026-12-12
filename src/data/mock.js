/**
 * Alle Inhalte & Demo-Daten des Prototyps.
 * Für einen anderen Salon einfach hier Texte, Team und Leistungen austauschen.
 */

export const SALON = {
  name: 'Berger',
  fullName: 'Berger Friseure',
  founded: 2016,
  street: 'Lindenstraße 24',
  zip: '50674',
  city: 'Köln',
  district: 'Belgisches Viertel',
  phone: '+49 221 123 456 78',
  email: 'hallo@berger-friseure.de',
  instagram: '@berger.friseure',
  rating: '4,9',
  reviews: 412,
  regulars: 6800,
  lat: 50.9369,
  lng: 6.9326,
  transit: 'U-Bahn Rudolfplatz · 4 Min. zu Fuß',
}

export const STYLISTS = [
  {
    id: 'sabine',
    name: 'Sabine Berger',
    short: 'Sabine',
    role: 'Gründerin & Friseurmeisterin',
    since: 2016,
    experience: 27,
    color: '#b4693f',
    photo: '/images/team/sabine.jpg',
    work: ['/images/work/sabine-1.jpg', '/images/work/sabine-2.jpg', '/images/work/sabine-3.jpg'],
    bio: 'Hat 2016 mit zwei Stühlen in der Lindenstraße angefangen. Vorher zwölf Jahre in einem großen Salon in Düsseldorf. Ihr Fachgebiet ist Farbe: von Glossings bis zu kompletten Farbwechseln, immer haarschonend.',
    specialties: ['Farbe', 'Balayage', 'Grau-Übergänge'],
    quote: 'Farbe soll aussehen, als wäre sie immer schon da gewesen.',
  },
  {
    id: 'lena',
    name: 'Lena Berger',
    short: 'Lena',
    role: 'Stylistin',
    since: 2018,
    experience: 9,
    color: '#5f7f5a',
    photo: '/images/team/lena.jpg',
    work: ['/images/work/lena-1.jpg', '/images/work/lena-2.jpg', '/images/work/lena-3.jpg'],
    bio: 'Sabines Tochter. Hat im Salon gelernt und danach ein Jahr in London assistiert. Mag Schnitte, die auch ohne Föhn funktionieren: Bobs, Stufen, Curtain Bangs.',
    specialties: ['Bobs', 'Stufenschnitte', 'Wellen'],
    quote: 'Weniger stylen, mehr Bewegung.',
  },
  {
    id: 'tim',
    name: 'Tim Berger',
    short: 'Tim',
    role: 'Barber',
    since: 2020,
    experience: 7,
    color: '#4e6a8f',
    photo: '/images/team/tim.jpg',
    work: ['/images/work/tim-1.jpg', '/images/work/tim-2.jpg', '/images/work/tim-3.jpg'],
    bio: 'Der Sohn im Haus. Fades, Konturen und Bartpflege mit heißem Tuch. Montags ist sein Stuhl der einzige, der läuft, und meistens ist er ausgebucht.',
    specialties: ['Skin Fade', 'Bart', 'Nassrasur'],
    quote: 'Die Kontur macht den Unterschied.',
  },
  {
    id: 'amara',
    name: 'Amara Okafor',
    short: 'Amara',
    role: 'Stylistin · Locken & Hochsteck',
    since: 2019,
    experience: 12,
    color: '#8a4f7d',
    photo: '/images/team/amara.jpg',
    work: ['/images/work/amara-1.jpg', '/images/work/amara-2.jpg', '/images/work/amara-3.jpg'],
    bio: 'Seit 2019 im Team. Spezialistin für lockiges und krauses Haar, Braids und Brautfrisuren. Samstags oft schon früh für Hochzeiten im Salon.',
    specialties: ['Curly Cut', 'Braids', 'Brautstyling'],
    quote: 'Jede Locke hat ihren eigenen Kopf.',
  },
  {
    id: 'marcus',
    name: 'Marcus Boateng',
    short: 'Marcus',
    role: 'Herren & Klassik',
    since: 2021,
    experience: 15,
    color: '#7a6a3a',
    photo: '/images/team/marcus.jpg',
    work: ['/images/work/marcus-1.jpg', '/images/work/marcus-2.jpg', '/images/work/marcus-3.jpg'],
    bio: 'Kam 2021 aus Hamburg dazu. Klassische Herrenschnitte mit Schere, saubere Übergänge und eine ruhige Hand. Nimmt sich gern Zeit für die Beratung.',
    specialties: ['Scherenschnitt', 'Klassik', 'Afro-Haar'],
    quote: 'Ein guter Schnitt wächst schön heraus.',
  },
]

export const SERVICES = [
  { id: 'damen', name: 'Damen · Schnitt & Styling', category: 'Damen', duration: 60, price: 62, desc: 'Beratung, Waschen, Schnitt, Föhnen', stylists: ['sabine', 'lena', 'amara'] },
  { id: 'foehnen', name: 'Waschen & Föhnen', category: 'Damen', duration: 45, price: 38, desc: 'Glatt, Wellen oder Volumen', stylists: ['sabine', 'lena', 'amara'] },
  { id: 'locken', name: 'Curly Cut', category: 'Damen', duration: 75, price: 79, desc: 'Trockenschnitt für Locken, inkl. Pflege', stylists: ['amara', 'lena'] },
  { id: 'herren', name: 'Herren · Schnitt', category: 'Herren', duration: 30, price: 34, desc: 'Waschen, Schnitt, Styling', stylists: ['marcus', 'tim', 'lena'] },
  { id: 'bart', name: 'Bart · Trim & Kontur', category: 'Herren', duration: 30, price: 24, desc: 'Inkl. heißem Tuch & Öl', stylists: ['tim', 'marcus'] },
  { id: 'kinder', name: 'Kinderhaarschnitt', category: 'Kinder', duration: 30, price: 22, desc: 'Bis 12 Jahre', stylists: ['sabine', 'lena', 'tim', 'amara', 'marcus'] },
  { id: 'farbe', name: 'Farbe · Ansatz & Glanz', category: 'Farbe', duration: 90, price: 89, desc: 'Ansatzfarbe inkl. Glossing', stylists: ['sabine', 'lena'] },
  { id: 'balayage', name: 'Balayage', category: 'Farbe', duration: 150, price: 169, desc: 'Freihand, weiche Übergänge, inkl. Schnitt', stylists: ['sabine', 'lena'] },
  { id: 'hochsteck', name: 'Hochsteckfrisur', category: 'Event', duration: 60, price: 75, desc: 'Für Hochzeit, Abiball & Events', stylists: ['amara', 'lena'] },
]

const h = (s) => {
  const [hh, mm = 0] = String(s).split(':').map(Number)
  return hh * 60 + mm
}
const day = (start, end, pauseStart = null, pauseEnd = null) => ({
  on: true,
  start: h(start),
  end: h(end),
  pauseStart: pauseStart ? h(pauseStart) : null,
  pauseEnd: pauseEnd ? h(pauseEnd) : null,
})
const off = () => ({ on: false, start: h(9), end: h(18), pauseStart: null, pauseEnd: null })

/** Index = Wochentag (0 = Sonntag … 6 = Samstag) */
export const DEFAULT_HOURS = {
  sabine: [off(), off(), day(9, 18, '13:00', '13:30'), day(9, 18, '13:00', '13:30'), day(9, 18, '13:00', '13:30'), day(9, 18, '13:00', '13:30'), day(9, 15)],
  lena: [off(), off(), day(11, 20, '15:00', '15:30'), day(11, 20, '15:00', '15:30'), day(11, 20, '15:00', '15:30'), day(10, 19, '14:00', '14:30'), day(9, 15)],
  tim: [off(), day(10, 18, '14:00', '14:30'), day(10, 19, '14:00', '14:30'), off(), day(10, 19, '14:00', '14:30'), day(10, 19, '14:00', '14:30'), day(9, 16)],
  amara: [off(), off(), off(), day(9, 18, '13:30', '14:00'), day(9, 18, '13:30', '14:00'), day(9, 18, '13:30', '14:00'), day(8, 16)],
  marcus: [off(), off(), day(9, 17, '12:30', '13:00'), day(9, 17, '12:30', '13:00'), off(), day(9, 17, '12:30', '13:00'), day(9, 14)],
}

export const CUSTOMER_NAMES = [
  'Julia Schneider', 'Max Hoffmann', 'Sophie Wagner', 'Leon Becker', 'Emma Schulz', 'Paul Fischer',
  'Mia Weber', 'Jonas Meyer', 'Hannah Koch', 'Felix Richter', 'Lea Klein', 'Noah Wolf',
  'Clara Schröder', 'Elias Neumann', 'Marie Schwarz', 'Ben Zimmermann', 'Anna Braun', 'Luca Krüger',
  'Laura Hartmann', 'David Lange', 'Nina Schmitz', 'Tom Werner', 'Sarah Krause', 'Finn Meier',
  'Lisa Lehmann', 'Moritz Schmid', 'Katharina Schulze', 'Jan Maier', 'Elif Yılmaz', 'Can Öztürk',
  'Greta Köhler', 'Anton Herrmann', 'Ida König', 'Emil Walter', 'Johanna Mayer', 'Karl Huber',
]

export const getStylist = (id) => STYLISTS.find((s) => s.id === id)
export const getService = (id) => SERVICES.find((s) => s.id === id)

/** Beispiel-Schnitte für die Kunden-Galerie (Bilder in /public/testemonials) */
export const GALLERY = [
  { src: '/testemonials/kunde-1.jpg', title: 'Textured Crop', detail: 'High Fade · Vollbart in Form', stylist: 'tim', service: 'herren' },
  { src: '/testemonials/kunde-2.jpg', title: 'Slick Back', detail: 'Taper · Bartkontur', stylist: 'marcus', service: 'herren' },
  { src: '/testemonials/kunde-3.jpg', title: 'Short Quiff', detail: 'Mid Fade · scharfe Kontur', stylist: 'tim', service: 'herren' },
  { src: '/testemonials/kunde-4.jpg', title: 'Curly Fringe', detail: 'Low Taper · Strähnen', stylist: 'marcus', service: 'herren' },
  { src: '/testemonials/kunde-5.jpg', title: 'Flow', detail: 'Low Fade · Bart getrimmt', stylist: 'marcus', service: 'herren' },
  { src: '/testemonials/kunde-6.jpg', title: 'Messy Crop', detail: 'Drop Fade · Locken', stylist: 'tim', service: 'herren' },
  { src: '/testemonials/kunde-7.jpg', title: 'French Crop', detail: 'Mid Skin Fade', stylist: 'tim', service: 'herren' },
]
