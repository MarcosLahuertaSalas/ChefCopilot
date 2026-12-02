import React, { useEffect, useState } from 'react'
import { ingredientsApi } from '../../api/ingredients'
import { dishesApi } from '../../api/dishes'
import { eventsApi } from '../../api/events'
import type { Ingredient } from '../../types/ingredient'
import type { Dish } from '../../types/dish'
import type { Event, EventShoppingList } from '../../types/event'
import { gooeyToast } from 'goey-toast'
import {
  Sparkles,
  Scale,
  UtensilsCrossed,
  Calendar,
  ArrowRight,
  AlertTriangle,
  CheckCircle2,
  Users,
  ShieldAlert,
  RefreshCw,
} from 'lucide-react'

interface KitchenOverviewProps {
  restaurantName?: string
  chefName?: string
  onNavigateToIngredients: (filter?: 'all' | 'lowStock') => void
  onNavigateToDishes: () => void
  onNavigateToEvents: (eventId?: string | null) => void
}

export const KitchenOverview: React.FC<KitchenOverviewProps> = ({
  restaurantName,
  chefName,
  onNavigateToIngredients,
  onNavigateToDishes,
  onNavigateToEvents,
}) => {
  const [ingredients, setIngredients] = useState<Ingredient[]>([])
  const [dishes, setDishes] = useState<Dish[]>([])
  const [events, setEvents] = useState<Event[]>([])
  const [featuredEvent, setFeaturedEvent] = useState<Event | null>(null)
  const [featuredShoppingList, setFeaturedShoppingList] = useState<EventShoppingList | null>(null)
  const [loading, setLoading] = useState(true)

  const loadOverview = async () => {
    setLoading(true)
    try {
      const [ingData, dishData, evtData] = await Promise.all([
        ingredientsApi.getAll(),
        dishesApi.getAll(),
        eventsApi.getAll(),
      ])
      setIngredients(ingData)
      setDishes(dishData)
      setEvents(evtData)

      const planned = evtData
        .filter(e => e.status === 'Planned')
        .sort((a, b) => new Date(a.eventDate).getTime() - new Date(b.eventDate).getTime())
      const chosen = planned[0] || evtData[0] || null
      setFeaturedEvent(chosen)

      if (chosen) {
        try {
          const sl = await eventsApi.getShoppingList(chosen.id)
          setFeaturedShoppingList(sl)
        } catch {
          setFeaturedShoppingList(null)
        }
      } else {
        setFeaturedShoppingList(null)
      }
    } catch (err: unknown) {
      gooeyToast.error('No se pudo cargar el resumen de cocina', {
        description: err instanceof Error ? err.message : 'Verifica la conexión con el servidor.',
      })
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    loadOverview()
  }, [])

  const lowStockIngredients = ingredients.filter(i => i.currentStock <= i.minimumStock)
  const veganDishesCount = dishes.filter(d => d.isVegan).length
  const allergenFreeDishesCount = dishes.filter(d => !d.allergens || d.allergens.length === 0).length
  const plannedCount = events.filter(e => e.status === 'Planned').length
  const completedCount = events.filter(e => e.status === 'Completed').length

  const todayFormatted = new Date().toLocaleDateString('es-ES', {
    weekday: 'long',
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  })

  return (
    <div className="space-y-6 sm:space-y-8 animate-fade-in">
      {/* Cabecera Editorial de Bienvenida */}
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 bg-white border border-[#18251e]/10 rounded-2xl sm:rounded-3xl p-5 sm:p-8 shadow-sm">
        <div className="space-y-2">
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-[#ebe4d5]/80 border border-[#18251e]/10 text-[11px] font-bold uppercase tracking-widest text-[#5a341e]">
            <Sparkles className="w-3.5 h-3.5" />
            <span>Pase de Hoy · {todayFormatted}</span>
          </div>
          <h1 className="text-2xl sm:text-3xl font-extrabold font-heading text-[#18251e] tracking-tight">
            {chefName ? `¡Oído cocina, ${chefName}!` : '¡Oído cocina!'}
          </h1>
          <p className="text-sm text-[#524d45] max-w-2xl">
            Panel operativo de <strong className="text-[#18251e]">{restaurantName || 'tu cocina'}</strong>: sigue el flujo natural de ingeniería gastronómica en 3 pasos y controla el servicio de hoy de un vistazo.
          </p>
        </div>

        <button
          onClick={loadOverview}
          className="self-start md:self-auto px-3.5 py-2 rounded-xl bg-[#ebe4d5]/60 hover:bg-[#ebe4d5] border border-[#18251e]/10 text-xs font-bold text-[#18251e] flex items-center gap-2 transition-colors cursor-pointer"
        >
          <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin text-[#5a341e]' : ''}`} />
          <span>Actualizar Pase</span>
        </button>
      </div>

      {/* Flujo Culinario en 3 Pasos Interactivos */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4 sm:gap-5">
        {/* Paso 1: Despensa */}
        <div className="p-4 sm:p-6 rounded-2xl sm:rounded-3xl bg-white border border-[#18251e]/10 shadow-sm hover:border-[#5a341e]/40 transition-all flex flex-col justify-between gap-4">
          <div className="space-y-3">
            <div className="flex items-center justify-between">
              <span className="px-2.5 py-1 rounded-lg bg-[#ebe4d5] text-[#5a341e] font-mono text-xs font-extrabold">
                ① DESPENSA &amp; CÁMARA
              </span>
              {lowStockIngredients.length > 0 ? (
                <span className="px-2.5 py-0.5 rounded-full bg-rose-100 border border-rose-200 text-rose-800 text-[11px] font-bold flex items-center gap-1">
                  <AlertTriangle className="w-3 h-3" />
                  {lowStockIngredients.length} crítico{lowStockIngredients.length === 1 ? '' : 's'}
                </span>
              ) : (
                <span className="px-2.5 py-0.5 rounded-full bg-emerald-100 border border-emerald-200 text-emerald-800 text-[11px] font-bold">
                  Stock OK
                </span>
              )}
            </div>

            <div className="flex items-baseline gap-2">
              <span className="text-3xl font-extrabold font-heading text-[#18251e]">{ingredients.length}</span>
              <span className="text-xs font-medium text-[#726e66]">ingredientes catalogados</span>
            </div>

            <p className="text-xs text-[#524d45] leading-relaxed">
              Define mermas técnicas (basura vs. subproducto rescatable), stock mínimo y piezas enteras.
            </p>
          </div>

          <div className="pt-3 border-t border-[#18251e]/10 flex items-center justify-between gap-2">
            <button
              onClick={() => onNavigateToIngredients('all')}
              className="text-xs font-bold text-[#5a341e] hover:underline flex items-center gap-1 cursor-pointer"
            >
              <span>Ir a Despensa</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
            {lowStockIngredients.length > 0 && (
              <button
                onClick={() => onNavigateToIngredients('lowStock')}
                className="px-2.5 py-1 rounded-lg bg-rose-50 hover:bg-rose-100 text-rose-700 text-[11px] font-bold transition-colors cursor-pointer"
              >
                Ver Críticos →
              </button>
            )}
          </div>
        </div>

        {/* Paso 2: Recetario */}
        <div className="p-4 sm:p-6 rounded-2xl sm:rounded-3xl bg-white border border-[#18251e]/10 shadow-sm hover:border-[#5a341e]/40 transition-all flex flex-col justify-between gap-4">
          <div className="space-y-3">
            <div className="flex items-center justify-between">
              <span className="px-2.5 py-1 rounded-lg bg-[#ebe4d5] text-[#5a341e] font-mono text-xs font-extrabold">
                ② RECETARIO &amp; ALÉRGENOS
              </span>
              <UtensilsCrossed className="w-4 h-4 text-[#5a341e]" />
            </div>

            <div className="flex items-baseline gap-2">
              <span className="text-3xl font-extrabold font-heading text-[#18251e]">{dishes.length}</span>
              <span className="text-xs font-medium text-[#726e66]">fichas técnicas activas</span>
            </div>

            <div className="flex flex-wrap gap-1.5">
              <span className="px-2 py-0.5 rounded-md bg-emerald-50 border border-emerald-200 text-emerald-800 text-[11px] font-semibold">
                🌿 {veganDishesCount} vegano{veganDishesCount === 1 ? '' : 's'}
              </span>
              <span className="px-2 py-0.5 rounded-md bg-[#ebe4d5]/70 border border-[#18251e]/10 text-[#18251e] text-[11px] font-semibold">
                🛡 {allergenFreeDishesCount} sin alérgenos
              </span>
            </div>
          </div>

          <div className="pt-3 border-t border-[#18251e]/10 flex items-center justify-between">
            <button
              onClick={onNavigateToDishes}
              className="text-xs font-bold text-[#5a341e] hover:underline flex items-center gap-1 cursor-pointer"
            >
              <span>Abrir Recetario</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>

        {/* Paso 3: Banquetes */}
        <div className="p-4 sm:p-6 rounded-2xl sm:rounded-3xl bg-[#18241d] text-[#ffedd7] shadow-md flex flex-col justify-between gap-4">
          <div className="space-y-3">
            <div className="flex items-center justify-between">
              <span className="px-2.5 py-1 rounded-lg bg-white/10 text-[#ffedd7] font-mono text-xs font-extrabold">
                ③ BANQUETES &amp; PEDIDOS
              </span>
              <Calendar className="w-4 h-4 text-emerald-300" />
            </div>

            <div className="flex items-baseline gap-2">
              <span className="text-3xl font-extrabold font-heading text-white">{events.length}</span>
              <span className="text-xs text-[#d4c6b6]">servicios registrados</span>
            </div>

            <div className="flex flex-wrap gap-1.5">
              <span className="px-2 py-0.5 rounded-md bg-white/10 text-white text-[11px] font-semibold">
                {plannedCount} planificado{plannedCount === 1 ? '' : 's'}
              </span>
              <span className="px-2 py-0.5 rounded-md bg-emerald-500/20 text-emerald-300 text-[11px] font-semibold">
                {completedCount} auditado{completedCount === 1 ? '' : 's'}
              </span>
            </div>
          </div>

          <div className="pt-3 border-t border-white/10 flex items-center justify-between">
            <button
              onClick={() => onNavigateToEvents(featuredEvent?.id)}
              className="text-xs font-bold text-[#ffedd7] hover:text-white flex items-center gap-1 cursor-pointer"
            >
              <span>Planificar Banquete</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>
      </div>

      {/* Bloque Inferior: Próximo Servicio + Radar de Cámara */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 sm:gap-6">
        {/* Próximo Banquete en Agenda (8 cols) */}
        <div className="lg:col-span-8 bg-white border border-[#18251e]/10 rounded-2xl sm:rounded-3xl p-4 sm:p-6 shadow-sm flex flex-col justify-between gap-5">
          {loading ? (
            <div className="py-12 flex flex-col items-center justify-center gap-2 text-[#524d45]">
              <RefreshCw className="w-6 h-6 animate-spin text-[#5a341e]" />
              <span className="text-xs font-medium">Cargando próximo servicio...</span>
            </div>
          ) : featuredEvent ? (
            <>
              <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-3">
                <div>
                  <span className="text-[11px] font-bold uppercase tracking-widest text-[#5a341e] block">
                    Próximo Servicio Destacado
                  </span>
                  <h2 className="text-xl sm:text-2xl font-extrabold font-heading text-[#18251e] mt-1">
                    {featuredEvent.name}
                  </h2>
                  <p className="text-xs text-[#524d45] mt-0.5">
                    {new Date(featuredEvent.eventDate).toLocaleDateString('es-ES', {
                      weekday: 'long',
                      day: 'numeric',
                      month: 'long',
                      year: 'numeric',
                    })}
                  </p>
                </div>

                <span
                  className={`self-start px-3 py-1 rounded-full text-xs font-bold ${
                    featuredEvent.status === 'Completed'
                      ? 'bg-[#18241d] text-emerald-300'
                      : 'bg-[#ebe4d5] text-[#5a341e] border border-[#5a341e]/20'
                  }`}
                >
                  {featuredEvent.status === 'Completed' ? 'Finalizado / Auditado' : 'En Planificación'}
                </span>
              </div>

              {featuredShoppingList && (
                <div className="space-y-4">
                  {/* Barra Visual de Reparto de Comensales */}
                  <div className="p-3.5 sm:p-4 rounded-2xl bg-[#f4efe6]/70 border border-[#18251e]/10 space-y-2">
                    <div className="flex flex-wrap items-center justify-between gap-1.5 text-xs font-bold text-[#18251e]">
                      <span className="flex items-center gap-1.5">
                        <Users className="w-4 h-4 text-[#5a341e]" />
                        Reparto de Sala ({featuredShoppingList.guests} comensales)
                      </span>
                      <span className="font-mono text-[#5a341e]">
                        {featuredShoppingList.standardGuests} estándar · {featuredShoppingList.dietaryGuests} especiales
                      </span>
                    </div>
                    <div className="w-full h-3 rounded-full overflow-hidden flex bg-[#ebe4d5] border border-[#18251e]/10">
                      <div
                        style={{
                          width: `${
                            featuredShoppingList.guests > 0
                              ? (featuredShoppingList.standardGuests / featuredShoppingList.guests) * 100
                              : 100
                          }%`,
                        }}
                        className="bg-[#18241d] h-full"
                      />
                      {featuredShoppingList.dietaryGuests > 0 && (
                        <div
                          style={{
                            width: `${(featuredShoppingList.dietaryGuests / featuredShoppingList.guests) * 100}%`,
                          }}
                          className="bg-[#5a341e] h-full"
                        />
                      )}
                    </div>
                  </div>

                  {/* 3 KPIs rápidos del servicio */}
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                    <div className="p-3.5 rounded-2xl bg-[#fdfbf7] border border-[#18251e]/10">
                      <span className="text-[11px] font-bold uppercase text-[#726e66] block">Platos en Pase</span>
                      <span className="text-lg font-extrabold font-mono text-[#18251e]">
                        {featuredShoppingList.dishBreakdown.length} recetas
                      </span>
                    </div>
                    <div className="p-3.5 rounded-2xl bg-emerald-50/70 border border-emerald-200">
                      <span className="text-[11px] font-bold uppercase text-emerald-800 block">Rescate Estimado</span>
                      <span className="text-lg font-extrabold font-mono text-emerald-900">
                        +{featuredShoppingList.totalEstimatedReusableTrimmings.toFixed(2)} Kg
                      </span>
                    </div>
                    <div
                      className={`p-3.5 rounded-2xl border ${
                        featuredShoppingList.totalStockAlerts > 0
                          ? 'bg-rose-50 border-rose-200'
                          : 'bg-[#fdfbf7] border-[#18251e]/10'
                      }`}
                    >
                      <span className="text-[11px] font-bold uppercase text-[#726e66] block">Alertas de Compra</span>
                      <span
                        className={`text-lg font-extrabold font-mono ${
                          featuredShoppingList.totalStockAlerts > 0 ? 'text-rose-700' : 'text-emerald-800'
                        }`}
                      >
                        {featuredShoppingList.totalStockAlerts} aviso{featuredShoppingList.totalStockAlerts === 1 ? '' : 's'}
                      </span>
                    </div>
                  </div>
                </div>
              )}

              <div className="flex flex-wrap items-center justify-between gap-3 pt-2 border-t border-[#18251e]/10">
                <div className="flex items-center gap-2 text-xs text-[#524d45]">
                  <ShieldAlert className="w-4 h-4 text-[#5a341e]" />
                  <span>
                    {featuredEvent.dietaryRequirements && featuredEvent.dietaryRequirements.length > 0
                      ? `${featuredEvent.dietaryRequirements.length} excepción(es) dietética(s) integrada(s) en el pase`
                      : 'Menú unificado sin excepciones especiales'}
                  </span>
                </div>
                <button
                  onClick={() => onNavigateToEvents(featuredEvent.id)}
                  className="px-5 py-2.5 rounded-xl bg-[#5a341e] hover:bg-[#472917] text-white text-xs font-bold shadow-md shadow-[#5a341e]/20 flex items-center gap-2 cursor-pointer transition-all active:scale-95"
                >
                  <span>Abrir Pase de Cocina &amp; Pedido</span>
                  <ArrowRight className="w-4 h-4" />
                </button>
              </div>
            </>
          ) : (
            <div className="py-10 text-center space-y-3">
              <Calendar className="w-10 h-10 text-[#726e66]/40 mx-auto" />
              <h3 className="text-base font-bold text-[#18251e]">Aún no hay banquetes programados</h3>
              <p className="text-xs text-[#524d45] max-w-md mx-auto">
                Crea tu primer servicio en Banquetes para consolidar compras por proveedor y calcular raciones exactas.
              </p>
              <button
                onClick={() => onNavigateToEvents(null)}
                className="px-4 py-2 rounded-xl bg-[#5a341e] text-white text-xs font-bold cursor-pointer"
              >
                Ir a Banquetes
              </button>
            </div>
          )}
        </div>

        {/* Radar de Cámara Frigorífica (4 cols) */}
        <div className="lg:col-span-4 bg-white border border-[#18251e]/10 rounded-2xl sm:rounded-3xl p-4 sm:p-6 shadow-sm flex flex-col justify-between gap-4">
          <div className="space-y-3">
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold uppercase tracking-wider text-[#18251e] flex items-center gap-2">
                <Scale className="w-4 h-4 text-[#5a341e]" />
                Radar de Cámara
              </span>
              {lowStockIngredients.length > 0 && (
                <span className="w-2.5 h-2.5 rounded-full bg-rose-600 animate-pulse" />
              )}
            </div>

            {lowStockIngredients.length === 0 ? (
              <div className="p-5 rounded-2xl bg-emerald-50/70 border border-emerald-200 text-center space-y-2 mt-2">
                <CheckCircle2 className="w-8 h-8 text-emerald-700 mx-auto" />
                <p className="text-xs font-bold text-emerald-900">Cámara al 100% de seguridad</p>
                <p className="text-[11px] text-emerald-800">
                  Todos los ingredientes están por encima de su stock mínimo.
                </p>
              </div>
            ) : (
              <div className="space-y-2.5">
                {lowStockIngredients.slice(0, 4).map(ing => {
                  const pct = ing.minimumStock > 0
                    ? Math.min(100, Math.max(8, (ing.currentStock / ing.minimumStock) * 100))
                    : 0
                  return (
                    <div key={ing.id} className="p-3 rounded-2xl bg-rose-50/70 border border-rose-200 space-y-1.5">
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-xs font-bold text-rose-950 truncate">{ing.name}</span>
                        <span className="text-[11px] font-mono font-bold text-rose-700 shrink-0">
                          {ing.currentStock} / {ing.minimumStock} {ing.unitOfMeasure}
                        </span>
                      </div>
                      <div className="w-full h-1.5 rounded-full bg-rose-200/70 overflow-hidden">
                        <div style={{ width: `${pct}%` }} className="h-full bg-rose-600 rounded-full" />
                      </div>
                    </div>
                  )
                })}
              </div>
            )}
          </div>

          <button
            onClick={() => onNavigateToIngredients(lowStockIngredients.length > 0 ? 'lowStock' : 'all')}
            className="w-full py-2.5 rounded-xl bg-[#ebe4d5]/70 hover:bg-[#ebe4d5] border border-[#18251e]/10 text-xs font-bold text-[#18251e] transition-colors cursor-pointer"
          >
            {lowStockIngredients.length > 0 ? 'Revisar Stock Crítico →' : 'Gestionar Despensa →'}
          </button>
        </div>
      </div>
    </div>
  )
}
