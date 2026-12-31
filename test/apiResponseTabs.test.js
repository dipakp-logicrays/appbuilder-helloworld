/** @jest-environment jsdom */
import React from 'react'
import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { Provider, defaultTheme } from '@adobe/react-spectrum'
import ApiResponseTabs from '../web-src/src/components/countries/ApiResponseTabs'

function renderSpectrum (ui) {
  return render(
    <Provider theme={defaultTheme} colorScheme="light">
      {ui}
    </Provider>
  )
}

const SAMPLE_OPERATION = {
  key: 'combined',
  label: 'Combined Country Profile',
  source: 'CountriesAPI + CountryInfoREST',
  badgeVariant: 'purple',
  description: 'Stitched single query.'
}

describe('ApiResponseTabs', () => {
  it('renders Visual View tab by default with source badge and 0 ms latency supported', () => {
    renderSpectrum(
      <ApiResponseTabs
        operation={SAMPLE_OPERATION}
        data={{ ok: true }}
        query="query Test { continents { code } }"
        variables={{ code: 'IN' }}
        elapsedMs={0}
      >
        <div>Visual Content</div>
      </ApiResponseTabs>
    )

    expect(screen.getByText('CountriesAPI + CountryInfoREST')).toBeInTheDocument()
    expect(screen.getByText('0 ms')).toBeInTheDocument()
    expect(screen.getByText('Visual Content')).toBeInTheDocument()
  })

  it('switches to Raw JSON tab and renders formatted JSON with Copy JSON button', async () => {
    const user = userEvent.setup()
    renderSpectrum(
      <ApiResponseTabs
        operation={SAMPLE_OPERATION}
        data={{ country: { code: 'IN' } }}
        query="query Test { continents { code } }"
        variables={{ code: 'IN' }}
        elapsedMs={42}
      >
        <div>Visual</div>
      </ApiResponseTabs>
    )

    await user.click(screen.getByRole('tab', { name: 'Raw JSON' }))
    expect(screen.getByText(/"code": "IN"/)).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Copy JSON' })).toBeInTheDocument()
  })

  it('switches to GraphQL Query tab and shows query string, variables, Copy Query, and Copy Variables buttons', async () => {
    const user = userEvent.setup()
    renderSpectrum(
      <ApiResponseTabs
        operation={SAMPLE_OPERATION}
        data={null}
        error="Upstream failure"
        query="query CountryInfo($code: String!) { countryInfo(code: $code) { commonName } }"
        variables={{ code: 'AQ' }}
      >
        <div>Error State</div>
      </ApiResponseTabs>
    )

    expect(screen.getByText('Request Failed')).toBeInTheDocument()
    await user.click(screen.getByRole('tab', { name: 'GraphQL Query' }))
    expect(screen.getByText(/countryInfo\(code: \$code\)/)).toBeInTheDocument()
    expect(screen.getByText(/"code": "AQ"/)).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Copy Query' })).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Copy Variables' })).toBeInTheDocument()
  })
})
