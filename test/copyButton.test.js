/** @jest-environment jsdom */
import React from 'react'
import { act, render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { Provider, defaultTheme } from '@adobe/react-spectrum'
import CopyButton from '../web-src/src/components/common/CopyButton'

function renderSpectrum (ui) {
  return render(
    <Provider theme={defaultTheme} colorScheme="light">
      {ui}
    </Provider>
  )
}

describe('CopyButton', () => {
  beforeEach(() => {
    jest.useFakeTimers()
    Object.defineProperty(navigator, 'clipboard', {
      value: { writeText: jest.fn().mockResolvedValue(undefined) },
      writable: true,
      configurable: true
    })
  })

  afterEach(() => {
    jest.useRealTimers()
  })

  it('copies provided text via navigator.clipboard.writeText and shows Copied! confirmation', async () => {
    const user = userEvent.setup({ advanceTimers: jest.advanceTimersByTime })
    const writeSpy = jest.spyOn(navigator.clipboard, 'writeText').mockResolvedValue(undefined)
    renderSpectrum(<CopyButton text='{"ok":true}' label="Copy JSON" />)

    await user.click(screen.getByRole('button', { name: 'Copy JSON' }))
    expect(writeSpy).toHaveBeenCalledWith('{"ok":true}')
    expect(await screen.findByRole('button', { name: 'Copied!' })).toBeInTheDocument()
  })

  it('reverts CopyButton label back to default label after timeout', async () => {
    const user = userEvent.setup({ advanceTimers: jest.advanceTimersByTime })
    jest.spyOn(navigator.clipboard, 'writeText').mockResolvedValue(undefined)
    renderSpectrum(<CopyButton text="query { continents { code } }" label="Copy Query" timeoutMs={1500} />)

    await user.click(screen.getByRole('button', { name: 'Copy Query' }))
    expect(await screen.findByRole('button', { name: 'Copied!' })).toBeInTheDocument()

    act(() => {
      jest.advanceTimersByTime(1500)
    })
    expect(screen.getByRole('button', { name: 'Copy Query' })).toBeInTheDocument()
  })

  it('disables button when text is empty and handles clipboard rejection gracefully', async () => {
    const user = userEvent.setup({ advanceTimers: jest.advanceTimersByTime })
    const { rerender } = renderSpectrum(<CopyButton text="" label="Copy Empty" />)
    expect(screen.getByRole('button', { name: 'Copy Empty' })).toBeDisabled()

    jest.spyOn(navigator.clipboard, 'writeText').mockRejectedValueOnce(new Error('Denied'))
    rerender(
      <Provider theme={defaultTheme} colorScheme="light">
        <CopyButton text="hello" label="Copy Text" />
      </Provider>
    )
    await user.click(screen.getByRole('button', { name: 'Copy Text' }))
    expect(await screen.findByRole('button', { name: 'Copy failed' })).toBeInTheDocument()
  })
})
