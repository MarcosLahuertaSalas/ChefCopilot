import React, { Component, Suspense, lazy, useEffect, useRef, useState } from 'react'
import gsap from 'gsap'
import { ScrollTrigger } from 'gsap/ScrollTrigger'
import { useGSAP } from '@gsap/react'
import Lenis from 'lenis'
import { AuthModal } from '../auth/AuthModal'
import { authApi } from '../../api/auth'
import type { User } from '../../types/auth'
import { EscandalloDemo } from './EscandalloDemo'
import type { StageState } from './CocotteScene'
import type { FoodState } from './FoodScene'
import { THEMES, pickTheme } from './themes'
import ScrollVelocity from '../../components/animated/ScrollVelocity'
import Magnet from '../../components/animated/Magnet'

gsap.registerPlugin(ScrollTrigger, useGSAP)

const CocotteScene = lazy(() => import('./CocotteScene'))
const FoodScene = lazy(() => import('./FoodScene'))

interface LandingPageProps {
  onEnterApp: () => void
  onUserLoggedIn: (user: User) => void
  enteringDemo?: boolean
}

/** Si WebGL falla, la página sigue funcionando sin el objeto 3D. */
class SceneBoundary extends Component<{ children: React.ReactNode }, { failed: boolean }> {
  state = { failed: false }
  static getDerivedStateFromError() {
    return { failed: true }
  }
  render() {
    return this.state.failed ? null : this.props.children
  }
}

const WORD = 'CHEFCOPILOT'

function Wordmark({ className = '', decorative = false }: { className?: string; decorative?: boolean }) {
  const Tag = decorative ? 'div' : 'h1'
  return (
    <div
      aria-hidden={decorative || undefined}
      className={`${className} absolute inset-0 flex items-center justify-center pointer-events-none select-none will-change-transform`}
    >
      <Tag
        aria-label={decorative ? undefined : 'ChefCopilot'}
        className={`font-display text-center leading-[0.8] tracking-[-0.02em] text-[27vw] md:text-[15.2vw] text-[color:var(--wm)] ${decorative ? '' : '[mask-image:linear-gradient(to_bottom,#000_25%,rgba(0,0,0,0.25)_95%)]'}`}
      >
        {[WORD.slice(0, 4), WORD.slice(4)].map((part, row) => (
          <span key={row} className={`block md:inline overflow-hidden ${row ? 'text-[color:var(--wm2)]' : ''}`}>
            {part.split('').map((ch, i) => (
              <span key={i} className="wm-char inline-block">
                {ch}
              </span>
            ))}
          </span>
        ))}
      </Tag>
    </div>
  )
}

const SHOTS = [
  {
    src: '/shots/despensa.webp',
    title: 'Despensa',
    text: 'Cada ingrediente con su doble merma, su stock mínimo y su rendimiento por pieza.',
  },
  {
    src: '/shots/pase.webp',
    title: 'Pase de sala',
    text: 'Celíacos, veganos y alergias resueltos por partida, con las raciones exactas a cocinar.',
  },
  {
    src: '/shots/pedido.webp',
    title: 'Pedido por proveedor',
    text: 'La lista consolidada, lista para mandar por WhatsApp o imprimir para la partida.',
  },
]

export const LandingPage: React.FC<LandingPageProps> = ({
  onEnterApp,
  onUserLoggedIn,
  enteringDemo = false,
}) => {
  const [authModalOpen, setAuthModalOpen] = useState(false)
  const [authMode, setAuthMode] = useState<'login' | 'register'>('login')
  const [sceneActive, setSceneActive] = useState(true)

  const [themeKey] = useState(pickTheme)
  const theme = THEMES[themeKey]
  const u = theme.ui
  const cssVars = {
    '--bg': u.bg, '--fg': u.fg, '--wm': u.wm, '--wm2': u.wm2, '--nav': u.nav, '--nav-bd': u.navBd, '--btn': u.btn, '--btn-fg': u.btnFg,
    '--accent': u.accent, '--accent-fg': u.accentFg, '--accent-soft': u.accentSoft,
  } as React.CSSProperties
  const root = useRef<HTMLDivElement>(null)
  const lenis = useRef<Lenis | null>(null)
  const [stageState] = useState<StageState>(() => ({ p: 0 }))
  const [foodState] = useState<FoodState>(() => ({ i: 0 }))
  const [foodActive, setFoodActive] = useState(false)
  const [navDark, setNavDark] = useState(false)
  const [wide, setWide] = useState(() => typeof window !== 'undefined' && window.matchMedia('(min-width: 768px)').matches)
  useEffect(() => {
    const mq = window.matchMedia('(min-width: 768px)')
    const f = () => setWide(mq.matches)
    mq.addEventListener('change', f)
    return () => mq.removeEventListener('change', f)
  }, [])
  const navOnDark = navDark
  useEffect(() => {
    let raf = 0
    const check = () => {
      raf = 0
      const els = document.elementsFromPoint(Math.min(24, window.innerWidth / 2), 40)
      const hit = els.find((e) => !e.closest('header'))
      setNavDark(!!hit?.closest('[data-dark]'))
    }
    const on = () => {
      if (!raf) raf = requestAnimationFrame(check)
    }
    window.addEventListener('scroll', on, { passive: true })
    on()
    return () => {
      window.removeEventListener('scroll', on)
      if (raf) cancelAnimationFrame(raf)
    }
  }, [])
  const reduced =
    typeof window !== 'undefined' && window.matchMedia('(prefers-reduced-motion: reduce)').matches

  // Despierta el backend de Render en silencio
  useEffect(() => {
    authApi.warmup().catch(() => {})
  }, [])

  // Scroll suave (Lenis) sincronizado con ScrollTrigger
  useEffect(() => {
    if (reduced) return
    const l = new Lenis({ lerp: 0.09, wheelMultiplier: 0.9 })
    lenis.current = l
    l.on('scroll', ScrollTrigger.update)
    const tick = (t: number) => l.raf(t * 1000)
    gsap.ticker.add(tick)
    gsap.ticker.lagSmoothing(0)
    return () => {
      gsap.ticker.remove(tick)
      l.destroy()
      lenis.current = null
    }
  }, [reduced])

  const goTo = (id: string) => {
    const el = document.getElementById(id)
    if (!el) return
    if (lenis.current) lenis.current.scrollTo(el, { offset: -60, duration: 1.4 })
    else el.scrollIntoView({ behavior: 'smooth' })
  }

  const openAuth = (mode: 'login' | 'register') => {
    setAuthMode(mode)
    setAuthModalOpen(true)
  }

  const handleAuthSuccess = (user: User) => {
    onUserLoggedIn(user)
    onEnterApp()
  }

  /* ───────── animaciones ───────── */
  useGSAP(
    () => {
      const mm = gsap.matchMedia()

      // Entrada de la palabra y del resto del hero
      gsap.from('.wm-char', {
        yPercent: 110,
        duration: 1.3,
        ease: 'expo.out',
        stagger: 0.045,
        delay: 0.15,
      })
      gsap.from('.hero-fade', { opacity: 0, y: 24, duration: 1.1, ease: 'power3.out', stagger: 0.12, delay: 0.7 })

      mm.add('(min-width: 0px)', () => {
        // Escena principal: hero → 3 momentos, todo fijado y gobernado por el scroll
        const tl = gsap.timeline({
          defaults: { ease: 'none' },
          scrollTrigger: {
            trigger: '#stage',
            start: 'top top',
            end: '+=520%',
            pin: true,
            scrub: 0.6,
            anticipatePin: 1,
            onToggle: (self) => setSceneActive(self.isActive || self.progress === 0),
          },
        })
        tl.to(stageState, { p: 1, duration: 10 }, 0)
        tl.to('.hero-chrome', { opacity: 0, y: -40, duration: 1.2 }, 0.2)
        tl.fromTo('.stage-canvas', { opacity: 0, y: 60 }, { opacity: 1, y: 0, duration: 1.1, ease: 'power2.out' }, 0.15)
        tl.to('.wordmark-front', { opacity: 0, duration: 0.6 }, 0.35)
        tl.fromTo('.wordmark-back', { opacity: 0 }, { opacity: 1, duration: 0.6 }, 0.35)
        tl.to('.wordmark-back', { opacity: 0.07, scale: 0.92, duration: 1.8, ease: 'power2.inOut' }, 1.0)

        const beats: [string, number, number][] = [
          ['.beat-1', 2.7, 4.9],
          ['.beat-2', 5.6, 7.4],
          ['.beat-3', 8.5, 10],
        ]
        beats.forEach(([sel, a, b], i) => {
          tl.fromTo(`${sel} .beat-in`, { opacity: 0, y: 50 }, { opacity: 1, y: 0, duration: 0.7, stagger: 0.08, ease: 'power3.out' }, a)
          if (i < beats.length - 1) tl.to(`${sel} .beat-in`, { opacity: 0, y: -30, duration: 0.5, stagger: 0.04 }, b)
        })
        tl.fromTo('.rail-fill', { scaleY: 0 }, { scaleY: 1, duration: 10 }, 0)

        // Showcase de la app: tres capturas que se apilan
        const sc = gsap.timeline({
          defaults: { ease: 'power2.inOut' },
          scrollTrigger: {
            trigger: '#showcase', start: 'top top', end: '+=260%', pin: true, scrub: 0.6, anticipatePin: 1,
            onToggle: (self) => setFoodActive(self.isActive || (self.progress > 0 && self.progress < 1)),
          },
        })
        sc.fromTo('.shot-2', { yPercent: 160, opacity: 0 }, { yPercent: 0, opacity: 1, duration: 1 }, 0.4)
          .to('.shot-1', { scale: 0.93, opacity: 0.45, duration: 1 }, 0.4)
          .to(foodState, { i: 1, duration: 1 }, 0.4)
          .to(foodState, { i: 2, duration: 1 }, 2)
          .to('.cap-1', { opacity: 0, y: -24, duration: 0.5 }, 0.4)
          .fromTo('.cap-2', { opacity: 0, y: 24 }, { opacity: 1, y: 0, duration: 0.5 }, 0.8)
          .fromTo('.shot-3', { yPercent: 160, opacity: 0 }, { yPercent: 0, opacity: 1, duration: 1 }, 2)
          .to('.shot-2', { scale: 0.93, opacity: 0.45, duration: 1 }, 2)
          .to('.cap-2', { opacity: 0, y: -24, duration: 0.5 }, 2)
          .fromTo('.cap-3', { opacity: 0, y: 24 }, { opacity: 1, y: 0, duration: 0.5 }, 2.4)
          .to({}, { duration: 0.8 })
      })

      // La barra se oscurece sobre las secciones oscuras
      // Revelados suaves
      gsap.utils.toArray<HTMLElement>('[data-reveal]').forEach((el) => {
        gsap.from(el, {
          opacity: 0,
          y: 48,
          duration: 1,
          ease: 'power3.out',
          scrollTrigger: { trigger: el, start: 'top 85%' },
        })
      })

      return () => mm.revert()
    },
    { scope: root },
  )

  const demoLabel = enteringDemo ? 'Preparando la cocina…' : 'Probar la demo'

  return (
    <div
      ref={root}
      style={cssVars}
      className="bg-[color:var(--bg)] text-[color:var(--fg)] font-sans selection:bg-[color:var(--accent)]/40 overflow-x-clip"
    >
      {/* ───────── Navegación flotante ───────── */}
      <header
        className="fixed top-3 sm:top-5 inset-x-0 z-50 flex justify-center px-3 pointer-events-none"
        style={
          navOnDark
            ? ({ '--fg': '#f1e6cf', '--nav': 'rgba(18,33,26,0.82)', '--nav-bd': 'rgba(241,230,207,0.14)', '--btn': '#f1e6cf', '--btn-fg': '#12211a' } as React.CSSProperties)
            : undefined
        }
      >
        <nav className="pointer-events-auto w-full max-w-[1100px] flex items-center justify-between rounded-full bg-[color:var(--nav)] backdrop-blur-xl border border-[color:var(--nav-bd)] pl-5 sm:pl-7 pr-2 py-2 shadow-[0_10px_40px_-10px_rgba(0,0,0,0.6)]">
          <span className="font-display text-[22px] sm:text-2xl leading-none tracking-tight text-[color:var(--fg)]">ChefCopilot</span>
          <div className="flex items-center gap-1 sm:gap-2">
            <button onClick={() => goTo('calculadora')} className="hidden md:block px-4 py-2 text-[13px] t-fg-70 hover:text-[color:var(--fg)] transition-colors cursor-pointer">
              Cómo funciona
            </button>
            <button onClick={() => openAuth('login')} className="px-3 sm:px-4 py-2 text-[13px] t-fg-70 hover:text-[color:var(--fg)] transition-colors cursor-pointer">
              Entrar
            </button>
            <button
              onClick={onEnterApp}
              disabled={enteringDemo}
              className="px-4 sm:px-5 py-2.5 rounded-full bg-[color:var(--btn)] text-[color:var(--btn-fg)] text-[13px] font-semibold hover:brightness-110 transition-colors cursor-pointer disabled:opacity-60 whitespace-nowrap"
            >
              {enteringDemo ? 'Preparando…' : 'Probar demo'}
            </button>
          </div>
        </nav>
      </header>

      {/* ───────── Escena fijada: hero + 3 momentos ───────── */}
      <section id="stage" className="grain relative h-screen min-h-[560px] overflow-hidden">
        <div
          aria-hidden
          className="absolute inset-0"
          style={{ background: u.stageBg }}
        />

        {/* Palabra monumental: detrás del objeto (al hacer scroll) */}
        <Wordmark className="wordmark-back z-0" />

        {/* Objeto 3D */}
        <div className="stage-canvas absolute inset-0 z-10 opacity-0">
          <SceneBoundary>
            <Suspense fallback={null}>
              <CocotteScene state={stageState} active={sceneActive} reduced={reduced} theme={themeKey} />
            </Suspense>
          </SceneBoundary>
        </div>

        {/* Palabra monumental: delante del objeto al llegar; se funde en cuanto empiezas a bajar */}
        <Wordmark className="wordmark-front z-20" decorative />

        {/* Hero: texto y llamadas a la acción */}
        <div className="hero-chrome absolute z-30 inset-x-0 bottom-0 px-5 sm:px-10 lg:px-14 pb-8 sm:pb-12 flex flex-col md:flex-row md:items-end justify-between gap-8">
          <div className="max-w-md">
            <p className="hero-fade text-[15px] sm:text-base leading-relaxed t-fg-80">
              Escandallos, mermas y pedidos de compra para cocinas profesionales.
            </p>
            <div className="hero-fade mt-6 flex items-center gap-5">
              <Magnet padding={50} magnetStrength={4}>
                <button
                  onClick={onEnterApp}
                  disabled={enteringDemo}
                  className="px-7 py-3.5 rounded-full bg-[color:var(--accent)] hover:brightness-110 text-[color:var(--accent-fg)] text-sm font-semibold transition-colors cursor-pointer disabled:opacity-60"
                >
                  {demoLabel}
                </button>
              </Magnet>
              <button onClick={() => goTo('calculadora')} className="text-sm t-fg-80 hover:text-[color:var(--fg)] underline underline-offset-[6px] decoration-current/30 hover:decoration-current transition-colors cursor-pointer">
                Ver cómo funciona
              </button>
            </div>
          </div>

          <dl className="hero-fade hidden md:block font-mono text-[11px] leading-relaxed t-fg-55 text-right">
            <div>Gala de 120 comensales</div>
            <div className="t-fg-90">23,2 kg de solomillo a pedir</div>
            <div>9,6 kg de merma rescatada</div>
          </dl>
        </div>

        {/* Tres momentos */}
        {[
          {
            n: 'beat-1',
            side: 'md:left-[7vw]',
            title: 'La merma no es basura.',
            text: 'Separa lo que se tira de lo que se aprovecha: recortes para albóndigas, espinas para fondos. Cada kilo rescatado cuenta en tu escandallo.',
            stat: '9,6 kg rescatados · gala de 120',
          },
          {
            n: 'beat-2',
            side: 'md:left-auto md:right-[7vw]',
            title: 'Se compra por piezas, no por gramos.',
            text: 'El solomillo llega entero. Calculamos las piezas con tu rendimiento más pesimista y te decimos cuánto colchón de raciones te queda.',
            stat: '15 piezas · entre 120 y 150 raciones',
          },
          {
            n: 'beat-3',
            side: 'md:left-[7vw]',
            title: 'Lo que ya tienes, no lo pides.',
            text: 'Descuenta el stock real de tu cámara y te avisa antes de que algo caiga por debajo del mínimo.',
            stat: 'Trufa negra · 0,25 kg de 0,50 kg mínimos',
          },
        ].map((b) => (
          <div
            key={b.n}
            className={`${b.n} absolute z-30 left-5 right-5 bottom-7 md:bottom-auto md:top-1/2 md:-translate-y-1/2 md:w-[min(30vw,420px)] ${b.side} pointer-events-none`}
          >
            <h2 className="beat-in opacity-0 font-display text-[clamp(2.1rem,4.6vw,4.2rem)] leading-[1.02] tracking-tight">{b.title}</h2>
            <p className="beat-in opacity-0 mt-4 text-sm sm:text-[15px] leading-relaxed t-fg-70">{b.text}</p>
            <p className="beat-in opacity-0 mt-5 font-mono text-[11px] text-[color:var(--accent-soft)]">{b.stat}</p>
          </div>
        ))}

        {/* Raíl de progreso */}
        <div aria-hidden className="hidden md:block absolute right-6 top-1/2 -translate-y-1/2 h-28 w-px bg-[color:var(--fg)]/15">
          <div className="rail-fill origin-top w-full h-full bg-[color:var(--accent)]" />
        </div>
      </section>

      {/* ───────── Tira de ingredientes ───────── */}
      <div aria-hidden className="relative bg-[#12211a] text-[#f1e6cf] py-6 sm:py-8 overflow-hidden border-y border-[#f1e6cf]/10">
        <ScrollVelocity
          texts={['Solomillo · Espárrago blanco · Trufa negra · Rodaballo · Mantequilla noisette · ', 'Fondo oscuro · Mollejas · Cebollino · Ajo negro · Aceite de oliva virgen extra · ']}
          velocity={55}
          className="font-display text-[clamp(2rem,5vw,4rem)] tracking-tight px-4 text-[#f1e6cf]"
        />
      </div>

      {/* ───────── Calculadora en vivo ───────── */}
      <section id="calculadora" className="relative bg-[#f4efe6] text-[#18251e] py-28 sm:py-40 px-5 sm:px-10 lg:px-14">
        <div className="max-w-[1320px] mx-auto">
          <div data-reveal className="max-w-3xl mb-16 sm:mb-24">
            <h2 className="font-display text-[clamp(2.6rem,6.4vw,5.6rem)] leading-[0.98] tracking-tight">
              ¿Cuántos sois hoy?
            </h2>
            <p className="mt-6 text-base sm:text-lg text-[#18251e]/65 max-w-xl leading-relaxed">
              Mueve el deslizador. La lista de compra se rehace sola, con mermas, piezas enteras y lo que ya tienes en cámara.
            </p>
          </div>
          <EscandalloDemo />
        </div>
      </section>

      {/* ───────── La app real, apilada ───────── */}
      <section id="showcase" data-dark className="grain relative h-screen min-h-[560px] overflow-hidden bg-[#12211a] text-[#f1e6cf]">
        <div
          aria-hidden
          className="absolute inset-0"
          style={{ background: 'radial-gradient(70% 60% at 75% 50%, rgba(92,138,74,0.28) 0%, rgba(18,33,26,0) 70%)' }}
        />
        <div className="relative h-full max-w-[1500px] mx-auto px-5 sm:px-10 lg:px-14 flex flex-col md:flex-row md:items-center gap-8 md:gap-14 pt-24 md:pt-0 pb-8">
          <div className="md:w-[30%] order-2 md:order-1 flex flex-col md:self-stretch md:justify-center md:pb-4">
            <div className="relative min-h-[150px] md:min-h-[190px]">
              {SHOTS.map((s, i) => (
                <div key={s.title} className={`cap-${i + 1} ${i ? 'absolute inset-x-0 top-0 opacity-0' : ''}`}>
                  <p className="font-mono text-[11px] text-[#a7c77f]">{`0${i + 1} / 03`}</p>
                  <h3 className="font-display text-[clamp(2.2rem,4vw,3.6rem)] leading-none mt-3">{s.title}</h3>
                  <p className="mt-4 text-sm sm:text-[15px] text-[#f1e6cf]/70 leading-relaxed max-w-sm">{s.text}</p>
                </div>
              ))}
            </div>
            {wide && (
              <div aria-hidden className="relative h-[40vh] min-h-[260px] -ml-6">
                <SceneBoundary>
                  <Suspense fallback={null}>
                    <FoodScene state={foodState} active={foodActive && !reduced} />
                  </Suspense>
                </SceneBoundary>
              </div>
            )}
          </div>

          <div className="relative flex-1 order-1 md:order-2 w-full">
            <div className="relative mx-auto w-full max-w-[1000px] aspect-[16/10]">
              {SHOTS.map((s, i) => (
                <div
                  key={s.src}
                  className={`shot-${i + 1} absolute inset-0 rounded-xl sm:rounded-2xl overflow-hidden border border-white/10 shadow-[0_40px_120px_-20px_rgba(0,0,0,0.8)] bg-[#f4efe6]`}
                  style={{ zIndex: i + 1 }}
                >
                  <img src={s.src} alt={s.title} loading="lazy" className="w-full h-full object-cover object-top" />
                </div>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* ───────── Cierre ───────── */}
      <section id="cierre" data-dark className="grain relative bg-[#2a1b11] text-[#f1e6cf] pt-32 sm:pt-44 pb-10 px-5 sm:px-10 lg:px-14 overflow-hidden">
        <div
          aria-hidden
          className="absolute inset-0"
          style={{ background: 'repeating-linear-gradient(92deg, rgba(0,0,0,0.0) 0px, rgba(0,0,0,0.07) 3px, rgba(255,220,170,0.025) 9px, rgba(0,0,0,0) 14px), radial-gradient(60% 70% at 50% 100%, rgba(201,115,63,0.28) 0%, rgba(42,27,17,0) 70%)' }}
        />
        <div className="relative max-w-[1320px] mx-auto text-center">
          <h2 data-reveal className="font-display text-[clamp(3rem,9.5vw,9rem)] leading-[0.92] tracking-tight">
            Menos Excel.
            <br />
            Más servicio.
          </h2>
          <div data-reveal className="mt-12 sm:mt-16 flex flex-col sm:flex-row items-center justify-center gap-4 sm:gap-6">
            <Magnet padding={60} magnetStrength={4}>
              <button
                onClick={onEnterApp}
                disabled={enteringDemo}
                className="px-9 py-4 rounded-full bg-[#f1e6cf] hover:bg-white text-[#2a1b11] text-sm font-semibold transition-colors cursor-pointer disabled:opacity-60"
              >
                {demoLabel}
              </button>
            </Magnet>
            <button onClick={() => openAuth('register')} className="px-6 py-4 text-sm text-[#f2eadb]/80 hover:text-white underline underline-offset-[6px] decoration-white/25 hover:decoration-white transition-colors cursor-pointer">
              Crear cuenta de chef
            </button>
          </div>
        </div>

        <footer className="relative max-w-[1320px] mx-auto mt-28 sm:mt-44 pt-6 border-t border-white/10 flex items-center justify-between text-[11px] text-[#f2eadb]/40">
          <span className="font-display text-lg text-[#f2eadb]/70">ChefCopilot</span>
          <span>Ingeniería gastronómica para cocinas profesionales</span>
        </footer>
      </section>

      <AuthModal
        isOpen={authModalOpen}
        initialMode={authMode}
        onClose={() => setAuthModalOpen(false)}
        onSuccess={handleAuthSuccess}
      />
    </div>
  )
}
