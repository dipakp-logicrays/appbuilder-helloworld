/** @jest-environment jsdom */
import React from 'react'
import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { Provider, defaultTheme } from '@adobe/react-spectrum'
import CountryVisualView from '../web-src/src/components/countries/CountryVisualView'

function renderSpectrum (ui) {
  return render(
    <Provider theme={defaultTheme} colorScheme="light">
      {ui}
    </Provider>
  )
}

const SAMPLE_COUNTRY = {
  code: 'IN',
  name: 'India',
  native: 'भारत',
  capital: 'New Delhi',
  emoji: '🇮🇳',
  phone: '91',
  currency: 'INR',
  awsRegion: 'ap-south-1',
  continent: { code: 'AS', name: 'Asia' },
  languages: [{ code: 'hi', name: 'Hindi', native: 'हिन्दी', rtl: false }],
  states: [{ code: 'GJ', name: 'Gujarat' }, { code: 'MH', name: 'Maharashtra' }]
}

const SAMPLE_INFO = {
  commonName: 'India',
  officialName: 'Republic of India',
  nativeName: 'India',
  countryCode: 'IN',
  region: 'Asia',
  borders: [
    { commonName: 'Nepal', countryCode: 'NP', region: 'Asia' },
    { commonName: 'Bhutan', countryCode: 'BT', region: 'Asia' }
  ]
}

describe('CountryVisualView', () => {
  it('renders combined country profile with GraphQL metadata, REST official names, languages, and clickable border chips', async () => {
    const user = userEvent.setup()
    const onSelectCountry = jest.fn()

    renderSpectrum(
      <CountryVisualView
        operationKey="combined"
        data={{ country: SAMPLE_COUNTRY, countryInfo: SAMPLE_INFO }}
        onSelectCountry={onSelectCountry}
      />
    )

    expect(screen.getByRole('heading', { name: 'India' })).toBeInTheDocument()
    expect(screen.getByText('New Delhi')).toBeInTheDocument()
    expect(screen.getByText('INR')).toBeInTheDocument()
    expect(screen.getByText('+91')).toBeInTheDocument()
    expect(screen.getAllByText('Republic of India').length).toBeGreaterThanOrEqual(1)
    expect(screen.getByText(/Hindi/)).toBeInTheDocument()
    expect(screen.getByText('Gujarat (GJ)')).toBeInTheDocument()

    await user.click(screen.getByRole('button', { name: 'View Nepal (NP)' }))
    expect(onSelectCountry).toHaveBeenCalledWith('NP')
  })

  it('renders countryDetails card with nullable fields handled gracefully', () => {
    renderSpectrum(
      <CountryVisualView
        operationKey="countryDetails"
        data={{ country: { ...SAMPLE_COUNTRY, capital: null, currency: null, states: [] } }}
      />
    )

    expect(screen.getByRole('heading', { name: 'India' })).toBeInTheDocument()
    expect(screen.getAllByText('—').length).toBeGreaterThanOrEqual(2)
  })

  it('renders all states without truncating past 24 items', () => {
    const manyStates = Array.from({ length: 36 }, (_, idx) => ({
      code: `S${idx + 1}`,
      name: `State ${idx + 1}`
    }))
    renderSpectrum(
      <CountryVisualView
        operationKey="countryDetails"
        data={{ country: { ...SAMPLE_COUNTRY, states: manyStates } }}
      />
    )

    expect(screen.getByText('States / Provinces (36)')).toBeInTheDocument()
    expect(screen.getByText('State 1 (S1)')).toBeInTheDocument()
    expect(screen.getByText('State 36 (S36)')).toBeInTheDocument()
    expect(screen.queryByText(/more$/)).not.toBeInTheDocument()
  })

  it('renders countryInfoRest details with no-borders message when borders array is empty', () => {
    renderSpectrum(
      <CountryVisualView
        operationKey="countryInfoRest"
        data={{ countryInfo: { ...SAMPLE_INFO, borders: [] } }}
      />
    )

    expect(screen.getAllByText('Republic of India').length).toBeGreaterThanOrEqual(1)
    expect(screen.getByText(/No land borders/)).toBeInTheDocument()
  })

  it('renders allCountries inside a TableView with client-side search filtering', async () => {
    const user = userEvent.setup()
    renderSpectrum(
      <CountryVisualView
        operationKey="allCountries"
        data={{
          countries: [
            SAMPLE_COUNTRY,
            { code: 'JP', name: 'Japan', capital: 'Tokyo', currency: 'JPY', phone: '81', emoji: '🇯🇵', continent: { name: 'Asia' } }
          ]
        }}
      />
    )

    expect(screen.getByRole('grid', { name: 'Countries list' })).toBeInTheDocument()
    expect(screen.getByText('Tokyo')).toBeInTheDocument()

    await user.type(screen.getByLabelText('Filter countries table'), 'India')
    expect(screen.queryByText('Tokyo')).not.toBeInTheDocument()
    expect(screen.getByText('New Delhi')).toBeInTheDocument()
  })

  it('renders continents list showing continent name, code, and country count', async () => {
    const user = userEvent.setup()
    const onSelectContinent = jest.fn()
    renderSpectrum(
      <CountryVisualView
        operationKey="continents"
        data={{
          continents: [
            { code: 'AS', name: 'Asia', countries: [SAMPLE_COUNTRY] }
          ]
        }}
        onSelectContinent={onSelectContinent}
      />
    )

    expect(screen.getByRole('heading', { name: 'Asia' })).toBeInTheDocument()
    expect(screen.getByText('1 country')).toBeInTheDocument()
    await user.click(screen.getByRole('button', { name: /Explore countries in Asia/i }))
    expect(onSelectContinent).toHaveBeenCalledWith('AS')
  })

  it('renders a friendly empty state when operation data is null or empty', () => {
    renderSpectrum(<CountryVisualView operationKey="combined" data={null} />)
    expect(screen.getByRole('heading', { name: 'No results' })).toBeInTheDocument()
  })
})
