/** @jest-environment jsdom */
import React from 'react'
import { render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter, useLocation } from 'react-router-dom'
import { Provider, defaultTheme } from '@adobe/react-spectrum'
import ApiExplorerPage from '../web-src/src/pages/ApiExplorerPage'
import {
  COUNTRY_API_OPTIONS,
  executeCountryApiOperation,
  fetchExplorerOptions
} from '../web-src/src/api/countries'

jest.mock('../web-src/src/api/countries', () => {
  const actual = jest.requireActual('../web-src/src/api/countries')
  return {
    ...actual,
    fetchExplorerOptions: jest.fn(),
    executeCountryApiOperation: jest.fn()
  }
})

const MOCK_OPTIONS = {
  countries: [
    { code: 'BT', name: 'Bhutan', emoji: '🇧🇹', continentCode: 'AS' },
    { code: 'IN', name: 'India', emoji: '🇮🇳', continentCode: 'AS' },
    { code: 'NP', name: 'Nepal', emoji: '🇳🇵', continentCode: 'AS' }
  ],
  continents: [
    { code: 'AS', name: 'Asia', countryCount: 3 }
  ],
  countryToContinent: { BT: 'AS', IN: 'AS', NP: 'AS' }
}

const MOCK_COMBINED_RESULT = {
  operation: COUNTRY_API_OPTIONS[0],
  query: 'query CombinedCountryProfile { continents { code } }',
  variables: { code: 'IN', continentCode: 'AS' },
  elapsedMs: 35,
  data: {
    country: {
      code: 'IN',
      name: 'India',
      native: 'भारत',
      capital: 'New Delhi',
      emoji: '🇮🇳',
      phone: '91',
      currency: 'INR',
      continent: { code: 'AS', name: 'Asia' },
      languages: [{ code: 'hi', name: 'Hindi', native: 'हिन्दी' }],
      states: []
    },
    countryInfo: {
      commonName: 'India',
      officialName: 'Republic of India',
      countryCode: 'IN',
      region: 'Asia',
      borders: [{ commonName: 'Nepal', countryCode: 'NP', region: 'Asia' }]
    }
  },
  rawData: { countryInfo: { commonName: 'India' } }
}

function LocationDisplay () {
  const location = useLocation()
  return <div data-testid="location-search">{location.search}</div>
}

function renderExplorer (initialEntries = ['/api-explorer']) {
  return render(
    <MemoryRouter initialEntries={initialEntries}>
      <Provider theme={defaultTheme} colorScheme="light">
        <LocationDisplay />
        <ApiExplorerPage meshUrl="http://localhost:5000/graphql" />
      </Provider>
    </MemoryRouter>
  )
}

describe('ApiExplorerPage', () => {
  beforeEach(() => {
    fetchExplorerOptions.mockReset()
    executeCountryApiOperation.mockReset()
    fetchExplorerOptions.mockResolvedValue(MOCK_OPTIONS)
    executeCountryApiOperation.mockResolvedValue(MOCK_COMBINED_RESULT)
  })

  it('loads dropdown options on mount without auto-calling the API until Run API is clicked', async () => {
    const user = userEvent.setup()
    renderExplorer()

    expect(await screen.findByRole('heading', { name: 'Ready to run' })).toBeInTheDocument()
    expect(fetchExplorerOptions).toHaveBeenCalledTimes(1)
    expect(executeCountryApiOperation).not.toHaveBeenCalled()

    await user.click(screen.getAllByRole('button', { name: 'Run API' })[0])

    expect(await screen.findByRole('heading', { name: 'India' })).toBeInTheDocument()
    expect(screen.getAllByText('Republic of India').length).toBeGreaterThanOrEqual(1)
    expect(executeCountryApiOperation).toHaveBeenCalledWith(
      'combined',
      expect.objectContaining({ countryCode: 'IN', meshUrl: 'http://localhost:5000/graphql' })
    )
  })

  it('shows CountryViewSkeleton while Run API request is pending', async () => {
    const user = userEvent.setup()
    let resolveOp
    executeCountryApiOperation.mockReturnValue(new Promise((resolve) => {
      resolveOp = resolve
    }))

    renderExplorer()
    await screen.findByRole('heading', { name: 'Ready to run' })
    await user.click(screen.getAllByRole('button', { name: 'Run API' })[0])

    expect(screen.getByRole('status', { name: 'Loading country details' })).toHaveAttribute('aria-busy', 'true')

    resolveOp(MOCK_COMBINED_RESULT)
    expect(await screen.findByRole('heading', { name: 'India' })).toBeInTheDocument()
  })

  it('updates URL params and query preview on dropdown change without auto-fetching, then runs on Run API click', async () => {
    const user = userEvent.setup()
    executeCountryApiOperation.mockResolvedValueOnce({
      ...MOCK_COMBINED_RESULT,
      operation: COUNTRY_API_OPTIONS[3],
      data: {
        countries: [{ code: 'IN', name: 'India', emoji: '🇮🇳', capital: 'New Delhi', currency: 'INR', phone: '91', continent: { name: 'Asia' } }]
      }
    })

    renderExplorer()
    await screen.findByRole('heading', { name: 'Ready to run' })

    await user.click(screen.getByRole('button', { name: /API Option/i }))
    await user.click(await screen.findByRole('option', { name: 'List All Countries' }))

    await waitFor(() => {
      expect(screen.getByTestId('location-search')).toHaveTextContent('?op=allCountries')
      expect(screen.getByRole('button', { name: /Continent/i })).toBeInTheDocument()
    })
    expect(executeCountryApiOperation).not.toHaveBeenCalled()

    await user.click(screen.getAllByRole('button', { name: 'Run API' })[0])
    expect(await screen.findByRole('grid', { name: 'Countries list' })).toBeInTheDocument()
    expect(executeCountryApiOperation).toHaveBeenCalledTimes(1)
  })

  it('updates selected country, URL, and re-runs immediately when clicking a border country chip', async () => {
    const user = userEvent.setup()
    renderExplorer()
    await screen.findByRole('heading', { name: 'Ready to run' })
    await user.click(screen.getAllByRole('button', { name: 'Run API' })[0])
    await screen.findByRole('button', { name: 'View Nepal (NP)' })

    await user.click(screen.getByRole('button', { name: 'View Nepal (NP)' }))
    await waitFor(() => {
      expect(screen.getByTestId('location-search')).toHaveTextContent('?country=NP')
      expect(executeCountryApiOperation).toHaveBeenLastCalledWith(
        'combined',
        expect.objectContaining({ countryCode: 'NP' })
      )
    })
  })

  it('displays InlineAlert with Retry button when API Mesh fails and keeps GraphQL Query tab inspectable', async () => {
    const user = userEvent.setup()
    const failed = new Error('Mesh offline')
    failed.query = 'query FailTest { continents { code } }'
    failed.variables = { code: 'IN' }
    failed.elapsedMs = 12
    failed.operation = COUNTRY_API_OPTIONS[0]

    executeCountryApiOperation.mockRejectedValueOnce(failed)
    renderExplorer()
    await screen.findByRole('heading', { name: 'Ready to run' })
    await user.click(screen.getAllByRole('button', { name: 'Run API' })[0])

    expect(await screen.findByText('Mesh offline')).toBeInTheDocument()
    await user.click(screen.getByRole('tab', { name: 'GraphQL Query' }))
    expect(screen.getByText(/query FailTest/)).toBeInTheDocument()

    executeCountryApiOperation.mockResolvedValueOnce(MOCK_COMBINED_RESULT)
    await user.click(screen.getByRole('button', { name: 'Retry' }))
    await user.click(screen.getByRole('tab', { name: 'Visual View' }))
    expect(await screen.findByRole('heading', { name: 'India' })).toBeInTheDocument()
  })
})
