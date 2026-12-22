import { useEffect, useRef, useState } from 'react'
import { createRoot } from 'react-dom/client'
import { get, set } from 'idb-keyval'
import { generar, inicial, clave, Ruta, Item } from './reglas'
import { PanelRuta } from './Ruta'
import { PanelReparto } from './PanelReparto'
import { bultos, repartir } from './reparto'
import { buscar } from './info'
import './estilo.css'

type Salida = { id: number; ruta: Ruta; hechos: string[]; extra: string[] }

// Convierte las marcas guardadas por versiones anteriores
const migrar = (s: Salida): Salida => ({ ...s, hechos: [...new Set(s.hechos.map(clave))] })

function App() {
  const [salidas, setSalidas] = useState<Salida[] | null>(null)
  const [actual, setActual] = useState<Salida | null>(null)
  const [paso, setPaso] = useState(0)
  const [nuevo, setNuevo] = useState('')
  const [error, setError] = useState('')
  const [vista, setVista] = useState('inicio')
  const [tema, setTema] = useState(() => localStorage.getItem('tema') || 'auto')
  useEffect(() => { document.documentElement.dataset.theme = tema; localStorage.setItem('tema', tema) }, [tema])
  const [abierto, setAbierto] = useState('')
  const ultima = useRef<Salida | null>(null)
  ultima.current = actual
  useEffect(() => {
    navigator.storage?.persist?.()
    get('salidas').then(d => setSalidas(((d || []) as Salida[]).map(migrar))).catch(() => setError('No puedo leer los datos. Cierra y abre la app.'))
  }, [])
  if (!salidas) return <main>{error || 'Cargando…'}</main>

  const guardar = (lista: Salida[]) => {
    setSalidas(lista); set('salidas', lista).catch(() => setError('No se ha podido guardar.'))
  }
  const cambiar = (s: Salida) => {
    ultima.current = s; setActual(s)
    setSalidas(previas => {
      const lista = [s, ...(previas || []).filter(x => x.id !== s.id)]
      set('salidas', lista).catch(() => setError('No se ha podido guardar.'))
      return lista
    })
  }

  const exportar = async () => {
    const f = new File([JSON.stringify(salidas)], 'hito-copia.txt', { type: 'text/plain' })
    if (navigator.canShare?.({ files: [f] })) return navigator.share({ files: [f] }).catch(() => {})
    const a = document.createElement('a'); a.href = URL.createObjectURL(f); a.download = f.name; a.click()
  }
  const importar = async (f?: File) => {
    if (!f) return
    try {
      const d: Salida[] = JSON.parse(await f.text())
      if (!d.every(s => s.id && s.ruta && Array.isArray(s.hechos) && Array.isArray(s.extra))) throw 0
      const limpias = d.map(s => ({ ...migrar(s), ruta: { ...inicial, ...s.ruta } }))
      guardar([...limpias, ...salidas.filter(x => !d.some(s => s.id === x.id))]); setError('Copia recuperada')
    } catch { setError('Ese archivo no es una copia válida.') }
  }

  const nueva = () => { setPaso(0); cambiar({ id: Date.now(), ruta: inicial, hechos: [], extra: [] }) }
  const ir = (v: string) => { setActual(null); setVista(v); setError('') }
  const barra = <footer>
    <button aria-pressed={!actual && vista === 'inicio'} onClick={() => ir('inicio')}><span>⌂</span>Inicio</button>
    <button className="mas" aria-label="Nuevo viaje" onClick={nueva}>+</button>
    <button aria-pressed={!actual && vista === 'ajustes'} onClick={() => ir('ajustes')}><span>⚙</span>Ajustes</button>
  </footer>

  if (!actual) return <main>
    {vista === 'inicio' ? <>
      <h1>Mis viajes</h1>
      {!salidas.length && <p>Pulsa + para preparar tu primer viaje.</p>}
      {salidas.map(s => {
        const ids = [...generar(s.ruta).items.map(i => i.id), ...s.extra.map(x => '+' + x)]
        const pct = Math.floor(ids.filter(id => s.hechos.includes(id)).length / ids.length * 100)
        return <article key={s.id}>
          <button className="viaje" onClick={() => { setActual(s); setPaso(5) }}>
            <span><b>{s.ruta.nombre || 'Viaje sin nombre'}</b><small>{s.ruta.modo} · {s.ruta.fecha || s.ruta.estacion}{s.ruta.datos && ` · ${s.ruta.datos.km} km · +${s.ruta.datos.subida} m`}</small></span>
            <i className="anillo" style={{ background: `conic-gradient(var(--acento) ${pct}%, var(--linea) 0)` }}><i>{pct}%</i></i>
          </button>
          <button className="enlace" onClick={e => {
            const b = e.currentTarget
            if (b.textContent === '¿Seguro?') guardar(salidas.filter(x => x.id !== s.id)); else b.textContent = '¿Seguro?'
          }}>Borrar</button>
        </article>
      })}
    </> : <>
      <h1>Ajustes</h1>
      <fieldset><legend>Apariencia</legend>{[['auto', 'Automático'], ['light', 'Claro'], ['dark', 'Oscuro']].map(([v, t]) =>
        <button key={v} aria-pressed={tema === v} onClick={() => setTema(v)}>{t}</button>)}</fieldset>
      {salidas.length > 0 && <button onClick={exportar}>Guardar copia de seguridad</button>}
      <label>Recuperar copia<input type="file" onChange={e => importar(e.target.files?.[0])} /></label>
    </>}
    <p role="status">{error}</p>
    {barra}
  </main>

  const r = actual.ruta
  // Parte siempre de la versión más reciente: las consultas online terminan más tarde
  const pon = (p: Partial<Ruta>) => {
    const base = ultima.current
    if (base?.id === actual.id) cambiar({ ...base, ruta: { ...base.ruta, ...p } })
  }
  const texto = (k: 'nombre' | 'zona', t: string) =>
    <label>{t}<input value={r[k]} onChange={e => pon({ [k]: e.target.value })} /></label>
  const numero = (k: 'dias' | 'noches' | 'personas', t: string, min: number) =>
    <label>{t}<input type="number" inputMode="numeric" min={min} defaultValue={r[k]}
      onChange={e => pon({ [k]: Math.max(min, Math.floor(+e.target.value) || min) })} /></label>
  const opciones = (t: string, valores: string[], activo: string[], al: (v: string) => void) =>
    <fieldset><legend>{t}</legend>{valores.map(v =>
      <button key={v} aria-pressed={activo.includes(v)} onClick={() => al(v)}>{v}</button>)}</fieldset>
  const una = (k: 'nivel' | 'modo' | 'agua' | 'estacion' | 'estilo', t: string, v: string) =>
    opciones(t, v.split(';'), [r[k]], x => pon({ [k]: x,
      ...(k === 'modo' && x !== 'Jornada' && r.noches === 0 ? { noches: 1, dias: Math.max(2, r.dias) } : {}) }))
  const varias = (k: 'meteo' | 'suelo', t: string, v: string) =>
    opciones(t, v.split(';'), r[k], x => pon({ [k]: r[k].includes(x) ? r[k].filter(y => y !== x) : [...r[k], x],
      ...(r.clima ? { clima: { ...r.clima, auto: r.clima.auto?.filter(y => y !== x), autoSuelo: r.clima.autoSuelo?.filter(y => y !== x) } } : {}) }))

  const { items, avisos } = generar(r)
  const todos: Item[] = [...items, ...actual.extra.map(n => ({ id: '+' + n, bloque: 'Añadidos por ti', nombre: n, req: false }))]
  const hechos = todos.filter(i => actual.hechos.includes(i.id)).length
  const faltan = todos.filter(i => i.req && !actual.hechos.includes(i.id)).length
  // Quién lleva cada objeto compartido
  const portan = r.personas > 1 ? repartir(bultos(items, r.personas, r.pesos), r) : []
  const lleva = (id: string) => portan.filter(p => p.bultos.some(b => b.item === id)).map(p => p.nombre).join(' y ')
  const copiar = () => {
    const t = [r.nombre || 'Salida', r.zona, ...avisos, ...todos.map(i =>
      `${actual.hechos.includes(i.id) ? '✅' : '⬜'} ${i.nombre}${i.req ? ' (obligatorio)' : ''}`),
      ...(r.personas > 1 && bultos(items, r.personas).length ? ['Reparto:', ...repartir(bultos(items, r.personas, r.pesos), r).map(p =>
        `${p.nombre} (${(p.total / 1000).toFixed(2)} kg): ${p.bultos.map(b => b.nombre).join(', ')}`)] : [])].join('\n')
    navigator.clipboard.writeText(t).then(() => setError('Lista copiada'), () => setError('No se ha podido copiar.'))
  }

  const pasos = [
    <><PanelRuta key={actual.id} r={r} pon={pon} />{texto('nombre', 'Nombre de la ruta')}{texto('zona', 'Zona o montaña')}{una('nivel', 'Terreno', 'Sendero accesible;Media montaña;Alta montaña')}</>,
    <>{una('modo', 'Actividad', 'Jornada;Vivac;Refugio;Tienda;Camper')}
      {r.modo !== 'Jornada' && <>{numero('dias', 'Días', 1)}{numero('noches', 'Noches', 0)}</>}
      {r.modo === 'Camper' && ([['litros', 'Depósito de agua limpia (L)'], ['bateria', 'Batería auxiliar (Ah)'], ['consumo', 'Consumo diario (Wh)']] as const).map(([k, t]) =>
        <label key={k}>{t}<input type="number" min="0" value={r[k] ?? ''} onChange={e => pon({ [k]: e.target.value ? +e.target.value : undefined })} /></label>)}
      {una('agua', 'Agua en ruta', 'Abundante;Escasa;Nula')}</>,
    <>{una('estacion', 'Estación', 'Primavera;Verano;Otoño;Invierno')}
      {varias('meteo', 'Tiempo previsto', 'Despejado;Niebla;Viento;Lluvia;Tormenta;Nevada')}
      {varias('suelo', 'Suelo', 'Seco;Barro o roca mojada;Nieve blanda;Nieve dura o hielo;Terreno árido')}</>,
    <>{numero('personas', 'Personas', 1)}
      {opciones('¿Van principiantes o menores?', ['No', 'Sí'], [r.novatos ? 'Sí' : 'No'], v => pon({ novatos: v === 'Sí' }))}
      {una('estilo', 'Estilo', 'Equilibrado;Ligero;Confort')}</>
  ]

  return <main>
    {paso >= 4 && <button className="enlace" onClick={() => setPaso(0)}>Editar viaje</button>}
    {paso < 4 ? <>
      <h2>Paso {paso + 1} de 4</h2>
      <div key={paso}>{pasos[paso]}</div>
      {paso > 0 && <button onClick={() => setPaso(paso - 1)}>Atrás</button>}
      <button className="principal" onClick={() => setPaso(paso + 1)}>{paso === 3 ? 'Ver mi lista' : 'Siguiente'}</button>
    </> : <>
      <h2>{r.nombre || 'Tu lista'}</h2>
      <progress value={hechos} max={todos.length} />
      <p>{hechos} de {todos.length} preparados. Faltan {faltan} obligatorios.</p>
      {avisos.map(a => <p className="aviso" key={a}>{a}</p>)}
      {[...new Set(todos.map(i => i.bloque))].map(b => <section key={b}>
        <h3>{b}</h3>
        {[true, false].map(req => {
          const grupo = todos.filter(i => i.bloque === b && i.req === req)
          return grupo.length > 0 && <div className={req ? 'obligatorio' : 'opcional'} key={String(req)}>
            <h4>{req ? 'Obligatorio' : 'Opcional'}</h4>
            {[...grupo].sort((x, y) => +actual.hechos.includes(x.id) - +actual.hechos.includes(y.id)).map(i => {
              const info = buscar(i.nombre), ver = abierto === i.id
              return <div key={i.id}>
                <div className="linea">
                  <label className="item">
                    <input type="checkbox" checked={actual.hechos.includes(i.id)} onChange={e =>
                      cambiar({ ...actual, hechos: e.target.checked ? [...actual.hechos, i.id] : actual.hechos.filter(x => x !== i.id) })} />
                    <span>{i.nombre}{i.nota && <small>{i.nota}</small>}{lleva(i.id) && <small>Del grupo. Lo lleva: {lleva(i.id)}.</small>}</span>
                  </label>
                  {info && <button className="info" aria-label={'Información sobre ' + i.nombre} aria-expanded={ver}
                    onClick={() => setAbierto(ver ? '' : i.id)}>i</button>}
                </div>
                {info && ver && <p className="ficha"><b>Qué es:</b> {info[1]}<br /><b>Para qué:</b> {info[2]}</p>}
              </div>
            })}
          </div>
        })}
      </section>)}
      <PanelReparto r={r} items={items} pon={pon} />
      <label>Añadir otra cosa<input value={nuevo} onChange={e => setNuevo(e.target.value)} /></label>
      <button onClick={() => { const n = nuevo.trim(); if (n && !actual.extra.includes(n)) cambiar({ ...actual, extra: [...actual.extra, n] }); setNuevo('') }}>Añadir</button>
      <button className="principal" onClick={copiar}>Copiar para WhatsApp</button>
    </>}
    <p role="status">{error}</p>
    {barra}
  </main>
}
createRoot(document.getElementById('root')!).render(<App />)
