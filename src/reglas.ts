import type { Datos } from './gpx'
export type Clima = { tmin?: number; tmax?: number; sol?: string; cuando: string; auto?: string[]; autoSuelo?: string[] }
export type Ruta = { litros?: number; bateria?: number; consumo?: number; fecha?: string; datos?: Datos; clima?: Clima; osm?: { fuentes: number; arroyos: number; refugios: number; cuando: string }; nombre: string; zona: string; nivel: string; modo: string; dias: number; noches: number;
  agua: string; estacion: string; meteo: string[]; suelo: string[]; personas: number; reparto?: 'Igual' | 'Según cada persona'; nombres?: string[]; niveles?: string[]; pesos?: Record<string, number>; fijos?: Record<string, number>; novatos: boolean; estilo: string }
export type Item = { id: string; bloque: string; nombre: string; req: boolean; nota?: string }

export const inicial: Ruta = { nombre: '', zona: '', nivel: 'Sendero accesible', modo: 'Jornada', dias: 1, noches: 0,
  agua: 'Abundante', estacion: 'Otoño', meteo: [], suelo: [], personas: 1, novatos: false, estilo: 'Equilibrado' }

// Identificador estable: no cambia cuando cambian las cantidades
export const clave = (nombre: string) =>
  ['Gas', 'Comidas por persona', 'Tienda 2 plazas', 'Hornillo y encendedor']
    .find(c => nombre.startsWith(c + ':') || nombre.startsWith(c + ' x')) ?? nombre

export function generar(r: Ruta) {
  const items: Item[] = [], avisos: string[] = []
  const add = (bloque: string, lista: string, req = true, nota?: string) =>
    lista.split(';').forEach(nombre => {
      const previo = items.find(i => i.nombre === nombre)
      if (previo) { previo.req ||= req; previo.nota ||= nota }
      else items.push({ id: clave(nombre), bloque, nombre, req, nota })
    })
  const m = (x: string) => r.meteo.includes(x), s = (x: string) => r.suelo.includes(x)
  const alta = r.nivel === 'Alta montaña', montana = r.nivel !== 'Sendero accesible'
  const tmin = r.clima?.tmin, tmax = r.clima?.tmax
  const frio = (tmin !== undefined && tmin <= 5) || r.estacion === 'Invierno' || m('Nevada') || s('Nieve blanda') || s('Nieve dura o hielo')
  const noches = r.modo === 'Jornada' ? 0 : r.noches, dias = r.modo === 'Jornada' ? 1 : r.dias
  const minimo = r.estilo === 'Ligero'

  add('Vestuario', 'Camiseta transpirable;Pantalón de trekking;Calcetines de montaña;Capa de abrigo (forro polar);Chaqueta impermeable y cortavientos')
  add('Vestuario', 'Calcetines de recambio', !minimo)
  if (!(montana && s('Nieve dura o hielo'))) add('Calzado y progresión', montana ? 'Botas de montaña' : 'Calzado de senderismo')
  add('Calzado y progresión', 'Bastones de trekking', false)
  add('Orientación y electrónica', 'Móvil cargado con ruta offline;Batería externa y cable;Linterna frontal')
  add('Seguridad y botiquín', 'Botiquín básico;Manta térmica;Silbato;Navaja multiusos')
  add('Cocina, agua y comida', 'Agua (mínimo 1,5-2 L por persona);Comida principal;Snacks energéticos')
  add('Documentación', 'DNI o tarjeta federativa;Dinero en efectivo')
  add('Seguridad y botiquín', 'Protector solar y labial;Gafas de sol UV', m('Despejado') || r.estacion === 'Verano' || frio)

  const mojado = m('Lluvia') || m('Tormenta') || m('Nevada')
  add('Vestuario', 'Malla interior corta;Camiseta de recambio', false)
  add('Orientación y electrónica', 'Reloj o navegador GPS;Prismáticos;Brújula', false)
  add('Seguridad y botiquín', 'Mochila de 20-30 L;Mechero;Bolsas herméticas;Papel higiénico o pañuelos;Cordones de recambio')
  add('Cocina, agua y comida', 'Frutos secos o fruta desecada;Chocolate, geles o barritas;Bebida isotónica', false)
  if (r.estacion === 'Verano' && !frio) add('Vestuario', 'Pantalón corto;Zapatillas de trekking impermeables;Repelente de insectos', false)
  if (mojado) add('Vestuario', 'Chaqueta softshell;Gorra impermeable;Pantalón de recambio;Calzado de recambio', false)
  if (frio) add('Vestuario', 'Camiseta térmica;Malla térmica;Chaqueta de abrigo comprimible;Gorro;Guantes finos;Guantes impermeables;Braga de cuello')
  if (r.estacion === 'Verano') add('Vestuario', 'Gorra o sombrero;Camiseta de manga larga con filtro UV')
  if (m('Viento') || m('Tormenta')) add('Vestuario', 'Gorro;Guantes finos')
  if (m('Tormenta')) avisos.push('Tormenta: evita crestas y cumbres. Aleja los bastones metálicos.')
  if (m('Lluvia') || m('Tormenta') || s('Barro o roca mojada')) add('Vestuario', 'Pantalón impermeable;Funda impermeable de mochila;Bolsas estancas')
  if (s('Barro o roca mojada') || s('Nieve blanda')) add('Calzado y progresión', 'Polainas')
  if (s('Nieve blanda')) {
    add('Calzado y progresión', 'Bastones con rosetas de nieve')
    add('Calzado y progresión', 'Raquetas de nieve', false, 'Reparten tu peso en nieve profunda.')
  }
  if (s('Nieve dura o hielo') && montana) {
    add('Calzado y progresión', 'Crampones o microcrampones', true, 'Evitan resbalar. Los microcrampones no sirven en pendientes fuertes.')
    add('Calzado y progresión', 'Botas semirrígidas o rígidas')
    if (alta) {
      add('Calzado y progresión', 'Piolet', true, 'Frena caídas. Requiere práctica.')
      add('Calzado y progresión', 'Casco', true, 'Protege la cabeza de golpes y caídas de piedras o hielo.')
    }
  }
  if (s('Nieve dura o hielo') && !montana) {
    add('Calzado y progresión', 'Microcrampones', true, 'Evitan resbalar. No sirven en pendientes fuertes.')
    avisos.push('Hielo en el sendero: usa microcrampones. Si hay pendiente fuerte, cambia de ruta.')
  }
  if ((s('Nieve blanda') || s('Nieve dura o hielo')) && alta) {
    add('Seguridad y botiquín', 'DVA', true, 'Emite y busca señal. Cada persona lleva el suyo, encendido y pegado al cuerpo.')
    add('Seguridad y botiquín', 'Pala', true, 'Para desenterrar. Cada persona lleva la suya.')
    add('Seguridad y botiquín', 'Sonda', true, 'Fija el punto exacto antes de cavar. Cada persona lleva la suya.')
    avisos.push('Nieve en alta montaña: consulta el boletín de aludes antes de salir.')
  }
  if (alta || m('Niebla')) add('Orientación y electrónica', 'Mapa en papel y brújula', true, 'Funcionan sin batería.')
  if (s('Terreno árido')) add('Seguridad y botiquín', 'Sales o electrolitos;Pañuelo para el polvo')

  if (r.agua !== 'Abundante') {
    add('Cocina, agua y comida', 'Capacidad de agua de 3-4 L por persona;Filtro o pastillas potabilizadoras')
    if (dias > 1) avisos.push('3-4 L pueden no bastar. Calcula el agua hasta cada recarga confirmada.')
  } else add('Cocina, agua y comida', 'Filtro o pastillas potabilizadoras', noches > 0)

  if (r.modo === 'Camper') {
    add('Furgoneta', 'Permiso de circulación, ITV y seguro;Baliza V-16 conectada;Chaleco reflectante;Rueda de repuesto o kit antipinchazos;Calzos niveladores')
    add('Furgoneta', 'Detector de monóxido de carbono;Extintor', true, 'Nunca uses el hornillo como calefacción. Ventila al cocinar.')
    add('Furgoneta', 'Agua limpia llena y grises vacías;Gas cerrado antes de arrancar;Batería cargada')
    add('Furgoneta', 'Manguera y adaptadores;Alargador para toma de camping;Oscurecedores;Productos para el inodoro portátil', false)
    add('Pernocta', 'Ropa de cama o sacos')
    add('Higiene', 'Cepillo y pasta;Toalla;Bolsas de basura')
    if (r.litros) avisos.push(`Agua: unos ${Math.floor(r.litros / (10 * r.personas))} días (estimando 10 L por persona y día).`)
    if (r.bateria && r.consumo) avisos.push(`Batería: unos ${(r.bateria * 12 * 0.5 / r.consumo).toFixed(1)} días (12 V, usando el 50 %, sin recarga).`)
    avisos.push('En parking, aparcar no es acampar: no saques toldo, mesas ni calzos sin permiso. Revisa la norma local.')
  } else if (noches > 0) {
    add('Pernocta', 'Saco de dormir para la mínima prevista;Esterilla aislante;Ropa seca para dormir')
    if (r.modo === 'Tienda') add('Pernocta', `Tienda 2 plazas x${Math.ceil(r.personas / 2)} (grupo)`)
    if (r.modo === 'Vivac') add('Pernocta', 'Funda de vivac o tarp')
    if (r.modo === 'Refugio') add('Pernocta', 'Tapones para oídos;Bolsa estanca para comida', false)
    add('Cocina, agua y comida', `Hornillo y encendedor x${r.personas >= 5 ? 2 : 1} (grupo);Olla (grupo);Cubiertos y vaso`)
    add('Cocina, agua y comida', `Gas: ${Math.ceil(35 * r.personas * dias * (frio ? 1.3 : 1))} g (grupo)`)
    add('Cocina, agua y comida', `Comidas por persona: ${noches} desayunos, ${dias} comidas, ${noches} cenas y 1 de emergencia`)
    add('Higiene', 'Cepillo y pasta;Papel higiénico y bolsa de basura;Toalla de microfibra')
  }
  if (r.personas > 1) add('Seguridad y botiquín', 'Botiquín de grupo;Cuerda auxiliar (no sirve para asegurar)', montana)
  if (r.novatos) add('Seguridad y botiquín', 'Manta térmica;Silbato;Abrigo de repuesto en bolsa estanca;Batería externa y cable')
  if (r.estilo === 'Confort') add('Higiene', 'Calzado de descanso;Almohada comprimible;Repelente de insectos', false)
  if (tmax !== undefined && tmax >= 28) {
    add('Seguridad y botiquín', 'Sales o electrolitos;Protector solar y labial')
    avisos.push(`Calor: ${tmax} °C. Lleva más agua y evita las horas centrales.`)
  }
  if (tmin !== undefined && tmin <= 0) avisos.push(`Mínima de ${tmin} °C: riesgo de hielo.`)
  if (r.datos?.tecnicos) avisos.push('El GPX marca pasos técnicos. Revisa la ruta antes de ir.')
  avisos.push('No hagas fuego en terreno forestal. Confirma las normas de vivac y acampada en la web oficial del parque.')
  return { items, avisos }
}
