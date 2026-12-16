# Vaktrac

Planificador de material para senderismo y montaña. PWA que funciona sin conexión.

## Funciones
- Salida manual o desde un archivo GPX.
- Lista de material según terreno, actividad, estación y tiempo.
- Fichas informativas y checklist guardado en el dispositivo.
- Previsión (Open-Meteo) y agua y refugios (OpenStreetMap), con conexión.
- Copia de seguridad y texto para WhatsApp.

## Desarrollo
Requiere Node.js 20 o superior.

    npm install
    npm run dev

Compilar: `npm run build`

## Estructura
| Archivo | Contenido |
|---|---|
| `src/main.tsx` | Pantallas y guardado |
| `src/reglas.ts` | Reglas de material |
| `src/info.ts` | Fichas de cada objeto |
| `src/gpx.ts` | Lectura de GPX y horas de luz |
| `src/Ruta.tsx` | GPX, tiempo y mapas |

## Publicación
Ramas: `development` (trabajo), `main` (versión en preparación), `production` (web pública). Solo `production` despliega.

## Aviso
La app orienta. No sustituye el parte meteorológico, el boletín de aludes, la normativa oficial ni la experiencia.

## Créditos
Datos meteorológicos de [Open-Meteo](https://open-meteo.com/). Datos de mapas © colaboradores de [OpenStreetMap](https://www.openstreetmap.org/copyright).
