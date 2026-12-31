import { executeMeshQuery } from './meshClient'

export const DEFAULT_COUNTRY_CODE = 'IN'

export const COUNTRY_API_OPTIONS = [
  {
    key: 'combined',
    label: 'Combined Country Profile',
    source: 'CountriesAPI + CountryInfoREST',
    badgeVariant: 'purple',
    description: 'Fetches GraphQL metadata and REST border info in one stitched API Mesh request.',
    requiresCountry: true,
    supportsContinent: false
  },
  {
    key: 'countryDetails',
    label: 'Country Details (GraphQL)',
    source: 'CountriesAPI',
    badgeVariant: 'info',
    description: 'Capital, currency, phone code, languages, continent, and states via CountriesAPI.',
    requiresCountry: true,
    supportsContinent: false
  },
  {
    key: 'countryInfoRest',
    label: 'Country Info & Borders (REST)',
    source: 'CountryInfoREST',
    badgeVariant: 'seafoam',
    description: 'Official name, native name, region, and border countries via Nager.Date REST.',
    requiresCountry: true,
    supportsContinent: false
  },
  {
    key: 'allCountries',
    label: 'List All Countries',
    source: 'CountriesAPI',
    badgeVariant: 'info',
    description: 'Browse all countries (optionally filtered by continent) in a searchable table.',
    requiresCountry: false,
    supportsContinent: true
  },
  {
    key: 'continents',
    label: 'Continents & Countries',
    source: 'CountriesAPI',
    badgeVariant: 'indigo',
    description: 'View all continents with their country counts and country codes.',
    requiresCountry: false,
    supportsContinent: false
  }
]

const VALID_OPERATION_KEYS = new Set(COUNTRY_API_OPTIONS.map((opt) => opt.key))

const COUNTRY_FIELDS = `
  code
  name
  native
  capital
  emoji
  phone
  currency
  awsRegion
  continent {
    code
    name
  }
  languages {
    code
    name
    native
    rtl
  }
  states {
    code
    name
  }
`

const COUNTRY_INFO_FIELDS = `
  commonName
  nativeName
  officialName
  countryCode
  region
  borders {
    commonName
    nativeName
    officialName
    countryCode
    region
  }
`

// Uses collision-free `continents` / `continent(code)` rather than root `countries` / `country`
// because MagentoGraphQL overwrites those root fields in the stitched mesh schema.
const EXPLORER_OPTIONS_QUERY = `
  query ExplorerOptions {
    continents {
      code
      name
      countries {
        code
        name
        emoji
      }
    }
  }
`

const COMBINED_BY_CONTINENT_QUERY = `
  query CombinedCountryProfile($code: String!, $continentCode: ID!) {
    continent(code: $continentCode) {
      code
      name
      countries {
        ${COUNTRY_FIELDS}
      }
    }
    countryInfo(code: $code) {
      ${COUNTRY_INFO_FIELDS}
    }
  }
`

const COMBINED_ALL_QUERY = `
  query CombinedCountryProfileAll($code: String!) {
    continents {
      code
      name
      countries {
        ${COUNTRY_FIELDS}
      }
    }
    countryInfo(code: $code) {
      ${COUNTRY_INFO_FIELDS}
    }
  }
`

const COUNTRY_DETAILS_BY_CONTINENT_QUERY = `
  query CountryDetailsByContinent($continentCode: ID!) {
    continent(code: $continentCode) {
      code
      name
      countries {
        ${COUNTRY_FIELDS}
      }
    }
  }
`

const COUNTRY_DETAILS_ALL_QUERY = `
  query CountryDetailsAll {
    continents {
      code
      name
      countries {
        ${COUNTRY_FIELDS}
      }
    }
  }
`

const COUNTRY_INFO_REST_QUERY = `
  query CountryInfoRest($code: String!) {
    countryInfo(code: $code) {
      ${COUNTRY_INFO_FIELDS}
    }
  }
`

const ALL_COUNTRIES_BY_CONTINENT_QUERY = `
  query CountriesByContinent($continentCode: ID!) {
    continent(code: $continentCode) {
      code
      name
      countries {
        code
        name
        native
        capital
        emoji
        phone
        currency
        continent {
          code
          name
        }
      }
    }
  }
`

const ALL_COUNTRIES_QUERY = `
  query AllCountries {
    continents {
      code
      name
      countries {
        code
        name
        native
        capital
        emoji
        phone
        currency
        continent {
          code
          name
        }
      }
    }
  }
`

const CONTINENTS_QUERY = `
  query ContinentsList {
    continents {
      code
      name
      countries {
        code
        name
        emoji
      }
    }
  }
`

export function getOperationMeta (operationKey) {
  return COUNTRY_API_OPTIONS.find((opt) => opt.key === operationKey) || COUNTRY_API_OPTIONS[0]
}

export function normalizeCode (raw) {
  if (typeof raw !== 'string') {
    return ''
  }
  return raw.trim().toUpperCase()
}

export function isValidOperationKey (key) {
  return VALID_OPERATION_KEYS.has(key)
}

function sortByName (list) {
  return [...list].sort((a, b) => String(a?.name || '').localeCompare(String(b?.name || '')))
}

function extractCountriesFromContinents (continents) {
  if (!Array.isArray(continents)) {
    return []
  }
  const seen = new Set()
  const countries = []
  continents.forEach((cont) => {
    if (!cont || !Array.isArray(cont.countries)) {
      return
    }
    cont.countries.forEach((country) => {
      if (!country || !country.code || seen.has(country.code)) {
        return
      }
      seen.add(country.code)
      countries.push({
        ...country,
        continent: country.continent || { code: cont.code, name: cont.name }
      })
    })
  })
  return sortByName(countries)
}

function findCountryInPayload (payload, targetCode) {
  const normalizedTarget = normalizeCode(targetCode)
  if (!normalizedTarget || !payload) {
    return null
  }

  if (Array.isArray(payload?.continent?.countries)) {
    return payload.continent.countries.find((c) => normalizeCode(c?.code) === normalizedTarget) || null
  }

  if (Array.isArray(payload?.continents)) {
    for (const cont of payload.continents) {
      const match = (cont?.countries || []).find((c) => normalizeCode(c?.code) === normalizedTarget)
      if (match) {
        return match
      }
    }
  }

  return null
}

export async function fetchExplorerOptions ({
  meshUrl,
  store,
  fetchImpl
} = {}) {
  const data = await executeMeshQuery(EXPLORER_OPTIONS_QUERY, {}, {
    meshUrl,
    store,
    fetchImpl,
    networkErrorMessage: 'Failed to load countries from API Mesh. Make sure `aio api-mesh:run mesh.json` is running.'
  })

  const rawContinents = Array.isArray(data?.continents) ? data.continents.filter(Boolean) : []
  const continents = sortByName(
    rawContinents.map((cont) => ({
      code: normalizeCode(cont.code),
      name: cont.name || cont.code,
      countryCount: Array.isArray(cont.countries) ? cont.countries.length : 0
    }))
  )

  const countries = []
  const countryToContinent = {}
  const seen = new Set()

  rawContinents.forEach((cont) => {
    const continentCode = normalizeCode(cont.code)
    ;(cont.countries || []).forEach((country) => {
      const code = normalizeCode(country?.code)
      if (!code || seen.has(code)) {
        return
      }
      seen.add(code)
      countryToContinent[code] = continentCode
      countries.push({
        code,
        name: country.name || code,
        emoji: country.emoji || '',
        continentCode
      })
    })
  })

  return {
    countries: sortByName(countries),
    continents,
    countryToContinent
  }
}

export function buildCountryOperation (operationKey, {
  countryCode = '',
  continentCode = '',
  countryToContinent = {}
} = {}) {
  const safeKey = isValidOperationKey(operationKey) ? operationKey : 'combined'
  const operation = getOperationMeta(safeKey)
  const code = normalizeCode(countryCode)
  const explicitContinent = normalizeCode(continentCode)
  const resolvedContinent = explicitContinent || (code && countryToContinent?.[code]) || ''

  if (operation.requiresCountry && !code) {
    throw new Error('Please select a country before running this API option.')
  }

  switch (safeKey) {
    case 'combined':
      if (resolvedContinent) {
        return {
          operation,
          query: COMBINED_BY_CONTINENT_QUERY,
          variables: { code, continentCode: resolvedContinent }
        }
      }
      return {
        operation,
        query: COMBINED_ALL_QUERY,
        variables: { code }
      }

    case 'countryDetails':
      if (resolvedContinent) {
        return {
          operation,
          query: COUNTRY_DETAILS_BY_CONTINENT_QUERY,
          variables: { continentCode: resolvedContinent }
        }
      }
      return {
        operation,
        query: COUNTRY_DETAILS_ALL_QUERY,
        variables: {}
      }

    case 'countryInfoRest':
      return {
        operation,
        query: COUNTRY_INFO_REST_QUERY,
        variables: { code }
      }

    case 'allCountries':
      if (explicitContinent) {
        return {
          operation,
          query: ALL_COUNTRIES_BY_CONTINENT_QUERY,
          variables: { continentCode: explicitContinent }
        }
      }
      return {
        operation,
        query: ALL_COUNTRIES_QUERY,
        variables: {}
      }

    case 'continents':
    default:
      return {
        operation,
        query: CONTINENTS_QUERY,
        variables: {}
      }
  }
}

export async function executeCountryApiOperation (operationKey, {
  countryCode = '',
  continentCode = '',
  countryToContinent = {},
  meshUrl,
  store,
  fetchImpl
} = {}) {
  const { operation, query, variables } = buildCountryOperation(operationKey, {
    countryCode,
    continentCode,
    countryToContinent
  })

  const startedAt = typeof performance !== 'undefined' && typeof performance.now === 'function'
    ? performance.now()
    : Date.now()

  const measureElapsed = () => {
    const now = typeof performance !== 'undefined' && typeof performance.now === 'function'
      ? performance.now()
      : Date.now()
    return Math.max(0, Math.round(now - startedAt))
  }

  let rawData
  try {
    rawData = await executeMeshQuery(query, variables, {
      meshUrl,
      store,
      fetchImpl,
      networkErrorMessage: 'Failed to reach the Country API via API Mesh. Please try again.'
    })
  } catch (err) {
    const enriched = new Error(err?.message || 'Country API request failed.')
    enriched.query = query
    enriched.variables = variables
    enriched.elapsedMs = measureElapsed()
    enriched.operation = operation
    throw enriched
  }

  const elapsedMs = measureElapsed()
  const code = normalizeCode(countryCode)
  let normalizedData = rawData

  if (operation.key === 'combined') {
    normalizedData = {
      country: findCountryInPayload(rawData, code),
      countryInfo: rawData?.countryInfo || null
    }
  } else if (operation.key === 'countryDetails') {
    normalizedData = {
      country: findCountryInPayload(rawData, code)
    }
  } else if (operation.key === 'countryInfoRest') {
    normalizedData = {
      countryInfo: rawData?.countryInfo || null
    }
  } else if (operation.key === 'allCountries') {
    const sourceContinents = rawData?.continent
      ? [rawData.continent]
      : (Array.isArray(rawData?.continents) ? rawData.continents : [])
    normalizedData = {
      countries: extractCountriesFromContinents(sourceContinents)
    }
  } else if (operation.key === 'continents') {
    const list = Array.isArray(rawData?.continents) ? rawData.continents.filter(Boolean) : []
    normalizedData = {
      continents: sortByName(list)
    }
  }

  return {
    operation,
    data: normalizedData,
    rawData,
    query,
    variables,
    elapsedMs
  }
}
