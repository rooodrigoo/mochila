import { useEffect, useState } from 'react'
import { leerGpx, horasLuz } from './gpx'
import type { Ruta } from './reglas'

export function PanelRuta({ r, pon }: { r: Ruta; pon: (p: Partial<Ruta>) => void }) {
  const [msg, setMsg] = useState('')
  const d = r.datos
  const estacion = (fecha: string, lat: number) => {
    const i = Math.floor((+fecha.slice(5, 7) % 12) / 3)
    return ['Invierno', 'Primavera', 'Verano', 'Otoño'][(i + (lat < 0 ? 2 : 0)) % 4]
  }
  // Marcas puestas por el usuario, sin las que añadió la previsión
  const manual = () => r.meteo.filter(v => !r.clima?.auto?.includes(v))
  const sueloManual = () => r.suelo.filter(v => !r.clima?.autoSuelo?.includes(v))
  const gpx = async (f?: File) => {
    if (!f) return
    try {
      const x = leerGpx(await f.text())
      pon({ datos: x, meteo: manual(), clima: undefined, osm: undefined, nombre: r.nombre || f.name.replace(/\.gpx$/i, ''),
        nivel: x.max > 2000 || x.pend > 35 ? 'Alta montaña' : x.pend > 20 || x.subida > 500 ? 'Media montaña' : 'Sendero accesible' })
      setMsg('GPX leído. Revisa los datos.')
    } catch { setMsg('No puedo leer ese GPX.') }
  }
  const tiempo = async () => {
    setMsg('Consultando el tiempo…')
    try {
      const u = `https://api.open-meteo.com/v1/forecast?latitude=${d!.lat.toFixed(3)}&longitude=${d!.lon.toFixed(3)}${d!.max ? '&elevation=' + d!.max : ''}&daily=weather_code,temperature_2m_max,temperature_2m_min,precipitation_probability_max,wind_speed_10m_max,sunrise,sunset&timezone=auto&start_date=${r.fecha}&end_date=${r.fecha}`
      const res = await fetch(u)
      if (!res.ok) throw 0
      const x = (await res.json()).daily, c = x.weather_code[0]
      const meteo = manual(), auto: string[] = []
      const marca = (v: string, si: boolean) => { if (si && !meteo.includes(v)) { meteo.push(v); auto.push(v) } }
      marca('Niebla', c === 45 || c === 48)
      marca('Lluvia', x.precipitation_probability_max[0] >= 50)
      marca('Viento', x.wind_speed_10m_max[0] >= 30)
      marca('Tormenta', c >= 95)
      marca('Nevada', (c >= 71 && c <= 77) || c === 85 || c === 86)
      pon({ meteo, clima: { auto, tmin: Math.round(x.temperature_2m_min[0]), tmax: Math.round(x.temperature_2m_max[0]),
        sol: `${x.sunrise[0].slice(11)} a ${x.sunset[0].slice(11)}`, cuando: new Date().toLocaleString('es') } })
      setMsg('Previsión guardada.')
    } catch { setMsg('Sin previsión. Revisa conexión y fecha (máximo 16 días). También puedes escribirla.') }
  }
  const mapas = async () => {
    setMsg('Buscando en OpenStreetMap…')
    try {
      if (d!.puntos.length === 80 && d!.km > 40) { setMsg('Vuelve a cargar el GPX para revisar toda la ruta.'); return }
      const vistos = new Map<string, any>()
      // Tramos de 80 puntos que comparten extremo, para no dejar huecos
      for (let i = 0; i < d!.puntos.length - 1; i += 79) {
        const l = d!.puntos.slice(i, i + 80).map(p => p[0].toFixed(5) + ',' + p[1].toFixed(5)).join(',')
        const q = `[out:json][timeout:25];(nwr(around:200,${l})[natural=spring];nwr(around:200,${l})[amenity~"^(drinking_water|shelter)$"];nwr(around:200,${l})[tourism~"^(wilderness_hut|alpine_hut)$"];way(around:200,${l})[waterway=stream];way(around:20,${l})[sac_scale];);out tags;`
        const res = await fetch('https://overpass-api.de/api/interpreter', { method: 'POST', body: new URLSearchParams({ data: q }) })
        if (!res.ok) throw 0
        const json = await res.json()
        if (json.remark) throw 0
        json.elements.forEach((e: any) => vistos.set(e.type + e.id, e))
      }
      const t: any[] = [...vistos.values()].map(e => e.tags || {})
      const fuentes = t.filter(x => x.natural === 'spring' || x.amenity === 'drinking_water').length
      const arroyos = t.filter(x => x.waterway === 'stream').length
      const refugios = t.filter(x => x.amenity === 'shelter' || x.tourism).length
      const tecnico = t.some(x => /alpine|demanding_mountain/.test(x.sac_scale || ''))
      pon({ osm: { fuentes, arroyos, refugios, cuando: new Date().toLocaleString('es') },
        agua: fuentes >= 3 ? 'Abundante' : fuentes || arroyos ? 'Escasa' : 'Nula', ...(tecnico ? { nivel: 'Alta montaña' } : {}) })
      setMsg('Datos guardados. El agua está sin confirmar.')
    } catch { setMsg('OpenStreetMap no responde. Reintenta más tarde o elige el agua a mano.') }
  }
  const temp = (k: 'tmin' | 'tmax', t: string) => <label>{t}<input type="number" value={r.clima?.[k] ?? ''}
    onChange={e => pon({ clima: { ...r.clima, [k]: e.target.value === '' ? undefined : +e.target.value, cuando: 'escrito a mano' } })} /></label>
  return <>
    <label>Archivo GPX (opcional)<input type="file" onChange={e => gpx(e.target.files?.[0])} /></label>
    <label>Fecha<input type="date" value={r.fecha || ''} onChange={e => pon({ fecha: e.target.value, meteo: manual(), clima: undefined,
      ...(e.target.value ? { estacion: estacion(e.target.value, d?.lat ?? 40) } : {}) })} /></label>
    {d && <p className="ficha">{d.km} km, +{d.subida} m. Altitud {d.min} a {d.max} m. Pendiente máxima {d.pend} %.<br />
      En el GPX: {d.fuentesGpx} puntos de agua, {d.refugiosGpx} refugios, {d.tecnicos} pasos técnicos.
      {r.fecha && <><br />Luz: {horasLuz(r.fecha, d.lat)} h.</>}</p>}
    {d && <><button disabled={!r.fecha} onClick={tiempo}>Consultar tiempo</button>
      <button onClick={mapas}>Buscar agua y refugios</button>
      <small>Envían coordenadas de la ruta a Open-Meteo u OpenStreetMap.</small></>}
    {temp('tmin', 'Temperatura mínima (°C)')}{temp('tmax', 'Temperatura máxima (°C)')}
    {r.clima && <p className="ficha">Tiempo ({r.clima.cuando}).{r.clima.sol && ` Sol: ${r.clima.sol}.`} Datos de Open-Meteo.com.</p>}
    {r.osm && <p className="ficha">OpenStreetMap ({r.osm.cuando}): {r.osm.fuentes} fuentes, {r.osm.arroyos} tramos de arroyo, {r.osm.refugios} refugios.</p>}
    <p role="status">{msg}</p>
  </>
}
