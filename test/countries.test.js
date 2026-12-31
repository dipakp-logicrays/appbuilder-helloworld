/** @jest-environment jsdom */
import {
  COUNTRY_API_OPTIONS,
  buildCountryOperation,
  executeCountryApiOperation,
  fetchExplorerOptions
} from '../web-src/src/api/countries'

describe('countries API client', () => {
  beforeEach(() => {
    global.fetch = jest.fn()
  })

  it('exports the five Country API operation presets with metadata indicating required inputs', () => {
    expect(COUNTRY_API_OPTIONS.map((o) => o.key)).toEqual([
      'combined',
      'countryDetails',
      'countryInfoRest',
      'allCountries',
      'continents'
    ])
    expect(COUNTRY_API_OPTIONS.find((o) => o.key === 'combined').requiresCountry).toBe(true)
    expect(COUNTRY_API_OPTIONS.find((o) => o.key === 'countryDetails').requiresCountry).toBe(true)
    expect(COUNTRY_API_OPTIONS.find((o) => o.key === 'countryInfoRest').requiresCountry).toBe(true)
    expect(COUNTRY_API_OPTIONS.find((o) => o.key === 'allCountries')).toMatchObject({
      requiresCountry: false,
      supportsContinent: true
    })
    expect(COUNTRY_API_OPTIONS.find((o) => o.key === 'continents').requiresCountry).toBe(false)
  })

  it('fetches and sorts the live country and continent lists from CountriesAPI via collision-free continents query', async () => {
    global.fetch.mockResolvedValueOnce({
      ok: true,
      json: async () => ({
        data: {
          continents: [
            {
              code: 'EU',
              name: 'Europe',
              countries: [{ code: 'FR', name: 'France', emoji: '🇫🇷' }]
            },
            {
              code: 'AS',
              name: 'Asia',
              countries: [
                { code: 'JP', name: 'Japan', emoji: '🇯🇵' },
                { code: 'IN', name: 'India', emoji: '🇮🇳' }
              ]
            }
          ]
        }
      })
    })

    const result = await fetchExplorerOptions()
    expect(result.continents.map((c) => c.name)).toEqual(['Asia', 'Europe'])
    expect(result.countries.map((c) => c.code)).toEqual(['FR', 'IN', 'JP'])
    expect(result.countryToContinent).toEqual({ FR: 'EU', JP: 'AS', IN: 'AS' })
  })

  it('builds and executes the stitched combined query returning both country and countryInfo', async () => {
    global.fetch.mockResolvedValueOnce({
      ok: true,
      json: async () => ({
        data: {
          continent: {
            code: 'AS',
            name: 'Asia',
            countries: [
              { code: 'IN', name: 'India', capital: 'New Delhi', emoji: '🇮🇳' },
              { code: 'JP', name: 'Japan', capital: 'Tokyo', emoji: '🇯🇵' }
            ]
          },
          countryInfo: {
            commonName: 'India',
            officialName: 'Republic of India',
            countryCode: 'IN',
            region: 'Asia',
            borders: [{ commonName: 'Nepal', countryCode: 'NP' }]
          }
        }
      })
    })

    const res = await executeCountryApiOperation('combined', {
      countryCode: 'in',
      countryToContinent: { IN: 'AS' }
    })

    const sent = JSON.parse(global.fetch.mock.calls[0][1].body)
    expect(sent.variables).toEqual({ code: 'IN', continentCode: 'AS' })
    expect(sent.query).toContain('continent(code: $continentCode)')
    expect(sent.query).toContain('countryInfo(code: $code)')
    expect(res.data.country.name).toBe('India')
    expect(res.data.countryInfo.officialName).toBe('Republic of India')
    expect(typeof res.elapsedMs).toBe('number')
  })

  it('builds and executes individual operations (countryDetails, countryInfoRest, allCountries with continent filter, continents)', async () => {
    global.fetch.mockResolvedValueOnce({
      ok: true,
      json: async () => ({
        data: {
          continent: {
            code: 'AS',
            name: 'Asia',
            countries: [{ code: 'IN', name: 'India' }]
          }
        }
      })
    })
    const details = await executeCountryApiOperation('countryDetails', {
      countryCode: 'IN',
      countryToContinent: { IN: 'AS' }
    })
    expect(details.data.country.code).toBe('IN')

    global.fetch.mockResolvedValueOnce({
      ok: true,
      json: async () => ({
        data: {
          countryInfo: { commonName: 'India', countryCode: 'IN', borders: [] }
        }
      })
    })
    const rest = await executeCountryApiOperation('countryInfoRest', { countryCode: 'IN' })
    expect(rest.data.countryInfo.commonName).toBe('India')

    global.fetch.mockResolvedValueOnce({
      ok: true,
      json: async () => ({
        data: {
          continent: {
            code: 'EU',
            name: 'Europe',
            countries: [
              { code: 'FR', name: 'France' },
              { code: 'DE', name: 'Germany' }
            ]
          }
        }
      })
    })
    const byContinent = await executeCountryApiOperation('allCountries', { continentCode: 'eu' })
    expect(byContinent.variables).toEqual({ continentCode: 'EU' })
    expect(byContinent.data.countries.map((c) => c.name)).toEqual(['France', 'Germany'])

    global.fetch.mockResolvedValueOnce({
      ok: true,
      json: async () => ({
        data: {
          continents: [
            { code: 'EU', name: 'Europe', countries: [] },
            { code: 'AF', name: 'Africa', countries: [] }
          ]
        }
      })
    })
    const conts = await executeCountryApiOperation('continents')
    expect(conts.data.continents.map((c) => c.name)).toEqual(['Africa', 'Europe'])
  })

  it('rejects missing country code for country-scoped operations with a clear validation error', async () => {
    expect(() => buildCountryOperation('combined', { countryCode: '' }))
      .toThrow('Please select a country before running this API option.')
    await expect(executeCountryApiOperation('countryInfoRest', { countryCode: '   ' }))
      .rejects.toThrow('Please select a country before running this API option.')
    expect(global.fetch).not.toHaveBeenCalled()
  })

  it('attaches query, variables, elapsedMs, and operation metadata to thrown mesh errors', async () => {
    global.fetch.mockResolvedValueOnce({
      ok: true,
      json: async () => ({
        errors: [{ message: 'CountryInfo upstream error' }]
      })
    })

    let caught = null
    try {
      await executeCountryApiOperation('countryInfoRest', { countryCode: 'AQ' })
    } catch (err) {
      caught = err
    }

    expect(caught).toBeTruthy()
    expect(caught.message).toBe('CountryInfo upstream error')
    expect(caught.query).toContain('countryInfo')
    expect(caught.variables).toEqual({ code: 'AQ' })
    expect(typeof caught.elapsedMs).toBe('number')
    expect(caught.operation.key).toBe('countryInfoRest')
  })
})
