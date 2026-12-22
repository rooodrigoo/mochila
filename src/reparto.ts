import type { Item, Ruta } from './reglas'

export type Bulto = { id: string; tipo: string; item: string; nombre: string; gramos: number }
export const NIVELES = { Menos: 0.7, Normal: 1, Más: 1.3 }

// Divide el material de grupo en bultos con un peso estimado (gramos)
export function bultos(items: Item[], personas: number, pesos: Record<string, number> = {}) {
  const lista: Bulto[] = []
  let item = ''
  const add = (tipo: string, nombre: string, gramos: number, veces = 1) => {
    for (let n = 1; n <= veces; n++) lista.push({ id: `${tipo}#${n}`, tipo, item,
      nombre: veces > 1 ? `${nombre} ${n}` : nombre, gramos: pesos[tipo] ?? gramos })
  }
  // [nombre, peso, personas por unidad]
  const comunes: [string, number, number][] = [['Prismáticos', 400, 99], ['Brújula', 50, 99], ['Mapa en papel y brújula', 120, 6],
    ['Reloj o navegador GPS', 150, 6], ['Navaja multiusos', 100, 4], ['Mechero', 25, 4], ['Repelente de insectos', 100, 4]]
  for (const i of items) {
    const c = comunes.find(x => x[0] === i.nombre)
    if (c) add(c[0], c[0], c[1], Math.ceil(personas / c[2]))
    item = i.id
    const veces = +(i.nombre.match(/ x(\d+) /)?.[1] ?? 1)
    if (i.id === 'Tienda 2 plazas') { add('tienda-tela', 'Tienda: tela', 1200, veces); add('tienda-varillas', 'Tienda: varillas y piquetas', 800, veces) }
    else if (i.id === 'Hornillo y encendedor') add('hornillo', 'Hornillo y encendedor', 150, veces)
    // El cartucho suma aproximadamente un 70 % al peso del gas
    else if (i.id === 'Gas') add('gas', 'Gas con cartucho', Math.round(+(i.nombre.match(/\d+/)?.[0] ?? 0) * 1.7))
    else if (i.nombre === 'Olla (grupo)') add('olla', 'Olla', 350)
    else if (i.nombre === 'Botiquín de grupo') add('botiquin', i.nombre, 500)
    else if (i.nombre.startsWith('Cuerda auxiliar')) add('cuerda', 'Cuerda auxiliar', 600)
    else if (i.nombre.startsWith('Filtro')) add('filtro', 'Filtro o pastillas', 100)
  }
  return lista
}

export function repartir(lista: Bulto[], r: Ruta) {
  const gente = Array.from({ length: r.personas }, (_, i) => {
    const nivel = (r.niveles?.[i] || 'Normal') as keyof typeof NIVELES
    return { nombre: r.nombres?.[i] || `Persona ${i + 1}`, nivel, factor: r.reparto === 'Según cada persona' ? NIVELES[nivel] : 1, total: 0, bultos: [] as Bulto[] }
  })
  const dar = (b: Bulto, i: number) => { gente[i].bultos.push(b); gente[i].total += b.gramos }
  const libres: Bulto[] = []
  // Primero lo que el usuario ha fijado a mano
  for (const b of lista) { const i = r.fijos?.[b.id]; if (i !== undefined && i < r.personas) dar(b, i); else libres.push(b) }
  // Después, del más pesado al más ligero, a quien quede con menos carga relativa
  for (const b of libres.sort((x, y) => y.gramos - x.gramos)) {
    const carga = gente.map(p => (p.total + b.gramos) / p.factor)
    dar(b, carga.indexOf(Math.min(...carga)))
  }
  return gente
}
