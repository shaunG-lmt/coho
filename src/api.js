const proxyUrl = import.meta.env.VITE_COMPANIES_HOUSE_PROXY_URL?.replace(/\/$/, '')
const requestedMode = import.meta.env.VITE_DATA_MODE
export const dataMode = requestedMode || (import.meta.env.DEV ? 'mock' : 'live')
export const isMockMode = dataMode !== 'live'

const mockCompanies = {
  DM000001: { company_name: 'Northstar Components Ltd', registered_office_address: { postal_code: 'TS24 7AA' } },
  DM000002: { company_name: 'Hartlepool Marine Works Ltd', registered_office_address: { postal_code: 'TS24 7AA' } },
  DM000003: { company_name: 'Tees Valley Digital Ltd', registered_office_address: { postal_code: 'TS1 1AA' } },
  DM999999: { company_name: 'Postcode Missing Ltd', registered_office_address: {} },
}

const mockPostcodes = {
  'TS24 7AA': 'E06000001',
  'TS1 1AA': 'E06000002',
}

function wait(value) { return new Promise((resolve) => setTimeout(() => resolve(value), 250)) }

export async function lookupCompany(crn) {
  if (isMockMode) {
    if (crn === 'NF000001') throw new Error('Company not found.')
    if (crn === 'ER000001') throw new Error('Companies House could not complete the lookup.')
    return wait(mockCompanies[crn] || { company_name: `Demo Company ${crn}`, registered_office_address: { postal_code: 'TS24 7AA' } })
  }
  if (!proxyUrl) throw new Error('The Companies House proxy is not configured.')
  const response = await fetch(`${proxyUrl}/company/${encodeURIComponent(crn)}`)
  if (!response.ok) throw new Error(response.status === 404 ? 'Company not found.' : 'Companies House could not complete the lookup.')
  return response.json()
}

export async function resolvePostcode(postcode) {
  if (isMockMode) {
    if (postcode === 'ZZ99 9ZZ') throw new Error('The postcode could not be resolved to a local authority.')
    const code = mockPostcodes[postcode] || mockPostcodes['TS24 7AA']
    return wait({ codes: { admin_district: code } })
  }
  const response = await fetch(`https://api.postcodes.io/postcodes/${encodeURIComponent(postcode)}`)
  if (!response.ok) throw new Error('The postcode could not be resolved to a local authority.')
  const data = await response.json()
  if (!data.result) throw new Error('The postcode could not be resolved to a local authority.')
  return data.result
}
