const API_BASE = 'https://api.company-information.service.gov.uk'

export default {
  async fetch(request, env) {
    const origin = request.headers.get('Origin')
    const allowedOrigin = env.ALLOWED_ORIGIN || '*'
    const cors = {
      'Access-Control-Allow-Origin': allowedOrigin === '*' ? '*' : origin === allowedOrigin ? origin : 'null',
      'Access-Control-Allow-Methods': 'GET, OPTIONS',
      'Access-Control-Allow-Headers': 'Content-Type',
      Vary: 'Origin',
    }
    if (request.method === 'OPTIONS') return new Response(null, { status: 204, headers: cors })
    if (request.method !== 'GET') return json({ error: 'Method not allowed' }, 405, cors)

    const match = new URL(request.url).pathname.match(/^\/company\/([A-Z]{0,2}\d{1,8})$/i)
    if (!match) return json({ error: 'Not found' }, 404, cors)
    if (!env.COMPANIES_HOUSE_API_KEY) return json({ error: 'Companies House API key is not configured' }, 503, cors)

    const auth = btoa(`${env.COMPANIES_HOUSE_API_KEY}:`)
    const response = await fetch(`${API_BASE}/company/${match[1].toUpperCase()}`, { headers: { Authorization: `Basic ${auth}`, Accept: 'application/json' } })
    const body = await response.text()
    return new Response(body, { status: response.status, headers: { ...cors, 'Content-Type': 'application/json' } })
  },
}

function json(body, status, headers) { return new Response(JSON.stringify(body), { status, headers: { ...headers, 'Content-Type': 'application/json' } }) }
