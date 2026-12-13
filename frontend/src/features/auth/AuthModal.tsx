import React, { Component, Suspense, lazy, useEffect, useRef, useState } from 'react'
import gsap from 'gsap'
import { authApi } from '../../api/auth'
import type { User } from '../../types/auth'
import { gooeyToast } from 'goey-toast'
import { Eye, EyeOff, X } from 'lucide-react'

const CocotteScene = lazy(() => import('../landing/CocotteScene'))

interface AuthModalProps {
  isOpen: boolean
  initialMode?: 'login' | 'register'
  onClose: () => void
  onSuccess: (user: User) => void
}

class SceneBoundary extends Component<{ children: React.ReactNode }, { failed: boolean }> {
  state = { failed: false }
  static getDerivedStateFromError() {
    return { failed: true }
  }
  render() {
    return this.state.failed ? null : this.props.children
  }
}

const COPY = {
  login: {
    title: 'Bienvenido de nuevo.',
    sub: 'Entra a tu cocina y sigue donde lo dejaste.',
    side: 'Tu cocina te espera.',
    cta: 'Entrar',
    switchText: '¿Aún no tienes cuenta?',
    switchAction: 'Crear cuenta',
  },
  register: {
    title: 'Crea tu cuenta de chef.',
    sub: 'Despensa, recetario y banquetes en un mismo sitio. Tarda un minuto.',
    side: 'Tu primera partida, en un minuto.',
    cta: 'Crear cuenta',
    switchText: '¿Ya tienes cuenta?',
    switchAction: 'Iniciar sesión',
  },
} as const

/** Campo minimalista: etiqueta arriba, línea inferior que se enciende al enfocar. */
const Field: React.FC<{
  id: string
  label: string
  hint?: string
  children: React.ReactNode
}> = ({ id, label, hint, children }) => (
  <div className="auth-field">
    <label htmlFor={id} className="block text-[12px] text-[#18251e]/60 mb-1.5">
      {label}
    </label>
    {children}
    {hint && <p className="text-[11px] text-[#18251e]/45 mt-1.5">{hint}</p>}
  </div>
)

const inputCls =
  'w-full bg-transparent border-0 border-b border-[#18251e]/25 focus:border-[#c9733f] focus:outline-none py-2.5 text-[15px] text-[#18251e] placeholder-[#18251e]/30 transition-colors'

export const AuthModal: React.FC<AuthModalProps> = ({
  isOpen,
  initialMode = 'login',
  onClose,
  onSuccess,
}) => {
  const [mode, setMode] = useState<'login' | 'register'>(initialMode)
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [fullName, setFullName] = useState('')
  const [restaurantName, setRestaurantName] = useState('')
  const [showPass, setShowPass] = useState(false)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [wide, setWide] = useState(
    () => typeof window !== 'undefined' && window.matchMedia('(min-width: 1024px)').matches,
  )
  const [sceneState] = useState(() => ({ p: 0.34 }))
  const root = useRef<HTMLDivElement>(null)
  const reduced =
    typeof window !== 'undefined' && window.matchMedia('(prefers-reduced-motion: reduce)').matches

  useEffect(() => {
    setMode(initialMode)
    setError(null)
  }, [initialMode, isOpen])

  useEffect(() => {
    const mq = window.matchMedia('(min-width: 1024px)')
    const on = () => setWide(mq.matches)
    mq.addEventListener('change', on)
    return () => mq.removeEventListener('change', on)
  }, [])

  // Esc para cerrar + entrada suave
  useEffect(() => {
    if (!isOpen) return
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && onClose()
    window.addEventListener('keydown', onKey)
    const ctx = gsap.context(() => {
      gsap.from('.auth-shell', { opacity: 0, duration: 0.45, ease: 'power2.out' })
      gsap.from('.auth-rise', { opacity: 0, y: 28, duration: 0.8, ease: 'power3.out', stagger: 0.07, delay: 0.15 })
      if (!reduced) {
        // Giro lento del objeto: oscila el progreso entre dos poses de la escena
        gsap.to(sceneState, { p: 0.44, duration: 9, ease: 'sine.inOut', yoyo: true, repeat: -1 })
      }
    }, root)
    return () => {
      window.removeEventListener('keydown', onKey)
      ctx.revert()
    }
  }, [isOpen, onClose, reduced, sceneState])

  // Cambio de modo: el contenido del formulario se renueva con una pequeña animación
  useEffect(() => {
    if (!isOpen) return
    gsap.fromTo('.auth-form-body', { opacity: 0, y: 14 }, { opacity: 1, y: 0, duration: 0.45, ease: 'power3.out' })
  }, [mode, isOpen])

  if (!isOpen) return null

  const copy = COPY[mode]

  const switchMode = (m: 'login' | 'register') => {
    setMode(m)
    setError(null)
  }

  const completeAuth = (res: Awaited<ReturnType<typeof authApi.login>>, isDemo: boolean) => {
    try {
      localStorage.setItem('chefcopilot_token', res.token)
    } catch {
      // Ignorar error de storage
    }

    onSuccess({
      userId: res.userId,
      email: res.email,
      fullName: res.fullName,
      restaurantName: res.restaurantName,
      role: res.role,
      createdAt: res.createdAt,
      token: res.token,
      isDemo,
    })
    onClose()
  }

  const handleDemoAccess = async () => {
    setError(null)
    setLoading(true)
    try {
      const res = await authApi.demoLogin()
      gooeyToast.success('Modo Demostración activo', {
        description: 'Cocina de prueba precargada y lista para explorar.',
      })
      completeAuth(res, true)
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'No se pudo iniciar el modo demo.')
    } finally {
      setLoading(false)
    }
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setError(null)

    if (!email.trim() || !password) {
      setError('Por favor, rellena todos los campos obligatorios.')
      return
    }

    setLoading(true)
    try {
      if (mode === 'register') {
        if (!fullName.trim()) {
          setError('El nombre del chef es obligatorio para registrarse.')
          setLoading(false)
          return
        }

        const res = await authApi.register({
          email: email.trim(),
          password,
          fullName: fullName.trim(),
          restaurantName: restaurantName.trim() || 'Cocina Principal',
        })

        gooeyToast.success('¡Bienvenido a ChefCopilot!', {
          description: `Cuenta creada con éxito para ${res.fullName}.`,
        })

        completeAuth(res, false)
      } else {
        const res = await authApi.login({
          email: email.trim(),
          password,
        })

        gooeyToast.success('¡Sesión iniciada!', {
          description: `Bienvenido de nuevo, ${res.fullName}.`,
        })

        completeAuth(res, false)
      }
    } catch (err: unknown) {
      if (err instanceof Error) {
        setError(err.message)
      } else {
        setError('Ocurrió un error al procesar la solicitud.')
      }
    } finally {
      setLoading(false)
    }
  }

  return (
    <div
      ref={root}
      data-lenis-prevent
      role="dialog"
      aria-modal="true"
      aria-label={mode === 'login' ? 'Iniciar sesión' : 'Crear cuenta'}
      className="auth-shell fixed inset-0 z-[80] flex bg-[#0d0b09] text-[#f2eadb] font-sans overflow-y-auto"
    >
      {/* ───────── Panel visual ───────── */}
      <aside className="grain relative hidden lg:flex lg:w-[52%] xl:w-[55%] shrink-0 flex-col justify-between p-12 overflow-hidden">
        <div
          aria-hidden
          className="absolute inset-0"
          style={{
            background:
              'radial-gradient(60% 55% at 50% 55%, rgba(201,115,63,0.2) 0%, rgba(13,11,9,0) 70%), radial-gradient(120% 90% at 50% 120%, rgba(31,107,73,0.16) 0%, rgba(13,11,9,0) 60%)',
          }}
        />
        {wide && (
          <div className="absolute inset-0">
            <SceneBoundary>
              <Suspense fallback={null}>
                <CocotteScene state={sceneState} active reduced={reduced} centered follow={false} />
              </Suspense>
            </SceneBoundary>
          </div>
        )}
        <span className="relative font-display text-3xl leading-none">ChefCopilot</span>
        <div className="relative max-w-md">
          <h2 key={mode} className="font-display text-5xl xl:text-6xl leading-[1.02] tracking-tight">
            {copy.side}
          </h2>
          <p className="mt-5 text-[15px] leading-relaxed text-[#f2eadb]/60">
            Escandallos, mermas y pedidos de compra para cocinas profesionales.
          </p>
        </div>
      </aside>

      {/* ───────── Formulario ───────── */}
      <main className="relative flex-1 bg-[#f4efe6] text-[#18251e] flex flex-col min-h-full">
        <div className="flex items-center justify-between px-6 sm:px-10 pt-6">
          <span className="lg:hidden font-display text-2xl leading-none">ChefCopilot</span>
          <span className="hidden lg:block" />
          <button
            onClick={onClose}
            aria-label="Cerrar"
            className="p-2 -mr-2 rounded-full text-[#18251e]/55 hover:text-[#18251e] hover:bg-[#18251e]/6 transition-colors cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="flex-1 flex items-center justify-center px-6 sm:px-10 py-10">
          <div className="w-full max-w-[400px]">
            <div className="auth-form-body">
              <h1 className="auth-rise font-display text-[clamp(2.4rem,5vw,3.4rem)] leading-[1] tracking-tight">
                {copy.title}
              </h1>
              <p className="auth-rise mt-4 text-[15px] text-[#18251e]/60 leading-relaxed">{copy.sub}</p>
            </div>

            <form onSubmit={handleSubmit} className="mt-10 space-y-6" noValidate>
              {error && (
                <div role="alert" className="text-[13px] text-[#a3162f] border-l-2 border-[#d0284b] bg-[#d0284b]/6 pl-4 pr-3 py-3">
                  {error}
                </div>
              )}

              <div className="auth-form-body space-y-6">
                {mode === 'register' && (
                  <>
                    <Field id="auth-name" label="Nombre y apellidos">
                      <input
                        id="auth-name"
                        type="text"
                        autoComplete="name"
                        required
                        value={fullName}
                        onChange={(e) => setFullName(e.target.value)}
                        placeholder="Juan Carlos Bonavia"
                        className={inputCls}
                      />
                    </Field>
                    <Field id="auth-rest" label="Restaurante o catering (opcional)">
                      <input
                        id="auth-rest"
                        type="text"
                        autoComplete="organization"
                        value={restaurantName}
                        onChange={(e) => setRestaurantName(e.target.value)}
                        placeholder="Asador Bonavia"
                        className={inputCls}
                      />
                    </Field>
                  </>
                )}

                <Field id="auth-email" label="Correo electrónico">
                  <input
                    id="auth-email"
                    type="email"
                    autoComplete="email"
                    required
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="chef@tudominio.com"
                    className={inputCls}
                  />
                </Field>

                <Field id="auth-pass" label="Contraseña" hint={mode === 'register' ? 'Mínimo 6 caracteres.' : undefined}>
                  <div className="relative">
                    <input
                      id="auth-pass"
                      type={showPass ? 'text' : 'password'}
                      autoComplete={mode === 'login' ? 'current-password' : 'new-password'}
                      required
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      placeholder="••••••••"
                      className={`${inputCls} pr-10`}
                    />
                    <button
                      type="button"
                      onClick={() => setShowPass((v) => !v)}
                      aria-label={showPass ? 'Ocultar contraseña' : 'Mostrar contraseña'}
                      className="absolute right-0 top-1/2 -translate-y-1/2 p-2 text-[#18251e]/45 hover:text-[#18251e] cursor-pointer"
                    >
                      {showPass ? <Eye className="w-4 h-4" /> : <EyeOff className="w-4 h-4" />}
                    </button>
                  </div>
                </Field>
              </div>

              <button
                type="submit"
                disabled={loading}
                className="w-full mt-2 py-4 rounded-full bg-[#18251e] hover:bg-[#c9733f] hover:text-[#140d08] text-[#f2eadb] text-sm font-semibold transition-colors cursor-pointer disabled:opacity-50"
              >
                {loading ? 'Un momento…' : copy.cta}
              </button>

              <div className="flex items-center gap-4 text-[11px] text-[#18251e]/40">
                <span className="flex-1 h-px bg-[#18251e]/15" />
                o
                <span className="flex-1 h-px bg-[#18251e]/15" />
              </div>

              <button
                type="button"
                disabled={loading}
                onClick={handleDemoAccess}
                className="w-full py-4 rounded-full border border-[#18251e]/25 hover:border-[#18251e] text-sm font-semibold transition-colors cursor-pointer disabled:opacity-50"
              >
                Probar con la cocina demo
              </button>
            </form>

            <p className="mt-10 text-[13px] text-[#18251e]/60 text-center">
              {copy.switchText}{' '}
              <button
                type="button"
                onClick={() => switchMode(mode === 'login' ? 'register' : 'login')}
                className="text-[#18251e] font-semibold underline underline-offset-[5px] decoration-[#c9733f] hover:decoration-[#18251e] cursor-pointer"
              >
                {copy.switchAction}
              </button>
            </p>
          </div>
        </div>
      </main>
    </div>
  )
}
