/** @jest-environment jsdom */
import React from 'react'
import { render, screen } from '@testing-library/react'
import { Provider, defaultTheme, Button } from '@adobe/react-spectrum'

describe('React Spectrum Jest setup', () => {
  it('renders a React Spectrum component inside Provider under jsdom', () => {
    render(
      <Provider theme={defaultTheme} colorScheme="light">
        <Button variant="accent">Spectrum Ready</Button>
      </Provider>
    )

    expect(screen.getByRole('button', { name: 'Spectrum Ready' })).toBeInTheDocument()
  })
})
