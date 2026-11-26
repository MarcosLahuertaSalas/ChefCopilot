import React from 'react'

interface YieldTricolorBarProps {
  wastePercentage: number
  reusableWastePercentage: number
  grossKg?: number
  unit?: string
  compact?: boolean
}

const normalizePct = (val: number): number => {
  if (!Number.isFinite(val) || val <= 0) return 0
  return val <= 1 ? val * 100 : val
}

export const YieldTricolorBar: React.FC<YieldTricolorBarProps> = ({
  wastePercentage,
  reusableWastePercentage,
  grossKg,
  unit = 'Kg',
  compact = false,
}) => {
  const wastePct = Math.min(100, normalizePct(wastePercentage))
  const reusablePct = Math.min(100 - wastePct, normalizePct(reusableWastePercentage))
  const netPct = Math.max(0, 100 - wastePct - reusablePct)

  const netVal = grossKg !== undefined ? (grossKg * netPct) / 100 : undefined
  const reusableVal = grossKg !== undefined ? (grossKg * reusablePct) / 100 : undefined
  const wasteVal = grossKg !== undefined ? (grossKg * wastePct) / 100 : undefined

  return (
    <div className={compact ? 'space-y-1.5 min-w-[180px]' : 'space-y-2'}>
      <div
        className={`w-full ${compact ? 'h-2' : 'h-2.5'} rounded-full overflow-hidden flex bg-[#ebe4d5] border border-[#18251e]/10`}
        title={`Plato Neto: ${netPct.toFixed(0)}% · Rescate: ${reusablePct.toFixed(0)}% · Basura: ${wastePct.toFixed(0)}%`}
      >
        {netPct > 0 && (
          <div
            style={{ width: `${netPct}%` }}
            className="bg-[#18241d] h-full transition-all"
          />
        )}
        {reusablePct > 0 && (
          <div
            style={{ width: `${reusablePct}%` }}
            className="bg-emerald-600 h-full transition-all"
          />
        )}
        {wastePct > 0 && (
          <div
            style={{ width: `${wastePct}%` }}
            className="bg-rose-600 h-full transition-all"
          />
        )}
      </div>

      <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-[11px] text-[#524d45]">
        <span className="inline-flex items-center gap-1 font-medium">
          <span className="w-2 h-2 rounded-full bg-[#18241d]" />
          <strong className="text-[#18251e] font-mono">{netPct.toFixed(0)}%</strong>
          <span>neto{netVal !== undefined ? ` (${netVal.toFixed(2)} ${unit})` : ''}</span>
        </span>

        {reusablePct > 0 && (
          <span className="inline-flex items-center gap-1 font-medium text-emerald-800">
            <span className="w-2 h-2 rounded-full bg-emerald-600" />
            <strong className="font-mono">{reusablePct.toFixed(0)}%</strong>
            <span>rescate{reusableVal !== undefined ? ` (${reusableVal.toFixed(2)} ${unit})` : ''}</span>
          </span>
        )}

        {wastePct > 0 && (
          <span className="inline-flex items-center gap-1 font-medium text-rose-700">
            <span className="w-2 h-2 rounded-full bg-rose-600" />
            <strong className="font-mono">{wastePct.toFixed(0)}%</strong>
            <span>basura{wasteVal !== undefined ? ` (${wasteVal.toFixed(2)} ${unit})` : ''}</span>
          </span>
        )}
      </div>
    </div>
  )
}
