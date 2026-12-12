import { useEffect, useMemo, useRef, useState } from 'react'

/* Mismos coeficientes que el dataset demo de la app.
   Bruto = Neto / (1 − (merma + subproducto)) · A pedir = máx(0, Bruto − stock) */
interface Item {
  name: string
  supplier: string
  net: number // kg netos por ración
  waste: number // basura
  reuse: number // subproducto aprovechable
  stock: number
  min: number
  piece?: number // raciones mínimas garantizadas por pieza
}

const MENU: Item[] = [
  { name: 'Solomillo de Vaca Vieja', supplier: 'Cárnicas Norte', net: 0.22, waste: 0.1, reuse: 0.15, stock: 12, min: 8, piece: 8 },
  { name: 'Espárrago Blanco de Navarra', supplier: 'Huerta Ribera', net: 0.18, waste: 0.18, reuse: 0.12, stock: 14, min: 6 },
  { name: 'Mantequilla Noisette', supplier: 'Lácteos del Valle', net: 0.055, waste: 0, reuse: 0, stock: 8, min: 4 },
  { name: 'Trufa Negra Melanosporum', supplier: 'Trufas de Teruel', net: 0.008, waste: 0.05, reuse: 0.1, stock: 0.25, min: 0.5 },
]

const fmt = (n: number, d = 1) =>
  n.toLocaleString('es-ES', { minimumFractionDigits: d, maximumFractionDigits: d })

/** Número que se desliza suavemente hasta su valor. */
function Num({ value, digits = 1, className = '' }: { value: number; digits?: number; className?: string }) {
  const [shown, setShown] = useState(value)
  const from = useRef(value)
  useEffect(() => {
    const start = performance.now()
    const a = from.current
    let raf = 0
    const tick = (now: number) => {
      const t = Math.min(1, (now - start) / 420)
      const e = 1 - Math.pow(1 - t, 3)
      const v = a + (value - a) * e
      from.current = v
      setShown(v)
      if (t < 1) raf = requestAnimationFrame(tick)
    }
    raf = requestAnimationFrame(tick)
    return () => cancelAnimationFrame(raf)
  }, [value])
  return <span className={className}>{fmt(shown, digits)}</span>
}

export function EscandalloDemo() {
  const [pax, setPax] = useState(120)

  const rows = useMemo(
    () =>
      MENU.map((it) => {
        const gross = (it.net * pax) / (1 - (it.waste + it.reuse))
        const order = Math.max(0, gross - it.stock)
        const left = Math.max(0, it.stock - gross)
        return {
          ...it,
          gross,
          order,
          rescue: gross * it.reuse,
          trash: gross * it.waste,
          critical: left < it.min,
          pieces: it.piece ? Math.ceil(pax / it.piece) : null,
        }
      }),
    [pax],
  )

  const rescue = rows.reduce((a, r) => a + r.rescue, 0)
  const alerts = rows.filter((r) => r.critical).length
  const pieces = rows.find((r) => r.pieces)?.pieces ?? 0

  return (
    <div className="grid lg:grid-cols-12 gap-10 lg:gap-16 items-start">
      {/* Control */}
      <div className="lg:col-span-4 lg:sticky lg:top-28">
        <p className="font-mono text-xs text-[#18251e]/55">Gran gala · menú de 3 platos</p>
        <div className="mt-5 flex items-end gap-3 leading-none">
          <span className="font-display text-[clamp(5.5rem,14vw,10rem)] tabular-nums text-[#18251e]">
            {pax}
          </span>
          <span className="font-display text-3xl sm:text-4xl pb-3 sm:pb-6 text-[#18251e]/60">comensales</span>
        </div>
        <input
          type="range"
          min={10}
          max={400}
          step={5}
          value={pax}
          onChange={(e) => setPax(+e.target.value)}
          aria-label="Número de comensales"
          className="range-copper w-full mt-8"
        />
        <div className="flex justify-between font-mono text-[11px] text-[#18251e]/45 mt-3">
          <span>10</span>
          <span>400</span>
        </div>

        <dl className="mt-12 grid grid-cols-3 gap-6 border-t border-[#18251e]/15 pt-6">
          <div>
            <dt className="text-[11px] text-[#18251e]/55">Rescatado</dt>
            <dd className="font-display text-4xl mt-1 text-[#1f6b49]">
              <Num value={rescue} /> <span className="text-xl">kg</span>
            </dd>
          </div>
          <div>
            <dt className="text-[11px] text-[#18251e]/55">Solomillo</dt>
            <dd className="font-display text-4xl mt-1">
              <Num value={pieces} digits={0} /> <span className="text-xl">pzas</span>
            </dd>
          </div>
          <div>
            <dt className="text-[11px] text-[#18251e]/55">Alertas</dt>
            <dd className={`font-display text-4xl mt-1 ${alerts ? 'text-[#b4233f]' : ''}`}>
              <Num value={alerts} digits={0} />
            </dd>
          </div>
        </dl>
      </div>

      {/* Lista */}
      <div className="lg:col-span-8">
        <div className="hidden sm:grid grid-cols-[1.4fr_1.2fr_0.7fr_0.7fr_0.9fr] gap-4 pb-3 border-b border-[#18251e]/25 text-[11px] text-[#18251e]/55">
          <span>Ingrediente</span>
          <span>Del bruto: neto · rescate · basura</span>
          <span className="text-right">Bruto</span>
          <span className="text-right">En cámara</span>
          <span className="text-right">A pedir</span>
        </div>

        {rows.map((r) => (
          <div
            key={r.name}
            className="grid sm:grid-cols-[1.4fr_1.2fr_0.7fr_0.7fr_0.9fr] gap-x-4 gap-y-3 py-5 border-b border-[#18251e]/12 items-center"
          >
            <div>
              <p className="font-semibold text-[15px] leading-tight flex items-center gap-2">
                {r.name}
                {r.critical && (
                  <span title="Quedaría por debajo del stock mínimo" className="inline-block w-2 h-2 rounded-full bg-[#d0284b]" />
                )}
              </p>
              <p className="text-xs text-[#18251e]/50 mt-0.5">{r.supplier}</p>
            </div>

            <div className="flex h-1.5 rounded-full overflow-hidden bg-[#18251e]/10" aria-hidden>
              <span className="bg-[#18251e] transition-all duration-500" style={{ width: `${(1 - r.waste - r.reuse) * 100}%` }} />
              <span className="bg-[#1f9d6a] transition-all duration-500" style={{ width: `${r.reuse * 100}%` }} />
              <span className="bg-[#d0284b] transition-all duration-500" style={{ width: `${r.waste * 100}%` }} />
            </div>

            <p className="font-mono text-sm sm:text-right tabular-nums">
              <span className="sm:hidden text-[#18251e]/50">Bruto </span>
              <Num value={r.gross} digits={r.gross < 2 ? 2 : 1} /> kg
            </p>
            <p className="font-mono text-sm sm:text-right tabular-nums text-[#18251e]/60">
              <span className="sm:hidden">En cámara </span>
              {fmt(r.stock, r.stock < 1 ? 2 : 0)} kg
            </p>
            <p className={`font-mono text-base sm:text-right tabular-nums font-bold ${r.order > 0 ? 'text-[#5a341e]' : 'text-[#1f9d6a]'}`}>
              {r.order > 0 ? (
                <>
                  <Num value={r.order} digits={r.order < 2 ? 2 : 1} /> kg
                </>
              ) : (
                'Cubierto'
              )}
            </p>
          </div>
        ))}

        <p className="text-xs text-[#18251e]/45 mt-6 max-w-xl">
          Ejemplo con el dataset de la demo. Bruto = neto ÷ (1 − merma − subproducto), menos lo que ya hay en cámara.
          El punto rojo avisa si tras el servicio el stock cae bajo el mínimo.
        </p>
      </div>
    </div>
  )
}
