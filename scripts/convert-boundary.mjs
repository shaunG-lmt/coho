import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import proj4 from 'proj4'

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')
const sourcePath = path.join(root, 'LAD_MAY_2025_UK_BUC_-659679952066429304.geojson')
const outputPath = path.join(root, 'public', 'boundary-wgs84.geojson')

proj4.defs(
  'EPSG:27700',
  '+proj=tmerc +lat_0=49 +lon_0=-2 +k=0.9996012717 ' +
    '+x_0=400000 +y_0=-100000 +ellps=airy ' +
    '+towgs84=446.448,-125.157,542.06,0.15,0.247,0.842,-20.489 ' +
    '+units=m +no_defs',
)

function convertCoordinates(coordinates) {
  if (typeof coordinates[0] === 'number') return proj4('EPSG:27700', 'EPSG:4326', coordinates)
  return coordinates.map(convertCoordinates)
}

const source = JSON.parse(fs.readFileSync(sourcePath, 'utf8'))
const converted = {
  type: source.type,
  features: source.features.map((feature) => ({
    ...feature,
    geometry: { ...feature.geometry, coordinates: convertCoordinates(feature.geometry.coordinates) },
  })),
}

fs.mkdirSync(path.dirname(outputPath), { recursive: true })
fs.writeFileSync(outputPath, `${JSON.stringify(converted)}\n`)
console.log(`Converted ${converted.features.length} boundaries to ${path.relative(root, outputPath)}`)
