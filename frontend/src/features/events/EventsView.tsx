import React, { useState, useEffect } from 'react'
import { eventsApi } from '../../api/events'
import type {
  Event,
  CreateEventRequest,
  UpdateEventRequest,
  EventShoppingList,
  ShoppingListItem,
  EventPostMortemReport,
} from '../../types/event'
import { EventModal } from './EventModal'
import { PostMortemModal } from './PostMortemModal'
import { YieldTricolorBar } from '../../components/ui/YieldTricolorBar'
import { ConfirmDialog } from '../../components/ui/ConfirmDialog'
import { gooeyToast } from 'goey-toast'
import {
  Calendar,
  Users,
  Plus,
  Trash2,
  Edit2,
  AlertTriangle,
  ShoppingCart,
  Sparkles,
  Copy,
  Printer,
  CheckCircle2,
  RefreshCw,
  UtensilsCrossed,
  ShieldAlert,
  Scale,
  RotateCcw,
  FileText,
  MessageCircle,
  Store,
  Table as TableIcon,
} from 'lucide-react'

interface EventsViewProps {
  initialEventId?: string | null
}

type EventSubTab = 'pass' | 'orders' | 'audit'
type OrderViewMode = 'providers' | 'technical'

export const EventsView: React.FC<EventsViewProps> = ({ initialEventId = null }) => {
  const [events, setEvents] = useState<Event[]>([])
  const [selectedEventId, setSelectedEventId] = useState<string | null>(initialEventId)
  const [shoppingList, setShoppingList] = useState<EventShoppingList | null>(null)
  const [postMortemReport, setPostMortemReport] = useState<EventPostMortemReport | null>(null)
  const [loadingEvents, setLoadingEvents] = useState(true)
  const [loadingList, setLoadingList] = useState(false)
  const [subTab, setSubTab] = useState<EventSubTab>('pass')
  const [orderMode, setOrderMode] = useState<OrderViewMode>('providers')
  const [isModalOpen, setIsModalOpen] = useState(false)
  const [isPostMortemOpen, setIsPostMortemOpen] = useState(false)
  const [editingEvent, setEditingEvent] = useState<Event | null>(null)
  const [confirmAction, setConfirmAction] = useState<{
    type: 'delete' | 'reopen'
    id: string
    name: string
  } | null>(null)
  const [confirmLoading, setConfirmLoading] = useState(false)

  useEffect(() => {
    if (initialEventId) {
      setSelectedEventId(initialEventId)
    }
  }, [initialEventId])

  const loadShoppingList = async (id: string, evtStatus?: 'Planned' | 'Completed') => {
    setLoadingList(true)
    try {
      const data = await eventsApi.getShoppingList(id)
      setShoppingList(data)
      if (evtStatus === 'Completed') {
        try {
          const pm = await eventsApi.getPostMortem(id)
          setPostMortemReport(pm)
        } catch {
          setPostMortemReport(null)
        }
      } else {
        setPostMortemReport(null)
      }
    } catch (err: unknown) {
      gooeyToast.error('Error al calcular el escandallo del evento', {
        description: err instanceof Error ? err.message : 'Verifica que los platos tengan ingredientes asociados.',
      })
    } finally {
      setLoadingList(false)
    }
  }

  const loadEvents = async (autoSelectId?: string) => {
    setLoadingEvents(true)
    try {
      const data = await eventsApi.getAll()
      setEvents(data)

      if (data.length > 0) {
        const candidateId = autoSelectId || selectedEventId || initialEventId
        const matched = data.find(e => e.id === candidateId) || data[0]
        setSelectedEventId(matched.id)
        await loadShoppingList(matched.id, matched.status)
      } else {
        setSelectedEventId(null)
        setShoppingList(null)
        setPostMortemReport(null)
      }
    } catch (err: unknown) {
      gooeyToast.error('Error al cargar banquetes', {
        description: err instanceof Error ? err.message : 'No se pudo conectar con el servidor',
      })
    } finally {
      setLoadingEvents(false)
    }
  }

  useEffect(() => {
    loadEvents(initialEventId || undefined)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  const handleSelectEvent = (evt: Event) => {
    setSelectedEventId(evt.id)
    loadShoppingList(evt.id, evt.status)
  }

  const handleOpenCreate = () => {
    setEditingEvent(null)
    setIsModalOpen(true)
  }

  const handleOpenEdit = (evt: Event) => {
    setEditingEvent(evt)
    setIsModalOpen(true)
  }

  const handleSave = async (data: CreateEventRequest | UpdateEventRequest) => {
    if ('id' in data) {
      await eventsApi.update(data.id, data as UpdateEventRequest)
      gooeyToast.success('Banquete actualizado', {
        description: `Menú, excepciones dietéticas y comensales recalculados para "${data.name}".`,
      })
      await loadEvents(data.id)
    } else {
      const createdId = await eventsApi.create(data as CreateEventRequest)
      gooeyToast.success('Banquete programado', {
        description: `Escandallo generado para ${data.standardGuests} comensales con sus excepciones.`,
      })
      await loadEvents(createdId)
    }
  }

  const handleConfirmSubmit = async () => {
    if (!confirmAction) return
    setConfirmLoading(true)
    try {
      if (confirmAction.type === 'delete') {
        await eventsApi.delete(confirmAction.id)
        gooeyToast.success('Banquete eliminado', {
          description: `"${confirmAction.name}" fue eliminado del calendario.`,
        })
        setConfirmAction(null)
        await loadEvents()
      } else {
        await eventsApi.reopenEvent(confirmAction.id)
        gooeyToast.success('Banquete reabierto', {
          description: `"${confirmAction.name}" vuelve a estar en fase de planificación.`,
        })
        const targetId = confirmAction.id
        setConfirmAction(null)
        await loadEvents(targetId)
      }
    } catch (err: unknown) {
      gooeyToast.error('Operación no completada', {
        description: err instanceof Error ? err.message : 'Ocurrió un error inesperado.',
      })
    } finally {
      setConfirmLoading(false)
    }
  }

  const formatProviderOrderText = (providerName: string, items: ShoppingListItem[]): string => {
    if (!shoppingList) return ''
    const eventDateStr = new Date(shoppingList.eventDate).toLocaleDateString('es-ES')
    let text = `📦 PEDIDO PARA ${providerName.toUpperCase()}\n`
    text += `🍽 Evento: ${shoppingList.eventName} (${eventDateStr})\n`
    text += `----------------------------------------\n`

    items.forEach(item => {
      if (item.isPurchasedByPiece && item.piecesToBuy !== null && item.piecesToBuy !== undefined) {
        if (item.piecesToBuy > 0) {
          text += `• ${item.ingredientName}: ${item.piecesToBuy} PIEZAS (mín. ${item.minPortionsPerPiece} rac./pieza)\n`
        } else {
          text += `• ${item.ingredientName}: Cubierto con stock en cámara\n`
        }
      } else if (item.quantityToBuy > 0) {
        text += `• ${item.ingredientName}: ${item.quantityToBuy} ${item.unitOfMeasure}\n`
      } else {
        text += `• ${item.ingredientName}: Cubierto con stock en cámara (${item.totalGrossQuantityRequired} ${item.unitOfMeasure} req.)\n`
      }
    })
    return text
  }

  const handleCopyProvider = (providerName: string, items: ShoppingListItem[]) => {
    const text = formatProviderOrderText(providerName, items)
    navigator.clipboard.writeText(text)
    gooeyToast.success(`Pedido de ${providerName} copiado`, {
      description: 'Listo para pegar en WhatsApp o email.',
    })
  }

  const handleWhatsAppProvider = (providerName: string, items: ShoppingListItem[]) => {
    const text = formatProviderOrderText(providerName, items)
    window.open(`https://wa.me/?text=${encodeURIComponent(text)}`, '_blank', 'noopener,noreferrer')
  }

  const handleCopyFullOrder = () => {
    if (!shoppingList) return

    let text = `📋 PEDIDO DE COMPRA & PASE DE COCINA - ${shoppingList.eventName}\n`
    text += `📅 Fecha: ${new Date(shoppingList.eventDate).toLocaleDateString('es-ES')} | Comensales: ${shoppingList.guests} (${shoppingList.standardGuests} estándar + ${shoppingList.dietaryGuests} especiales)\n`
    text += `--------------------------------------------------\n`

    if (shoppingList.dietaryRequirements && shoppingList.dietaryRequirements.length > 0) {
      text += `\n🌾 MENÚS ESPECIALES & ALERGIAS:\n`
      shoppingList.dietaryRequirements.forEach(req => {
        text += `• ${req.requirementName}: ${req.guestCount} pax`
        if (req.substituteDishName) text += ` -> Preparar: ${req.substituteDishName}`
        if (req.notes) text += ` (${req.notes})`
        text += `\n`
      })
    }

    if (shoppingList.dishBreakdown && shoppingList.dishBreakdown.length > 0) {
      text += `\n🍽 FICHA DE PASE DE COCINA (RACIONES EXACTAS):\n`
      shoppingList.dishBreakdown.forEach(d => {
        text += `• ${d.dishName}: ${d.totalPortionsToCook} raciones (${d.category})`
        if (!d.isMenuDish) text += ` [PLATO ESPECIAL SUSTITUTO]`
        text += `\n`
      })
    }

    text += `\n🛒 PEDIDO A PROVEEDORES:\n`
    shoppingList.items.forEach(item => {
      if (item.isPurchasedByPiece && item.piecesToBuy) {
        text += `• ${item.ingredientName}: PEDIR ${item.piecesToBuy} PIEZAS (Mínimo garantizado: ${item.minPortionsPerPiece} rac./pieza) - Prov: ${item.defaultProvider}\n`
      } else {
        const qty =
          item.quantityToBuy > 0
            ? `${item.quantityToBuy} ${item.unitOfMeasure}`
            : `Cubierto con stock (${item.totalGrossQuantityRequired} ${item.unitOfMeasure} requeridos)`
        text += `• ${item.ingredientName}: ${qty} - Prov: ${item.defaultProvider}\n`
      }
    })

    if (shoppingList.totalEstimatedReusableTrimmings > 0) {
      text += `\n♻️ Merma Reutilizable Estimada: ${shoppingList.totalEstimatedReusableTrimmings} Kg (para albóndigas/caldos)\n`
    }

    navigator.clipboard.writeText(text)
    gooeyToast.success('Lista de compra y pase copiada', {
      description: 'Resumen completo copiado al portapapeles.',
    })
  }

  const currentEvent = events.find(e => e.id === selectedEventId)
  const isCompleted = currentEvent?.status === 'Completed'

  // Agrupación de ingredientes por proveedor
  const itemsByProvider = (shoppingList?.items || []).reduce<Record<string, ShoppingListItem[]>>((acc, item) => {
    const provider = item.defaultProvider?.trim() || 'Proveedor General'
    if (!acc[provider]) acc[provider] = []
    acc[provider].push(item)
    return acc
  }, {})

  return (
    <div className="space-y-8 animate-fade-in">
      {/* Header y Acciones */}
      <div className="no-print flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl sm:text-3xl font-extrabold font-heading text-[#18251e] flex items-center gap-2.5">
            <Calendar className="w-7 h-7 text-[#5a341e]" />
            Banquetes &amp; Escandallo de Compras
          </h1>
          <p className="text-sm text-[#524d45] mt-1">
            Organizado en 3 vistas limpias: pase de sala, pedidos por proveedor con WhatsApp y auditoría post-servicio.
          </p>
        </div>

        <div className="flex items-center gap-3">
          <button
            onClick={() => loadEvents()}
            className="p-2.5 rounded-xl bg-white border border-[#18251e]/15 text-[#524d45] hover:text-[#18251e] hover:border-[#5a341e]/50 transition-colors cursor-pointer shadow-sm"
            title="Recargar eventos"
          >
            <RefreshCw className={`w-4 h-4 ${loadingEvents ? 'animate-spin' : ''}`} />
          </button>

          <button
            onClick={handleOpenCreate}
            className="px-4 py-2.5 rounded-xl bg-[#5a341e] hover:bg-[#472917] text-white font-bold text-sm shadow-md shadow-[#5a341e]/20 flex items-center gap-2 cursor-pointer transition-all active:scale-95"
          >
            <Plus className="w-4 h-4 stroke-[3]" />
            Nuevo Banquete
          </button>
        </div>
      </div>

      {loadingEvents ? (
        <div className="p-16 text-center text-[#524d45] flex flex-col items-center justify-center gap-3">
          <RefreshCw className="w-6 h-6 animate-spin text-[#5a341e]" />
          <p className="text-sm font-medium">Cargando eventos...</p>
        </div>
      ) : events.length === 0 ? (
        <div className="p-16 text-center text-[#524d45] flex flex-col items-center justify-center gap-3 bg-white border border-[#18251e]/10 rounded-2xl shadow-sm">
          <Calendar className="w-10 h-10 text-[#726e66]/40" />
          <p className="text-sm font-semibold text-[#18251e]">No hay banquetes programados</p>
          <p className="text-xs text-[#726e66] max-w-sm">
            Crea tu primer banquete con comensales, platos y menús especiales para ver la lista de compra consolidada.
          </p>
          <button
            onClick={handleOpenCreate}
            className="mt-2 px-4 py-2 rounded-xl bg-[#5a341e] text-white font-bold text-xs cursor-pointer shadow-sm"
          >
            Crear Banquete
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-4 gap-6">
          {/* Selector lateral (desktop) / carrusel horizontal (móvil) de eventos */}
          <div className="no-print lg:col-span-1 space-y-2.5">
            <span className="text-xs font-bold uppercase tracking-wider text-[#726e66] block px-1">
              Eventos Programados ({events.length})
            </span>

            <div className="flex lg:flex-col gap-2.5 overflow-x-auto pb-1 no-scrollbar lg:max-h-[70vh] lg:overflow-y-auto lg:pr-1">
              {events.map(evt => {
                const isSelected = evt.id === selectedEventId
                const dateStr = new Date(evt.eventDate).toLocaleDateString('es-ES', {
                  day: 'numeric',
                  month: 'short',
                  year: 'numeric',
                })
                const specialDiners = evt.dietaryRequirements?.reduce((sum, r) => sum + r.guestCount, 0) || 0
                const evtCompleted = evt.status === 'Completed'

                return (
                  <div
                    key={evt.id}
                    onClick={() => handleSelectEvent(evt)}
                    className={`min-w-[235px] sm:min-w-[260px] lg:min-w-0 shrink-0 p-3.5 rounded-2xl border cursor-pointer transition-all flex flex-col gap-2 shadow-sm ${
                      isSelected
                        ? 'bg-[#5a341e]/10 border-[#5a341e]/50 shadow-md shadow-[#5a341e]/10'
                        : 'bg-white border-[#18251e]/10 hover:border-[#5a341e]/30'
                    }`}
                  >
                    <div className="flex items-start justify-between gap-2">
                      <h4 className={`text-sm font-bold truncate ${isSelected ? 'text-[#5a341e]' : 'text-[#18251e]'}`}>
                        {evt.name}
                      </h4>
                      <div className="flex items-center gap-1 shrink-0" onClick={e => e.stopPropagation()}>
                        <button
                          onClick={() => handleOpenEdit(evt)}
                          className="p-1 rounded text-[#726e66] hover:text-[#5a341e] hover:bg-[#18251e]/5 transition-colors cursor-pointer"
                          title="Editar evento y excepciones"
                        >
                          <Edit2 className="w-3.5 h-3.5" />
                        </button>
                        <button
                          onClick={() => setConfirmAction({ type: 'delete', id: evt.id, name: evt.name })}
                          className="p-1 rounded text-[#726e66] hover:text-rose-700 hover:bg-rose-50 transition-colors cursor-pointer"
                          title="Eliminar evento"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>

                    <div className="flex items-center gap-1.5 flex-wrap">
                      {evtCompleted ? (
                        <span className="px-2 py-0.5 rounded-md text-[10px] font-bold bg-[#18241d] text-emerald-300 flex items-center gap-1">
                          <CheckCircle2 className="w-3 h-3 text-emerald-400" />
                          Finalizado / Auditado
                        </span>
                      ) : (
                        <span className="px-2 py-0.5 rounded-md text-[10px] font-bold bg-[#ebe4d5] text-[#5a341e] border border-[#5a341e]/20">
                          Planificado
                        </span>
                      )}

                      {specialDiners > 0 && (
                        <span className="flex items-center gap-1 text-[10px] text-[#5a341e] font-semibold bg-[#5a341e]/10 px-1.5 py-0.5 rounded-md border border-[#5a341e]/15">
                          <ShieldAlert className="w-2.5 h-2.5 shrink-0" />
                          {specialDiners} pax dieta esp.
                        </span>
                      )}
                    </div>

                    <div className="flex items-center justify-between text-xs text-[#524d45]">
                      <span className="font-medium text-[#18251e]/80">{dateStr}</span>
                      <span className="inline-flex items-center gap-1 font-mono font-bold text-[#5a341e]">
                        <Users className="w-3 h-3" />
                        {evt.standardGuests} pax
                      </span>
                    </div>

                    <div className="text-[11px] text-[#726e66] truncate pt-1 border-t border-[#18251e]/8">
                      {evt.menuDishes.length} {evt.menuDishes.length === 1 ? 'plato' : 'platos'}:{' '}
                      {evt.menuDishes.map(d => d.name).join(', ')}
                    </div>
                  </div>
                )
              })}
            </div>
          </div>

          {/* Panel Principal con 3 Sub-Vistas Limpias */}
          <div className="lg:col-span-3 space-y-5">
            {loadingList ? (
              <div className="p-16 text-center text-[#524d45] flex flex-col items-center justify-center gap-3 bg-white border border-[#18251e]/10 rounded-2xl shadow-sm">
                <RefreshCw className="w-7 h-7 animate-spin text-[#5a341e]" />
                <p className="text-sm font-medium">Calculando escandallos, deducciones de stock y raciones...</p>
              </div>
            ) : !shoppingList ? (
              <div className="p-16 text-center text-[#524d45] bg-white border border-[#18251e]/10 rounded-2xl shadow-sm">
                Selecciona un evento para ver su pase, pedido por proveedor y auditoría.
              </div>
            ) : (
              <>
                {/* Cabecera Ejecutiva del Evento */}
                <div className="no-print p-4 sm:p-6 rounded-2xl sm:rounded-3xl bg-white border border-[#18251e]/10 shadow-sm flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                  <div>
                    <div className="flex items-center gap-2 flex-wrap">
                      {isCompleted ? (
                        <span className="px-2.5 py-0.5 rounded-md text-xs font-bold uppercase tracking-wider bg-[#18241d] text-emerald-300 flex items-center gap-1.5 shadow-sm">
                          <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400" />
                          Banquete Finalizado &amp; Auditado
                        </span>
                      ) : (
                        <span className="px-2.5 py-0.5 rounded-md text-xs font-bold uppercase tracking-wider bg-[#5a341e]/10 text-[#5a341e] border border-[#5a341e]/20">
                          Banquete en Planificación
                        </span>
                      )}

                      <span className="text-xs text-[#726e66]">
                        {new Date(shoppingList.eventDate).toLocaleDateString('es-ES', {
                          weekday: 'long',
                          year: 'numeric',
                          month: 'long',
                          day: 'numeric',
                        })}
                      </span>
                    </div>

                    <h2 className="text-2xl font-extrabold font-heading text-[#18251e] mt-1.5">
                      {shoppingList.eventName}
                    </h2>
                    <p className="text-xs text-[#524d45] mt-1">
                      <strong>{shoppingList.guests} comensales</strong> ({shoppingList.standardGuests} estándar +{' '}
                      {shoppingList.dietaryGuests} especiales) • +{shoppingList.totalEstimatedReusableTrimmings.toFixed(2)} Kg merma rescatable
                    </p>
                  </div>

                  <div className="flex items-center gap-2 flex-wrap self-start sm:self-auto">
                    <button
                      onClick={handleCopyFullOrder}
                      className="px-3.5 py-2 rounded-xl bg-white hover:bg-[#ebe4d5]/50 text-[#18251e] border border-[#18251e]/15 text-xs font-bold flex items-center gap-2 transition-colors cursor-pointer shadow-sm"
                    >
                      <Copy className="w-3.5 h-3.5 text-[#5a341e]" />
                      Copiar Todo
                    </button>

                    <button
                      onClick={() => window.print()}
                      className="px-3.5 py-2 rounded-xl bg-[#18241d] hover:bg-[#111a14] text-white text-xs font-bold flex items-center gap-2 transition-colors cursor-pointer shadow-sm"
                    >
                      <Printer className="w-3.5 h-3.5" />
                      Imprimir Hoja A4
                    </button>
                  </div>
                </div>

                {/* Control Segmentado de 3 Sub-vistas */}
                <div className="no-print grid grid-cols-3 gap-1 p-1.5 bg-[#ebe4d5]/80 border border-[#18251e]/10 rounded-2xl shadow-inner">
                  <button
                    onClick={() => setSubTab('pass')}
                    className={`py-2.5 px-2 sm:px-4 rounded-xl text-xs font-bold flex items-center justify-center gap-1.5 sm:gap-2 transition-all cursor-pointer ${
                      subTab === 'pass'
                        ? 'bg-white text-[#18251e] shadow-sm border border-[#18251e]/10'
                        : 'text-[#524d45] hover:text-[#18251e]'
                    }`}
                  >
                    <UtensilsCrossed className="w-3.5 h-3.5 sm:w-4 sm:h-4 text-[#5a341e] shrink-0" />
                    <span className="sm:hidden">Pase</span>
                    <span className="hidden sm:inline">Pase de Sala &amp; Menús</span>
                  </button>

                  <button
                    onClick={() => setSubTab('orders')}
                    className={`py-2.5 px-2 sm:px-4 rounded-xl text-xs font-bold flex items-center justify-center gap-1.5 sm:gap-2 transition-all cursor-pointer ${
                      subTab === 'orders'
                        ? 'bg-white text-[#18251e] shadow-sm border border-[#18251e]/10'
                        : 'text-[#524d45] hover:text-[#18251e]'
                    }`}
                  >
                    <ShoppingCart className="w-3.5 h-3.5 sm:w-4 sm:h-4 text-[#5a341e] shrink-0" />
                    <span className="sm:hidden">Pedidos</span>
                    <span className="hidden sm:inline">Pedido por Proveedor</span>
                    {shoppingList.totalStockAlerts > 0 && (
                      <span className="px-1.5 py-0.2 rounded-full bg-rose-600 text-white text-[10px] font-mono">
                        {shoppingList.totalStockAlerts}
                      </span>
                    )}
                  </button>

                  <button
                    onClick={() => setSubTab('audit')}
                    className={`py-2.5 px-2 sm:px-4 rounded-xl text-xs font-bold flex items-center justify-center gap-1.5 sm:gap-2 transition-all cursor-pointer ${
                      subTab === 'audit'
                        ? 'bg-white text-[#18251e] shadow-sm border border-[#18251e]/10'
                        : 'text-[#524d45] hover:text-[#18251e]'
                    }`}
                  >
                    <Scale className="w-3.5 h-3.5 sm:w-4 sm:h-4 text-[#5a341e] shrink-0" />
                    <span className="sm:hidden">Auditoría</span>
                    <span className="hidden sm:inline">Cierre &amp; Auditoría Real</span>
                  </button>
                </div>

                {/* SUB-VISTA 1: PASE DE SALA & MENÚS */}
                {subTab === 'pass' && (
                  <div className="no-print space-y-5 animate-fade-in">
                    {/* Barra visual de reparto de comensales */}
                    <div className="p-5 rounded-3xl bg-white border border-[#18251e]/10 shadow-sm space-y-3">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <span className="text-xs font-bold uppercase tracking-wider text-[#18251e] flex items-center gap-2">
                          <Users className="w-4 h-4 text-[#5a341e]" />
                          Balanza de Comensales en Sala
                        </span>
                        <span className="text-xs font-mono font-bold text-[#5a341e]">
                          {shoppingList.standardGuests} estándar + {shoppingList.dietaryGuests} menús especiales = {shoppingList.guests} pax
                        </span>
                      </div>

                      <div className="w-full h-3.5 rounded-full overflow-hidden flex bg-[#ebe4d5] border border-[#18251e]/10">
                        <div
                          style={{
                            width: `${
                              shoppingList.guests > 0
                                ? (shoppingList.standardGuests / shoppingList.guests) * 100
                                : 100
                            }%`,
                          }}
                          className="bg-[#18241d] h-full"
                        />
                        {shoppingList.dietaryGuests > 0 && (
                          <div
                            style={{
                              width: `${(shoppingList.dietaryGuests / shoppingList.guests) * 100}%`,
                            }}
                            className="bg-[#5a341e] h-full"
                          />
                        )}
                      </div>
                    </div>

                    {/* Excepciones Dietéticas */}
                    {shoppingList.dietaryRequirements && shoppingList.dietaryRequirements.length > 0 && (
                      <div className="p-5 rounded-3xl bg-[#ebe4d5]/60 border border-[#18251e]/15 shadow-sm space-y-3">
                        <div className="flex items-center justify-between">
                          <span className="text-xs font-bold uppercase tracking-wider text-[#18251e] flex items-center gap-2">
                            <ShieldAlert className="w-4 h-4 text-[#5a341e]" />
                            Excepciones Dietéticas &amp; Alergias ({shoppingList.dietaryGuests} pax)
                          </span>
                        </div>

                        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
                          {shoppingList.dietaryRequirements.map((req, idx) => (
                            <div
                              key={idx}
                              className="p-3.5 rounded-2xl bg-white border border-[#18251e]/10 shadow-xs flex flex-col gap-1.5"
                            >
                              <div className="flex items-center justify-between">
                                <span className="font-bold text-xs text-[#18251e] truncate">{req.requirementName}</span>
                                <span className="px-2 py-0.5 rounded-md bg-[#5a341e]/10 text-[#5a341e] font-mono font-bold text-xs">
                                  {req.guestCount} pax
                                </span>
                              </div>
                              {req.replacedDishName && (
                                <div className="text-[11px] text-rose-700">
                                  ⛔ Omitir: <strong>{req.replacedDishName}</strong>
                                </div>
                              )}
                              {req.substituteDishName && (
                                <div className="text-[11px] text-emerald-800 font-medium">
                                  🍽 Preparar: <strong>{req.substituteDishName}</strong>
                                </div>
                              )}
                              {req.notes && (
                                <div className="text-[11px] text-[#726e66] italic border-t border-[#18251e]/8 pt-1">
                                  💬 {req.notes}
                                </div>
                              )}
                            </div>
                          ))}
                        </div>
                      </div>
                    )}

                    {/* Ficha de Pase de Partida */}
                    <div className="bg-white border border-[#18251e]/10 rounded-2xl sm:rounded-3xl overflow-hidden shadow-sm">
                      <div className="px-4 sm:px-6 py-3.5 border-b border-[#18251e]/10 bg-[#ebe4d5]/60 flex items-center justify-between">
                        <span className="text-xs font-bold uppercase tracking-wider text-[#18251e] flex items-center gap-2">
                          <UtensilsCrossed className="w-4 h-4 text-[#5a341e]" />
                          Ficha de Pase de Partida ({shoppingList.dishBreakdown.length} recetas)
                        </span>
                      </div>

                      {/* Vista Tarjetas Móvil (< md) */}
                      <div className="md:hidden divide-y divide-[#18251e]/10">
                        {shoppingList.dishBreakdown.map(dish => (
                          <div key={dish.dishId} className="p-4 space-y-2">
                            <div className="flex items-start justify-between gap-3">
                              <div className="min-w-0">
                                <div className="font-bold text-sm text-[#18251e]">{dish.dishName}</div>
                                <div className="flex flex-wrap items-center gap-1.5 mt-1">
                                  <span className="text-[11px] text-[#726e66]">{dish.category}</span>
                                  {dish.isMenuDish ? (
                                    <span className="px-2 py-0.5 rounded-md text-[10px] font-bold bg-[#18251e]/8 text-[#18251e]">
                                      Menú Principal
                                    </span>
                                  ) : (
                                    <span className="px-2 py-0.5 rounded-md text-[10px] font-bold bg-[#5a341e]/10 text-[#5a341e] border border-[#5a341e]/20">
                                      Sustituto Especial
                                    </span>
                                  )}
                                </div>
                              </div>
                              <div className="text-right shrink-0">
                                <span className="text-lg font-extrabold font-mono text-[#5a341e] block leading-none">
                                  {dish.totalPortionsToCook} rac.
                                </span>
                                {dish.isMenuDish && dish.substitutedOutPortions > 0 && (
                                  <span className="text-[10px] text-[#726e66] font-mono">
                                    ({dish.standardPortions}-{dish.substitutedOutPortions})
                                  </span>
                                )}
                              </div>
                            </div>
                            {dish.specialRequirementNotes.length > 0 && (
                              <div className="pt-1.5 border-t border-[#18251e]/8 space-y-1 text-xs text-[#524d45]">
                                {dish.specialRequirementNotes.map((note, idx) => (
                                  <div key={idx} className="flex items-center gap-1.5">
                                    <span className="w-1.5 h-1.5 rounded-full bg-[#5a341e] shrink-0" />
                                    <span>{note}</span>
                                  </div>
                                ))}
                              </div>
                            )}
                          </div>
                        ))}
                      </div>

                      {/* Vista Tabla Desktop (>= md) */}
                      <div className="hidden md:block overflow-x-auto">
                        <table className="w-full text-left border-collapse text-sm">
                          <thead>
                            <tr className="border-b border-[#18251e]/10 bg-[#ebe4d5]/30 text-[#18251e]/75 text-[11px] uppercase tracking-wider font-bold">
                              <th className="py-3 px-4">Plato &amp; Categoría</th>
                              <th className="py-3 px-4">Tipo</th>
                              <th className="py-3 px-4">Raciones a Cocinar</th>
                              <th className="py-3 px-4">Notas de Partida</th>
                            </tr>
                          </thead>
                          <tbody className="divide-y divide-[#18251e]/8">
                            {shoppingList.dishBreakdown.map(dish => (
                              <tr key={dish.dishId} className="hover:bg-[#ebe4d5]/20 transition-colors">
                                <td className="py-3 px-4">
                                  <div className="font-bold text-[#18251e]">{dish.dishName}</div>
                                  <div className="text-[11px] text-[#726e66]">{dish.category}</div>
                                </td>
                                <td className="py-3 px-4">
                                  {dish.isMenuDish ? (
                                    <span className="px-2 py-0.5 rounded-md text-[11px] font-bold bg-[#18251e]/8 text-[#18251e]">
                                      Menú Principal
                                    </span>
                                  ) : (
                                    <span className="px-2 py-0.5 rounded-md text-[11px] font-bold bg-[#5a341e]/10 text-[#5a341e] border border-[#5a341e]/20">
                                      Sustituto Especial
                                    </span>
                                  )}
                                </td>
                                <td className="py-3 px-4">
                                  <div className="flex items-center gap-2">
                                    <span className="text-base font-extrabold font-mono text-[#5a341e]">
                                      {dish.totalPortionsToCook} rac.
                                    </span>
                                    {dish.isMenuDish && dish.substitutedOutPortions > 0 && (
                                      <span className="text-[11px] text-[#726e66] font-mono">
                                        ({dish.standardPortions} - {dish.substitutedOutPortions} sust.)
                                      </span>
                                    )}
                                  </div>
                                </td>
                                <td className="py-3 px-4 text-xs">
                                  {dish.specialRequirementNotes.length > 0 ? (
                                    <div className="space-y-1">
                                      {dish.specialRequirementNotes.map((note, idx) => (
                                        <div key={idx} className="flex items-center gap-1.5 text-[#524d45]">
                                          <span className="w-1.5 h-1.5 rounded-full bg-[#5a341e]" />
                                          <span>{note}</span>
                                        </div>
                                      ))}
                                    </div>
                                  ) : (
                                    <span className="text-[#726e66] text-xs italic">100% estándar</span>
                                  )}
                                </td>
                              </tr>
                            ))}
                          </tbody>
                        </table>
                      </div>
                    </div>
                  </div>
                )}

                {/* SUB-VISTA 2: PEDIDO POR PROVEEDOR + TABLA TÉCNICA */}
                {subTab === 'orders' && (
                  <div className="no-print space-y-5 animate-fade-in">
                    {shoppingList.totalStockAlerts > 0 && (
                      <div className="p-4 rounded-2xl bg-rose-50 border border-rose-200 text-rose-800 text-xs flex items-start gap-3 shadow-sm">
                        <AlertTriangle className="w-5 h-5 text-rose-600 shrink-0 mt-0.5" />
                        <div>
                          <strong className="block font-bold text-sm text-rose-900">
                            {shoppingList.totalStockAlerts} {shoppingList.totalStockAlerts === 1 ? 'ingrediente con' : 'ingredientes con'} alerta de stock crítico
                          </strong>
                          <p className="mt-0.5 text-rose-700">
                            Tras el banquete el stock en cámara caerá por debajo del mínimo de seguridad.
                          </p>
                        </div>
                      </div>
                    )}

                    {/* Selector de formato de compra */}
                    <div className="flex flex-wrap items-center justify-between gap-3">
                      <div className="inline-flex p-1 bg-[#ebe4d5]/70 border border-[#18251e]/10 rounded-xl">
                        <button
                          onClick={() => setOrderMode('providers')}
                          className={`px-3.5 py-1.5 rounded-lg text-xs font-bold flex items-center gap-1.5 cursor-pointer transition-colors ${
                            orderMode === 'providers'
                              ? 'bg-[#18241d] text-white shadow-sm'
                              : 'text-[#524d45] hover:text-[#18251e]'
                          }`}
                        >
                          <Store className="w-3.5 h-3.5" />
                          <span>Agrupado por Proveedor</span>
                        </button>
                        <button
                          onClick={() => setOrderMode('technical')}
                          className={`px-3.5 py-1.5 rounded-lg text-xs font-bold flex items-center gap-1.5 cursor-pointer transition-colors ${
                            orderMode === 'technical'
                              ? 'bg-[#18241d] text-white shadow-sm'
                              : 'text-[#524d45] hover:text-[#18251e]'
                          }`}
                        >
                          <TableIcon className="w-3.5 h-3.5" />
                          <span>Tabla Técnica Detallada</span>
                        </button>
                      </div>

                      <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-xl bg-emerald-50 border border-emerald-200 text-xs font-bold text-emerald-900">
                        <Sparkles className="w-3.5 h-3.5 text-emerald-700" />
                        <span>Subproducto rescatable: +{shoppingList.totalEstimatedReusableTrimmings.toFixed(2)} Kg</span>
                      </div>
                    </div>

                    {orderMode === 'providers' ? (
                      <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
                        {Object.entries(itemsByProvider).map(([provider, items]) => {
                          const toBuyCount = items.filter(
                            i => i.quantityToBuy > 0 || (i.isPurchasedByPiece && (i.piecesToBuy ?? 0) > 0),
                          ).length

                          return (
                            <div
                              key={provider}
                              className="rounded-3xl bg-white border border-[#18251e]/10 shadow-sm overflow-hidden flex flex-col justify-between"
                            >
                              <div>
                                <div className="px-5 py-4 bg-[#ebe4d5]/60 border-b border-[#18251e]/10 flex items-center justify-between gap-2">
                                  <div>
                                    <h3 className="text-base font-extrabold font-heading text-[#18251e] flex items-center gap-2">
                                      <Store className="w-4 h-4 text-[#5a341e]" />
                                      {provider}
                                    </h3>
                                    <span className="text-[11px] text-[#524d45]">
                                      {toBuyCount} a pedir · {items.length - toBuyCount} cubiertos en cámara
                                    </span>
                                  </div>
                                </div>

                                <div className="p-4 space-y-2.5">
                                  {items.map(item => {
                                    const needsBuy =
                                      item.quantityToBuy > 0 ||
                                      (item.isPurchasedByPiece && (item.piecesToBuy ?? 0) > 0)

                                    return (
                                      <div
                                        key={item.ingredientId}
                                        className={`p-3 rounded-2xl border flex items-center justify-between gap-3 ${
                                          item.isLowStockAlert
                                            ? 'bg-rose-50/70 border-rose-200'
                                            : 'bg-[#fdfbf7] border-[#18251e]/10'
                                        }`}
                                      >
                                        <div className="min-w-0">
                                          <div className="font-bold text-xs text-[#18251e] flex items-center gap-1.5">
                                            <span className="truncate">{item.ingredientName}</span>
                                            {item.isLowStockAlert && (
                                              <AlertTriangle className="w-3.5 h-3.5 text-rose-600 shrink-0" />
                                            )}
                                          </div>
                                          <div className="text-[11px] text-[#726e66] mt-0.5">
                                            Bruto req.: {item.totalGrossQuantityRequired} {item.unitOfMeasure} · Cámara:{' '}
                                            {item.currentStock} {item.unitOfMeasure}
                                          </div>
                                          {item.isPurchasedByPiece &&
                                            item.estimatedSurplusPortions !== null &&
                                            item.estimatedSurplusPortions !== undefined &&
                                            item.estimatedSurplusPortions > 0 && (
                                              <div className="text-[10px] text-emerald-800 font-bold mt-0.5">
                                                🛡 Colchón seguridad: +{item.estimatedSurplusPortions} raciones extra
                                              </div>
                                            )}
                                        </div>

                                        <div className="text-right shrink-0">
                                          {item.isPurchasedByPiece ? (
                                            <span className="inline-block px-2.5 py-1 rounded-xl bg-[#5a341e] text-white font-mono text-xs font-extrabold">
                                              {item.piecesToBuy ?? 0} Piezas
                                            </span>
                                          ) : needsBuy ? (
                                            <span className="font-mono text-sm font-extrabold text-[#5a341e]">
                                              {item.quantityToBuy} {item.unitOfMeasure}
                                            </span>
                                          ) : (
                                            <span className="inline-flex items-center gap-1 text-xs font-bold text-emerald-800">
                                              <CheckCircle2 className="w-3.5 h-3.5" />
                                              Cubierto
                                            </span>
                                          )}
                                        </div>
                                      </div>
                                    )
                                  })}
                                </div>
                              </div>

                              <div className="px-4 py-3 bg-[#ebe4d5]/40 border-t border-[#18251e]/10 flex flex-wrap items-center gap-2">
                                <button
                                  onClick={() => handleCopyProvider(provider, items)}
                                  className="flex-1 min-w-[120px] py-2 px-2.5 rounded-xl bg-white hover:bg-[#ebe4d5] border border-[#18251e]/15 text-[11px] sm:text-xs font-bold text-[#18251e] flex items-center justify-center gap-1.5 cursor-pointer transition-colors"
                                >
                                  <Copy className="w-3.5 h-3.5 text-[#5a341e] shrink-0" />
                                  <span>Copiar proveedor</span>
                                </button>
                                <button
                                  onClick={() => handleWhatsAppProvider(provider, items)}
                                  className="flex-1 min-w-[140px] py-2 px-2.5 rounded-xl bg-emerald-700 hover:bg-emerald-800 text-white text-[11px] sm:text-xs font-bold flex items-center justify-center gap-1.5 cursor-pointer transition-colors shadow-sm"
                                >
                                  <MessageCircle className="w-3.5 h-3.5 shrink-0" />
                                  <span>Enviar por WhatsApp</span>
                                </button>
                              </div>
                            </div>
                          )
                        })}
                      </div>
                    ) : (
                      <div className="bg-white border border-[#18251e]/10 rounded-2xl sm:rounded-3xl overflow-hidden shadow-sm">
                        {/* Vista Tarjetas Técnicas Móvil (< md) */}
                        <div className="md:hidden divide-y divide-[#18251e]/10">
                          {shoppingList.items.map(item => {
                            const needsBuy =
                              item.quantityToBuy > 0 ||
                              (item.isPurchasedByPiece && (item.piecesToBuy ?? 0) > 0)
                            return (
                              <div
                                key={item.ingredientId}
                                className={`p-4 space-y-2.5 ${item.isLowStockAlert ? 'bg-rose-50/50' : ''}`}
                              >
                                <div className="flex items-start justify-between gap-2">
                                  <div className="min-w-0">
                                    <div className="font-bold text-sm text-[#18251e] flex items-center gap-1.5">
                                      <span className="truncate">{item.ingredientName}</span>
                                      {item.isLowStockAlert && (
                                        <span className="w-2 h-2 rounded-full bg-rose-600 animate-pulse shrink-0" />
                                      )}
                                    </div>
                                    <div className="text-[11px] text-[#524d45]">
                                      Prov.: <strong>{item.defaultProvider}</strong> · Neto:{' '}
                                      <span className="font-mono font-bold text-[#18251e]">
                                        {item.totalNetQuantity} {item.unitOfMeasure}
                                      </span>
                                    </div>
                                  </div>

                                  <div className="text-right shrink-0">
                                    {item.isPurchasedByPiece ? (
                                      <span className="inline-block px-2.5 py-1 rounded-lg text-xs font-bold bg-[#5a341e]/10 text-[#5a341e] border border-[#5a341e]/25">
                                        {item.piecesToBuy} Piezas
                                      </span>
                                    ) : needsBuy ? (
                                      <span className="text-sm font-extrabold font-mono text-[#5a341e]">
                                        {item.quantityToBuy} {item.unitOfMeasure}
                                      </span>
                                    ) : (
                                      <span className="inline-flex items-center gap-1 text-emerald-800 font-bold text-xs">
                                        <CheckCircle2 className="w-3.5 h-3.5" />
                                        Cubierto
                                      </span>
                                    )}
                                  </div>
                                </div>

                                <YieldTricolorBar
                                  wastePercentage={item.wastePercentage}
                                  reusableWastePercentage={item.reusableWastePercentage}
                                  grossKg={item.totalGrossQuantityRequired}
                                  unit={item.unitOfMeasure}
                                  compact={true}
                                />

                                <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] text-[#726e66] pt-1">
                                  <span className="font-mono">
                                    Cámara: {item.currentStock} {item.unitOfMeasure} (mín. {item.minimumStock})
                                  </span>
                                  {item.isPurchasedByPiece && item.minPortionsPerPiece && (
                                    <span className="font-bold text-[#5a341e]">
                                      {item.minPortionsPerPiece}–{item.maxPortionsPerPiece ?? item.minPortionsPerPiece} rac./pza
                                    </span>
                                  )}
                                </div>
                              </div>
                            )
                          })}
                        </div>

                        {/* Vista Tabla Técnica Desktop (>= md) */}
                        <div className="hidden md:block overflow-x-auto">
                          <table className="w-full text-left border-collapse text-sm">
                            <thead>
                              <tr className="border-b border-[#18251e]/10 bg-[#ebe4d5]/40 text-[#18251e]/75 text-[11px] uppercase tracking-wider font-bold">
                                <th className="py-3 px-4">Ingrediente &amp; Recetas</th>
                                <th className="py-3 px-4">Neto</th>
                                <th className="py-3 px-4 min-w-[230px]">Rendimiento &amp; Doble Merma</th>
                                <th className="py-3 px-4">Stock Cámara</th>
                                <th className="py-3 px-4">A Pedir</th>
                                <th className="py-3 px-4">Regla del Chef</th>
                              </tr>
                            </thead>
                            <tbody className="divide-y divide-[#18251e]/8">
                              {shoppingList.items.map(item => {
                                const needsBuy =
                                  item.quantityToBuy > 0 ||
                                  (item.isPurchasedByPiece && (item.piecesToBuy ?? 0) > 0)

                                return (
                                  <tr
                                    key={item.ingredientId}
                                    className={`hover:bg-[#ebe4d5]/25 transition-colors ${
                                      item.isLowStockAlert ? 'bg-rose-50/50' : ''
                                    }`}
                                  >
                                    <td className="py-3.5 px-4">
                                      <div className="font-bold text-[#18251e] flex items-center gap-2">
                                        {item.ingredientName}
                                        {item.isLowStockAlert && (
                                          <span
                                            className="w-2 h-2 rounded-full bg-rose-600 animate-pulse"
                                            title={item.lowStockMessage || 'Stock crítico'}
                                          />
                                        )}
                                      </div>
                                      <div className="text-[11px] text-[#524d45] mt-0.5">
                                        Proveedor: <strong className="text-[#18251e]">{item.defaultProvider}</strong>
                                      </div>
                                      <div className="text-[10px] text-[#5a341e] mt-1 flex flex-wrap gap-1">
                                        {item.usedInDishes.map(d => (
                                          <span
                                            key={d}
                                            className="px-1.5 py-0.5 rounded bg-[#ebe4d5]/60 border border-[#18251e]/10 font-medium"
                                          >
                                            {d}
                                          </span>
                                        ))}
                                      </div>
                                    </td>

                                    <td className="py-3.5 px-4 font-mono">
                                      <span className="font-bold text-[#18251e]">
                                        {item.totalNetQuantity} {item.unitOfMeasure}
                                      </span>
                                    </td>

                                    <td className="py-3.5 px-4">
                                      <YieldTricolorBar
                                        wastePercentage={item.wastePercentage}
                                        reusableWastePercentage={item.reusableWastePercentage}
                                        grossKg={item.totalGrossQuantityRequired}
                                        unit={item.unitOfMeasure}
                                        compact={true}
                                      />
                                    </td>

                                    <td className="py-3.5 px-4 text-xs font-mono">
                                      <div
                                        className={`${
                                          item.currentStock <= item.minimumStock ? 'text-rose-700 font-bold' : 'text-[#18251e]'
                                        }`}
                                      >
                                        {item.currentStock} {item.unitOfMeasure}
                                      </div>
                                      <div className="text-[10px] text-[#726e66]">
                                        Mín. {item.minimumStock} {item.unitOfMeasure}
                                      </div>
                                    </td>

                                    <td className="py-3.5 px-4">
                                      {item.isPurchasedByPiece ? (
                                        <div>
                                          <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-xs font-bold bg-[#5a341e]/10 text-[#5a341e] border border-[#5a341e]/25">
                                            {item.piecesToBuy} Piezas
                                          </span>
                                          <div className="text-[10px] text-[#726e66] mt-0.5">
                                            Equiv. {item.quantityToBuy} {item.unitOfMeasure}
                                          </div>
                                        </div>
                                      ) : needsBuy ? (
                                        <span className="text-sm font-extrabold font-mono text-[#5a341e]">
                                          {item.quantityToBuy} {item.unitOfMeasure}
                                        </span>
                                      ) : (
                                        <span className="inline-flex items-center gap-1 text-emerald-800 font-bold text-xs">
                                          <CheckCircle2 className="w-3.5 h-3.5" />
                                          Cubierto
                                        </span>
                                      )}
                                    </td>

                                    <td className="py-3.5 px-4 text-xs">
                                      {item.isPurchasedByPiece && item.minPortionsPerPiece ? (
                                        <div className="p-2 rounded-xl bg-[#ebe4d5]/40 border border-[#18251e]/10 space-y-0.5">
                                          <div className="font-bold text-[#5a341e]">
                                            {item.minPortionsPerPiece}–{item.maxPortionsPerPiece ?? item.minPortionsPerPiece} rac./pieza
                                          </div>
                                          {item.estimatedSurplusPortions !== null &&
                                            item.estimatedSurplusPortions !== undefined &&
                                            item.estimatedSurplusPortions > 0 && (
                                              <div className="text-[10px] text-emerald-800 font-bold">
                                                Colchón +{item.estimatedSurplusPortions} rac.
                                              </div>
                                            )}
                                        </div>
                                      ) : (
                                        <span className="text-xs text-[#726e66] italic">A granel</span>
                                      )}
                                    </td>
                                  </tr>
                                )
                              })}
                            </tbody>
                          </table>
                        </div>
                      </div>
                    )}
                  </div>
                )}

                {/* SUB-VISTA 3: CIERRE & AUDITORÍA REAL */}
                {subTab === 'audit' && (
                  <div className="no-print space-y-5 animate-fade-in">
                    {isCompleted && postMortemReport ? (
                      <>
                        <div className="p-4 sm:p-6 rounded-2xl sm:rounded-3xl bg-white border border-[#18251e]/10 shadow-sm space-y-5">
                          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                            <div>
                              <span className="text-xs font-bold uppercase tracking-wider text-emerald-800 block">
                                Informe Post-Servicio Completado
                              </span>
                              <h3 className="text-xl font-extrabold font-heading text-[#18251e] mt-0.5">
                                Auditoría Real de Mermas &amp; Aprovechamiento
                              </h3>
                              {postMortemReport.completedAt && (
                                <span className="text-xs text-[#726e66]">
                                  Auditado el {new Date(postMortemReport.completedAt).toLocaleString('es-ES')}
                                </span>
                              )}
                            </div>

                            <div className="flex items-center gap-2">
                              <button
                                onClick={() => setIsPostMortemOpen(true)}
                                className="px-4 py-2 rounded-xl bg-[#18241d] hover:bg-[#111a14] text-white text-xs font-bold flex items-center gap-1.5 cursor-pointer"
                              >
                                <Scale className="w-3.5 h-3.5 text-emerald-400" />
                                <span>Editar Pesajes</span>
                              </button>
                              <button
                                onClick={() =>
                                  currentEvent &&
                                  setConfirmAction({ type: 'reopen', id: currentEvent.id, name: currentEvent.name })
                                }
                                className="px-3.5 py-2 rounded-xl bg-white hover:bg-[#ebe4d5]/50 text-[#524d45] border border-[#18251e]/15 text-xs font-bold flex items-center gap-1.5 cursor-pointer"
                              >
                                <RotateCcw className="w-3.5 h-3.5" />
                                <span>Reabrir</span>
                              </button>
                            </div>
                          </div>

                          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                            <div className="p-4 rounded-2xl bg-[#18241d] text-white">
                              <span className="text-xs uppercase tracking-wider text-[#d4c6b6] block">
                                Índice Control Técnico
                              </span>
                              <span className="text-2xl font-extrabold font-mono text-emerald-300 mt-1 block">
                                {postMortemReport.overallEfficiencyPercentage.toFixed(1)}%
                              </span>
                            </div>
                            <div className="p-4 rounded-2xl bg-rose-50 border border-rose-200">
                              <span className="text-xs uppercase tracking-wider text-rose-800 block">
                                Basura Prevista vs. Real
                              </span>
                              <span className="text-xl font-extrabold font-mono text-rose-900 mt-1 block">
                                {postMortemReport.totalPlannedWasteQuantity.toFixed(2)} →{' '}
                                {postMortemReport.totalActualWasteQuantity.toFixed(2)} Kg
                              </span>
                            </div>
                            <div className="p-4 rounded-2xl bg-emerald-50 border border-emerald-200">
                              <span className="text-xs uppercase tracking-wider text-emerald-800 block">
                                Subproducto Rescatado Real
                              </span>
                              <span className="text-xl font-extrabold font-mono text-emerald-900 mt-1 block">
                                {postMortemReport.totalActualReusableQuantity.toFixed(2)} Kg
                              </span>
                            </div>
                          </div>

                          {postMortemReport.postMortemNotes && (
                            <div className="p-4 rounded-2xl bg-[#ebe4d5]/40 border border-[#18251e]/10 flex items-start gap-2.5">
                              <FileText className="w-4 h-4 text-[#5a341e] shrink-0 mt-0.5" />
                              <p className="text-xs text-[#18251e] italic">"{postMortemReport.postMortemNotes}"</p>
                            </div>
                          )}
                        </div>
                      </>
                    ) : (
                      <div className="p-8 rounded-3xl bg-white border border-[#18251e]/10 shadow-sm text-center space-y-4">
                        <div className="w-14 h-14 rounded-2xl bg-[#5a341e]/10 text-[#5a341e] flex items-center justify-center mx-auto">
                          <Scale className="w-7 h-7" />
                        </div>
                        <div className="max-w-lg mx-auto space-y-1.5">
                          <h3 className="text-xl font-extrabold font-heading text-[#18251e]">
                            Cierre de Servicio &amp; Calibración de Despensa
                          </h3>
                          <p className="text-xs text-[#524d45] leading-relaxed">
                            Cuando termine el banquete, registra los kilos reales descartados y los kilos de subproducto rescatados. ChefCopilot calculará tu Índice de Control Técnico y podrá calibrar automáticamente los porcentajes de tu despensa en 1 clic.
                          </p>
                        </div>
                        <button
                          onClick={() => setIsPostMortemOpen(true)}
                          className="px-6 py-3 rounded-xl bg-[#5a341e] hover:bg-[#472917] text-white text-xs font-bold shadow-md shadow-[#5a341e]/20 inline-flex items-center gap-2 cursor-pointer transition-all active:scale-95"
                        >
                          <Scale className="w-4 h-4" />
                          <span>Registrar Pesajes &amp; Cerrar Banquete</span>
                        </button>
                      </div>
                    )}
                  </div>
                )}

                {/* HOJA OFICIAL PARA IMPRESIÓN LIMPIA A4 (@media print) */}
                <div className="print-only space-y-6 text-black">
                  <div className="border-b-2 border-black pb-3 flex justify-between items-end">
                    <div>
                      <h1 className="text-2xl font-bold uppercase">ChefCopilot · Hoja de Pase &amp; Pedido</h1>
                      <h2 className="text-lg font-semibold mt-1">{shoppingList.eventName}</h2>
                    </div>
                    <div className="text-right text-xs">
                      <div>Fecha: {new Date(shoppingList.eventDate).toLocaleDateString('es-ES')}</div>
                      <div>
                        Comensales: {shoppingList.guests} ({shoppingList.standardGuests} estándar + {shoppingList.dietaryGuests} esp.)
                      </div>
                    </div>
                  </div>

                  {shoppingList.dietaryRequirements.length > 0 && (
                    <div>
                      <h3 className="text-sm font-bold uppercase mb-2">Excepciones Dietéticas &amp; Alergias</h3>
                      <ul className="text-xs space-y-1">
                        {shoppingList.dietaryRequirements.map((req, i) => (
                          <li key={i}>
                            • <strong>{req.requirementName} ({req.guestCount} pax):</strong>{' '}
                            {req.replacedDishName ? `Omitir ${req.replacedDishName}. ` : ''}
                            {req.substituteDishName ? `Preparar ${req.substituteDishName}. ` : ''}
                            {req.notes || ''}
                          </li>
                        ))}
                      </ul>
                    </div>
                  )}

                  <div>
                    <h3 className="text-sm font-bold uppercase mb-2">Ficha de Pase de Cocina</h3>
                    <table className="w-full text-xs border-collapse border border-black">
                      <thead>
                        <tr className="border-b border-black">
                          <th className="p-1.5 text-left">Plato</th>
                          <th className="p-1.5 text-left">Categoría</th>
                          <th className="p-1.5 text-right">Raciones</th>
                        </tr>
                      </thead>
                      <tbody>
                        {shoppingList.dishBreakdown.map(d => (
                          <tr key={d.dishId} className="border-b border-gray-300">
                            <td className="p-1.5 font-semibold">{d.dishName}</td>
                            <td className="p-1.5">{d.isMenuDish ? d.category : `${d.category} (Sustituto)`}</td>
                            <td className="p-1.5 text-right font-mono font-bold">{d.totalPortionsToCook} rac.</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>

                  <div>
                    <h3 className="text-sm font-bold uppercase mb-2">Pedido Consolidado por Proveedor</h3>
                    {Object.entries(itemsByProvider).map(([provider, items]) => (
                      <div key={provider} className="mb-3">
                        <div className="text-xs font-bold underline mb-1">{provider}</div>
                        <ul className="text-xs space-y-0.5">
                          {items.map(it => (
                            <li key={it.ingredientId}>
                              • {it.ingredientName}:{' '}
                              {it.isPurchasedByPiece
                                ? `${it.piecesToBuy ?? 0} piezas (mín. ${it.minPortionsPerPiece} rac./pza)`
                                : it.quantityToBuy > 0
                                  ? `${it.quantityToBuy} ${it.unitOfMeasure}`
                                  : `Cubierto en cámara (${it.totalGrossQuantityRequired} ${it.unitOfMeasure} req.)`}
                            </li>
                          ))}
                        </ul>
                      </div>
                    ))}
                  </div>
                </div>
              </>
            )}
          </div>
        </div>
      )}

      {/* Modal de Evento */}
      <EventModal
        isOpen={isModalOpen}
        event={editingEvent}
        onClose={() => setIsModalOpen(false)}
        onSave={handleSave}
      />

      {/* Modal de Auditoría Post-Mortem */}
      {isPostMortemOpen && selectedEventId && currentEvent && (
        <PostMortemModal
          isOpen={isPostMortemOpen}
          eventId={selectedEventId}
          eventName={currentEvent.name}
          onClose={() => setIsPostMortemOpen(false)}
          onSaved={async () => {
            await loadEvents(selectedEventId)
          }}
        />
      )}

      {/* Diálogo Boutique de Confirmación */}
      <ConfirmDialog
        isOpen={confirmAction !== null}
        title={confirmAction?.type === 'delete' ? 'Eliminar banquete' : 'Reabrir banquete'}
        description={
          confirmAction?.type === 'delete'
            ? `¿Seguro que deseas eliminar "${confirmAction.name}" del calendario de eventos?`
            : `¿Quieres reabrir "${confirmAction?.name || ''}" a estado Planificado para modificar su menú y volver a auditarlo?`
        }
        confirmLabel={confirmAction?.type === 'delete' ? 'Sí, eliminar' : 'Sí, reabrir'}
        variant={confirmAction?.type === 'delete' ? 'danger' : 'primary'}
        loading={confirmLoading}
        onConfirm={handleConfirmSubmit}
        onCancel={() => setConfirmAction(null)}
      />
    </div>
  )
}
