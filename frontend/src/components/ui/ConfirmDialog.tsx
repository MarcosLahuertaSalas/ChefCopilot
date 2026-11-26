import React from 'react'
import { AlertTriangle, HelpCircle, X } from 'lucide-react'

interface ConfirmDialogProps {
  isOpen: boolean
  title: string
  description: string
  confirmLabel?: string
  cancelLabel?: string
  variant?: 'danger' | 'primary'
  loading?: boolean
  onConfirm: () => void
  onCancel: () => void
}

export const ConfirmDialog: React.FC<ConfirmDialogProps> = ({
  isOpen,
  title,
  description,
  confirmLabel = 'Confirmar',
  cancelLabel = 'Cancelar',
  variant = 'danger',
  loading = false,
  onConfirm,
  onCancel,
}) => {
  if (!isOpen) return null

  const isDanger = variant === 'danger'

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-[#18251e]/55 backdrop-blur-sm animate-fade-in">
      <div className="w-full max-w-md bg-[#fdfbf7] border border-[#18251e]/15 rounded-3xl shadow-2xl overflow-hidden">
        <div className="px-6 pt-5 pb-4 flex items-start justify-between gap-3 border-b border-[#18251e]/10 bg-[#ebe4d5]/50">
          <div className="flex items-center gap-3">
            <div
              className={`w-10 h-10 rounded-2xl flex items-center justify-center shadow-sm ${
                isDanger
                  ? 'bg-rose-100 text-rose-700 border border-rose-200'
                  : 'bg-[#5a341e]/15 text-[#5a341e] border border-[#5a341e]/25'
              }`}
            >
              {isDanger ? <AlertTriangle className="w-5 h-5" /> : <HelpCircle className="w-5 h-5" />}
            </div>
            <h3 className="text-base font-extrabold font-heading text-[#18251e]">{title}</h3>
          </div>
          <button
            type="button"
            onClick={onCancel}
            disabled={loading}
            className="p-1.5 rounded-lg text-[#726e66] hover:text-[#18251e] hover:bg-[#18251e]/5 transition-colors cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-6">
          <p className="text-sm text-[#524d45] leading-relaxed">{description}</p>
        </div>

        <div className="px-6 py-4 bg-[#ebe4d5]/40 border-t border-[#18251e]/10 flex items-center justify-end gap-2.5">
          <button
            type="button"
            onClick={onCancel}
            disabled={loading}
            className="px-4 py-2 rounded-xl bg-white hover:bg-[#ebe4d5] border border-[#18251e]/15 text-xs font-bold text-[#18251e] transition-colors cursor-pointer"
          >
            {cancelLabel}
          </button>
          <button
            type="button"
            onClick={onConfirm}
            disabled={loading}
            className={`px-4 py-2 rounded-xl text-xs font-bold text-white shadow-md transition-all cursor-pointer active:scale-95 disabled:opacity-50 ${
              isDanger
                ? 'bg-rose-700 hover:bg-rose-800 shadow-rose-700/20'
                : 'bg-[#5a341e] hover:bg-[#472917] shadow-[#5a341e]/20'
            }`}
          >
            {loading ? 'Procesando...' : confirmLabel}
          </button>
        </div>
      </div>
    </div>
  )
}
