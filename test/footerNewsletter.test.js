/** @jest-environment jsdom */
import React from 'react'
import { render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { Provider, defaultTheme } from '@adobe/react-spectrum'
import FooterNewsletter from '../web-src/src/components/newsletter/FooterNewsletter'
import { subscribeToNewsletter } from '../web-src/src/api/newsletter'

jest.mock('../web-src/src/api/newsletter', () => {
  const actual = jest.requireActual('../web-src/src/api/newsletter')
  return {
    ...actual,
    subscribeToNewsletter: jest.fn()
  }
})

function renderFooterNewsletter (props = {}) {
  return render(
    <Provider theme={defaultTheme} colorScheme="light">
      <FooterNewsletter {...props} />
    </Provider>
  )
}

describe('FooterNewsletter', () => {
  beforeEach(() => {
    subscribeToNewsletter.mockReset()
  })

  it('renders newsletter heading, email TextField, and Subscribe Button inside #newsletter container', () => {
    const { container } = renderFooterNewsletter()

    const wrapper = container.querySelector('#newsletter')
    expect(wrapper).toBeInTheDocument()
    expect(screen.getByRole('heading', { name: 'Subscribe to our Newsletter' })).toBeInTheDocument()
    expect(screen.getByLabelText('Email Address')).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Subscribe' })).toBeInTheDocument()
  })

  it('does not expose a raw API Mesh URL input or raw JSON dump', () => {
    renderFooterNewsletter()

    expect(screen.queryByLabelText(/API Mesh Endpoint/i)).not.toBeInTheDocument()
    expect(screen.queryByRole('textbox', { name: /endpoint/i })).not.toBeInTheDocument()
    expect(document.querySelector('pre')).not.toBeInTheDocument()
  })

  it('shows validation error without calling API when email is empty or invalid', async () => {
    const user = userEvent.setup()
    renderFooterNewsletter()

    await user.click(screen.getByRole('button', { name: 'Subscribe' }))
    expect(await screen.findByText('Please enter a valid email address.')).toBeInTheDocument()
    expect(subscribeToNewsletter).not.toHaveBeenCalled()

    await user.type(screen.getByLabelText('Email Address'), 'not-an-email')
    await user.click(screen.getByRole('button', { name: 'Subscribe' }))
    expect(await screen.findByText('Please enter a valid email address.')).toBeInTheDocument()
    expect(subscribeToNewsletter).not.toHaveBeenCalled()
  })

  it('disables input and submit button while subscription request is pending', async () => {
    const user = userEvent.setup()
    let resolveSub
    subscribeToNewsletter.mockReturnValue(new Promise((resolve) => {
      resolveSub = resolve
    }))

    renderFooterNewsletter()
    const emailInput = screen.getByLabelText('Email Address')
    await user.type(emailInput, 'dipak@example.com')
    await user.click(screen.getByRole('button', { name: 'Subscribe' }))

    expect(emailInput).toBeDisabled()
    expect(screen.getByRole('button', { name: 'Subscribing...' })).toBeDisabled()
    expect(screen.getByRole('status', { name: 'Submitting newsletter subscription' })).toHaveAttribute('aria-busy', 'true')

    resolveSub({
      status: 'SUBSCRIBED',
      variant: 'positive',
      message: 'You are subscribed to our newsletter!'
    })

    expect(await screen.findByText('You are subscribed to our newsletter!')).toBeInTheDocument()
    expect(emailInput).not.toBeDisabled()
  })

  it('displays positive InlineAlert and clears email field on SUBSCRIBED response', async () => {
    const user = userEvent.setup()
    subscribeToNewsletter.mockResolvedValue({
      status: 'SUBSCRIBED',
      variant: 'positive',
      message: 'You are subscribed to our newsletter!'
    })

    renderFooterNewsletter({ meshUrl: 'https://mesh.test/graphql', store: 'en' })
    const emailInput = screen.getByLabelText('Email Address')
    await user.type(emailInput, 'dipak@example.com')
    await user.click(screen.getByRole('button', { name: 'Subscribe' }))

    await waitFor(() => {
      expect(subscribeToNewsletter).toHaveBeenCalledWith('dipak@example.com', {
        meshUrl: 'https://mesh.test/graphql',
        store: 'en'
      })
    })

    expect(await screen.findByText('You are subscribed to our newsletter!')).toBeInTheDocument()
    expect(emailInput).toHaveValue('')
  })

  it('displays info/notice InlineAlert for UNCONFIRMED, NOT_ACTIVE, and UNSUBSCRIBED statuses and clears input on UNCONFIRMED', async () => {
    const user = userEvent.setup()
    renderFooterNewsletter()
    const emailInput = screen.getByLabelText('Email Address')

    subscribeToNewsletter.mockResolvedValueOnce({
      status: 'UNCONFIRMED',
      variant: 'info',
      message: 'Please check your inbox to confirm your newsletter subscription.'
    })
    await user.type(emailInput, 'pending@example.com')
    await user.click(screen.getByRole('button', { name: 'Subscribe' }))
    expect(await screen.findByText('Please check your inbox to confirm your newsletter subscription.')).toBeInTheDocument()
    expect(emailInput).toHaveValue('')

    subscribeToNewsletter.mockResolvedValueOnce({
      status: 'NOT_ACTIVE',
      variant: 'notice',
      message: 'This subscription is currently inactive.'
    })
    await user.type(emailInput, 'inactive@example.com')
    await user.click(screen.getByRole('button', { name: 'Subscribe' }))
    expect(await screen.findByText('This subscription is currently inactive.')).toBeInTheDocument()
    expect(emailInput).toHaveValue('inactive@example.com')

    await user.clear(emailInput)
    subscribeToNewsletter.mockResolvedValueOnce({
      status: 'UNSUBSCRIBED',
      variant: 'notice',
      message: 'This email address is currently unsubscribed from the newsletter.'
    })
    await user.type(emailInput, 'left@example.com')
    await user.click(screen.getByRole('button', { name: 'Subscribe' }))
    expect(await screen.findByText('This email address is currently unsubscribed from the newsletter.')).toBeInTheDocument()
    expect(emailInput).toHaveValue('left@example.com')
  })

  it('displays negative error InlineAlert when subscribeToNewsletter throws a network or GraphQL error', async () => {
    const user = userEvent.setup()
    subscribeToNewsletter.mockRejectedValue(new Error('Failed to reach the newsletter service. Please try again.'))

    renderFooterNewsletter()
    const emailInput = screen.getByLabelText('Email Address')
    await user.type(emailInput, 'dipak@example.com')
    await user.click(screen.getByRole('button', { name: 'Subscribe' }))

    expect(await screen.findByText('Failed to reach the newsletter service. Please try again.')).toBeInTheDocument()
    expect(emailInput).toHaveValue('dipak@example.com')
  })

  it('clears previous status or error message when user edits the email input', async () => {
    const user = userEvent.setup()
    subscribeToNewsletter.mockRejectedValueOnce(new Error('Server error'))

    renderFooterNewsletter()
    const emailInput = screen.getByLabelText('Email Address')
    await user.type(emailInput, 'dipak@example.com')
    await user.click(screen.getByRole('button', { name: 'Subscribe' }))
    expect(await screen.findByText('Server error')).toBeInTheDocument()

    await user.type(emailInput, '2')
    expect(screen.queryByText('Server error')).not.toBeInTheDocument()
  })
})
