import { bultos, repartir, NIVELES } from './reparto'
import type { Item, Ruta } from './reglas'

export function PanelReparto({ r, items, pon }: { r: Ruta; items: Item[]; pon: (p: Partial<Ruta>) => void }) {
  const lista = bultos(items, r.personas, r.pesos)
  if (r.personas < 2 || !lista.length) return null
  const gente = repartir(lista, r), modo = r.reparto || 'Igual'
  const en = (a: string[] | undefined, i: number, v: string) => Array.from({ length: r.personas }, (_, n) => n === i ? v : a?.[n] || '')
  return <section>
    <h3>Reparto del grupo</h3>
    {(['Igual', 'Según cada persona'] as const).map(m =>
      <button key={m} aria-pressed={modo === m} onClick={() => pon({ reparto: m })}>{m === 'Igual' ? 'Partes iguales' : m}</button>)}
    <small>Solo material de grupo. Pesos estimados en gramos: puedes cambiarlos.</small>
    {gente.map((p, i) => <div key={i}>
      <label>Nombre {i + 1}<input value={r.nombres?.[i] || ''} placeholder={p.nombre} onChange={e => pon({ nombres: en(r.nombres, i, e.target.value) })} /></label>
      {modo !== 'Igual' && <label>Carga <select value={p.nivel} onChange={e => pon({ niveles: en(r.niveles, i, e.target.value) })}>
        {Object.keys(NIVELES).map(n => <option key={n}>{n}</option>)}</select></label>}
      <h4>{p.nombre}: {(p.total / 1000).toFixed(2)} kg</h4>
      {p.bultos.map(b => <div className="linea" key={b.id}>
        <span className="item">{b.nombre}</span>
        <input className="peso" type="number" min="0" aria-label={'Gramos de ' + b.nombre} value={b.gramos}
          onChange={e => pon({ pesos: { ...r.pesos, [b.tipo]: Math.max(0, +e.target.value) } })} />
        <select aria-label={'Quién lleva ' + b.nombre} value={i}
          onChange={e => pon({ fijos: { ...r.fijos, [b.id]: +e.target.value } })}>
          {gente.map((x, n) => <option key={n} value={n}>{x.nombre}</option>)}</select>
      </div>)}
    </div>)}
    <button onClick={() => pon({ fijos: undefined, pesos: undefined })}>Restablecer reparto</button>
  </section>
}
