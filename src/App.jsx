import { useEffect, useRef, useState } from 'react'
import L from 'leaflet'
import { isMockMode, lookupCompany, resolvePostcode } from './api'
import 'leaflet/dist/leaflet.css'

const STORAGE_KEY = 'coho-mapper-highlights'
const boundaryFile = 'boundary-wgs84.geojson'

function escapeHtml(value) {
  return String(value).replace(/[&<>'"]/g, (character) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', "'": '&#39;', '"': '&quot;' }[character]))
}

function readHighlights() {
  try { return JSON.parse(localStorage.getItem(STORAGE_KEY) || '{}') } catch { return {} }
}

function App() {
  const mapElement = useRef(null)
  const mapRef = useRef(null)
  const layersRef = useRef(new Map())
  const ukBoundsRef = useRef(null)
  const [highlights, setHighlights] = useState(readHighlights)
  const [crn, setCrn] = useState('')
  const [message, setMessage] = useState({ type: '', text: '' })
  const [loading, setLoading] = useState(false)
  const [zoom, setZoom] = useState(6)

  useEffect(() => {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(highlights))
  }, [highlights])

  useEffect(() => {
    const map = L.map(mapElement.current, { zoomControl: false, minZoom: 4, maxZoom: 15 })
    mapRef.current = map
    L.control.zoom({ position: 'bottomright' }).addTo(map)
    L.tileLayer('https://{s}.basemaps.cartocdn.com/dark_all/{z}/{x}/{y}{r}.png', {
      attribution: '&copy; OpenStreetMap contributors &copy; CARTO', maxZoom: 19,
    }).addTo(map)

    let cancelled = false
    const boundaryUrl = `${import.meta.env.BASE_URL}${boundaryFile}`
    fetch(boundaryUrl)
      .then((response) => { if (!response.ok) throw new Error('Boundary data could not be loaded.'); return response.json() })
      .then((data) => {
        if (cancelled) return
        const layer = L.geoJSON(data, {
          style: () => ({ color: '#53605a', weight: 0.7, fillColor: '#4b5751', fillOpacity: 0.42 }),
          onEachFeature: (feature, featureLayer) => {
            const code = feature.properties.LAD25CD
            layersRef.current.set(code, featureLayer)
            featureLayer.bindTooltip('', { sticky: true, className: 'district-label', direction: 'top', offset: [0, -8] })
            featureLayer.on({ mouseover: () => featureLayer.setStyle({ weight: 1.8, color: '#a7ffbd' }), mouseout: () => updateLayerStyle(featureLayer, highlightsRef.current[code]), })
          },
        }).addTo(map)
        ukBoundsRef.current = layer.getBounds()
        map.fitBounds(ukBoundsRef.current, { padding: [12, 12] })
      })
      .catch(() => setMessage({ type: 'error', text: 'Boundary data could not be loaded. Please refresh the page.' }))
    const onZoom = () => setZoom(map.getZoom())
    map.on('zoomend', onZoom)
    return () => { cancelled = true; map.off('zoomend', onZoom); map.remove() }
  }, [])

  const highlightsRef = useRef(highlights)
  highlightsRef.current = highlights

  useEffect(() => {
    layersRef.current.forEach((layer, code) => {
      const records = highlights[code]
      updateLayerStyle(layer, records)
      const name = layer.feature.properties.LAD25NM
      const content = records?.length
        ? `<strong>${escapeHtml(name)}</strong><ul>${records.map((record) => `<li>${escapeHtml(record.companyName)} <span>${escapeHtml(record.crn)}</span></li>`).join('')}</ul>`
        : escapeHtml(name)
      layer.setTooltipContent(content)
    })
  }, [highlights])

  useEffect(() => {
    mapElement.current?.classList.toggle('labels-visible', zoom >= 9)
  }, [zoom])

  async function lookup(event) {
    event.preventDefault()
    const normalized = crn.replace(/\s+/g, '').toUpperCase()
    if (!/^(?:[A-Z]{1,2})?\d{1,8}$/.test(normalized)) {
      setMessage({ type: 'error', text: 'Enter a valid Companies House registration number.' }); return
    }
    const existing = Object.values(highlights).flat().find((record) => record.crn === normalized)
    if (existing) { setMessage({ type: 'info', text: `Region ${existing.region} already found for ${existing.companyName}.` }); return }
    setLoading(true); setMessage({ type: '', text: '' })
    try {
      const company = await lookupCompany(normalized)
      const postcode = company.registered_office_address?.postal_code
      if (!postcode) throw new Error('This company does not have a registered office postcode.')
      const postcodeData = await resolvePostcode(postcode)
      const code = postcodeData.codes?.admin_district
      const layer = layersRef.current.get(code)
      if (!code || !layer) throw new Error('No matching local authority boundary was found.')
      const region = layer.feature.properties.LAD25NM
      const record = { crn: normalized, companyName: company.company_name || normalized, region }
      setHighlights((current) => ({ ...current, [code]: [...(current[code] || []), record] }))
      mapRef.current.fitBounds(layer.getBounds(), { padding: [40, 40], maxZoom: 10, animate: true })
      setMessage({ type: 'success', text: `${record.companyName} added to ${region}.` }); setCrn('')
    } catch (error) { setMessage({ type: 'error', text: error.message || 'Lookup failed. Please try again.' }) }
    finally { setLoading(false) }
  }

  function resetView() { if (ukBoundsRef.current) mapRef.current.fitBounds(ukBoundsRef.current, { padding: [12, 12], animate: true }) }
  function clearHighlights() { setHighlights({}); setMessage({ type: 'info', text: 'All highlights cleared.' }) }

  return <main>
    <header className="masthead"><div><p className="eyebrow">UK company geography {isMockMode && <span className="mode-badge">Demo mode</span>}</p><h1>Coho<span>Mapper</span></h1></div><p className="tagline">Trace registered offices.<br />Light up the map.</p></header>
    <section className="controls" aria-label="Company lookup">
      <form onSubmit={lookup}><label htmlFor="crn">Companies House registration number</label><div className="search-row"><input id="crn" value={crn} onChange={(event) => setCrn(event.target.value)} placeholder="e.g. 00000006" autoComplete="off" disabled={loading} /><button type="submit" disabled={loading}>{loading ? 'Finding...' : 'Find region'}</button></div></form>
      {message.text && <p className={`message ${message.type}`} role="status">{message.text}</p>}
      <div className="secondary-actions"><button className="quiet-button" onClick={resetView}>Reset to UK view</button><button className="clear-button" onClick={clearHighlights} disabled={!Object.keys(highlights).length}>Clear all highlights</button></div>
    </section>
    <section className="map-shell"><div ref={mapElement} className="map" aria-label="Interactive map of UK local authority districts" /><div className="map-key"><span /><span>Discovered local authority</span></div></section>
    <footer><span>Boundaries: ONS &amp; Ordnance Survey, May 2025</span><span>Companies House &middot; postcodes.io &middot; OpenStreetMap &amp; CARTO</span></footer>
  </main>
}

function updateLayerStyle(layer, records) { layer.setStyle(records?.length ? { color: '#a7ffbd', weight: 2, fillColor: '#25ff68', fillOpacity: 0.72 } : { color: '#53605a', weight: 0.7, fillColor: '#4b5751', fillOpacity: 0.42 }) }

export default App
