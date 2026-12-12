import { useEffect, useRef } from 'react'
import * as THREE from 'three'
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js'
import { gsap } from '@/lib/gsap'

/**
 * Prozedural modellierte Friseurschere, die eine Haarsträhne schneidet.
 * Kein externes 3D-Modell nötig – alles aus Three.js-Geometrie.
 */

// Eine Scherenhälfte: Klinge (+X), Schaft & Auge (−X), Drehpunkt im Ursprung
function bladeShape() {
  const s = new THREE.Shape()
  s.moveTo(-0.3, -0.02)
  s.lineTo(3.25, 0.0) // Schneide bis zur Spitze
  s.quadraticCurveTo(2.2, 0.34, 0.5, 0.3) // Klingenrücken
  s.quadraticCurveTo(-0.1, 0.3, -0.45, 0.18)
  s.quadraticCurveTo(-1.1, -0.05, -1.62, -0.24) // Schaft oben
  s.lineTo(-1.45, -0.44)
  s.quadraticCurveTo(-0.95, -0.2, -0.3, -0.02) // Schaft unten
  return s
}

function makeHalf(steel, dark, mirrored) {
  const g = new THREE.Group()
  const depth = 0.05
  const geo = new THREE.ExtrudeGeometry(bladeShape(), {
    depth,
    bevelEnabled: true,
    bevelThickness: 0.018,
    bevelSize: 0.016,
    bevelSegments: 3,
    curveSegments: 32,
  })
  geo.translate(0, 0, -depth / 2)
  g.add(new THREE.Mesh(geo, steel))

  const ring = new THREE.Mesh(new THREE.TorusGeometry(0.4, 0.075, 20, 72), steel)
  ring.position.set(-1.82, -0.62, 0)
  ring.scale.set(1, 0.86, 1)
  g.add(ring)
  // Gummi-Einsatz im Fingerauge
  const insert = new THREE.Mesh(new THREE.TorusGeometry(0.33, 0.028, 12, 64), dark)
  insert.position.copy(ring.position)
  insert.scale.copy(ring.scale)
  g.add(insert)

  if (!mirrored) {
    // Fingerhaken
    const curve = new THREE.QuadraticBezierCurve3(
      new THREE.Vector3(-2.05, -0.98, 0),
      new THREE.Vector3(-2.35, -1.45, 0),
      new THREE.Vector3(-2.05, -1.6, 0),
    )
    const hook = new THREE.Mesh(new THREE.TubeGeometry(curve, 24, 0.05, 12, false), steel)
    g.add(hook)
    const tip = new THREE.Mesh(new THREE.SphereGeometry(0.06, 16, 16), steel)
    tip.position.copy(curve.getPoint(1))
    g.add(tip)
  }
  if (mirrored) g.scale.y = -1
  return g
}

function strandGeometry(len, rnd, radius = 0.0075) {
  const pts = []
  const n = 6
  const amp = 0.03 + rnd() * 0.05
  const ph = rnd() * Math.PI * 2
  for (let i = 0; i <= n; i++) {
    const t = i / n
    pts.push(new THREE.Vector3(Math.sin(t * 5 + ph) * amp, -t * len, Math.cos(t * 4 + ph) * amp * 0.6))
  }
  return new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 24, radius, 5, false)
}

export default function HeroScissors() {
  const mountRef = useRef(null)

  useEffect(() => {
    const mount = mountRef.current
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches

    let renderer
    try {
      renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true, powerPreference: 'high-performance' })
    } catch {
      return
    }
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2))
    renderer.toneMapping = THREE.ACESFilmicToneMapping
    renderer.toneMappingExposure = 1.05
    mount.appendChild(renderer.domElement)

    const scene = new THREE.Scene()
    const pmrem = new THREE.PMREMGenerator(renderer)
    const envTex = pmrem.fromScene(new RoomEnvironment(), 0.02).texture
    scene.environmentIntensity = 1.15
    scene.environment = envTex

    const camera = new THREE.PerspectiveCamera(32, 1, 0.1, 100)
    camera.position.set(0, 0, 9)

    const key = new THREE.DirectionalLight('#ffffff', 1.4)
    key.position.set(3, 5, 6)
    scene.add(key)
    const rim = new THREE.DirectionalLight('#ffe9d2', 1.2)
    rim.position.set(-5, -2, -3)
    scene.add(rim)

    // --- Materialien
    const steel = new THREE.MeshPhysicalMaterial({
      color: '#d4d6db',
      metalness: 1,
      roughness: 0.1,
      clearcoat: 0.6,
      clearcoatRoughness: 0.2,
    })
    const dark = new THREE.MeshStandardMaterial({ color: '#1c1b1a', roughness: 0.6 })
    const gold = new THREE.MeshPhysicalMaterial({ color: '#c8a46a', metalness: 1, roughness: 0.25 })
    const hairDark = new THREE.MeshStandardMaterial({ color: '#3a2419', roughness: 0.55, metalness: 0.05 })
    const hairLight = new THREE.MeshStandardMaterial({ color: '#8a5d3b', roughness: 0.5, metalness: 0.05 })

    // --- Schere
    const world = new THREE.Group()
    scene.add(world)

    const scissors = new THREE.Group()
    const halfA = makeHalf(steel, dark, false)
    const halfB = makeHalf(steel, dark, true)
    halfA.position.z = 0.045
    halfB.position.z = -0.045
    scissors.add(halfA, halfB)
    const screw = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.11, 0.2, 40), gold)
    screw.rotation.x = Math.PI / 2
    scissors.add(screw)
    const slot = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.025, 0.03), dark)
    slot.position.z = 0.1
    slot.rotation.z = 0.6
    scissors.add(slot)

    // Spitze nach links, Drehpunkt rechts – leicht gekippt für Tiefe
    const scissorsPivot = new THREE.Group()
    scissorsPivot.add(scissors)
    scissors.rotation.z = Math.PI
    scissorsPivot.position.set(0.85, -0.35, 0)
    scissorsPivot.rotation.set(-0.45, 0.25, -0.08)
    world.add(scissorsPivot)

    // Schnittpunkt der Strähne entlang der Klinge
    const CUT_DIST = 1.75
    world.updateMatrixWorld(true)
    const cutWorld = scissors.localToWorld(new THREE.Vector3(CUT_DIST, 0, 0))

    // --- Hängende Strähne
    let seed = 7
    const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647)
    const lock = new THREE.Group()
    lock.position.set(cutWorld.x, 7, cutWorld.z)
    const LOCK_LEN = 7 - cutWorld.y + 0.05
    for (let i = 0; i < 80; i++) {
      const m = new THREE.Mesh(strandGeometry(LOCK_LEN - rnd() * 0.15, rnd, 0.006 + rnd() * 0.004), rnd() < 0.3 ? hairLight : hairDark)
      const off = rnd() - 0.5
      m.position.set(off * 0.3, 0, (rnd() - 0.5) * 0.24)
      m.rotation.z = off * 0.035 // leicht aufgefächert
      lock.add(m)
    }
    world.add(lock)

    // --- Fallende Haare (Pool)
    const pieceGeos = Array.from({ length: 8 }, () => strandGeometry(0.12 + rnd() * 0.4, rnd, 0.007))
    const pieces = []
    for (let i = 0; i < 160; i++) {
      const m = new THREE.Mesh(pieceGeos[i % pieceGeos.length], rnd() < 0.3 ? hairLight : hairDark)
      m.visible = false
      m.userData = { v: new THREE.Vector3(), w: new THREE.Vector3() }
      world.add(m)
      pieces.push(m)
    }
    let poolIdx = 0
    const spawn = (count) => {
      for (let i = 0; i < count; i++) {
        const m = pieces[poolIdx++ % pieces.length]
        m.visible = true
        m.position.set(cutWorld.x + (Math.random() - 0.5) * 0.35, cutWorld.y - 0.05 - Math.random() * 0.2, cutWorld.z + (Math.random() - 0.5) * 0.3)
        m.rotation.set(Math.random() * 6, Math.random() * 6, Math.random() * 6)
        m.userData.v.set((Math.random() - 0.5) * 0.6, -0.2 - Math.random() * 0.5, (Math.random() - 0.5) * 0.4)
        m.userData.w.set((Math.random() - 0.5) * 3, (Math.random() - 0.5) * 3, (Math.random() - 0.5) * 3)
      }
    }

    // --- Schnipp-Animation
    const state = { open: 0.42 }
    const applyOpen = () => {
      halfA.rotation.z = state.open
      halfB.rotation.z = -state.open
    }
    applyOpen()
    let tl
    if (!reduced) {
      tl = gsap.timeline({ repeat: -1, repeatDelay: 0.35, onUpdate: applyOpen })
      tl.to(state, { open: 0.03, duration: 0.2, ease: 'power3.in', onComplete: () => spawn(16) })
        .to(scissorsPivot.position, { x: 0.8, duration: 0.08, yoyo: true, repeat: 1 }, '<0.12')
        .to(state, { open: 0.42, duration: 0.85, ease: 'power2.inOut' }, '+=0.12')
      tl.eventCallback('onUpdate', applyOpen)
    }

    // --- Layout & Interaktion
    const resize = () => {
      const w = mount.clientWidth
      const h = mount.clientHeight
      renderer.setSize(w, h, false)
      camera.aspect = w / h
      camera.updateProjectionMatrix()
      // Szene immer vollständig im Bild halten
      const fitWidth = 7
      const dist = fitWidth / 2 / Math.tan(THREE.MathUtils.degToRad(camera.fov / 2)) / camera.aspect
      camera.position.z = Math.max(8, dist)
    }
    resize()
    const ro = new ResizeObserver(resize)
    ro.observe(mount)

    const pointer = { x: 0, y: 0, tx: 0, ty: 0 }
    const onMove = (e) => {
      const r = mount.getBoundingClientRect()
      pointer.tx = ((e.clientX - r.left) / r.width - 0.5) * 2
      pointer.ty = ((e.clientY - r.top) / r.height - 0.5) * 2
    }
    window.addEventListener('pointermove', onMove)

    let visible = true
    const io = new IntersectionObserver(([e]) => (visible = e.isIntersecting))
    io.observe(mount)

    let last = performance.now()
    let raf
    const tick = () => {
      raf = requestAnimationFrame(tick)
      const now = performance.now()
      const dt = Math.min((now - last) / 1000, 0.05)
      last = now
      if (!visible) {
        tl?.pause()
        return
      }
      if (tl?.paused()) tl.resume()

      const t = now / 1000
      pointer.x += (pointer.tx - pointer.x) * 0.06
      pointer.y += (pointer.ty - pointer.y) * 0.06
      const progress = Math.min(window.scrollY / window.innerHeight, 1)

      world.rotation.y = pointer.x * 0.28 + progress * 0.5
      world.rotation.x = pointer.y * 0.12
      world.position.y = progress * 0.8
      lock.rotation.z = Math.sin(t * 0.9) * 0.015
      lock.rotation.x = Math.sin(t * 0.7) * 0.02

      for (const m of pieces) {
        if (!m.visible) continue
        const { v, w } = m.userData
        v.y -= 1.6 * dt
        v.multiplyScalar(0.985)
        m.position.addScaledVector(v, dt)
        m.rotation.x += w.x * dt
        m.rotation.y += w.y * dt
        m.rotation.z += w.z * dt
        if (m.position.y < -4) m.visible = false
      }
      renderer.render(scene, camera)
    }
    tick()

    return () => {
      cancelAnimationFrame(raf)
      tl?.kill()
      ro.disconnect()
      io.disconnect()
      window.removeEventListener('pointermove', onMove)
      scene.traverse((o) => {
        if (o.geometry) o.geometry.dispose()
      })
      ;[steel, dark, gold, hairDark, hairLight].forEach((m) => m.dispose())
      envTex.dispose()
      pmrem.dispose()
      renderer.dispose()
      mount.removeChild(renderer.domElement)
    }
  }, [])

  return <div ref={mountRef} className="absolute inset-0 [&_canvas]:!h-full [&_canvas]:!w-full" aria-hidden="true" />
}
