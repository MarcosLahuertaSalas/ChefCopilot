import { useState, useEffect, useCallback } from 'react'
import { GooeyToaster, gooeyToast } from 'goey-toast'
import { LandingPage } from './features/landing/LandingPage'
import { KitchenOverview } from './features/dashboard/KitchenOverview'
import { IngredientsView } from './features/ingredients/IngredientsView'
import { DishesView } from './features/dishes/DishesView'
import { EventsView } from './features/events/EventsView'
import { JuankiAChatWidget } from './components/JuankiAChatWidget'
import { AuthModal } from './features/auth/AuthModal'
import { authApi } from './api/auth'
import { ingredientsApi } from './api/ingredients'
import type { User } from './types/auth'
import {
  Sparkles,
  Scale,
  UtensilsCrossed,
  Calendar,
  Home,
  LogOut,
  LogIn,
} from 'lucide-react'

type TabType = 'overview' | 'ingredients' | 'dishes' | 'events'
type ViewMode = 'landing' | 'app'

export default function App() {
  const [viewMode, setViewMode] = useState<ViewMode>('landing')
  const [activeTab, setActiveTab] = useState<TabType>('overview')
  const [ingredientsFilter, setIngredientsFilter] = useState<'all' | 'lowStock'>('all')
  const [focusedEventId, setFocusedEventId] = useState<string | null>(null)
  const [lowStockCount, setLowStockCount] = useState<number>(0)
  const [currentUser, setCurrentUser] = useState<User | null>(null)
  const [authModalOpen, setAuthModalOpen] = useState(false)
  const [enteringDemo, setEnteringDemo] = useState(false)

  useEffect(() => {
    try {
      const stored = localStorage.getItem('chefcopilot_user')
      const token = localStorage.getItem('chefcopilot_token')
      if (stored && token) {
        const parsed = JSON.parse(stored) as User
        setCurrentUser(parsed)
      }
    } catch {
      // Ignorar error de parsing
    }
  }, [])

  const handleUserLoggedIn = useCallback((user: User) => {
    setCurrentUser(user)
    try {
      localStorage.setItem('chefcopilot_user', JSON.stringify(user))
      if (user.token) {
        localStorage.setItem('chefcopilot_token', user.token)
      }
    } catch {
      // Ignorar error de storage
    }
  }, [])

  const handleLogout = useCallback(() => {
    setCurrentUser(null)
    setLowStockCount(0)
    localStorage.removeItem('chefcopilot_user')
    localStorage.removeItem('chefcopilot_token')
    setViewMode('landing')
  }, [])

  const startDemoSession = useCallback(async () => {
    setEnteringDemo(true)
    try {
      const res = await authApi.demoLogin()
      handleUserLoggedIn({
        userId: res.userId,
        email: res.email,
        fullName: res.fullName,
        restaurantName: res.restaurantName,
        role: res.role,
        createdAt: res.createdAt,
        token: res.token,
        isDemo: true,
      })
      return true
    } catch (err: unknown) {
      gooeyToast.error('No se pudo activar el modo demostración', {
        description: err instanceof Error ? err.message : 'Verifica la conexión con el backend.',
      })
      return false
    } finally {
      setEnteringDemo(false)
    }
  }, [handleUserLoggedIn])

  const handleEnterApp = async () => {
    const existingToken = localStorage.getItem('chefcopilot_token')
    if (!existingToken) {
      const ok = await startDemoSession()
      if (!ok) {
        setAuthModalOpen(true)
        return
      }
    }
    setActiveTab('overview')
    setViewMode('app')
  }

  // Manejo global de 401: renovar demo automáticamente si estaba en demo, o pedir login
  useEffect(() => {
    const onUnauthorized = async () => {
      localStorage.removeItem('chefcopilot_token')
      if (currentUser?.isDemo) {
        const ok = await startDemoSession()
        if (!ok) setAuthModalOpen(true)
      } else {
        setCurrentUser(null)
        localStorage.removeItem('chefcopilot_user')
        setAuthModalOpen(true)
      }
    }

    window.addEventListener('chefcopilot:unauthorized', onUnauthorized)
    return () => window.removeEventListener('chefcopilot:unauthorized', onUnauthorized)
  }, [currentUser?.isDemo, startDemoSession])

  // Cargar contador rápido de stock crítico al entrar a la app
  useEffect(() => {
    if (viewMode !== 'app') return
    const token = localStorage.getItem('chefcopilot_token')
    if (!token) return

    ingredientsApi
      .getAll()
      .then(list => setLowStockCount(list.filter(i => i.currentStock <= i.minimumStock).length))
      .catch(() => {})
  }, [viewMode, activeTab])

  if (viewMode === 'landing') {
    return (
      <>
        <GooeyToaster position="bottom-right" />
        <LandingPage
          onEnterApp={handleEnterApp}
          onUserLoggedIn={user => {
            handleUserLoggedIn(user)
            setActiveTab('overview')
            setViewMode('app')
          }}
          enteringDemo={enteringDemo}
        />
        <AuthModal
          isOpen={authModalOpen}
          onClose={() => setAuthModalOpen(false)}
          onSuccess={user => {
            handleUserLoggedIn(user)
            setActiveTab('overview')
            setViewMode('app')
          }}
        />
      </>
    )
  }

  return (
    <div className="min-h-screen bg-[#f4efe6] text-[#18251e] flex flex-col selection:bg-[#5a341e]/20 font-sans">
      <GooeyToaster position="bottom-right" />

      {/* Barra superior artesanal gastronómica */}
      <header className="no-print border-b border-[#18251e]/10 bg-[#f4efe6]/90 backdrop-blur-md sticky top-0 z-40 px-4 sm:px-6 py-2.5 sm:py-3.5">
        <div className="max-w-7xl mx-auto flex items-center justify-between gap-2 sm:gap-4">
          {/* Logo y Botón para volver al Inicio */}
          <div className="flex items-center gap-2 sm:gap-3 min-w-0">
            <button
              onClick={() => setViewMode('landing')}
              className="flex items-center gap-1.5 sm:gap-2 px-2.5 sm:px-3 py-1.5 rounded-xl bg-white hover:bg-[#ebe4d5] border border-[#18251e]/15 text-xs font-bold text-[#18251e] transition-all cursor-pointer group shadow-sm active:scale-95 shrink-0"
              title="Volver a la portada de inicio"
            >
              <div className="w-6 h-6 sm:w-7 sm:h-7 flex items-center justify-center">
                <img src="/juankia-logo.png" alt="JuankiA" className="w-full h-full object-contain" />
              </div>
              <Home className="w-3.5 h-3.5 text-[#5a341e] group-hover:-translate-x-0.5 transition-transform" />
              <span className="hidden sm:inline">Inicio</span>
            </button>

            <div className="h-6 w-px bg-[#18251e]/15 hidden sm:block" />

            <div className="min-w-0">
              <span className="text-base sm:text-lg font-extrabold tracking-tight font-heading text-[#18251e] flex items-center gap-0.5 truncate">
                CHEF<span className="text-[#5a341e]">COPILOT</span>
              </span>
              <p className="hidden sm:block text-[9px] text-[#726e66] font-bold tracking-[0.2em] uppercase truncate">
                {currentUser?.restaurantName || 'Taller Culinario Profesional'}
              </p>
            </div>
          </div>

          {/* Navegación Guiada Desktop */}
          <nav className="hidden lg:flex items-center p-1 bg-[#ebe4d5]/70 border border-[#18251e]/10 rounded-2xl shadow-inner">
            <button
              onClick={() => setActiveTab('overview')}
              className={`flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-bold transition-all cursor-pointer whitespace-nowrap ${
                activeTab === 'overview'
                  ? 'bg-[#5a341e] text-white shadow-md font-extrabold'
                  : 'text-[#524d45] hover:text-[#18251e] hover:bg-[#18251e]/5'
              }`}
            >
              <Sparkles className="w-3.5 h-3.5" />
              <span>Pase de Hoy</span>
            </button>

            <button
              onClick={() => {
                setIngredientsFilter('all')
                setActiveTab('ingredients')
              }}
              className={`flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-bold transition-all cursor-pointer whitespace-nowrap ${
                activeTab === 'ingredients'
                  ? 'bg-[#18241d] text-white shadow-md font-extrabold'
                  : 'text-[#524d45] hover:text-[#18251e] hover:bg-[#18251e]/5'
              }`}
            >
              <Scale className="w-3.5 h-3.5" />
              <span>① Despensa</span>
              {lowStockCount > 0 && (
                <span className="px-1.5 py-0.2 rounded-full bg-rose-600 text-white text-[10px] font-mono">
                  {lowStockCount}
                </span>
              )}
            </button>

            <button
              onClick={() => setActiveTab('dishes')}
              className={`flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-bold transition-all cursor-pointer whitespace-nowrap ${
                activeTab === 'dishes'
                  ? 'bg-[#5a341e] text-white shadow-md font-extrabold'
                  : 'text-[#524d45] hover:text-[#18251e] hover:bg-[#18251e]/5'
              }`}
            >
              <UtensilsCrossed className="w-3.5 h-3.5" />
              <span>② Recetario</span>
            </button>

            <button
              onClick={() => {
                setFocusedEventId(null)
                setActiveTab('events')
              }}
              className={`flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-bold transition-all cursor-pointer whitespace-nowrap ${
                activeTab === 'events'
                  ? 'bg-[#18241d] text-white shadow-md font-extrabold'
                  : 'text-[#524d45] hover:text-[#18251e] hover:bg-[#18251e]/5'
              }`}
            >
              <Calendar className="w-3.5 h-3.5" />
              <span>③ Banquetes</span>
            </button>
          </nav>

          {/* Perfil del Chef / Modo Demo */}
          <div className="flex items-center gap-2 shrink-0">
            {currentUser?.isDemo ? (
              <div className="flex items-center gap-2">
                <span className="hidden sm:inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-amber-100 border border-amber-300 text-amber-900 text-[11px] font-bold">
                  <span className="w-1.5 h-1.5 rounded-full bg-amber-600 animate-pulse" />
                  Modo Demo
                </span>
                <button
                  onClick={() => setAuthModalOpen(true)}
                  className="flex items-center gap-1.5 px-3 sm:px-3.5 py-2 rounded-xl bg-[#5a341e] hover:bg-[#472917] text-xs font-bold text-white transition-all cursor-pointer shadow-md shadow-[#5a341e]/20 active:scale-95 whitespace-nowrap"
                >
                  <LogIn className="w-3.5 h-3.5" />
                  <span className="sm:hidden">Entrar</span>
                  <span className="hidden sm:inline">Iniciar Sesión Chef</span>
                </button>
              </div>
            ) : currentUser ? (
              <div className="flex items-center gap-2 bg-white border border-[#18251e]/15 px-2.5 sm:px-3 py-1.5 rounded-xl shadow-sm">
                <div className="w-7 h-7 rounded-lg bg-[#5a341e] flex items-center justify-center text-white font-bold text-xs shadow-sm">
                  {currentUser.fullName.charAt(0).toUpperCase()}
                </div>
                <div className="hidden md:block text-left">
                  <span className="text-xs font-bold text-[#18251e] block leading-none">
                    {currentUser.fullName}
                  </span>
                  <span className="text-[9px] text-[#5a341e] font-semibold tracking-wider uppercase">
                    {currentUser.role}
                  </span>
                </div>
                <button
                  onClick={handleLogout}
                  className="text-[#726e66] hover:text-rose-600 p-1 rounded-lg hover:bg-rose-50 transition-colors cursor-pointer"
                  title="Cerrar sesión"
                >
                  <LogOut className="w-3.5 h-3.5" />
                </button>
              </div>
            ) : (
              <button
                onClick={() => setAuthModalOpen(true)}
                className="flex items-center gap-2 px-3 sm:px-4 py-2 rounded-xl bg-[#5a341e] hover:bg-[#472917] text-xs font-bold text-white transition-all cursor-pointer shadow-md shadow-[#5a341e]/20 active:scale-95"
              >
                <LogIn className="w-3.5 h-3.5" />
                <span>Acceso Chef</span>
              </button>
            )}
          </div>
        </div>
      </header>

      {/* Contenido Principal según Pestaña */}
      <main className="flex-1 max-w-7xl mx-auto px-4 sm:px-6 py-5 sm:py-8 pb-24 lg:pb-8 w-full">
        {activeTab === 'overview' && (
          <KitchenOverview
            restaurantName={currentUser?.restaurantName}
            chefName={currentUser?.fullName}
            onNavigateToIngredients={filter => {
              setIngredientsFilter(filter || 'all')
              setActiveTab('ingredients')
            }}
            onNavigateToDishes={() => setActiveTab('dishes')}
            onNavigateToEvents={eventId => {
              setFocusedEventId(eventId || null)
              setActiveTab('events')
            }}
          />
        )}
        {activeTab === 'ingredients' && <IngredientsView initialFilter={ingredientsFilter} />}
        {activeTab === 'dishes' && <DishesView />}
        {activeTab === 'events' && <EventsView initialEventId={focusedEventId} />}
      </main>

      {/* Barra de Navegación Inferior Fija para Móvil y Tablet (< lg) */}
      <nav className="no-print lg:hidden fixed bottom-0 inset-x-0 z-40 bg-[#fdfbf7]/95 backdrop-blur-md border-t border-[#18251e]/12 px-2 pt-1.5 pb-safe shadow-[0_-4px_20px_rgba(24,37,30,0.08)]">
        <div className="grid grid-cols-4 gap-1 max-w-lg mx-auto">
          <button
            onClick={() => setActiveTab('overview')}
            className={`flex flex-col items-center justify-center gap-0.5 py-1.5 rounded-xl text-[11px] font-bold transition-all cursor-pointer ${
              activeTab === 'overview'
                ? 'bg-[#5a341e] text-white shadow-sm'
                : 'text-[#524d45] hover:bg-[#ebe4d5]/60'
            }`}
          >
            <Sparkles className="w-4 h-4" />
            <span>Hoy</span>
          </button>

          <button
            onClick={() => {
              setIngredientsFilter('all')
              setActiveTab('ingredients')
            }}
            className={`relative flex flex-col items-center justify-center gap-0.5 py-1.5 rounded-xl text-[11px] font-bold transition-all cursor-pointer ${
              activeTab === 'ingredients'
                ? 'bg-[#18241d] text-white shadow-sm'
                : 'text-[#524d45] hover:bg-[#ebe4d5]/60'
            }`}
          >
            <Scale className="w-4 h-4" />
            <span>Despensa</span>
            {lowStockCount > 0 && (
              <span className="absolute top-1 right-3 px-1 min-w-[16px] h-4 rounded-full bg-rose-600 text-white text-[9px] font-mono flex items-center justify-center">
                {lowStockCount}
              </span>
            )}
          </button>

          <button
            onClick={() => setActiveTab('dishes')}
            className={`flex flex-col items-center justify-center gap-0.5 py-1.5 rounded-xl text-[11px] font-bold transition-all cursor-pointer ${
              activeTab === 'dishes'
                ? 'bg-[#5a341e] text-white shadow-sm'
                : 'text-[#524d45] hover:bg-[#ebe4d5]/60'
            }`}
          >
            <UtensilsCrossed className="w-4 h-4" />
            <span>Recetario</span>
          </button>

          <button
            onClick={() => {
              setFocusedEventId(null)
              setActiveTab('events')
            }}
            className={`flex flex-col items-center justify-center gap-0.5 py-1.5 rounded-xl text-[11px] font-bold transition-all cursor-pointer ${
              activeTab === 'events'
                ? 'bg-[#18241d] text-white shadow-sm'
                : 'text-[#524d45] hover:bg-[#ebe4d5]/60'
            }`}
          >
            <Calendar className="w-4 h-4" />
            <span>Banquetes</span>
          </button>
        </div>
      </nav>

      {/* Mascota y Asistente IA Flotante JuankiA */}
      <div className="no-print">
        <JuankiAChatWidget />
      </div>

      {/* Footer Editorial Gastronómico */}
      <footer className="no-print border-t border-[#18251e]/10 bg-[#ebe4d5]/50 py-6 pb-24 lg:pb-6 px-6 text-center text-xs text-[#524d45]">
        <div className="max-w-7xl mx-auto flex flex-col sm:flex-row items-center justify-between gap-2">
          <span className="font-medium">ChefCopilot · Plataforma de Ingeniería Culinaria y Escandallos para Alta Cocina</span>
          <span className="text-[11px] text-[#726e66]">Fórmula de Doble Merma Técnica &amp; Rendimiento por Piezas Enteras</span>
        </div>
      </footer>

      {/* Modal de Autenticación */}
      <AuthModal
        isOpen={authModalOpen}
        onClose={() => setAuthModalOpen(false)}
        onSuccess={handleUserLoggedIn}
      />
    </div>
  )
}
