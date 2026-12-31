/** @jest-environment jsdom */
import React from 'react'
import { render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { Provider, defaultTheme } from '@adobe/react-spectrum'
import ActionDemo from '../web-src/src/components/actions/ActionDemo'

jest.mock('../web-src/src/config.json', () => ({}), { virtual: true })

const TEST_CONFIG = {
  'helloworld/hello': 'https://example.test/api/v1/web/helloworld/hello',
  'helloworld/goodbye': 'https://example.test/api/v1/web/helloworld/goodbye'
}

function renderDemo (props = {}) {
  return render(
    <Provider theme={defaultTheme} colorScheme="light">
      <ActionDemo {...props} />
    </Provider>
  )
}

describe('ActionDemo', () => {
  beforeEach(() => {
    global.fetch = jest.fn()
  })

  it('renders action selector, name input defaulted to Dipak, Invoke Action button, and configured StatusLight', () => {
    renderDemo({ actionConfig: TEST_CONFIG })

    expect(screen.getByRole('button', { name: /Runtime Action/i })).toBeInTheDocument()
    expect(screen.getByLabelText('Your Name')).toHaveValue('Dipak')
    expect(screen.getByRole('button', { name: 'Invoke Action' })).toBeInTheDocument()
    expect(screen.getByText('Action Configured')).toBeInTheDocument()
  })

  it('shows Local Preview status when selected action URL is missing', () => {
    renderDemo({ actionConfig: {} })
    expect(screen.getByText('Local Preview')).toBeInTheDocument()
  })

  it('shows an error InlineAlert when invoking an action without a configured URL', async () => {
    const user = userEvent.setup()
    renderDemo({ actionConfig: {} })

    await user.click(screen.getByRole('button', { name: 'Invoke Action' }))

    expect(await screen.findByText(/not generated yet/i)).toBeInTheDocument()
    expect(global.fetch).not.toHaveBeenCalled()
  })

  it('disables the submit button and shows Calling... while invocation is pending', async () => {
    const user = userEvent.setup()
    let resolveFetch
    global.fetch.mockReturnValue(new Promise((resolve) => {
      resolveFetch = resolve
    }))

    renderDemo({ actionConfig: TEST_CONFIG })
    await user.click(screen.getByRole('button', { name: 'Invoke Action' }))

    const callingButton = screen.getByRole('button', { name: 'Calling...' })
    expect(callingButton).toBeDisabled()
    expect(screen.getByRole('status', { name: 'Calling Runtime action' })).toHaveAttribute('aria-busy', 'true')

    resolveFetch({
      ok: true,
      json: async () => ({
        message: 'Hello, Dipak!',
        runtime: 'Adobe I/O Runtime (Node.js)',
        timestamp: '2026-12-31T00:00:00.000Z'
      })
    })

    expect(await screen.findByText(/Hello, Dipak!/)).toBeInTheDocument()
  })

  it('POSTs name payload to the selected Runtime action URL and renders JSON response with elapsed time', async () => {
    const user = userEvent.setup()
    global.fetch.mockResolvedValue({
      ok: true,
      json: async () => ({
        message: 'Hello, Alice!',
        runtime: 'Adobe I/O Runtime (Node.js)',
        timestamp: '2026-12-31T00:00:00.000Z'
      })
    })

    renderDemo({ actionConfig: TEST_CONFIG })
    const nameInput = screen.getByLabelText('Your Name')
    await user.clear(nameInput)
    await user.type(nameInput, 'Alice')
    await user.click(screen.getByRole('button', { name: 'Invoke Action' }))

    await waitFor(() => {
      expect(global.fetch).toHaveBeenCalledWith(
        TEST_CONFIG['helloworld/hello'],
        expect.objectContaining({
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ name: 'Alice' })
        })
      )
    })

    expect(await screen.findByText(/Hello, Alice!/)).toBeInTheDocument()
    expect(screen.getByText(/Response \(\d+ ms\)/)).toBeInTheDocument()
    expect(screen.getByText('Adobe I/O Runtime (Node.js)')).toBeInTheDocument()
  })

  it('switches between helloworld/hello and helloworld/goodbye via Picker and clears prior results', async () => {
    const user = userEvent.setup()
    global.fetch.mockResolvedValue({
      ok: true,
      json: async () => ({
        message: 'Hello, Dipak!',
        runtime: 'Adobe I/O Runtime (Node.js)',
        timestamp: '2026-12-31T00:00:00.000Z'
      })
    })

    renderDemo({ actionConfig: TEST_CONFIG })
    await user.click(screen.getByRole('button', { name: 'Invoke Action' }))
    expect(await screen.findByText(/Hello, Dipak!/)).toBeInTheDocument()

    await user.click(screen.getByRole('button', { name: /Runtime Action/i }))
    await user.click(await screen.findByRole('option', { name: 'helloworld/goodbye' }))

    expect(screen.queryByText(/Hello, Dipak!/)).not.toBeInTheDocument()
    expect(screen.getByRole('button', { name: /Runtime Action/i })).toHaveTextContent('helloworld/goodbye')
  })

  it('shows error InlineAlert when the Runtime action fetch fails, returns non-ok HTTP status, or returns non-JSON error body', async () => {
    const user = userEvent.setup()
    renderDemo({ actionConfig: TEST_CONFIG })

    global.fetch.mockRejectedValueOnce(new Error('Network down'))
    await user.click(screen.getByRole('button', { name: 'Invoke Action' }))
    expect(await screen.findByText('Network down')).toBeInTheDocument()

    global.fetch.mockResolvedValueOnce({
      ok: false,
      status: 500,
      json: async () => ({ error: 'Action crashed' })
    })
    await user.click(screen.getByRole('button', { name: 'Invoke Action' }))
    expect(await screen.findByText('Action crashed')).toBeInTheDocument()

    global.fetch.mockResolvedValueOnce({
      ok: false,
      status: 502,
      json: async () => { throw new SyntaxError('Unexpected token <') }
    })
    await user.click(screen.getByRole('button', { name: 'Invoke Action' }))
    expect(await screen.findByText('HTTP 502')).toBeInTheDocument()
  })
})
