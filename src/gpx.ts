export type Datos = { lat: number; lon: number; puntos: [number, number][]; km: number; subida: number; min: number; max: number; pend: number; fuentesGpx: number; refugiosGpx: number; tecnicos: number }

const dist = (a: number[], b: number[]) => {
  const r = Math.PI / 180
  const h = Math.sin((b[0] - a[0]) * r / 2) ** 2 + Math.cos(a[0] * r) * Math.cos(b[0] * r) * Math.sin((b[1] - a[1]) * r / 2) ** 2
  return 12742000 * Math.asin(Math.sqrt(h))
}

export function leerGpx(xml: string): Datos {
  const doc = new DOMParser().parseFromString(xml, 'application/xml')
  let els = Array.from(doc.getElementsByTagName('trkpt'))
  if (!els.length) els = Array.from(doc.getElementsByTagName('rtept'))
  if (els.length < 2) throw new Error('sin track')
  const p = els.map(e => {
    const ele = e.getElementsByTagName('ele')[0]?.textContent
    return [+e.getAttribute('lat')!, +e.getAttribute('lon')!, ele ? +ele : NaN]
  })
  let m = 0, subida = 0, pend = 0, ref = NaN, ini = 0, iniEle = NaN, ultimo = 0
  const puntos: [number, number][] = [[p[0][0], p[0][1]]]
  p.forEach((q, i) => {
    if (i) m += dist(p[i - 1], q)
    if (m - ultimo >= 500 || (i === p.length - 1 && i > 0)) { puntos.push([q[0], q[1]]); ultimo = m }
    const e = q[2]
    if (isNaN(e)) return
    if (isNaN(ref)) { ref = e; iniEle = e; ini = m }
    if (e - ref >= 3) { subida += e - ref; ref = e } else if (ref - e >= 3) ref = e
    if (m - ini >= 100) { pend = Math.max(pend, Math.abs(e - iniEle) / (m - ini) * 100); ini = m; iniEle = e }
  })
  const alt = p.map(q => q[2]).filter(e => !isNaN(e))
  const wpt = Array.from(doc.getElementsByTagName('wpt')).map(w => (w.textContent || '').toLowerCase())
  const cuenta = (re: RegExp) => wpt.filter(t => re.test(t)).length
  return { lat: p[0][0], lon: p[0][1], puntos, km: +(m / 1000).toFixed(1), subida: Math.round(subida),
    min: alt.length ? Math.round(alt.reduce((a, b) => Math.min(a, b))) : 0,
    max: alt.length ? Math.round(alt.reduce((a, b) => Math.max(a, b))) : 0, pend: Math.round(pend),
    fuentesGpx: cuenta(/fuente|manantial|agua|arroyo|pilón|caño|spring|water/),
    refugiosGpx: cuenta(/refugio|chozo|cabaña|vivac|shelter|hut|bivouac/),
    tecnicos: cuenta(/trepada|cadena|cresta|hielo|nevero|crampon|vadeo/) }
}

export function horasLuz(fecha: string, lat: number) {
  const d = new Date(fecha), n = (d.getTime() - Date.UTC(d.getUTCFullYear(), 0, 1)) / 864e5 + 1, r = Math.PI / 180
  const dec = -23.44 * Math.cos(2 * Math.PI * (n + 10) / 365) * r
  const c = (Math.sin(-0.833 * r) - Math.sin(lat * r) * Math.sin(dec)) / (Math.cos(lat * r) * Math.cos(dec))
  return +(2 * Math.acos(Math.max(-1, Math.min(1, c))) / r / 15).toFixed(1)
}
