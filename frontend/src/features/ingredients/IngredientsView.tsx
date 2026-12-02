import React, { useState, useEffect } from 'react'
import { ingredientsApi } from '../../api/ingredients'
import type { Ingredient, CreateIngredientRequest, UpdateIngredientRequest } from '../../types/ingredient'
import { IngredientModal } from './IngredientModal'
import { YieldTricolorBar } from '../../components/ui/YieldTricolorBar'
import { ConfirmDialog } from '../../components/ui/ConfirmDialog'
import { gooeyToast } from 'goey-toast'
import {
  Plus,
  Search,
  AlertTriangle,
  Scale,
  Edit2,
  Trash2,
  Package,
  RefreshCw,
} from 'lucide-react'

interface IngredientsViewProps {
  initialFilter?: 'all' | 'lowStock'
}

export const IngredientsView: React.FC<IngredientsViewProps> = ({ initialFilter = 'all' }) => {
  const [ingredients, setIngredients] = useState<Ingredient[]>([])
  const [loading, setLoading] = useState(true)
  const [searchTerm, setSearchTerm] = useState('')
  const [filterType, setFilterType] = useState<'all' | 'lowStock' | 'byPiece' | 'reusable'>(initialFilter)
  const [isModalOpen, setIsModalOpen] = useState(false)
  const [selectedIngredient, setSelectedIngredient] = useState<Ingredient | null>(null)
  const [deleteTarget, setDeleteTarget] = useState<{ id: string; name: string } | null>(null)
  const [deleting, setDeleting] = useState(false)

  useEffect(() => {
    setFilterType(initialFilter)
  }, [initialFilter])

  const loadIngredients = async () => {
    setLoading(true)
    try {
      const data = await ingredientsApi.getAll()
      setIngredients(data)
    } catch (err: unknown) {
      gooeyToast.error('Error al cargar la despensa', {
        description: err instanceof Error ? err.message : 'No se pudo conectar con la API de ChefCopilot',
      })
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    loadIngredients()
  }, [])

  const handleOpenCreate = () => {
    setSelectedIngredient(null)
    setIsModalOpen(true)
  }

  const handleOpenEdit = (ingredient: Ingredient) => {
    setSelectedIngredient(ingredient)
    setIsModalOpen(true)
  }

  const handleSave = async (data: CreateIngredientRequest | UpdateIngredientRequest) => {
    if ('id' in data) {
      await ingredientsApi.update(data.id, data as UpdateIngredientRequest)
      gooeyToast.success('Ingrediente actualizado', {
        description: `Se han guardado los cambios para "${data.name}".`,
      })
    } else {
      await ingredientsApi.create(data as CreateIngredientRequest)
      gooeyToast.success('Ingrediente añadido a la despensa', {
        description: `"${data.name}" ya está disponible para escandallos.`,
      })
    }
    await loadIngredients()
  }

  const confirmDelete = async () => {
    if (!deleteTarget) return
    setDeleting(true)
    try {
      await ingredientsApi.delete(deleteTarget.id)
      gooeyToast.success('Ingrediente eliminado', {
        description: `"${deleteTarget.name}" fue retirado del catálogo.`,
      })
      setDeleteTarget(null)
      await loadIngredients()
    } catch (err: unknown) {
      gooeyToast.error('No se pudo eliminar', {
        description: err instanceof Error ? err.message : 'El ingrediente podría estar en uso en alguna receta.',
      })
    } finally {
      setDeleting(false)
    }
  }

  const totalCount = ingredients.length
  const lowStockCount = ingredients.filter(i => i.currentStock <= i.minimumStock).length
  const pieceCount = ingredients.filter(i => i.isPurchasedByPiece).length
  const reusableCount = ingredients.filter(i => i.reusableWastePercentage > 0).length

  const filteredIngredients = ingredients.filter(i => {
    const matchesSearch =
      i.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
      i.defaultProvider.toLowerCase().includes(searchTerm.toLowerCase())

    if (!matchesSearch) return false

    if (filterType === 'lowStock') return i.currentStock <= i.minimumStock
    if (filterType === 'byPiece') return i.isPurchasedByPiece
    if (filterType === 'reusable') return i.reusableWastePercentage > 0
    return true
  })

  return (
    <div className="space-y-8 animate-fade-in">
      {/* Header y Acciones Principales */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl sm:text-3xl font-extrabold font-heading text-[#18251e] flex items-center gap-2.5">
            <Scale className="w-7 h-7 text-[#5a341e]" />
            Despensa &amp; Control de Stock
          </h1>
          <p className="text-sm text-[#524d45] mt-1">
            Gestión técnica de mermas con barras visuales, inventario físico en cámara y rendimiento por piezas enteras.
          </p>
        </div>

        <div className="flex items-center gap-3">
          <button
            onClick={loadIngredients}
            className="p-2.5 rounded-xl bg-white border border-[#18251e]/15 text-[#524d45] hover:text-[#18251e] hover:border-[#5a341e]/50 transition-colors cursor-pointer shadow-sm"
            title="Recargar despensa"
          >
            <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} />
          </button>

          <button
            onClick={handleOpenCreate}
            className="px-4 py-2.5 rounded-xl bg-[#5a341e] hover:bg-[#472917] text-white font-bold text-sm shadow-md shadow-[#5a341e]/20 flex items-center gap-2 cursor-pointer transition-all active:scale-95"
          >
            <Plus className="w-4 h-4 stroke-[3]" />
            Nuevo Ingrediente
          </button>
        </div>
      </div>

      {/* Tarjetas de Métricas Rápidas */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="p-4 rounded-2xl bg-white border border-[#18251e]/10 shadow-sm">
          <span className="text-xs font-bold uppercase tracking-wider text-[#726e66] block">Total Ingredientes</span>
          <span className="text-2xl font-bold font-heading text-[#18251e] mt-1 block">{totalCount}</span>
          <span className="text-[11px] text-[#726e66] mt-1 block">En el almacén culinario</span>
        </div>

        <div
          className={`p-4 rounded-2xl border transition-colors shadow-sm ${
            lowStockCount > 0
              ? 'bg-rose-50 border-rose-200 text-rose-800'
              : 'bg-white border-[#18251e]/10 text-emerald-800'
          }`}
        >
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold uppercase tracking-wider text-[#726e66]">Stock Crítico</span>
            {lowStockCount > 0 && <AlertTriangle className="w-4 h-4 text-rose-600 animate-pulse" />}
          </div>
          <span className="text-2xl font-bold font-heading mt-1 block">
            {lowStockCount} {lowStockCount === 1 ? 'aviso' : 'avisos'}
          </span>
          <span className="text-[11px] text-[#726e66] mt-1 block">Por debajo de seguridad</span>
        </div>

        <div className="p-4 rounded-2xl bg-white border border-[#18251e]/10 shadow-sm">
          <span className="text-xs font-bold uppercase tracking-wider text-[#726e66] block">Por Piezas Enteras</span>
          <span className="text-2xl font-bold font-heading text-[#5a341e] mt-1 block">{pieceCount}</span>
          <span className="text-[11px] text-[#726e66] mt-1 block">Rendimiento conservador</span>
        </div>

        <div className="p-4 rounded-2xl bg-white border border-[#18251e]/10 shadow-sm">
          <span className="text-xs font-bold uppercase tracking-wider text-[#726e66] block">Con Subproducto</span>
          <span className="text-2xl font-bold font-heading text-emerald-800 mt-1 block">{reusableCount}</span>
          <span className="text-[11px] text-[#726e66] mt-1 block">Merma para albóndigas/caldos</span>
        </div>
      </div>

      {/* Barra de Filtros y Búsqueda */}
      <div className="flex flex-col sm:flex-row gap-4 justify-between items-stretch sm:items-center">
        <div className="relative flex-1 max-w-md">
          <Search className="w-4 h-4 absolute left-3.5 top-1/2 -translate-y-1/2 text-[#726e66]" />
          <input
            type="text"
            value={searchTerm}
            onChange={e => setSearchTerm(e.target.value)}
            placeholder="Buscar por nombre o proveedor..."
            className="w-full pl-10 pr-4 py-2 bg-white border border-[#18251e]/15 rounded-xl text-sm text-[#18251e] placeholder-[#18251e]/40 focus:outline-none focus:border-[#5a341e] shadow-sm transition-colors"
          />
        </div>

        <div className="w-full sm:w-auto flex items-center justify-between sm:justify-start gap-1 p-1 bg-[#ebe4d5]/70 border border-[#18251e]/10 rounded-xl shadow-inner overflow-x-auto no-scrollbar">
          <button
            onClick={() => setFilterType('all')}
            className={`px-2 sm:px-3 py-1.5 rounded-lg text-[11px] sm:text-xs font-bold whitespace-nowrap shrink-0 cursor-pointer transition-colors ${
              filterType === 'all' ? 'bg-[#18241d] text-white shadow-sm' : 'text-[#524d45] hover:text-[#18251e]'
            }`}
          >
            Todos
          </button>
          <button
            onClick={() => setFilterType('lowStock')}
            className={`px-2 sm:px-3 py-1.5 rounded-lg text-[11px] sm:text-xs font-bold whitespace-nowrap shrink-0 cursor-pointer transition-colors ${
              filterType === 'lowStock' ? 'bg-rose-700 text-white shadow-sm' : 'text-[#524d45] hover:text-[#18251e]'
            }`}
          >
            Stock Bajo
          </button>
          <button
            onClick={() => setFilterType('byPiece')}
            className={`px-2 sm:px-3 py-1.5 rounded-lg text-[11px] sm:text-xs font-bold whitespace-nowrap shrink-0 cursor-pointer transition-colors ${
              filterType === 'byPiece' ? 'bg-[#5a341e] text-white shadow-sm' : 'text-[#524d45] hover:text-[#18251e]'
            }`}
          >
            Por Piezas
          </button>
          <button
            onClick={() => setFilterType('reusable')}
            className={`px-2 sm:px-3 py-1.5 rounded-lg text-[11px] sm:text-xs font-bold whitespace-nowrap shrink-0 cursor-pointer transition-colors ${
              filterType === 'reusable' ? 'bg-emerald-700 text-white shadow-sm' : 'text-[#524d45] hover:text-[#18251e]'
            }`}
          >
            Aprovechables
          </button>
        </div>
      </div>

      {/* Tabla Desktop / Tarjetas Móviles de Ingredientes */}
      <div className="bg-white border border-[#18251e]/10 rounded-2xl overflow-hidden shadow-sm">
        {loading ? (
          <div className="p-12 text-center text-[#524d45] flex flex-col items-center justify-center gap-3">
            <RefreshCw className="w-6 h-6 animate-spin text-[#5a341e]" />
            <p className="text-sm font-medium">Consultando despensa en cámara...</p>
          </div>
        ) : filteredIngredients.length === 0 ? (
          <div className="p-12 text-center text-[#524d45] flex flex-col items-center justify-center gap-3">
            <Package className="w-10 h-10 text-[#726e66]/40" />
            <p className="text-sm font-semibold text-[#18251e]">No se encontraron ingredientes</p>
            <p className="text-xs text-[#726e66] max-w-sm">
              {searchTerm ? 'Prueba ajustando el término de búsqueda o cambia de filtro.' : 'Empieza añadiendo tu primer ingrediente con el botón superior.'}
            </p>
          </div>
        ) : (
          <>
            {/* Vista Móvil en Tarjetas (< md) */}
            <div className="md:hidden divide-y divide-[#18251e]/10">
              {filteredIngredients.map(item => {
                const isLow = item.currentStock <= item.minimumStock
                return (
                  <div key={item.id} className="p-4 space-y-3">
                    {/* Cabecera Tarjeta */}
                    <div className="flex items-start justify-between gap-2">
                      <div className="min-w-0">
                        <div className="font-bold text-sm text-[#18251e] flex flex-wrap items-center gap-1.5">
                          <span>{item.name}</span>
                          {isLow && (
                            <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-bold bg-rose-100 text-rose-800 border border-rose-200">
                              <span className="w-1.5 h-1.5 rounded-full bg-rose-600 animate-pulse" />
                              Bajo Mínimo
                            </span>
                          )}
                        </div>
                        <div className="text-xs text-[#524d45] flex items-center gap-1.5 mt-0.5">
                          <span>{item.defaultProvider || 'Sin proveedor'}</span>
                          <span>•</span>
                          <span className="font-mono font-semibold text-[#5a341e]">{item.unitOfMeasure}</span>
                        </div>
                      </div>

                      <div className="flex items-center gap-1 shrink-0">
                        <button
                          onClick={() => handleOpenEdit(item)}
                          className="p-2 rounded-lg text-[#524d45] hover:text-[#5a341e] hover:bg-[#18251e]/5 transition-colors cursor-pointer"
                          title="Editar ingrediente"
                        >
                          <Edit2 className="w-4 h-4" />
                        </button>
                        <button
                          onClick={() => setDeleteTarget({ id: item.id, name: item.name })}
                          className="p-2 rounded-lg text-[#524d45] hover:text-rose-700 hover:bg-rose-50 transition-colors cursor-pointer"
                          title="Eliminar ingrediente"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    </div>

                    {/* Stock en Cámara */}
                    <div className="p-3 rounded-xl bg-[#f4efe6]/70 border border-[#18251e]/8 space-y-1.5">
                      <div className="flex items-center justify-between text-xs">
                        <span className="text-[#726e66] font-semibold">Stock en cámara</span>
                        <span className={`font-mono font-bold ${isLow ? 'text-rose-700' : 'text-[#18251e]'}`}>
                          {Number.isInteger(item.currentStock) ? item.currentStock : item.currentStock.toFixed(2)} {item.unitOfMeasure}{' '}
                          <span className="text-[11px] font-normal text-[#726e66]">
                            (mín. {Number.isInteger(item.minimumStock) ? item.minimumStock : item.minimumStock.toFixed(2)})
                          </span>
                        </span>
                      </div>
                      <div className="w-full h-1.5 bg-[#ebe4d5] rounded-full overflow-hidden border border-[#18251e]/10">
                        <div
                          className={`h-full rounded-full transition-all ${isLow ? 'bg-rose-600' : 'bg-emerald-600'}`}
                          style={{
                            width: `${Math.min(100, item.minimumStock > 0 ? (item.currentStock / item.minimumStock) * 100 : 100)}%`,
                          }}
                        />
                      </div>
                    </div>

                    {/* Barra Tricolor de Doble Merma */}
                    <YieldTricolorBar
                      wastePercentage={item.wastePercentage}
                      reusableWastePercentage={item.reusableWastePercentage}
                      compact={true}
                    />

                    {/* Pieza Entera + Dietas / Alérgenos */}
                    <div className="flex flex-wrap items-center gap-1.5 pt-1">
                      {item.isPurchasedByPiece && item.minPortionsPerPiece && (
                        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-[10px] font-bold bg-[#5a341e]/10 text-[#5a341e] border border-[#5a341e]/20">
                          🥩 {item.minPortionsPerPiece}–{item.maxPortionsPerPiece ?? item.minPortionsPerPiece} rac./pza
                        </span>
                      )}
                      {item.isVegan && (
                        <span className="px-2 py-0.5 rounded-md text-[10px] font-bold bg-emerald-100 text-emerald-800 border border-emerald-200">
                          Vegano
                        </span>
                      )}
                      {!item.isVegan && item.isVegetarian && (
                        <span className="px-2 py-0.5 rounded-md text-[10px] font-bold bg-emerald-100 text-emerald-800 border border-emerald-200">
                          Vegetariano
                        </span>
                      )}
                      {item.allergens && item.allergens.length > 0 ? (
                        item.allergens.map(a => (
                          <span
                            key={a}
                            className="px-1.5 py-0.5 rounded text-[10px] bg-amber-50 text-amber-900 border border-amber-200 font-semibold"
                          >
                            {a}
                          </span>
                        ))
                      ) : (
                        <span className="text-[11px] text-[#726e66] italic">Sin alérgenos</span>
                      )}
                    </div>
                  </div>
                )
              })}
            </div>

            {/* Vista Desktop en Tabla (>= md) */}
            <div className="hidden md:block overflow-x-auto">
              <table className="w-full text-left border-collapse text-sm">
              <thead>
                <tr className="border-b border-[#18251e]/10 bg-[#ebe4d5]/60 text-[#18251e]/80 text-[11px] uppercase tracking-wider font-bold">
                  <th className="py-3 px-4">Ingrediente &amp; Proveedor</th>
                  <th className="py-3 px-4">Stock en Cámara</th>
                  <th className="py-3 px-4 min-w-[230px]">Rendimiento &amp; Doble Merma</th>
                  <th className="py-3 px-4">Rendimiento por Pieza</th>
                  <th className="py-3 px-4">Dieta / Alérgenos</th>
                  <th className="py-3 px-4 text-right">Acciones</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#18251e]/8">
                {filteredIngredients.map(item => {
                  const isLow = item.currentStock <= item.minimumStock

                  return (
                    <tr key={item.id} className="hover:bg-[#ebe4d5]/25 transition-colors group">
                      {/* Nombre y Proveedor */}
                      <td className="py-3.5 px-4">
                        <div className="font-bold text-[#18251e] group-hover:text-[#5a341e] transition-colors flex items-center gap-2">
                          {item.name}
                          {isLow && (
                            <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-bold bg-rose-100 text-rose-800 border border-rose-200">
                              <span className="w-1.5 h-1.5 rounded-full bg-rose-600 animate-pulse" />
                              Bajo Mínimo
                            </span>
                          )}
                        </div>
                        <div className="text-xs text-[#524d45] flex items-center gap-1.5 mt-0.5">
                          <span>{item.defaultProvider || 'Sin proveedor'}</span>
                          <span>•</span>
                          <span className="font-mono font-semibold text-[#5a341e]">{item.unitOfMeasure}</span>
                        </div>
                      </td>

                      {/* Stock Actual vs Mínimo */}
                      <td className="py-3.5 px-4">
                        <div className="flex items-baseline gap-1.5 flex-wrap">
                          <span className={`font-mono font-bold text-sm ${isLow ? 'text-rose-700' : 'text-[#18251e]'}`}>
                            {Number.isInteger(item.currentStock) ? item.currentStock : item.currentStock.toFixed(2)} {item.unitOfMeasure}
                          </span>
                          <span className="text-xs text-[#726e66]">
                            (mín. {Number.isInteger(item.minimumStock) ? item.minimumStock : item.minimumStock.toFixed(2)} {item.unitOfMeasure})
                          </span>
                        </div>
                        <div className="w-28 h-1.5 bg-[#ebe4d5] rounded-full overflow-hidden mt-1.5 border border-[#18251e]/10">
                          <div
                            className={`h-full rounded-full transition-all ${
                              isLow ? 'bg-rose-600' : 'bg-emerald-600'
                            }`}
                            style={{
                              width: `${Math.min(100, item.minimumStock > 0 ? (item.currentStock / item.minimumStock) * 100 : 100)}%`,
                            }}
                          />
                        </div>
                      </td>

                      {/* Barra Tricolor de Doble Merma */}
                      <td className="py-3.5 px-4">
                        <YieldTricolorBar
                          wastePercentage={item.wastePercentage}
                          reusableWastePercentage={item.reusableWastePercentage}
                          compact={true}
                        />
                      </td>

                      {/* Rendimiento por Pieza */}
                      <td className="py-3.5 px-4">
                        {item.isPurchasedByPiece && item.minPortionsPerPiece ? (
                          <div className="inline-flex flex-col">
                            <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-lg text-xs font-bold bg-[#5a341e]/10 text-[#5a341e] border border-[#5a341e]/20">
                              🥩 {item.minPortionsPerPiece} a {item.maxPortionsPerPiece ?? item.minPortionsPerPiece} rac./pieza
                            </span>
                            <span className="text-[10px] text-[#726e66] mt-0.5">
                              Cálculo pesimista: {item.minPortionsPerPiece} rac.
                            </span>
                          </div>
                        ) : (
                          <span className="text-xs text-[#726e66] italic">Al peso continuo ({item.unitOfMeasure})</span>
                        )}
                      </td>

                      {/* Dieta y Alérgenos */}
                      <td className="py-3.5 px-4">
                        <div className="flex flex-wrap items-center gap-1.5">
                          {item.isVegan && (
                            <span className="px-2 py-0.5 rounded-md text-[10px] font-bold bg-emerald-100 text-emerald-800 border border-emerald-200">
                              Vegano
                            </span>
                          )}
                          {!item.isVegan && item.isVegetarian && (
                            <span className="px-2 py-0.5 rounded-md text-[10px] font-bold bg-emerald-100 text-emerald-800 border border-emerald-200">
                              Vegetariano
                            </span>
                          )}
                          {item.allergens && item.allergens.length > 0 ? (
                            item.allergens.map(a => (
                              <span
                                key={a}
                                className="px-1.5 py-0.5 rounded text-[10px] bg-amber-50 text-amber-900 border border-amber-200 font-semibold"
                              >
                                {a}
                              </span>
                            ))
                          ) : (
                            <span className="text-[11px] text-[#726e66] italic">Sin alérgenos</span>
                          )}
                        </div>
                      </td>

                      {/* Acciones */}
                      <td className="py-3.5 px-4 text-right">
                        <div className="flex items-center justify-end gap-1">
                          <button
                            onClick={() => handleOpenEdit(item)}
                            className="p-1.5 rounded-lg text-[#524d45] hover:text-[#5a341e] hover:bg-[#18251e]/5 transition-colors cursor-pointer"
                            title="Editar ingrediente"
                          >
                            <Edit2 className="w-4 h-4" />
                          </button>
                          <button
                            onClick={() => setDeleteTarget({ id: item.id, name: item.name })}
                            className="p-1.5 rounded-lg text-[#524d45] hover:text-rose-700 hover:bg-rose-50 transition-colors cursor-pointer"
                            title="Eliminar ingrediente"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  )
                })}
              </tbody>
            </table>
          </div>
          </>
        )}
      </div>

      {/* Modal de Ingrediente */}
      <IngredientModal
        isOpen={isModalOpen}
        ingredient={selectedIngredient}
        onClose={() => setIsModalOpen(false)}
        onSave={handleSave}
      />

      {/* Diálogo Boutique de Confirmación */}
      <ConfirmDialog
        isOpen={deleteTarget !== null}
        title="Eliminar ingrediente de despensa"
        description={`¿Seguro que deseas retirar "${deleteTarget?.name || ''}" definitivamente? Si forma parte de alguna receta activa, podría impedir su eliminación.`}
        confirmLabel="Sí, eliminar"
        loading={deleting}
        onConfirm={confirmDelete}
        onCancel={() => setDeleteTarget(null)}
      />
    </div>
  )
}
